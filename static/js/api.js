/* ==========================================================================
   Flask Backend API Client + Seamless Fallback & Haversine Snap Helpers
   - Calls live Flask endpoints (/api/scenarios, /api/locations, /api/graph,
     /api/routes, /admin/login, /api/admin/evacuation-centers, /api/admin/*).
   - Merges frontend-only street geometry (DEMO_ROADS.path_coords) for visual
     road alignment on Leaflet while syncing live SQLite locations, centers,
     roads, and priority routing (no CSRF; backend stays polyline-free).
   ========================================================================== */

import { DEMO_ROADS, getDatasetByMode, runClientDijkstra } from "./fixtures.js";

const STORAGE_KEY = "brgy_stacruz_evac_store_v5";
const ALL_SCENARIOS = ["flooding", "typhoon", "earthquake", "landslide", "volcanic_eruption"];

export function haversineMeters(lat1, lon1, lat2, lon2) {
  const rEarth = 6371000;
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const p1 = toRad(lat1);
  const p2 = toRad(lat2);
  const dp = toRad(Number(lat2) - Number(lat1));
  const dl = toRad(Number(lon2) - Number(lon1));
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * rEarth * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

export function projectLatLngToSchematic(latitude, longitude, referenceLocations = []) {
  const refs = referenceLocations.filter(
    (r) => r.latitude != null && r.longitude != null && r.x != null && r.y != null
  );
  if (refs.length < 2) return { x: 410, y: 260 };

  const lat = Number(latitude);
  const lng = Number(longitude);
  const minLat = Math.min(...refs.map((r) => Number(r.latitude)));
  const maxLat = Math.max(...refs.map((r) => Number(r.latitude)));
  const minLng = Math.min(...refs.map((r) => Number(r.longitude)));
  const maxLng = Math.max(...refs.map((r) => Number(r.longitude)));
  const minX = Math.min(...refs.map((r) => Number(r.x)));
  const maxX = Math.max(...refs.map((r) => Number(r.x)));
  const minY = Math.min(...refs.map((r) => Number(r.y)));
  const maxY = Math.max(...refs.map((r) => Number(r.y)));

  const latSpan = Math.max(1e-6, maxLat - minLat);
  const lngSpan = Math.max(1e-6, maxLng - minLng);

  const linX = minX + ((lng - minLng) / lngSpan) * (maxX - minX);
  const linY = maxY - ((lat - minLat) / latSpan) * (maxY - minY);

  let totalW = 0;
  let offX = 0;
  let offY = 0;
  for (const r of refs) {
    const dM = haversineMeters(lat, lng, r.latitude, r.longitude);
    if (dM < 8) {
      return { x: Math.round(Number(r.x) + 28), y: Math.round(Number(r.y) + 22) };
    }
    const rLinX = minX + ((Number(r.longitude) - minLng) / lngSpan) * (maxX - minX);
    const rLinY = maxY - ((Number(r.latitude) - minLat) / latSpan) * (maxY - minY);
    const w = 1 / (dM + 120) ** 2;
    totalW += w;
    offX += w * (Number(r.x) - rLinX);
    offY += w * (Number(r.y) - rLinY);
  }

  const px = Math.max(40, Math.min(1280, linX + (totalW > 0 ? offX / totalW : 0)));
  const py = Math.max(40, Math.min(720, linY + (totalW > 0 ? offY / totalW : 0)));
  return { x: Math.round(px), y: Math.round(py) };
}

export function projectSchematicToLatLng(x, y, referenceLocations = []) {
  const refs = referenceLocations.filter(
    (r) => r.latitude != null && r.longitude != null && r.x != null && r.y != null
  );
  if (refs.length < 2) return { latitude: 14.619, longitude: 121.164 };

  const minLat = Math.min(...refs.map((r) => Number(r.latitude)));
  const maxLat = Math.max(...refs.map((r) => Number(r.latitude)));
  const minLng = Math.min(...refs.map((r) => Number(r.longitude)));
  const maxLng = Math.max(...refs.map((r) => Number(r.longitude)));
  const minX = Math.min(...refs.map((r) => Number(r.x)));
  const maxX = Math.max(...refs.map((r) => Number(r.x)));
  const minY = Math.min(...refs.map((r) => Number(r.y)));
  const maxY = Math.max(...refs.map((r) => Number(r.y)));

  const rx = Math.max(0, Math.min(1, (Number(x) - minX) / Math.max(1, maxX - minX)));
  const ry = Math.max(0, Math.min(1, (maxY - Number(y)) / Math.max(1, maxY - minY)));
  return {
    latitude: Number((minLat + ry * (maxLat - minLat)).toFixed(6)),
    longitude: Number((minLng + rx * (maxLng - minLng)).toFixed(6))
  };
}

export function computeNearestRoadSnap(latitude, longitude, locations = [], roads = [], excludeId = null) {
  const connectedIds = new Set();
  for (const r of roads) {
    connectedIds.add(Number(r.location_a));
    connectedIds.add(Number(r.location_b));
  }
  const primary = [];
  const secondary = [];
  for (const loc of locations) {
    const lid = Number(loc.location_id);
    if (excludeId != null && lid === Number(excludeId)) continue;
    if (loc.latitude == null || loc.longitude == null) continue;
    const dist = Math.round(haversineMeters(latitude, longitude, loc.latitude, loc.longitude) * 10) / 10;
    const item = {
      nearest_road_node_id: lid,
      nearest_road_node_name: loc.name,
      latitude: Number(loc.latitude),
      longitude: Number(loc.longitude),
      distance_m: dist
    };
    if (loc.type === "intersection" || loc.type === "start" || connectedIds.has(lid)) {
      primary.push(item);
    } else {
      secondary.push(item);
    }
  }
  const pool = primary.length > 0 ? primary : secondary;
  if (pool.length === 0) return null;
  pool.sort((a, b) => a.distance_m - b.distance_m || a.nearest_road_node_id - b.nearest_road_node_id);
  return pool[0];
}

export function getActiveDataMode() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get("data");
  if (["demo", "sample", "worst", "empty", "one", "huge"].includes(mode)) {
    return mode;
  }
  return "demo";
}

