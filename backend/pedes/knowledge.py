"""Loads the JSON knowledge files into SQLite at startup and reads them back for the engine."""
import difflib
import json
import sqlite3
import string
from contextlib import closing, contextmanager
from pathlib import Path

from . import conditions

FOLDER = Path(__file__).resolve().parent.parent / "knowledge"
STATUSES = {"draft", "approved", "rejected"}
EXPLANATIONS = ("cause_km", "cause_en", "fix_km", "fix_en")
TOPIC_TEXTS = ("title_km", "title_en", "text_km", "text_en", "parts", "code", "output")

SCHEMA = """
DROP TABLE IF EXISTS rules;
DROP TABLE IF EXISTS entries;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS topics;
DROP TABLE IF EXISTS lessons;
DROP TABLE IF EXISTS facts;
CREATE TABLE lessons (id TEXT PRIMARY KEY, number INTEGER NOT NULL UNIQUE, content TEXT NOT NULL);
CREATE TABLE topics (id TEXT PRIMARY KEY, lesson TEXT NOT NULL REFERENCES lessons(id), content TEXT NOT NULL);
CREATE TABLE categories (id TEXT PRIMARY KEY, name TEXT NOT NULL, name_km TEXT NOT NULL);
CREATE TABLE entries (
    id TEXT PRIMARY KEY, lesson TEXT NOT NULL REFERENCES lessons(id),
    category TEXT NOT NULL REFERENCES categories(id), status TEXT NOT NULL, content TEXT NOT NULL
);
CREATE TABLE rules (
    rule_id TEXT PRIMARY KEY, entry_id TEXT REFERENCES entries(id), status TEXT NOT NULL,
    priority INTEGER NOT NULL, conditions TEXT NOT NULL, adds TEXT NOT NULL
);
CREATE TABLE facts (name TEXT PRIMARY KEY);
"""


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def connect(database):
    connection = sqlite3.connect(database)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def load(database, folder=FOLDER):
    """Replace the stored knowledge with the files. A bad file stops startup with its name and the reason."""
    with closing(connect(database)) as db, db:
        db.executescript(SCHEMA)
        for path in sorted((folder / "lessons").glob("*.json")):
            with _errors_in(path.name):
                _add_lesson(db, read_json(path))
        with _errors_in("categories.json"):
            db.executemany("INSERT INTO categories VALUES (:id, :name, :name_km)", read_json(folder / "categories.json"))
        with _errors_in("shared_rules.json"):
            shared = read_json(folder / "shared_rules.json")
        entries = {}
        for path in sorted((folder / "entries").glob("*.json")):
            with _errors_in(path.name):
                entries[path.name] = read_json(path)
        with _errors_in("facts.json"):
            # What a rule adds can be used by the next rule, so it is a fact as well.
            every_rule = shared + [rule for entry in entries.values() for rule in entry["rules"]]
            facts = set(read_json(folder / "facts.json")).union(*(rule["adds"] for rule in every_rule))
        db.executemany("INSERT INTO facts VALUES (?)", [(name,) for name in sorted(facts)])
        for rule in shared:
            with _errors_in("shared_rules.json"):
                _add_rule(db, rule, None, rule["status"], facts)
        for name, entry in entries.items():
            with _errors_in(name):
                _add_entry(db, entry, facts)
        with _errors_in("questions.json"):
            _check_guide(read_json(folder / "questions.json"), facts, entries)
        _check_conclusions(db)


@contextmanager
def _errors_in(name):
    try:
        yield
    except KeyError as error:
        raise ValueError(f"{name}: the field {error} is missing") from error
    except (ValueError, sqlite3.Error) as error:
        raise ValueError(f"{name}: {error}") from error


def _check_review(item):
    if item["status"] not in STATUSES:
        raise ValueError(f"unknown status {item['status']!r}")
    if item["status"] == "approved" and not item["reviewer"]:
        raise ValueError("what is approved needs a reviewer")


