import os

from pedes import create_app


def config_from_env():
    """Settings for a hosted backend. Without these variables the local defaults are used."""
    config = {}
    database = os.environ.get("DATABASE")
    if database:
        config["DATABASE"] = database

    origins = os.environ.get("CORS_ORIGINS", "")
    config["CORS_ORIGINS"] = [origin.strip() for origin in origins.split(",") if origin.strip()]

    # Localhost for the app on this computer, plus the hosted hostname (Render sets
    # RENDER_EXTERNAL_HOSTNAME) and any other names in TRUSTED_HOSTS.
    hosts = ["localhost", "127.0.0.1"]
    render_host = os.environ.get("RENDER_EXTERNAL_HOSTNAME")
    if render_host:
        hosts.append(render_host)
    for host in os.environ.get("TRUSTED_HOSTS", "").split(","):
        if host.strip():
            hosts.append(host.strip())
    config["TRUSTED_HOSTS"] = hosts

    allow_draft = os.environ.get("ALLOW_DRAFT")
    if allow_draft is not None:
        config["ALLOW_DRAFT"] = allow_draft.strip().lower() in {"1", "true", "yes", "on"}
    return config


app = create_app(config_from_env())

if __name__ == "__main__":
    # macOS uses port 5000 for AirPlay, so local development uses 5001.
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5001")))
