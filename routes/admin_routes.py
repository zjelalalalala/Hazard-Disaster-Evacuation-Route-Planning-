import json
from datetime import datetime, timezone
from functools import wraps
from flask import Blueprint, jsonify, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash
from services.accessibility_service import set_road_status
from database.db import get_connection
from graph.dijkstra import normalize_hazard_list
from services.route_service import (
    FACILITY_ALIASES,
    FACILITY_TYPES,
    OPERATIONAL_STATUSES,
    SOURCE_TYPES,
    VALID_SCENARIOS,
    VERIFICATION_STATUSES,
    fetch_locations_with_centers,
    find_nearest_road_node,
    haversine_distance_m,
    project_latlng_to_schematic,
)

admin_bp = Blueprint("admin", __name__)


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _wants_json() -> bool:
    best = request.accept_mimetypes.best_match(["application/json", "text/html"])
    return request.path.startswith("/api/") or (
        best == "application/json"
        and request.accept_mimetypes["application/json"] > request.accept_mimetypes["text/html"]
    )


def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if "admin_id" not in session:
            if _wants_json():
                return jsonify({"error": "Unauthorized. Admin login required."}), 401
            return redirect(url_for("admin.admin_login"))
        return f(*args, **kwargs)

    return decorated_function


def _current_actor_label() -> tuple:
    admin_id = session.get("admin_id")
    username = session.get("admin_username") or "admin"
    label = f"{username} (#{admin_id})" if admin_id else username
    return admin_id, label


def _extract_coordinates(data: dict) -> tuple:
    """Supports GeoJSON pin_location: [longitude, latitude] and/or explicit latitude & longitude."""
    pin = data.get("pin_location")
    lat = data.get("latitude")
    lng = data.get("longitude")
    if isinstance(pin, (list, tuple)) and len(pin) == 2 and pin[0] is not None and pin[1] is not None:
        lng = pin[0]
        lat = pin[1]
    if lat in ("", None) or lng in ("", None):
        return None, None
    lat_f = float(lat)
    lng_f = float(lng)
    if not (-90.0 <= lat_f <= 90.0 and -180.0 <= lng_f <= 180.0):
        raise ValueError("Coordinates out of valid geographic bounds.")
    return round(lat_f, 6), round(lng_f, 6)


def _parse_non_negative_int(raw, field_name: str):
    if raw in ("", None):
        return None
    val = int(raw)
    if val < 0:
        raise ValueError(f"{field_name} must be 0 or greater.")
    return val


def _validate_center_payload(data: dict, require_coords: bool = True) -> dict:
    name = str(data.get("name") or "").strip()
    if not name:
        raise ValueError("Building / site name is required.")

    lat, lng = _extract_coordinates(data)
    if require_coords and (lat is None or lng is None):
        raise ValueError("Drop a pin on the map to set [longitude, latitude] for the evacuation center.")

    raw_ft = str(data.get("facility_type") or "covered_court").strip().lower()
    facility_type = FACILITY_ALIASES.get(raw_ft, raw_ft)
    if facility_type not in FACILITY_TYPES:
        raise ValueError(f"Invalid facility_type '{raw_ft}'.")

    op_status = str(data.get("operational_status") or "open").strip().lower()
    if op_status not in OPERATIONAL_STATUSES:
        raise ValueError(f"Invalid operational_status '{op_status}'.")

    priority_level = int(data.get("priority_level") or 1)
    if priority_level not in (1, 2):
        raise ValueError("priority_level must be 1 (Primary) or 2 (Secondary / Overflow).")

    if "supported_hazards" in data and data.get("supported_hazards") is not None:
        supported_hazards = normalize_hazard_list(data.get("supported_hazards"))
    else:
        supported_hazards = list(VALID_SCENARIOS)

    if op_status in ("open", "standby") and len(supported_hazards) == 0:
        raise ValueError("Select at least one supported hazard for an open or standby evacuation center.")

    verification_status = str(data.get("verification_status") or "manually_added_verified").strip().lower()
    if verification_status not in VERIFICATION_STATUSES:
        raise ValueError("Invalid verification_status.")

    source_type = str(data.get("source_type") or "manual_pin_drop").strip().lower()
    if source_type not in SOURCE_TYPES:
        raise ValueError("Invalid source_type.")

    capacity_pax = _parse_non_negative_int(data.get("capacity_pax"), "capacity_pax")
    capacity_families = _parse_non_negative_int(data.get("capacity_families"), "capacity_families")

    is_evac = data.get("is_evacuation_center")
    is_evacuation_center = 0 if is_evac in (False, 0, "0", "false") else 1

    snap_override = data.get("nearest_road_node_id")
    snap_override_id = int(snap_override) if snap_override not in ("", None) else None

    return {
        "name": name,
        "address_text": str(data.get("address_text") or "").strip(),
        "latitude": lat,
        "longitude": lng,
        "x": float(data["x"]) if data.get("x") not in ("", None) else None,
        "y": float(data["y"]) if data.get("y") not in ("", None) else None,
        "facility_type": facility_type,
        "capacity_pax": capacity_pax,
        "capacity_families": capacity_families,
        "operational_status": op_status,
        "supported_hazards": supported_hazards,
        "priority_level": priority_level,
        "has_restrooms": 1 if data.get("has_restrooms") else 0,
        "has_water": 1 if data.get("has_water") else 0,
        "has_generator": 1 if data.get("has_generator") else 0,
        "has_medical_area": 1 if data.get("has_medical_area") else 0,
        "wheelchair_accessible": 1 if data.get("wheelchair_accessible") else 0,
        "is_evacuation_center": is_evacuation_center,
        "verification_status": verification_status,
        "source_type": source_type,
        "snap_override_id": snap_override_id,
    }


