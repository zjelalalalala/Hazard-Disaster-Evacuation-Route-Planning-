from flask import Blueprint, jsonify, request

from routes.admin_routes import admin_required
from services.announcement_service import create_announcement, get_announcements

announcement_bp = Blueprint("announcements", __name__)


@announcement_bp.route("/api/announcements", methods=["GET"])
def list_announcements():
    scenario = request.args.get("scenario")
    try:
        items = get_announcements(scenario)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    return jsonify({"announcements": items})


@announcement_bp.route("/api/admin/announcements", methods=["POST"])
@admin_required
def add_announcement():
    raw_data = request.get_json(silent=True)
    if raw_data is None:
        data = {}
    elif isinstance(raw_data, dict):
        data = raw_data
    else:
        return jsonify({"error": "Invalid JSON payload."}), 400

    try:
        created = create_announcement(
            title=data.get("title", ""),
            scenario=data.get("scenario", ""),
            message=data.get("message", ""),
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    return jsonify({"announcement": created}), 201