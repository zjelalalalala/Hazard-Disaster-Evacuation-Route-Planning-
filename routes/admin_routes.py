from functools import wraps
from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash
from database.db import get_connection

admin_bp = Blueprint("admin", __name__)


def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if "admin_id" not in session:
            return jsonify({"error": "Unauthorized. Admin login required."}), 401
        return f(*args, **kwargs)
    return decorated_function


@admin_bp.route("/admin/login", methods=["GET", "POST"])
def admin_login():
    if request.method == "GET":
        return jsonify({"message": "Admin login page."})

    data = request.get_json(silent=True) or {}
    username = data.get("username")
    password = data.get("password")

    if not username or not password:
        return jsonify({"error": "Username and password are required."}), 400

    with get_connection() as conn:
        admin = conn.execute(
            "SELECT admin_id, username, password_hash FROM admin_users WHERE username = ?",
            (username,),
        ).fetchone()

    if not admin or not check_password_hash(admin["password_hash"], password):
        return jsonify({"error": "Invalid credentials."}), 401

    session["admin_id"] = admin["admin_id"]
    session["admin_username"] = admin["username"]
    return jsonify({"message": "Login successful."})


@admin_bp.route("/admin/logout", methods=["POST"])
@admin_required
def admin_logout():
    session.clear()
    return jsonify({"message": "Logged out."})


@admin_bp.route("/admin", methods=["GET"])
@admin_required
def admin_dashboard():
    return jsonify({"message": f"Welcome to the admin dashboard, {session['admin_username']}."})

@admin_bp.route("/api/admin/roads", methods=["GET", "POST"])
def admin_roads():
    if request.method == "GET":
        with get_connection() as conn:
            rows = conn.execute("SELECT * FROM roads").fetchall()
        return jsonify({"roads": [dict(row) for row in rows]})

    data = request.get_json(silent=True) or {}
    loc_a = data.get("location_a")
    loc_b = data.get("location_b")
    distance_m = data.get("distance_m")

    if not loc_a or not loc_b or not distance_m or distance_m <= 0 or loc_a == loc_b:
        return jsonify({"error": "Invalid road data."}), 400

    with get_connection() as conn:
        cur = conn.execute(
            "INSERT INTO roads (location_a, location_b, distance_m) VALUES (?, ?, ?)",
            (loc_a, loc_b, distance_m),
        )
        conn.commit()
    return jsonify({"message": "Road added.", "road_id": cur.lastrowid}), 201


@admin_bp.route("/api/admin/accessibility", methods=["POST"])
def update_accessibility():
    data = request.get_json(silent=True) or {}
    road_id = data.get("road_id")
    disaster_type = data.get("disaster_type")
    status = data.get("status")

    if not road_id or not disaster_type or status not in ("passable", "blocked", "unknown"):
        return jsonify({"error": "Invalid accessibility payload."}), 400

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO road_accessibility (road_id, disaster_type, status)
            VALUES (?, ?, ?)
            ON CONFLICT(road_id, disaster_type)
            DO UPDATE SET status = excluded.status, updated_at = CURRENT_TIMESTAMP
            """,
            (road_id, disaster_type, status),
        )
        conn.commit()
    return jsonify({"message": "Road accessibility updated."})


@admin_bp.route("/api/admin/locations", methods=["POST"])
def add_location():
    data = request.get_json(silent=True) or {}
    name = data.get("name")
    loc_type = data.get("type")

    if not name or loc_type not in ("start", "intersection", "center"):
        return jsonify({"error": "Invalid location data."}), 400

    with get_connection() as conn:
        cur = conn.execute(
            "INSERT INTO locations (name, type) VALUES (?, ?)",
            (name, loc_type),
        )
        conn.commit()
    return jsonify({"message": "Location added.", "location_id": cur.lastrowid}), 201