def _sync_connector_road_and_accessibility(
    conn,
    center_id: int,
    nearest_node_id: int,
    distance_m: float,
    existing_connector_road_id,
    supported_hazards: list,
    operational_status: str,
    verification_status: str,
    admin_id,
) -> int:
    """Ensures a road segment connects center_id <-> nearest_node_id and seeds scenario accessibility."""
    edge_dist = max(1.0, round(float(distance_m), 1))
    lo = min(int(center_id), int(nearest_node_id))
    hi = max(int(center_id), int(nearest_node_id))

    existing_pair = conn.execute(
        "SELECT road_id FROM roads WHERE MIN(location_a, location_b) = ? AND MAX(location_a, location_b) = ?",
        (lo, hi),
    ).fetchone()

    road_id = None
    if existing_pair:
        road_id = int(existing_pair["road_id"])
        conn.execute("UPDATE roads SET distance_m = ? WHERE road_id = ?", (edge_dist, road_id))
        if existing_connector_road_id and int(existing_connector_road_id) != road_id:
            old_id = int(existing_connector_road_id)
            conn.execute("DELETE FROM road_accessibility WHERE road_id = ?", (old_id,))
            conn.execute("DELETE FROM hazard_reports WHERE road_id = ?", (old_id,))
            conn.execute("DELETE FROM roads WHERE road_id = ?", (old_id,))
    elif existing_connector_road_id:
        old_row = conn.execute(
            "SELECT road_id FROM roads WHERE road_id = ?", (int(existing_connector_road_id),)
        ).fetchone()
        if old_row:
            road_id = int(existing_connector_road_id)
            conn.execute(
                "UPDATE roads SET location_a = ?, location_b = ?, distance_m = ? WHERE road_id = ?",
                (int(nearest_node_id), int(center_id), edge_dist, road_id),
            )

    if road_id is None:
        cur = conn.execute(
            "INSERT INTO roads (location_a, location_b, distance_m) VALUES (?, ?, ?)",
            (int(nearest_node_id), int(center_id), edge_dist),
        )
        road_id = int(cur.lastrowid)

    verified_today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    for sc in VALID_SCENARIOS:
        if verification_status != "manually_added_verified":
            st = "unknown"
        elif operational_status == "closed" or sc not in supported_hazards:
            st = "blocked"
        else:
            st = "passable"

        conn.execute(
            """
            INSERT INTO road_accessibility (road_id, disaster_type, status, verified_on, updated_by)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(road_id, disaster_type)
            DO UPDATE SET
                status = excluded.status,
                verified_on = excluded.verified_on,
                updated_by = excluded.updated_by,
                updated_at = CURRENT_TIMESTAMP
            """,
            (road_id, sc, st, verified_today, admin_id),
        )

    return road_id