def _add_lesson(db, lesson):
    _check_review(lesson)
    topics = lesson["topics"]
    about = {field: lesson[field] for field in ("id", "number", "name", "name_km", "status")}
    db.execute("INSERT INTO lessons VALUES (?, ?, ?)", (lesson["id"], lesson["number"], json.dumps(about, ensure_ascii=False)))
    for topic in topics:
        for field in TOPIC_TEXTS:
            if not topic[field]:
                raise ValueError(f"topic {topic['id']!r}: {field} is empty")
        if any(not part[field] for part in topic["parts"] for field in ("code", "means_km", "means_en")):
            raise ValueError(f"topic {topic['id']!r}: a part is empty")
        code = topic["code"]
        # C# examples are complete top-level programs, so they run as written.
        db.execute("INSERT INTO topics VALUES (?, ?, ?)",
                   (topic["id"], lesson["id"], json.dumps(topic | {"program": code}, ensure_ascii=False)))


def _add_entry(db, entry, facts):
    _check_review(entry)
    for table, field in (("lessons", "lesson"), ("categories", "category")):
        if not db.execute(f"SELECT 1 FROM {table} WHERE id = ?", (entry[field],)).fetchone():
            raise ValueError(f"no {field} named {entry[field]!r}")
    if not db.execute("SELECT 1 FROM topics WHERE id = ? AND lesson = ?", (entry["topic"], entry["lesson"])).fetchone():
        raise ValueError(f"no topic named {entry['topic']!r} in the lesson {entry['lesson']!r}")
    for field in ("sample", *EXPLANATIONS):
        if not entry[field]:
            raise ValueError(f"{field} is empty")
        if field == "sample":
            continue
        used = {name for _, name, _, _ in string.Formatter().parse(entry[field]) if name is not None}
        _check_facts(field, used - {"line"}, facts)
    db.execute("INSERT INTO entries VALUES (?, ?, ?, ?, ?)",
               (entry["id"], entry["lesson"], entry["category"], entry["status"], json.dumps(entry, ensure_ascii=False)))
    for rule in entry["rules"]:
        _add_rule(db, rule, entry["id"], entry["status"], facts)


def _add_rule(db, rule, entry_id, status, facts):
    name = rule["rule_id"]
    if status not in STATUSES or not rule["conditions"] or not rule["adds"]:
        raise ValueError(f"{name}: needs a valid status, conditions and adds")
    if type(rule["priority"]) is not int:
        raise ValueError(f"{name}: the priority must be a whole number")
    try:
        conditions.check(rule["conditions"])
    except ValueError as error:
        raise ValueError(f"{name}: {error}") from error
    _check_facts(name, conditions.facts_used(rule["conditions"]), facts)
    if db.execute("SELECT 1 FROM rules WHERE rule_id = ?", (name,)).fetchone():
        raise ValueError(f"{name}: another rule has the same rule_id")
    db.execute("INSERT INTO rules VALUES (?, ?, ?, ?, ?, ?)",
               (name, entry_id, status, rule["priority"], json.dumps(rule["conditions"]), json.dumps(rule["adds"])))


def _check_facts(place, used, facts):
    for name in sorted(used - facts):
        similar = difflib.get_close_matches(name, facts, n=1)
        hint = f", did you mean {similar[0]!r}?" if similar else ". The facts are listed in facts.json."
        raise ValueError(f"{place}: there is no fact named {name!r}{hint}")