function loadLocalStore() {
  const mode = getActiveDataMode();
  if (mode !== "demo") {
    return getDatasetByMode(mode);
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.locations) && Array.isArray(parsed.roads)) {
        return parsed;
      }
    }
  } catch (_) {}
  const fresh = getDatasetByMode("demo");
  saveLocalStore(fresh);
  return fresh;
}

function saveLocalStore(data) {
  if (getActiveDataMode() !== "demo") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (_) {}
}

async function requestJson(url, options = {}) {
  const headers = {
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {})
  };
  const resp = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers
  });
  const json = await resp.json().catch(() => null);
  return { ok: resp.ok, status: resp.status, data: json };
}

export const api = {
  async getScenarios() {
    if (getActiveDataMode() === "sample") return ALL_SCENARIOS;
    try {
      const { ok, data } = await requestJson("/api/scenarios");
      if (ok && Array.isArray(data?.scenarios)) {
        return data.scenarios;
      }
    } catch (_) {}
    return ALL_SCENARIOS;
  },

  async getGraph(scenario = "flooding") {
    const mode = getActiveDataMode();
    if (mode !== "demo") {
      return buildLocalGraphResponse(loadLocalStore(), scenario, true);
    }

    try {
      const graphRes = await requestJson(`/api/graph?scenario=${encodeURIComponent(scenario)}`);
      if (graphRes.ok && Array.isArray(graphRes.data?.locations) && graphRes.data.locations.length > 0) {
        const local = loadLocalStore();
        const mergedLocations = mergeLocationsWithDisplayCoords(graphRes.data.locations, local.locations);
        const mergedRoads = mergeRoadsWithStreetGeometry(graphRes.data.roads, DEMO_ROADS);
        return {
          ...graphRes.data,
          locations: mergedLocations,
          roads: mergedRoads,
          usingFallbackData: false
        };
      }

      const [locRes, roadRes] = await Promise.all([
        requestJson("/api/locations"),
        requestJson("/api/admin/roads").catch(() => ({ ok: false, data: null }))
      ]);

      const local = loadLocalStore();
      if (locRes.ok && Array.isArray(locRes.data?.locations) && locRes.data.locations.length > 0) {
        local.locations = mergeLocationsWithDisplayCoords(locRes.data.locations, local.locations);
      }
      if (roadRes.ok && Array.isArray(roadRes.data?.roads) && roadRes.data.roads.length > 0) {
        local.roads = mergeRoadsWithStreetGeometry(roadRes.data.roads, DEMO_ROADS);
      }
      return buildLocalGraphResponse(local, scenario, true);
    } catch (_) {
      return buildLocalGraphResponse(loadLocalStore(), scenario, true);
    }
  },

  async calculateRoute(startLocationId, scenario) {
    const mode = getActiveDataMode();
    if (mode === "demo") {
      try {
        const { ok, data } = await requestJson("/api/routes", {
          method: "POST",
          body: JSON.stringify({ start_location_id: Number(startLocationId), scenario })
        });
        if (ok && data && data.status && data.status !== "stub") {
          return normalizeBackendRoute(data);
        }
      } catch (_) {}
    }

    const graph = await this.getGraph(scenario);
    const statusByRoadId = {};
    for (const r of graph.roads) {
      statusByRoadId[r.road_id] = r.status || "unknown";
    }
    return runClientDijkstra({
      startId: Number(startLocationId),
      scenario,
      locations: graph.locations,
      roads: graph.roads,
      statusByRoadId
    });
  },

  async loginAdmin(username, password) {
    const { ok, status, data } = await requestJson("/admin/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
    if (!ok) {
      throw new Error(data?.error || (status === 401 ? "Invalid username or password." : "Unable to sign in."));
    }
    return data;
  },

  async logoutAdmin() {
    await requestJson("/admin/logout", { method: "POST" }).catch(() => null);
  },

  async updateRoadAccessibility(roadId, disasterType, status) {
    const local = loadLocalStore();
    if (!local.accessibility[disasterType]) {
      local.accessibility[disasterType] = {};
    }
    local.accessibility[disasterType][roadId] = status;
    saveLocalStore(local);

    try {
      const res = await requestJson("/api/admin/accessibility", {
        method: "POST",
        body: JSON.stringify({
          road_id: Number(roadId),
          disaster_type: disasterType,
          status
        })
      });
      if (!res.ok) {
        if (res.status === 401) {
          throw new Error("Admin session expired. Sign in again to save to database.");
        }
        throw new Error(res.data?.error || "Unable to update road accessibility.");
      }
      return res.data || { ok: true };
    } catch (err) {
      if (err instanceof Error && !err.message.includes("Failed to fetch")) {
        throw err;
      }
    }
    return { ok: true };
  },

  async resetScenarioAccessibility(disasterType) {
    let roads = [];
    let backendReachable = false;
    try {
      const graphRes = await requestJson(`/api/graph?scenario=${encodeURIComponent(disasterType)}`);
      if (graphRes.ok && Array.isArray(graphRes.data?.roads)) {
        roads = graphRes.data.roads;
        backendReachable = true;
      }
    } catch (_) {}

    const local = loadLocalStore();
    if (!backendReachable) {
      roads = local.roads || [];
    }

    if (backendReachable) {
      // Update sequentially so SQLite does not hit database-locked errors on parallel writes.
      for (const r of roads) {
        const res = await requestJson("/api/admin/accessibility", {
          method: "POST",
          body: JSON.stringify({
            road_id: Number(r.road_id),
            disaster_type: disasterType,
            status: "unknown"
          })
        });
        if (!res.ok) {
          if (res.status === 401) {
            throw new Error("Admin session expired. Sign in again to reset roads.");
          }
          throw new Error(res.data?.error || `Unable to reset road #${r.road_id}.`);
        }
      }
    }

    local.accessibility[disasterType] = {};
    for (const r of roads) {
      local.accessibility[disasterType][r.road_id] = "unknown";
    }
    saveLocalStore(local);
    return { ok: true };
  },

  async saveEvacuationCenter(payload) {
    const isEdit = Boolean(payload.location_id);
    const endpoint = isEdit
      ? `/api/admin/evacuation-centers/${encodeURIComponent(payload.location_id)}`
      : "/api/admin/evacuation-centers";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await requestJson(endpoint, {
        method,
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        if (res.status === 401) {
          throw new Error("Admin session expired. Sign in again.");
        }
        throw new Error(res.data?.error || "Unable to save evacuation center.");
      }
      if (res.data?.evacuation_center) {
        syncCenterIntoLocalStore(res.data.evacuation_center);
        return res.data.evacuation_center;
      }
    } catch (err) {
      if (err.message && !err.message.includes("Failed to fetch")) {
        throw err;
      }
    }

    // Offline / non-demo fallback store mutation
    const local = loadLocalStore();
    const lat = Number(payload.latitude);
    const lng = Number(payload.longitude);
    const proj = projectLatLngToSchematic(lat, lng, local.locations);
    const snap = computeNearestRoadSnap(lat, lng, local.locations, local.roads, payload.location_id);
    const nowIso = new Date().toISOString();

    const locId = isEdit
      ? Number(payload.location_id)
      : Math.max(24, ...local.locations.map((l) => Number(l.location_id))) + 1;

    const record = {
      location_id: locId,
      name: payload.name,
      type: "center",
      x: proj.x,
      y: proj.y,
      latitude: lat,
      longitude: lng,
      pin_location: [lng, lat],
      address_text: payload.address_text || "",
      facility_type: payload.facility_type || "covered_court",
      capacity_pax: payload.capacity_pax ?? null,
      capacity_families: payload.capacity_families ?? null,
      operational_status: payload.operational_status || "open",
      supported_hazards: payload.supported_hazards || ALL_SCENARIOS,
      priority_level: Number(payload.priority_level) || 1,
      has_restrooms: Boolean(payload.has_restrooms),
      has_water: Boolean(payload.has_water),
      has_generator: Boolean(payload.has_generator),
      has_medical_area: Boolean(payload.has_medical_area),
      wheelchair_accessible: Boolean(payload.wheelchair_accessible),
      is_evacuation_center: true,
      verification_status: payload.verification_status || "manually_added_verified",
      source_type: payload.source_type || "manual_pin_drop",
      nearest_road_node_id: snap?.nearest_road_node_id ?? null,
      distance_to_road_m: snap?.distance_m ?? null,
      created_by: "admin",
      verified_by: "admin",
      created_at: nowIso,
      updated_at: nowIso
    };

    const idx = local.locations.findIndex((l) => Number(l.location_id) === locId);
    if (idx >= 0) local.locations[idx] = { ...local.locations[idx], ...record };
    else local.locations.push(record);

    if (snap) {
      const roadDist = Math.max(1, Math.round(snap.distance_m));
      let connRoad = local.roads.find(
        (r) =>
          (Number(r.location_a) === locId && Number(r.location_b) === snap.nearest_road_node_id) ||
          (Number(r.location_b) === locId && Number(r.location_a) === snap.nearest_road_node_id)
      );
      if (!connRoad) {
        const newRoadId = Math.max(125, ...local.roads.map((r) => Number(r.road_id))) + 1;
        connRoad = {
          road_id: newRoadId,
          location_a: snap.nearest_road_node_id,
          location_b: locId,
          distance_m: roadDist
        };
        local.roads.push(connRoad);
      } else {
        connRoad.distance_m = roadDist;
      }
      for (const sc of ALL_SCENARIOS) {
        if (!local.accessibility[sc]) local.accessibility[sc] = {};
        local.accessibility[sc][connRoad.road_id] =
          record.operational_status !== "closed" && record.supported_hazards.includes(sc)
            ? "passable"
            : "blocked";
      }
    }

    saveLocalStore(local);
    return record;
  },

  async deleteEvacuationCenter(locationId) {
    const id = Number(locationId);
    try {
      const res = await requestJson(`/api/admin/evacuation-centers/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
      if (!res.ok) {
        if (res.status === 401) throw new Error("Admin session expired. Sign in again.");
        throw new Error(res.data?.error || "Unable to remove evacuation center.");
      }
      removeLocationFromLocalStore(id);
      return res.data;
    } catch (err) {
      if (err.message && !err.message.includes("Failed to fetch")) {
        throw err;
      }
    }

    const deleted = removeLocationFromLocalStore(id);
    return { deleted_location: deleted };
  },

  async addOrUpdateLocation(payload) {
    const local = loadLocalStore();
    if (payload.location_id) {
      try {
        const res = await requestJson("/api/admin/locations", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        if (!res.ok) {
          if (res.status === 401) throw new Error("Admin session expired. Sign in again.");
          throw new Error(res.data?.error || "Unable to update location.");
        }
      } catch (err) {
        if (err instanceof Error && !err.message.includes("Failed to fetch")) throw err;
      }
      const idx = local.locations.findIndex((l) => Number(l.location_id) === Number(payload.location_id));
      if (idx >= 0) {
        local.locations[idx] = { ...local.locations[idx], ...payload };
      }
      saveLocalStore(local);
      return local.locations[idx] || payload;
    }

    let newId = Math.max(0, ...local.locations.map((l) => Number(l.location_id))) + 1;
    try {
      const res = await requestJson("/api/admin/locations", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        if (res.status === 401) throw new Error("Admin session expired. Sign in again.");
        throw new Error(res.data?.error || "Unable to save location.");
      }
      if (res.data?.location_id) {
        newId = Number(res.data.location_id);
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes("Failed to fetch")) throw err;
    }

    const created = {
      location_id: newId,
      name: payload.name,
      type: payload.type,
      x: payload.x ?? 400,
      y: payload.y ?? 260,
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      is_sample: payload.is_sample ?? 0,
      source_note: payload.source_note || "Added via Admin Location Manager"
    };
    local.locations.push(created);
    saveLocalStore(local);
    return created;
  },

  async addRoad({ location_a, location_b, distance_m }) {
    const a = Number(location_a);
    const b = Number(location_b);
    const dist = Number(distance_m);
    if (!a || !b || a === b || !(dist > 0)) {
      throw new Error("Choose two distinct locations and enter a positive distance in meters.");
    }

    const local = loadLocalStore();
    let roadId = Math.max(100, ...local.roads.map((r) => Number(r.road_id))) + 1;
    try {
      const res = await requestJson("/api/admin/roads", {
        method: "POST",
        body: JSON.stringify({ location_a: a, location_b: b, distance_m: dist })
      });
      if (!res.ok) {
        if (res.status === 401) throw new Error("Admin session expired. Sign in again.");
        throw new Error(res.data?.error || "Unable to add road segment.");
      }
      if (res.data?.road_id) {
        roadId = Number(res.data.road_id);
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes("Failed to fetch")) throw err;
    }

    const created = { road_id: roadId, location_a: a, location_b: b, distance_m: dist };
    local.roads.push(created);
    saveLocalStore(local);
    return created;
  },

  async getAnnouncements(scenario = "all") {
    if (getActiveDataMode() !== "sample") {
      try {
        const q = scenario && scenario !== "all" ? `?scenario=${encodeURIComponent(scenario)}` : "";
        const { ok, data } = await requestJson(`/api/announcements${q}`);
        if (ok && Array.isArray(data?.announcements)) {
          return data.announcements;
        }
      } catch (_) {}
    }

    const local = loadLocalStore();
    const list = (local.announcements || []).filter((a) => a.status === "published");
    if (scenario && scenario !== "all") {
      return list.filter((a) => a.scenario === scenario);
    }
    return list;
  },

  async createAnnouncement({ title, scenario, message }) {
    try {
      const res = await requestJson("/api/admin/announcements", {
        method: "POST",
        body: JSON.stringify({ title, scenario, message })
      });
      if (!res.ok) {
        if (res.status === 401) throw new Error("Admin session expired. Sign in again.");
        throw new Error(res.data?.error || "Unable to publish advisory.");
      }
      if (res.data?.announcement) return res.data.announcement;
    } catch (err) {
      if (err instanceof Error && !err.message.includes("Failed to fetch")) throw err;
    }

    const local = loadLocalStore();
    const created = {
      announcement_id: Math.max(0, ...(local.announcements || []).map((a) => a.announcement_id)) + 1,
      title,
      scenario,
      message,
      published_at: new Date().toISOString(),
      status: "published"
    };
    local.announcements = [created, ...(local.announcements || [])];
    saveLocalStore(local);
    return created;
  },

  async getHazardReports(statusFilter = "all") {
    try {
      const { ok, data } = await requestJson("/api/admin/reports");
      if (ok && Array.isArray(data?.reports)) {
        return statusFilter === "all" ? data.reports : data.reports.filter((r) => r.status === statusFilter);
      }
    } catch (_) {}

    const local = loadLocalStore();
    const reports = local.reports || [];
    return statusFilter === "all" ? reports : reports.filter((r) => r.status === statusFilter);
  },

  async submitHazardReport(payload) {
    try {
      const res = await requestJson("/api/reports", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        throw new Error(res.data?.error || "Unable to submit hazard report.");
      }
      if (res.data?.report_id) return res.data;
    } catch (err) {
      if (err instanceof Error && !err.message.includes("Failed to fetch")) throw err;
    }

    const local = loadLocalStore();
    const created = {
      report_id: Math.max(200, ...(local.reports || []).map((r) => r.report_id)) + 1,
      road_id: Number(payload.road_id),
      hazard_type: payload.hazard_type,
      description: payload.description,
      observed_at: payload.observed_at || new Date().toISOString(),
      status: "pending",
      submitted_by: payload.submitted_by || "Anonymous Resident",
      reviewed_by: null
    };
    local.reports = [created, ...(local.reports || [])];
    saveLocalStore(local);
    return created;
  },

  async reviewHazardReport(reportId, decision) {
    try {
      const res = await requestJson(`/api/admin/reports/${encodeURIComponent(reportId)}/review`, {
        method: "POST",
        body: JSON.stringify({ status: decision })
      });
      if (!res.ok) {
        if (res.status === 401) throw new Error("Admin session expired. Sign in again.");
        throw new Error(res.data?.error || "Unable to review hazard report.");
      }
      if (res.data) return res.data;
    } catch (err) {
      if (err instanceof Error && !err.message.includes("Failed to fetch")) throw err;
    }

    const local = loadLocalStore();
    const report = (local.reports || []).find((r) => Number(r.report_id) === Number(reportId));
    if (!report) throw new Error("Hazard report not found.");
    report.status = decision;
    report.reviewed_by = 1;

    if (decision === "approved" && local.accessibility[report.hazard_type]) {
      local.accessibility[report.hazard_type][report.road_id] = "blocked";
      await this.updateRoadAccessibility(report.road_id, report.hazard_type, "blocked").catch(() => null);
    }
    saveLocalStore(local);
    return report;
  }
};

function syncCenterIntoLocalStore(center) {
  const local = loadLocalStore();
  const id = Number(center.location_id);
  const idx = local.locations.findIndex((l) => Number(l.location_id) === id);
  if (idx >= 0) local.locations[idx] = { ...local.locations[idx], ...center };
  else local.locations.push(center);
  saveLocalStore(local);
}

function removeLocationFromLocalStore(id) {
  const local = loadLocalStore();
  const target = local.locations.find((l) => Number(l.location_id) === id) || null;
  local.locations = local.locations.filter((l) => Number(l.location_id) !== id);
  local.roads = local.roads.filter(
    (r) => Number(r.location_a) !== id && Number(r.location_b) !== id
  );
  saveLocalStore(local);
  return target;
}

function buildLocalGraphResponse(store, scenario, usingFallbackData) {
  const statusMap = store.accessibility?.[scenario] || {};
  const roads = store.roads.map((r) => ({
    ...r,
    status: statusMap[r.road_id] || "unknown",
    verified_on: "2026-11-27"
  }));
  return {
    scenario,
    locations: store.locations,
    roads,
    usingFallbackData
  };
}

function mergeLocationsWithDisplayCoords(dbLocations, seedLocations) {
  const seedById = new Map((seedLocations || []).map((s) => [Number(s.location_id), s]));
  const seedByName = new Map((seedLocations || []).map((s) => [String(s.name).toLowerCase(), s]));
  return dbLocations.map((loc, idx) => {
    const match = seedById.get(Number(loc.location_id)) || seedByName.get(String(loc.name).toLowerCase());
    return {
      ...match,
      ...loc,
      x: loc.x ?? match?.x ?? 140 + (idx % 5) * 130,
      y: loc.y ?? match?.y ?? 120 + Math.floor(idx / 5) * 140,
      latitude: loc.latitude ?? match?.latitude ?? null,
      longitude: loc.longitude ?? match?.longitude ?? null
    };
  });
}

function mergeRoadsWithStreetGeometry(dbRoads, seedRoads) {
  const seedById = new Map((seedRoads || []).map((r) => [Number(r.road_id), r]));
  const seedByPair = new Map(
    (seedRoads || []).map((r) => {
      const lo = Math.min(Number(r.location_a), Number(r.location_b));
      const hi = Math.max(Number(r.location_a), Number(r.location_b));
      return [`${lo}:${hi}`, r];
    })
  );
  return dbRoads.map((r) => {
    const lo = Math.min(Number(r.location_a), Number(r.location_b));
    const hi = Math.max(Number(r.location_a), Number(r.location_b));
    const match = seedById.get(Number(r.road_id)) || seedByPair.get(`${lo}:${hi}`);
    return {
      ...r,
      path_coords: r.path_coords || match?.path_coords || null
    };
  });
}

function normalizeBackendRoute(data) {
  if (!data.recommended_center) {
    return {
      status: "no_route",
      start_location_id: data.start_location_id,
      scenario: data.scenario,
      recommended_center: null,
      alternatives: data.alternatives || [],
      fallback_used: false,
      no_route_reason:
        data.no_route_reason ||
        data.reason ||
        "No evacuation center is reachable using passable roads under the selected disaster scenario."
    };
  }
  return {
    status: "ok",
    start_location_id: data.start_location_id,
    scenario: data.scenario,
    recommended_center: data.recommended_center,
    alternatives: data.alternatives || [],
    fallback_used: Boolean(data.fallback_used),
    no_route_reason: null
  };
}
