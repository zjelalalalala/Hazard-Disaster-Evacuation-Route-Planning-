# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Flask (Jinja2 HTML templates) + modular Vanilla CSS & ES Modules + Interactive Schematic SVG + Leaflet & OpenStreetMap (zero-build frontend matching `Project Blueprint.pdf` Part III.6; inferred from approved UI implementation plan).

## Users

- **Primary Users — Residents of Barangay Sta. Cruz, Antipolo City, Rizal:** Opening the route planner (primarily on mobile phones during heavy rain, power fluctuation, or active advisories) to manually choose their current starting Sitio/landmark and active disaster scenario (`flooding`, `typhoon`, `earthquake`, `landslide`, `volcanic_eruption`), identify the nearest reachable registered evacuation center and ranked alternatives, read official barangay disaster announcements, or submit a road hazard report.
- **Secondary Users — Authorized Barangay Admins / DRRMO Personnel:** Signing in to update per-scenario road accessibility (`passable`, `blocked`, `unknown`), review and approve/reject resident-submitted road hazard reports, publish official disaster announcements, and maintain registered barangay locations, intersections, evacuation centers, and road distances.

## Product Purpose

Help residents of Barangay Sta. Cruz quickly identify the shortest accessible route to the nearest reachable registered evacuation center during five supported natural disaster scenarios using a hand-written undirected weighted graph (adjacency list) and Dijkstra's Shortest Path Algorithm, while giving authorized personnel controlled, immediate tools to manage per-scenario road conditions and public advisories.

## Positioning

Unlike generic GPS navigation apps that assume live satellite positioning or silently route across unverified neighborhood streets during a calamity, this system models Barangay Sta. Cruz's specific road network per disaster scenario and strictly excludes both `blocked` and `unknown` (unverified) roads from Dijkstra pathfinding, pairing every primary evacuation recommendation with ranked reachable alternatives or an explicit no-route explanation.

## Operating Context

- Used before or during five natural disaster scenarios in Antipolo City's upland/sloped terrain: **Flooding**, **Typhoon**, **Earthquake**, **Landslide**, and **Volcanic Eruption**.
- Residents manually select a predefined starting vertex; there is **no GPS tracking**, **no live road monitoring**, **no evacuation-center capacity/open-closed tracking**, and **no guarantee of physical safety**.
- Resident hazard reports always land in a `pending` state and never alter public routing until reviewed and approved by an authenticated administrator.
- Each road maintains independent status records across the five disaster scenarios.

## Capabilities and Constraints

- **Five fixed scenarios:** `flooding`, `typhoon`, `earthquake`, `landslide`, `volcanic_eruption`.
- **Three road accessibility states:** `passable` (included in shortest-path calculation), `blocked` (excluded, retained in database), `unknown` (excluded; missing database rows default to `unknown` and are never assumed passable).
- **Tie-breaking rule:** Equal shortest-path distances to two evacuation centers resolve deterministically to the center with the lower `location_id`.
- **Dual map visualization:** Interactive Schematic SVG graph (`x`, `y` coordinates, roads double-encoded by color and stroke pattern, shortest path highlighted) and Leaflet + OpenStreetMap street view (`latitude`, `longitude` for display only, zero geolocation calls).
- **Security boundary:** Admin pages (`/admin*`) and all write endpoints (`/api/admin/*`) require server-side session authentication and CSRF protection.
- **Sample data labeling:** Any unverified or demonstration Barangay Sta. Cruz coordinates (`is_sample = 1`) must be transparently labeled as demonstration data.

## Brand Commitments

- **Visual Direction (Canon):** Clean, daylight-first neutral operational interface held to the craft bar of **Linear, Apple Maps, and Vercel**—quiet graphite-tinted neutral surfaces, crisp hairline structure, sentence-case typography (`400`/`500` weights), and surgical status/route color obeying the **60-30-10** proportion rule without AI-generated decoration.

## Evidence on Hand

- Approved specification in `Project Blueprint.pdf` (13 pages, target completion December 15, 2026).
- SQLite schema in `database/schema.sql` (`admin_users`, `locations`, `roads`, `road_accessibility`, `hazard_reports`, `announcements`) and Flask blueprints in `routes/user_routes.py` and `routes/admin_routes.py`.
- Absence to preserve: Verified ground-truth latitude/longitude for every Sitio and evacuation center in Barangay Sta. Cruz is pending the Research & Data group; sample demonstration data must carry `is_sample = 1` and must never fabricate official government endorsements, center capacities, or live sensor feeds.

## Product Principles

1. **Clarity Under Stress:** Surface the nearest reachable evacuation center, total distance in meters, step-by-step road sequence, and ranked alternatives without clutter or decorative delay.
2. **Conservative Safety Semantics:** Treat unknown road status as impassable in both routing and visual hierarchy, and state clearly why a route was chosen or why no center is reachable.
3. **Zero False Promises:** Never simulate GPS location, live traffic, center headcount capacity, or guaranteed route safety; always pair route output with verification timestamps and official barangay advisories.
4. **Fast Field Operability:** Ensure mobile touch ergonomics (44px targets, no input zoom, offline-resilient SVG schematic view) for residents and rapid, undo-safe per-scenario status controls for admins.

## Accessibility & Inclusion

- Double-encode all road and route states using both high-contrast color (≥4.5:1 text contrast) and distinct SVG/map geometry (solid, dashed + cross marker, dotted + question badge, dual-cased route stroke) for color-vision deficiency and outdoor glare.
- Full keyboard navigation, visible focus rings, `prefers-reduced-motion` and `prefers-reduced-transparency` support, and unobstructed pinch-to-zoom on mobile devices.
