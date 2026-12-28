# Barangay Sta. Cruz Hazard and Disaster Evacuation Route Planning System

A web-based evacuation route planning system for Barangay Sta. Cruz, Antipolo City, Rizal. The application models the barangay road network as an undirected weighted graph (adjacency list) and uses a hand-written implementation of Dijkstra's Shortest Path Algorithm to recommend the nearest reachable evacuation center under five natural disaster scenarios.

## Group Members
- **Graph & Algorithm:** Richmond John Ang, Yieandzje Marxois U. Labasbas, Juan Miguel Soriano, Tristen Marie G. Pastorite
- **Backend & Database:** John Reimarc A. Sohitado, David Anthony P. Cruz, Jea Chelsy Estipona, Reichel Nina Santos
- **Frontend & UI:** Jaybee Alcantara, Justin Jappi Buma-at, Jezrel M. Labong

## Core Features
- **Per-Scenario Shortest Path Routing:** Supports five fixed disaster scenarios (`flooding`, `typhoon`, `earthquake`, `landslide`, and `volcanic_eruption`) with independent road accessibility states (`passable`, `blocked`, `unknown`).
- **Conservative Safety Filtering:** Dijkstra's algorithm traverses only roads explicitly marked `passable`. Roads marked `blocked`, `unknown`, or missing a status record are excluded from routing.
- **Deterministic Center Selection:** Recommends the nearest reachable open Priority 1 evacuation center (breaking equal-distance ties by lowest `location_id`), falls back to Priority 2 or standby shelters only when no Priority 1 center is reachable, lists ranked alternatives, and provides explicit explanations when no route exists.
- **Dual Map Visualization:** Renders the barangay network on both an interactive Schematic SVG graph and a Leaflet + OpenStreetMap street view without using live GPS tracking.
- **Hazard Reporting and Admin Review:** Residents can submit road hazard reports into SQLite. Authorized admins can review pending reports, and approving a report whose hazard type matches a disaster scenario automatically updates that road's status to `blocked` through the accessibility service.
- **Public Disaster Announcements:** Admins can publish scenario-tagged advisories stored in SQLite, which residents can view and filter by disaster scenario.
- **Authenticated Admin Workspace:** Session-protected routes (`/admin/login`, `/admin`, `/admin/locations`, `/admin/reports`, `/admin/announcements`) allow authorized personnel to update per-scenario road statuses, review hazard reports, publish announcements, and manage evacuation centers, landmarks, and road segments.

## Tech Stack
- **Backend:** Python 3, Flask, SQLite
- **Core DSA:** Custom adjacency list (`graph/graph.py`) and binary min-heap Dijkstra implementation (`graph/dijkstra.py`)
- **Frontend:** Jinja2 HTML templates, modular CSS, Vanilla ES Modules, Interactive SVG, Leaflet + OpenStreetMap

## Project Structure
- `app.py` - Flask application entry point and blueprint registration
- `database/` - SQLite schema (`schema.sql`), connection manager (`db.py`), Barangay Sta. Cruz seed dataset (`sample_data.py`), and database initializer (`init_db.py`)
- `graph/` - Graph data structure (`graph.py`), Dijkstra's algorithm (`dijkstra.py`), evacuation center loader (`evacuation_center_loader.py`), and OSM road/map data (`data/`)
- `services/` - Business logic layer (`route_service.py`, `accessibility_service.py`, `announcement_service.py`, `report_service.py`)
- `routes/` - Flask blueprints (`user_routes.py`, `admin_routes.py`, `announcement_routes.py`, `report_routes.py`)
- `templates/` & `static/` - Jinja2 templates, stylesheets, and client-side map/UI modules
- `tests/` - Automated `unittest` suite covering Dijkstra routing, road accessibility validation, and admin endpoints
- `docs/` - System documentation (`data_dictionary.md`, `system_architecture.md`, `testing_report.md`)

## Key API Endpoints
- **Public:** `GET /api/scenarios`, `GET /api/graph?scenario=<type>`, `POST /api/routes`, `GET /api/announcements`, `POST /api/reports`
- **Admin (Authenticated):** `POST /api/admin/accessibility`, `GET/POST /api/admin/evacuation-centers`, `PUT/DELETE /api/admin/evacuation-centers/<id>`, `POST /api/admin/locations`, `GET/POST /api/admin/roads`, `POST /api/admin/announcements`, `GET /api/admin/reports`, `POST /api/admin/reports/<id>/review`

## Local Setup and Execution

1. **Clone the repository and navigate into the project folder:**
   ```bash
   git clone [https://github.com/zjelalalalala/Hazard-Disaster-Evacuation-Route-Planning-.git](https://github.com/zjelalalalala/Hazard-Disaster-Evacuation-Route-Planning-.git)
   cd Hazard-Disaster-Evacuation-Route-Planning-
   ```

2. **Create and activate a virtual environment:**
   - Windows (PowerShell):
     ```powershell
     python -m venv .venv
     .\.venv\Scripts\Activate.ps1
     ```
   - macOS / Linux:
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables:**
   Copy `.env.example` to `.env` and set your own secret key and admin credentials:
   ```env
   SECRET_KEY=change-this-to-a-random-secret-key
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=change-this-password
   ```

5. **Initialize and seed the SQLite database:**
   ```bash
   python -m database.init_db
   ```
   This creates `database/evacuation.db`, seeds the default admin account, and loads the Barangay Sta. Cruz network (24 locations, 11 evacuation centers, 25 roads, and 5 disaster scenarios).

6. **Run the application:**
   ```bash
   python app.py
   ```
   Open `http://127.0.0.1:5000` in your browser. Access the admin dashboard at `http://127.0.0.1:5000/admin/login`.

## Running Automated Tests
```bash
python -m unittest discover -s tests
```

## Scope Notes and Limitations
- Residents manually select a predefined starting landmark; the system does not use GPS or live geolocation.
- Road accessibility statuses and evacuation center capacity figures represent administrative records and static estimates rather than live sensor feeds.
- Route outputs are decision-support tools and do not guarantee physical safety on the ground.

## Video Presentation
Here is the prerecorded final project presentation, including the actual software demonstration, and is available through the link below.

https://drive.google.com/file/d/1nBEmFwL0USsurMJMnHMw82GwPJFr8QnX/view?usp=drivesdk

## Final Documentation
The completed software implementation report (PDF)

- [NaviGate Final Implementation Report (PDF)](NaviGate_Final_Report%20%281%29.pdf)
