from pathlib import Path

from flask import Flask, jsonify, request
from werkzeug.exceptions import RequestEntityTooLarge

from . import history, knowledge
from .analysis import add_english, analyze
from .extractor import ExtractorError

MAX_CODE_LENGTH = 20_000
MAX_NAME_LENGTH = 60


def create_app(config=None):
    app = Flask(__name__, instance_path=str(Path(__file__).resolve().parent.parent / "instance"))
    app.json.ensure_ascii = False
    app.config.update(
        DATABASE=str(Path(app.instance_path) / "pedes.sqlite3"),
        ALLOW_DRAFT=True,  # Set to False once the team has approved the rules.
        MAX_CONTENT_LENGTH=256 * 1024,
        # The backend is for this computer only, so other websites must not reach it through a fake host name.
        TRUSTED_HOSTS=["localhost", "127.0.0.1"],
        # Frontend addresses allowed to call the API from a browser (e.g. the Vercel site).
        CORS_ORIGINS=[],
    )
    app.config.update(config or {})
    Path(app.config["DATABASE"]).parent.mkdir(parents=True, exist_ok=True)
    knowledge.load(app.config["DATABASE"])
    history.prepare(app.config["DATABASE"])

    def fail(status, code):
        """The app shows the text for this code in the chosen language."""
        return jsonify(error=code), status

    @app.errorhandler(RequestEntityTooLarge)
    def body_too_large(_error):
        return fail(413, "too_long")

    @app.after_request
    def allow_cors(response):
        origin = request.headers.get("Origin")
        allowed = app.config.get("CORS_ORIGINS") or []
        if origin and ("*" in allowed or origin in allowed):
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Vary"] = "Origin"
            response.headers["Access-Control-Allow-Headers"] = "Content-Type"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE, OPTIONS"
        return response

    def evidence_in_request():
        """Facts the student confirmed in the app, or None when the body has unusable evidence."""
        body = request.get_json(silent=True)
        if not isinstance(body, dict) or "evidence" not in body:
            return {}
        extra = body["evidence"]
        if not isinstance(extra, dict) or len(extra) > 20:
            return None
        allowed = knowledge.facts(app.config["DATABASE"])
        for name, value in extra.items():
            if not isinstance(name, str) or name not in allowed:
                return None
            if isinstance(value, bool):
                continue
            if isinstance(value, str):
                if len(value) > 100:
                    return None
                continue
            if not isinstance(value, (int, float)):
                return None
        return extra

    def analyze_request():
        """Analyze the code in the request. Returns (code, results, None) or (None, None, error)."""
        body = request.get_json(silent=True)
        code = body.get("code") if isinstance(body, dict) else None
        if not isinstance(code, str) or not code.strip():
            return None, None, fail(400, "empty_code")
        if len(code) > MAX_CODE_LENGTH:
            return None, None, fail(413, "too_long")
        extra = evidence_in_request()
        if extra is None:
            return None, None, fail(400, "bad_evidence")
        try:
            return code, analyze(code, app.config["DATABASE"], app.config["ALLOW_DRAFT"], extra), None
        except ExtractorError as error:
            app.logger.error("Analyzer failed: %s", error)
            return None, None, fail(503, "analysis_failed")

    @app.get("/api/health")
    def health():
        """Lets the app show whether the backend can be reached and is ready to analyze."""
        return jsonify(status="ok", engine="Roslyn", framework=".NET / C#")

    @app.post("/api/analyze")
    def analyze_code():
        _code, results, error = analyze_request()
        return error or jsonify(results=results)

    def name_in_request():
        """The name for saved code: "" when none is given, None when it is not usable."""
        body = request.get_json(silent=True)
        name = body.get("name", "") if isinstance(body, dict) else ""
        return name.strip() if isinstance(name, str) and len(name.strip()) <= MAX_NAME_LENGTH else None

    @app.post("/api/history")
    def save_history():
        name = name_in_request()
        if name is None:
            return fail(400, "bad_name")
        code, results, error = analyze_request()
        return error or (jsonify(id=history.save(app.config["DATABASE"], code, results, name), results=results), 201)

    @app.get("/api/history")
    def list_history():
        return jsonify(history=history.recent(app.config["DATABASE"]))

    @app.get("/api/history/<int:analysis_id>")
    def get_history(analysis_id):
        analysis = history.get(app.config["DATABASE"], analysis_id)
        if not analysis:
            return fail(404, "not_found")
        add_english(analysis["results"], app.config["DATABASE"])
        return jsonify(analysis)

    @app.patch("/api/history/<int:analysis_id>")
    def rename_history(analysis_id):
        name = name_in_request()
        if name is None:
            return fail(400, "bad_name")
        return ("", 204) if history.rename(app.config["DATABASE"], analysis_id, name) else fail(404, "not_found")

    @app.delete("/api/history/<int:analysis_id>")
    def delete_history(analysis_id):
        return ("", 204) if history.delete(app.config["DATABASE"], analysis_id) else fail(404, "not_found")

    @app.get("/api/rules")
    def list_rules():
        database = app.config["DATABASE"]
        return jsonify(
            lessons=list(knowledge.lessons(database).values()),
            topics=list(knowledge.topics(database).values()),
            categories=list(knowledge.categories(database).values()),
            entries=list(knowledge.entries(database).values()),
            rules=knowledge.rules(database),
        )

    @app.get("/api/examples")
    def list_examples():
        return jsonify(examples=knowledge.read_json(knowledge.FOLDER / "examples.json"))

    return app
