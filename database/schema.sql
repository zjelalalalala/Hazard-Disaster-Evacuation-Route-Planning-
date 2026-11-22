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