def _check_guide(guide, facts, entries):
    """The questions file can ask only about real facts and show examples of real entries."""
    if not isinstance(guide, dict) or not isinstance(guide.get("facts"), dict) or not isinstance(guide.get("symptoms"), list):
        raise ValueError("needs facts and symptoms")
    for name, question in guide["facts"].items():
        if name not in facts:
            raise ValueError(f"questions.json: there is no fact named {name!r}")
        if not isinstance(question, dict):
            raise ValueError(f"{name}: the question must be an object")
        for field in ("question_en", "question_km", "example_en", "example_km"):
            if not question.get(field):
                raise ValueError(f"{name}: {field} is empty")
        options = question.get("options")
        if options is None:
            continue
        if not isinstance(options, list) or not options:
            raise ValueError(f"{name}: options must be a non-empty list")
        for option in options:
            if not isinstance(option, dict) or "value" not in option:
                raise ValueError(f"{name}: every option needs a value")
            if not isinstance(option["value"], (str, int, float, bool)):
                raise ValueError(f"{name}: an option value must be a word, a number, true or false")
            if not option.get("label_en") or not option.get("label_km"):
                raise ValueError(f"{name}: every option needs an English and Khmer label")
    ids = {entry["id"] for entry in entries.values()}
    seen = set()
    for symptom in guide["symptoms"]:
        if not isinstance(symptom, dict) or not symptom.get("id"):
            raise ValueError("questions.json: every symptom needs an id")
        if symptom["id"] in seen:
            raise ValueError(f"{symptom['id']}: another symptom has the same id")
        seen.add(symptom["id"])
        if symptom.get("entry") not in ids:
            raise ValueError(f"{symptom['id']}: no entry named {symptom.get('entry')!r}")
        evidence = symptom.get("evidence")
        if not isinstance(evidence, dict) or not evidence:
            raise ValueError(f"{symptom['id']}: evidence must be a non-empty object")
        for name, value in evidence.items():
            if name not in facts:
                raise ValueError(f"{symptom['id']}: there is no fact named {name!r}")
            if not isinstance(value, (str, int, float, bool)):
                raise ValueError(f"{symptom['id']}: the evidence for {name!r} must be a word, a number, true or false")


def _check_conclusions(db):
    """A diagnosis must name an existing entry, and a category must match that entry's own."""
    categories_by_entry = dict(db.execute("SELECT id, category FROM entries").fetchall())
    for row in db.execute("SELECT rule_id, entry_id, adds FROM rules"):
        adds = json.loads(row["adds"])
        if "diagnosis" in adds and adds["diagnosis"] not in categories_by_entry:
            raise ValueError(f"{row['rule_id']}: no entry named {adds['diagnosis']!r}")
        if "category" in adds and adds["category"] != categories_by_entry.get(row["entry_id"]):
            raise ValueError(f"{row['rule_id']}: category differs from its entry")


def rules(database):
    with closing(connect(database)) as db:
        return [dict(row) | {"conditions": json.loads(row["conditions"]), "adds": json.loads(row["adds"])}
                for row in db.execute("SELECT * FROM rules ORDER BY priority DESC, rule_id")]


def entries(database):
    with closing(connect(database)) as db:
        return {row["id"]: json.loads(row["content"]) for row in db.execute(
            "SELECT entries.id, entries.content FROM entries JOIN lessons ON lessons.id = lesson ORDER BY number, entries.id")}


def lessons(database):
    """The lessons by ID, without their topics."""
    with closing(connect(database)) as db:
        return {row["id"]: json.loads(row["content"]) for row in db.execute("SELECT * FROM lessons ORDER BY number")}


def topics(database):
    """The topics by ID, in the order they are taught. Each has the ID of its lesson."""
    with closing(connect(database)) as db:
        return {row["id"]: json.loads(row["content"]) | {"lesson": row["lesson"]} for row in db.execute(
            "SELECT topics.* FROM topics JOIN lessons ON lessons.id = lesson ORDER BY number, topics.rowid")}


def categories(database):
    with closing(connect(database)) as db:
        return {row["id"]: dict(row) for row in db.execute("SELECT * FROM categories")}


def facts(database):
    """The names of every fact the rules or the analyzer can use."""
    with closing(connect(database)) as db:
        return {row["name"] for row in db.execute("SELECT name FROM facts")}


def evidence_guide():
    """The questions to ask and examples to show when no rule matches an error."""
    return read_json(FOLDER / "questions.json")
