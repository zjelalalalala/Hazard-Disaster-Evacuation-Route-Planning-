import os
import sqlite3

try:
    from dotenv import load_dotenv
except ImportError:
    def load_dotenv():
        return False

from flask import Flask, jsonify, send_from_directory
from werkzeug.middleware.proxy_fix import ProxyFix

from database import db as db_module
from database.init_db import seed_admin, seed_stacruz_network
from routes.admin_routes import admin_bp
from routes.announcement_routes import announcement_bp
from routes.report_routes import report_bp
from routes.user_routes import user_bp

load_dotenv()


def ensure_database_ready() -> None:
    """Initialize and seed SQLite automatically on fresh/ephemeral hosts."""
    db_path = db_module.DB_PATH
    needs_seed = not db_path.exists()
    if not needs_seed:
        try:
            with db_module.get_connection() as conn:
                row = conn.execute(
                    "SELECT name FROM sqlite_master WHERE type='table' AND name='locations'"
                ).fetchone()
                needs_seed = row is None
        except sqlite3.Error:
            needs_seed = True

    if needs_seed:
        db_module.init_db()
        seed_admin()
        seed_stacruz_network()


app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "dev-fallback-key")

# Trust Render / reverse-proxy headers (X-Forwarded-Proto, X-Forwarded-For, X-Forwarded-Host)
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)

is_production = bool(os.getenv("RENDER") or os.getenv("SESSION_COOKIE_SECURE") == "1")
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=is_production,
)

app.register_blueprint(user_bp)
app.register_blueprint(admin_bp)
app.register_blueprint(announcement_bp)
app.register_blueprint(report_bp)


@app.route("/healthz", methods=["GET"])
def healthz():
    return jsonify({"status": "ok"}), 200


@app.route("/manifest.webmanifest", methods=["GET"])
def web_manifest():
    response = send_from_directory(
        app.static_folder,
        "manifest.webmanifest",
        mimetype="application/manifest+json",
    )
    response.headers["Cache-Control"] = "public, max-age=3600"
    return response


@app.route("/sw.js", methods=["GET"])
def service_worker():
    response = send_from_directory(
        app.static_folder,
        "sw.js",
        mimetype="application/javascript",
    )
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    response.headers["Service-Worker-Allowed"] = "/"
    return response


ensure_database_ready()

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "1") == "1"
    app.run(host="0.0.0.0", port=port, debug=debug)
