from flask import Blueprint, jsonify, request
from database.db import get_connection

user_bp = Blueprint("user", __name__)

VALID_SCENARIOS = [
    "flooding",
    "typhoon",
    "earthquake",
    "landslide",
    "volcanic_eruption",
]


@user_bp.route("/", methods=["GET"])
def home():
    # Replace with render_template("index.html") once Frontend finishes templates
    return jsonify({"message": "Route-planning page is running."})


@user_bp.route("/api/scenarios", methods=["GET"])
def get_scenarios():
    return jsonify({"scenarios": VALID_SCENARIOS})


@user_bp.route("/api/locations", methods=["GET"])
def get_locations():
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM locations").fetchall()
    return jsonify({"locations": [dict(row) for row in rows]})


@user_bp.route("/api/graph", methods=["GET"])
def get_graph():
    scenario = request.args.get("scenario", "flooding")
    if scenario not in VALID_SCENARIOS:
        return jsonify({"error": "Invalid disaster scenario."}), 400

    # Placeholder for Phase 2; will pull roads + accessibility status in Phase 3
    return jsonify({
        "scenario": scenario,
        "locations": [],
        "roads": [],
    })


@user_bp.route("/api/routes", methods=["POST"])
def calculate_route():
    data = request.get_json(silent=True) or {}
    start_id = data.get("start_location_id")
    scenario = data.get("scenario")

    if scenario not in VALID_SCENARIOS:
        return jsonify({"error": "Invalid disaster scenario."}), 400

    # Dummy response until Graph & Dijkstra modules are connected in Phase 3
    return jsonify({
        "status": "stub",
        "start_location_id": start_id,
        "scenario": scenario,
        "recommended_center": None,
        "route": [],
        "total_distance_m": 0,
    })
