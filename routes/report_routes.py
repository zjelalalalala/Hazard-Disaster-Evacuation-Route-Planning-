from flask import Blueprint, jsonify, request

from routes.admin_routes import _current_actor_label, admin_required
from services.report_service import create_report, get_all_reports, review_report

report_bp = Blueprint("reports", __name__)


@report_bp.route("/api/reports", methods=["POST"])
def submit_report():
    raw_data = request.get_json(silent=True)
    if raw_data is None:
        data = {}
    elif isinstance(raw_data, dict):
        data = raw_data
    else:
        return jsonify({"error": "Invalid JSON payload."}), 400

    raw_road_id = data.get("road_id")

    if isinstance(raw_road_id, (bool, float)) or raw_road_id is None:
        return jsonify({"error": "Invalid road_id."}), 400
    try:
        road_id = int(raw_road_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid road_id."}), 400

    try:
        created = create_report(
            road_id=road_id,
            hazard_type=data.get("hazard_type", ""),
            description=data.get("description"),
            observed_at=data.get("observed_at"),
            submitted_by=data.get("submitted_by"),
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    return jsonify(created), 201


@report_bp.route("/api/admin/reports", methods=["GET"])
@admin_required
def list_reports():
    return jsonify({"reports": get_all_reports()})


@report_bp.route("/api/admin/reports/<int:report_id>/review", methods=["POST"])
@admin_required
def review_hazard_report(report_id: int):
    raw_data = request.get_json(silent=True)
    if raw_data is None:
        data = {}
    elif isinstance(raw_data, dict):
        data = raw_data
    else:
        return jsonify({"error": "Invalid JSON payload."}), 400

    decision = data.get("status", "")
    admin_id, _ = _current_actor_label()

    try:
        updated = review_report(
            report_id=report_id,
            decision=decision,
            reviewed_by=admin_id,
        )
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except LookupError as exc:
        return jsonify({"error": str(exc)}), 404

    return jsonify(updated)