def _delete_location_cascade(conn, location_id: int) -> dict:
    """Safely removes a location/evacuation center and any incident road segments inside an open transaction."""
    all_locs = fetch_locations_with_centers(conn)
    target = next((l for l in all_locs if int(l["location_id"]) == int(location_id)), None)
    if not target:
        return None

    incident_roads = [
        dict(r)
        for r in conn.execute(
            "SELECT * FROM roads WHERE location_a = ? OR location_b = ?",
            (int(location_id), int(location_id)),
        ).fetchall()
    ]
    road_ids = [int(r["road_id"]) for r in incident_roads]

    if road_ids:
        placeholders = ",".join("?" for _ in road_ids)
        conn.execute(
            f"UPDATE evacuation_centers SET connector_road_id = NULL WHERE connector_road_id IN ({placeholders})",
            road_ids,
        )
        conn.execute(f"DELETE FROM road_accessibility WHERE road_id IN ({placeholders})", road_ids)
        conn.execute(f"DELETE FROM hazard_reports WHERE road_id IN ({placeholders})", road_ids)
        conn.execute(f"DELETE FROM roads WHERE road_id IN ({placeholders})", road_ids)

    conn.execute(
        "UPDATE evacuation_centers SET nearest_road_node_id = NULL WHERE nearest_road_node_id = ?",
        (int(location_id),),
    )
    conn.execute("DELETE FROM evacuation_centers WHERE location_id = ?", (int(location_id),))
    conn.execute("DELETE FROM locations WHERE location_id = ?", (int(location_id),))

    return {"deleted_location": target, "deleted_roads": incident_roads}


@admin_bp.route("/admin/login", methods=["GET", "POST"])
def admin_login():
    if request.method == "GET":
        return render_template("login.html")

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
    return jsonify({"message": "Login successful.", "username": admin["username"], "admin_id": admin["admin_id"]})


@admin_bp.route("/admin/logout", methods=["POST"])
@admin_required
def admin_logout():
    session.clear()
    return jsonify({"message": "Logged out."})


@admin_bp.route("/admin", methods=["GET"])
@admin_required
def admin_dashboard():
    return render_template("admin.html")


@admin_bp.route("/admin/locations", methods=["GET"])
@admin_required
def admin_manage_locations():
    return render_template("manage_locations.html")


@admin_bp.route("/admin/reports", methods=["GET"])
@admin_required
def admin_reports_queue():
    return render_template("admin_reports.html")


@admin_bp.route("/admin/announcements", methods=["GET"])
@admin_required
def admin_announcements_manager():
    return render_template("admin_announcements.html")


@admin_bp.route("/api/admin/roads", methods=["GET", "POST"])
def admin_roads():
    if request.method == "GET":
        with get_connection() as conn:
            rows = conn.execute("SELECT * FROM roads ORDER BY road_id ASC").fetchall()
        return jsonify({"roads": [dict(row) for row in rows]})

    if "admin_id" not in session:
        return jsonify({"error": "Unauthorized. Admin login required."}), 401

    data = request.get_json(silent=True) or {}
    loc_a = data.get("location_a")
    loc_b = data.get("location_b")
    distance_m = data.get("distance_m")

    try:
        a_int = int(loc_a)
        b_int = int(loc_b)
        dist_f = float(distance_m)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid road data."}), 400

    if a_int <= 0 or b_int <= 0 or dist_f <= 0 or a_int == b_int:
        return jsonify({"error": "Invalid road data."}), 400

    with get_connection() as conn:
        lo, hi = min(a_int, b_int), max(a_int, b_int)
        dup = conn.execute(
            "SELECT road_id FROM roads WHERE MIN(location_a, location_b) = ? AND MAX(location_a, location_b) = ?",
            (lo, hi),
        ).fetchone()
        if dup:
            return jsonify({"error": "A road connecting these two locations already exists."}), 409
        cur = conn.execute(
            "INSERT INTO roads (location_a, location_b, distance_m) VALUES (?, ?, ?)",
            (a_int, b_int, round(dist_f, 1)),
        )
        conn.commit()
    return jsonify({"message": "Road added.", "road_id": cur.lastrowid, "distance_m": round(dist_f, 1)}), 201


