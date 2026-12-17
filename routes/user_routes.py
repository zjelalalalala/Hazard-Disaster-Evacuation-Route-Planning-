from flask import Blueprint, jsonify, render_template, request
from database.db import get_connection
from services.route_service import (
    VALID_SCENARIOS,
    build_graph_payload,
    calculate_evacuation_route,
    fetch_locations_with_centers,
)

user_bp = Blueprint("user", __name__)


@user_bp.route("/", methods=["GET"])
def home():
    return render_template("index.html")


@user_bp.route("/results", methods=["GET"])
def route_results():
    return render_template("results.html")


@user_bp.route("/report", methods=["GET"])
def report_hazard_page():
    return render_template("report_hazard.html")


@user_bp.route("/announcements", methods=["GET"])
def announcements_page():
    return render_template("announcements.html")


@user_bp.route("/api/scenarios", methods=["GET"])
def get_scenarios():
    return jsonify({"scenarios": VALID_SCENARIOS})


@user_bp.route("/api/locations", methods=["GET"])
def get_locations():
    with get_connection() as conn:
        locations = fetch_locations_with_centers(conn)
    return jsonify({"locations": locations})


@user_bp.route("/api/evacuation-centers", methods=["GET"])
def get_evacuation_centers():
    with get_connection() as conn:
        locations = fetch_locations_with_centers(conn)
    centers = [loc for loc in locations if loc.get("type") == "center"]
    return jsonify({"evacuation_centers": centers})


@user_bp.route("/api/graph", methods=["GET"])
def get_graph():
    scenario = request.args.get("scenario", "flooding")
    if scenario not in VALID_SCENARIOS:
        return jsonify({"error": "Invalid disaster scenario."}), 400
    return jsonify(build_graph_payload(scenario))


@user_bp.route("/api/routes", methods=["POST"])
def calculate_route():
    data = request.get_json(silent=True) or {}
    start_id = data.get("start_location_id")
    scenario = data.get("scenario")

    if scenario not in VALID_SCENARIOS:
        return jsonify({"error": "Invalid disaster scenario."}), 400
    if start_id is None:
        return jsonify({"error": "start_location_id is required."}), 400
    try:
        start_id_int = int(start_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid start_location_id."}), 400

    result = calculate_evacuation_route(start_id_int, scenario)
    return jsonify(result)
