import os

try:
    from dotenv import load_dotenv
except ImportError:
    def load_dotenv():
        return False
from flask import Flask
from routes.user_routes import user_bp
from routes.admin_routes import admin_bp
from routes.announcement_routes import announcement_bp
from routes.report_routes import report_bp
load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "dev-fallback-key")

app.register_blueprint(user_bp)
app.register_blueprint(admin_bp)
app.register_blueprint(announcement_bp)
app.register_blueprint(report_bp)
if __name__ == "__main__":
    app.run(debug=True)