@admin_bp.route("/api/admin/accessibility", methods=["POST"])
@admin_required
def update_accessibility():
    raw_data = request.get_json(silent=True)
    if raw_data is None:
        data = {}
    elif isinstance(raw_data, dict):
        data = raw_data
    else:
        return jsonify({"error": "Invalid accessibility payload."}), 400

    raw_road_id = data.get("road_id")
    disaster_type = data.get("disaster_type")
    status = data.get("status")

    if isinstance(raw_road_id, (bool, float)) or raw_road_id is None:
        return jsonify({"error": "Invalid accessibility payload."}), 400

    try:
        road_id = int(raw_road_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid accessibility payload."}), 400

    admin_id, _ = _current_actor_label()
    verified_today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    try:
        set_road_status(
            road_id=road_id,
            scenario=disaster_type,
            status=status,
            verified_on=verified_today,
            updated_by=admin_id,
        )
    except ValueError:
        return jsonify({"error": "Invalid accessibility payload."}), 400

    return jsonify({"message": "Road accessibility updated."})

@admin_bp.route("/api/admin/evacuation-centers", methods=["GET", "POST"])
@admin_required
def manage_evacuation_centers():
    if request.method == "GET":
        with get_connection() as conn:
            locations = fetch_locations_with_centers(conn)
        centers = [l for l in locations if l.get("type") == "center"]
        return jsonify({"evacuation_centers": centers})

    data = request.get_json(silent=True) or {}
    if data.get("location_id"):
        return _update_evacuation_center_impl(int(data["location_id"]), data)

    try:
        parsed = _validate_center_payload(data, require_coords=True)
    except (ValueError, TypeError) as exc:
        return jsonify({"error": str(exc)}), 400

    admin_id, actor_label = _current_actor_label()
    now_iso = _now_iso()

    with get_connection() as conn:
        existing_locs = fetch_locations_with_centers(conn)
        existing_roads = [dict(r) for r in conn.execute("SELECT * FROM roads").fetchall()]

        lat = parsed["latitude"]
        lng = parsed["longitude"]
        proj_x, proj_y = (
            (parsed["x"], parsed["y"])
            if parsed["x"] is not None and parsed["y"] is not None
            else project_latlng_to_schematic(lat, lng, existing_locs)
        )

        # Compute nearest road node & distance automatically
        nearest = None
        if parsed["snap_override_id"] is not None:
            target_node = next(
                (l for l in existing_locs if int(l["location_id"]) == parsed["snap_override_id"]),
                None,
            )
            if not target_node:
                return jsonify({"error": "Selected road node does not exist."}), 400
            dist_m = (
                round(haversine_distance_m(lat, lng, float(target_node["latitude"]), float(target_node["longitude"])), 1)
                if target_node.get("latitude") is not None and target_node.get("longitude") is not None
                else 100.0
            )
            nearest = {
                "nearest_road_node_id": int(target_node["location_id"]),
                "distance_to_road_m": dist_m,
            }
        else:
            nearest = find_nearest_road_node(lat, lng, existing_locs, existing_roads)

        source_note = (
            f"{parsed['address_text']} — Added via Admin Pin-Drop"
            if parsed["address_text"]
            else "Added via Admin Pin-Drop"
        )
        cur = conn.execute(
            """
            INSERT INTO locations (name, type, x, y, latitude, longitude, is_sample, source_note)
            VALUES (?, 'center', ?, ?, ?, ?, 0, ?)
            """,
            (parsed["name"], proj_x, proj_y, lat, lng, source_note),
        )
        new_loc_id = int(cur.lastrowid)

        nearest_id = nearest["nearest_road_node_id"] if nearest else None
        dist_to_road = nearest["distance_to_road_m"] if nearest else None
        connector_road_id = None

        if nearest_id is not None and dist_to_road is not None:
            connector_road_id = _sync_connector_road_and_accessibility(
                conn=conn,
                center_id=new_loc_id,
                nearest_node_id=nearest_id,
                distance_m=dist_to_road,
                existing_connector_road_id=None,
                supported_hazards=parsed["supported_hazards"],
                operational_status=parsed["operational_status"],
                verification_status=parsed["verification_status"],
                admin_id=admin_id,
            )

        verified_by_id = admin_id if parsed["verification_status"] == "manually_added_verified" else None
        verified_by = actor_label if parsed["verification_status"] == "manually_added_verified" else None

        conn.execute(
            """
            INSERT INTO evacuation_centers (
                location_id, address_text, facility_type, capacity_pax, capacity_families,
                operational_status, supported_hazards, priority_level,
                has_restrooms, has_water, has_generator, has_medical_area, wheelchair_accessible,
                is_evacuation_center, verification_status, source_type,
                nearest_road_node_id, distance_to_road_m, connector_road_id,
                created_by_id, created_by, verified_by_id, verified_by,
                created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                new_loc_id,
                parsed["address_text"],
                parsed["facility_type"],
                parsed["capacity_pax"],
                parsed["capacity_families"],
                parsed["operational_status"],
                json.dumps(parsed["supported_hazards"]),
                parsed["priority_level"],
                parsed["has_restrooms"],
                parsed["has_water"],
                parsed["has_generator"],
                parsed["has_medical_area"],
                parsed["wheelchair_accessible"],
                parsed["is_evacuation_center"],
                parsed["verification_status"],
                parsed["source_type"],
                nearest_id,
                dist_to_road,
                connector_road_id,
                admin_id,
                actor_label,
                verified_by_id,
                verified_by,
                now_iso,
                now_iso,
            ),
        )
        conn.commit()
        updated_locs = fetch_locations_with_centers(conn)
        created_center = next((l for l in updated_locs if int(l["location_id"]) == new_loc_id), None)

    return (
        jsonify(
            {
                "message": "Evacuation center added and connected to road graph.",
                "evacuation_center": created_center,
                "connector_road_id": connector_road_id,
            }
        ),
        201,
    )


def _update_evacuation_center_impl(location_id: int, data: dict):
    with get_connection() as conn:
        existing_locs = fetch_locations_with_centers(conn)
        existing = next((l for l in existing_locs if int(l["location_id"]) == int(location_id)), None)
        if not existing or existing.get("type") != "center":
            return jsonify({"error": "Evacuation center not found."}), 404

        merged_input = {
            "name": data.get("name", existing.get("name")),
            "address_text": data.get("address_text", existing.get("address_text")),
            "latitude": data.get("latitude", existing.get("latitude")),
            "longitude": data.get("longitude", existing.get("longitude")),
            "pin_location": data.get("pin_location"),
            "facility_type": data.get("facility_type", existing.get("facility_type")),
            "capacity_pax": data.get("capacity_pax", existing.get("capacity_pax")),
            "capacity_families": data.get("capacity_families", existing.get("capacity_families")),
            "operational_status": data.get("operational_status", existing.get("operational_status")),
            "supported_hazards": data.get("supported_hazards", existing.get("supported_hazards")),
            "priority_level": data.get("priority_level", existing.get("priority_level")),
            "has_restrooms": data.get("has_restrooms", existing.get("has_restrooms")),
            "has_water": data.get("has_water", existing.get("has_water")),
            "has_generator": data.get("has_generator", existing.get("has_generator")),
            "has_medical_area": data.get("has_medical_area", existing.get("has_medical_area")),
            "wheelchair_accessible": data.get("wheelchair_accessible", existing.get("wheelchair_accessible")),
            "is_evacuation_center": data.get("is_evacuation_center", existing.get("is_evacuation_center", True)),
            "verification_status": data.get("verification_status", existing.get("verification_status")),
            "source_type": data.get("source_type", existing.get("source_type") or "manual_pin_drop"),
            "nearest_road_node_id": data.get("nearest_road_node_id"),
            "x": data.get("x"),
            "y": data.get("y"),
        }

        try:
            parsed = _validate_center_payload(merged_input, require_coords=False)
        except (ValueError, TypeError) as exc:
            return jsonify({"error": str(exc)}), 400

        lat = parsed["latitude"]
        lng = parsed["longitude"]
        coords_changed = (
            lat is not None
            and lng is not None
            and (
                existing.get("latitude") is None
                or existing.get("longitude") is None
                or abs(float(existing["latitude"]) - lat) > 1e-6
                or abs(float(existing["longitude"]) - lng) > 1e-6
            )
        )

        if parsed["x"] is not None and parsed["y"] is not None:
            proj_x, proj_y = parsed["x"], parsed["y"]
        elif coords_changed and lat is not None and lng is not None:
            other_locs = [l for l in existing_locs if int(l["location_id"]) != int(location_id)]
            proj_x, proj_y = project_latlng_to_schematic(lat, lng, other_locs)
        else:
            proj_x = existing.get("x") or 410.0
            proj_y = existing.get("y") or 260.0

        conn.execute(
            """
            UPDATE locations
            SET name = ?, x = ?, y = ?, latitude = ?, longitude = ?
            WHERE location_id = ?
            """,
            (parsed["name"], proj_x, proj_y, lat, lng, int(location_id)),
        )

        existing_roads = [dict(r) for r in conn.execute("SELECT * FROM roads").fetchall()]
        nearest_id = existing.get("nearest_road_node_id")
        dist_to_road = existing.get("distance_to_road_m")
        connector_road_id = existing.get("connector_road_id")

        if lat is not None and lng is not None:
            if parsed["snap_override_id"] is not None:
                target_node = next(
                    (
                        l
                        for l in existing_locs
                        if int(l["location_id"]) == parsed["snap_override_id"]
                        and int(l["location_id"]) != int(location_id)
                    ),
                    None,
                )
                if not target_node:
                    return jsonify({"error": "Invalid nearest_road_node_id."}), 400
                nearest_id = int(target_node["location_id"])
                dist_to_road = round(
                    haversine_distance_m(lat, lng, float(target_node["latitude"]), float(target_node["longitude"])), 1
                )
            elif coords_changed or nearest_id is None:
                snap = find_nearest_road_node(lat, lng, existing_locs, existing_roads, exclude_location_id=location_id)
                if snap:
                    nearest_id = snap["nearest_road_node_id"]
                    dist_to_road = snap["distance_to_road_m"]

        admin_id, actor_label = _current_actor_label()
        now_iso = _now_iso()

        # Update connector road & accessibility for manual_pin_drop centers (or whenever snap/coords changed)
        if nearest_id is not None and dist_to_road is not None and (
            parsed["source_type"] == "manual_pin_drop" or coords_changed or parsed["snap_override_id"] is not None
        ):
            connector_road_id = _sync_connector_road_and_accessibility(
                conn=conn,
                center_id=int(location_id),
                nearest_node_id=int(nearest_id),
                distance_m=float(dist_to_road),
                existing_connector_road_id=connector_road_id,
                supported_hazards=parsed["supported_hazards"],
                operational_status=parsed["operational_status"],
                verification_status=parsed["verification_status"],
                admin_id=admin_id,
            )

        verified_by_id = (
            admin_id
            if parsed["verification_status"] == "manually_added_verified"
            else existing.get("verified_by_id")
        )
        verified_by = (
            actor_label
            if parsed["verification_status"] == "manually_added_verified"
            else existing.get("verified_by")
        )
        created_by_id = existing.get("created_by_id") or admin_id
        created_by = existing.get("created_by") or actor_label
        created_at = existing.get("created_at") or now_iso

        conn.execute(
            """
            INSERT INTO evacuation_centers (
                location_id, address_text, facility_type, capacity_pax, capacity_families,
                operational_status, supported_hazards, priority_level,
                has_restrooms, has_water, has_generator, has_medical_area, wheelchair_accessible,
                is_evacuation_center, verification_status, source_type,
                nearest_road_node_id, distance_to_road_m, connector_road_id,
                created_by_id, created_by, verified_by_id, verified_by,
                created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(location_id) DO UPDATE SET
                address_text = excluded.address_text,
                facility_type = excluded.facility_type,
                capacity_pax = excluded.capacity_pax,
                capacity_families = excluded.capacity_families,
                operational_status = excluded.operational_status,
                supported_hazards = excluded.supported_hazards,
                priority_level = excluded.priority_level,
                has_restrooms = excluded.has_restrooms,
                has_water = excluded.has_water,
                has_generator = excluded.has_generator,
                has_medical_area = excluded.has_medical_area,
                wheelchair_accessible = excluded.wheelchair_accessible,
                is_evacuation_center = excluded.is_evacuation_center,
                verification_status = excluded.verification_status,
                source_type = excluded.source_type,
                nearest_road_node_id = excluded.nearest_road_node_id,
                distance_to_road_m = excluded.distance_to_road_m,
                connector_road_id = excluded.connector_road_id,
                verified_by_id = excluded.verified_by_id,
                verified_by = excluded.verified_by,
                updated_at = excluded.updated_at
            """,
            (
                int(location_id),
                parsed["address_text"],
                parsed["facility_type"],
                parsed["capacity_pax"],
                parsed["capacity_families"],
                parsed["operational_status"],
                json.dumps(parsed["supported_hazards"]),
                parsed["priority_level"],
                parsed["has_restrooms"],
                parsed["has_water"],
                parsed["has_generator"],
                parsed["has_medical_area"],
                parsed["wheelchair_accessible"],
                parsed["is_evacuation_center"],
                parsed["verification_status"],
                parsed["source_type"],
                nearest_id,
                dist_to_road,
                connector_road_id,
                created_by_id,
                created_by,
                verified_by_id,
                verified_by,
                created_at,
                now_iso,
            ),
        )
        conn.commit()
        updated_locs = fetch_locations_with_centers(conn)
        updated_center = next((l for l in updated_locs if int(l["location_id"]) == int(location_id)), None)

    return jsonify({"message": "Evacuation center updated.", "evacuation_center": updated_center})


@admin_bp.route("/api/admin/evacuation-centers/<int:location_id>", methods=["PUT", "DELETE"])
@admin_required
def update_or_delete_evacuation_center(location_id: int):
    if request.method == "PUT":
        data = request.get_json(silent=True) or {}
        return _update_evacuation_center_impl(location_id, data)

    with get_connection() as conn:
        deleted = _delete_location_cascade(conn, location_id)
        if not deleted:
            return jsonify({"error": "Evacuation center not found."}), 404
        conn.commit()
    return jsonify({"message": "Evacuation center removed.", **deleted})


@admin_bp.route("/api/admin/locations", methods=["POST"])
@admin_required
def add_location():
    data = request.get_json(silent=True) or {}
    loc_type = data.get("type")
    if loc_type == "center" and (data.get("pin_location") or data.get("facility_type") or data.get("latitude")):
        return manage_evacuation_centers()

    name = str(data.get("name") or "").strip()
    if not name or loc_type not in ("start", "intersection", "center"):
        return jsonify({"error": "Invalid location data."}), 400

    try:
        lat, lng = _extract_coordinates(data)
    except (ValueError, TypeError) as exc:
        return jsonify({"error": str(exc)}), 400

    x = float(data["x"]) if data.get("x") not in ("", None) else 410.0
    y = float(data["y"]) if data.get("y") not in ("", None) else 260.0

    with get_connection() as conn:
        if data.get("location_id"):
            lid = int(data["location_id"])
            conn.execute(
                "UPDATE locations SET name = ?, type = ?, x = ?, y = ?, latitude = ?, longitude = ? WHERE location_id = ?",
                (name, loc_type, x, y, lat, lng, lid),
            )
            conn.commit()
            return jsonify({"message": "Location updated.", "location_id": lid})

        cur = conn.execute(
            "INSERT INTO locations (name, type, x, y, latitude, longitude, source_note) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (name, loc_type, x, y, lat, lng, data.get("source_note") or "Added via Admin Location Manager"),
        )
        conn.commit()
    return jsonify({"message": "Location added.", "location_id": cur.lastrowid}), 201


@admin_bp.route("/api/admin/locations/<int:location_id>", methods=["DELETE"])
@admin_required
def delete_location(location_id: int):
    with get_connection() as conn:
        deleted = _delete_location_cascade(conn, location_id)
        if not deleted:
            return jsonify({"error": "Location not found."}), 404
        conn.commit()
    return jsonify({"message": "Location removed.", **deleted})
