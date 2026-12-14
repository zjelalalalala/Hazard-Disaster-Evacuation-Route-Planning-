# Data Dictionary — Barangay Sta. Cruz Evacuation Route Planner

## `locations`
Stores all road-network vertices (`start`, `intersection`, and `center`).

| Column | Type | Description |
|---|---|---|
| `location_id` | `INTEGER PRIMARY KEY` | Unique vertex identifier (used for deterministic Dijkstra tie-breaking). |
| `name` | `TEXT NOT NULL` | Landmark, junction, or evacuation center name. |
| `type` | `TEXT NOT NULL` | `'start'`, `'intersection'`, or `'center'`. |
| `x`, `y` | `REAL` | Schematic SVG coordinates (auto-projected when a pin is dropped on the street map). |
| `latitude`, `longitude` | `REAL` | WGS84 street coordinates (`pin_location: [longitude, latitude]` in API payloads). |
| `is_sample` | `INTEGER NOT NULL` | `0` for verified Barangay Sta. Cruz records, `1` for sample demonstration data. |
| `source_note` | `TEXT` | Provenance note or map sheet reference. |

## `evacuation_centers`
1-to-1 operational, amenity, hazard, and road-graph metadata for `locations` where `type = 'center'`.

| Column | Type | Description |
|---|---|---|
| `location_id` | `INTEGER PRIMARY KEY` | Foreign key referencing `locations(location_id) ON DELETE CASCADE`. |
| `address_text` | `TEXT` | Optional Sitio, Purok, or street address description. |
| `facility_type` | `TEXT NOT NULL` | `'covered_court'`, `'school_building'`, `'multi_purpose_hall'`, `'barangay_facility'`, `'chapel_center'`, `'open_space'`, or `'other'`. |
| `capacity_pax` | `INTEGER` | Estimated safe holding capacity in individual evacuees (static estimate, never live headcount). |
| `capacity_families` | `INTEGER` | Optional estimated holding capacity in families. |
| `operational_status` | `TEXT NOT NULL` | `'open'`, `'standby'`, `'full'`, or `'closed'`. (`'full'` and `'closed'` are excluded from routing.) |
| `supported_hazards` | `TEXT NOT NULL` | JSON array of supported scenarios (`flooding`, `typhoon`, `earthquake`, `landslide`, `volcanic_eruption`). |
| `priority_level` | `INTEGER NOT NULL` | `1` (Primary) or `2` (Secondary / Overflow — recommended only when no Priority 1 `open` center is reachable). |
| `has_restrooms`, `has_water`, `has_generator`, `has_medical_area`, `wheelchair_accessible` | `INTEGER NOT NULL` | Boolean (`0`/`1`) quick toggles for shelter amenities and ground-floor accessibility. |
| `is_evacuation_center` | `INTEGER NOT NULL` | `1` (`true`) for active evacuation facilities. |
| `verification_status` | `TEXT NOT NULL` | `'manually_added_verified'` (live immediately when added by authenticated admin) or `'pending_review'`. |
| `source_type` | `TEXT NOT NULL` | `'manual_pin_drop'`, `'official_map'`, or `'osm_import'`. |
| `nearest_road_node_id` | `INTEGER` | Closest road-graph vertex ID computed automatically via Haversine distance when saving. |
| `distance_to_road_m` | `REAL` | Computed Haversine distance in meters to `nearest_road_node_id`. |
| `connector_road_id` | `INTEGER` | Auto-created `roads(road_id)` connecting the building into the barangay road graph. |
| `created_by_id`, `created_by` | `INTEGER`, `TEXT` | Admin user ID and display handle who created the center. |
| `verified_by_id`, `verified_by` | `INTEGER`, `TEXT` | Admin user ID and display handle who verified the center. |
| `created_at`, `updated_at` | `TEXT` | ISO-8601 accountability timestamps. |
