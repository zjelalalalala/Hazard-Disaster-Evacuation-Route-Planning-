PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admin_users (
    admin_id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin'
);

CREATE TABLE IF NOT EXISTS locations (
    location_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('start', 'intersection', 'center')),
    x REAL,
    y REAL,
    latitude REAL,
    longitude REAL,
    is_sample INTEGER NOT NULL DEFAULT 0,
    source_note TEXT
);

CREATE TABLE IF NOT EXISTS roads (
    road_id INTEGER PRIMARY KEY AUTOINCREMENT,
    location_a INTEGER NOT NULL,
    location_b INTEGER NOT NULL,
    distance_m REAL NOT NULL CHECK (distance_m > 0),
    CHECK (location_a <> location_b),
    FOREIGN KEY (location_a) REFERENCES locations(location_id),
    FOREIGN KEY (location_b) REFERENCES locations(location_id)
);

-- Prevents duplicate unordered roads (e.g., A-B and B-A)
CREATE UNIQUE INDEX IF NOT EXISTS idx_roads_unordered_pair
ON roads (MIN(location_a, location_b), MAX(location_a, location_b));

CREATE TABLE IF NOT EXISTS evacuation_centers (
    location_id INTEGER PRIMARY KEY,
    address_text TEXT,
    facility_type TEXT NOT NULL DEFAULT 'covered_court' CHECK (
        facility_type IN (
            'covered_court',
            'school_building',
            'multi_purpose_hall',
            'barangay_facility',
            'chapel_center',
            'open_space',
            'other'
        )
    ),
    capacity_pax INTEGER CHECK (capacity_pax IS NULL OR capacity_pax >= 0),
    capacity_families INTEGER CHECK (capacity_families IS NULL OR capacity_families >= 0),
    operational_status TEXT NOT NULL DEFAULT 'open' CHECK (
        operational_status IN ('open', 'standby', 'full', 'closed')
    ),
    supported_hazards TEXT NOT NULL DEFAULT '["flooding","typhoon","earthquake","landslide","volcanic_eruption"]',
    priority_level INTEGER NOT NULL DEFAULT 1 CHECK (priority_level IN (1, 2)),
    has_restrooms INTEGER NOT NULL DEFAULT 0 CHECK (has_restrooms IN (0, 1)),
    has_water INTEGER NOT NULL DEFAULT 0 CHECK (has_water IN (0, 1)),
    has_generator INTEGER NOT NULL DEFAULT 0 CHECK (has_generator IN (0, 1)),
    has_medical_area INTEGER NOT NULL DEFAULT 0 CHECK (has_medical_area IN (0, 1)),
    wheelchair_accessible INTEGER NOT NULL DEFAULT 0 CHECK (wheelchair_accessible IN (0, 1)),
    is_evacuation_center INTEGER NOT NULL DEFAULT 1 CHECK (is_evacuation_center IN (0, 1)),
    verification_status TEXT NOT NULL DEFAULT 'manually_added_verified' CHECK (
        verification_status IN ('manually_added_verified', 'pending_review')
    ),
    source_type TEXT NOT NULL DEFAULT 'manual_pin_drop' CHECK (
        source_type IN ('manual_pin_drop', 'official_map', 'osm_import')
    ),
    nearest_road_node_id INTEGER,
    distance_to_road_m REAL CHECK (distance_to_road_m IS NULL OR distance_to_road_m >= 0),
    connector_road_id INTEGER,
    created_by_id INTEGER,
    created_by TEXT,
    verified_by_id INTEGER,
    verified_by TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (location_id) REFERENCES locations(location_id) ON DELETE CASCADE,
    FOREIGN KEY (nearest_road_node_id) REFERENCES locations(location_id) ON DELETE SET NULL,
    FOREIGN KEY (connector_road_id) REFERENCES roads(road_id) ON DELETE SET NULL,
    FOREIGN KEY (created_by_id) REFERENCES admin_users(admin_id) ON DELETE SET NULL,
    FOREIGN KEY (verified_by_id) REFERENCES admin_users(admin_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS road_accessibility (
    accessibility_id INTEGER PRIMARY KEY AUTOINCREMENT,
    road_id INTEGER NOT NULL,
    disaster_type TEXT NOT NULL CHECK (
        disaster_type IN ('flooding', 'typhoon', 'earthquake', 'landslide', 'volcanic_eruption')
    ),
    status TEXT NOT NULL CHECK (status IN ('passable', 'blocked', 'unknown')),
    verified_on TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_by INTEGER,
    UNIQUE (road_id, disaster_type),
    FOREIGN KEY (road_id) REFERENCES roads(road_id),
    FOREIGN KEY (updated_by) REFERENCES admin_users(admin_id)
);

CREATE TABLE IF NOT EXISTS hazard_reports (
    report_id INTEGER PRIMARY KEY AUTOINCREMENT,
    road_id INTEGER NOT NULL,
    hazard_type TEXT NOT NULL,
    description TEXT,
    observed_at TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    submitted_by TEXT,
    reviewed_by INTEGER,
    FOREIGN KEY (road_id) REFERENCES roads(road_id),
    FOREIGN KEY (reviewed_by) REFERENCES admin_users(admin_id)
);

CREATE TABLE IF NOT EXISTS announcements (
    announcement_id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    scenario TEXT NOT NULL CHECK (
        scenario IN ('flooding', 'typhoon', 'earthquake', 'landslide', 'volcanic_eruption')
    ),
    message TEXT NOT NULL,
    published_at TEXT DEFAULT CURRENT_TIMESTAMP,
    status TEXT NOT NULL DEFAULT 'published'
);
