/* ==========================================================================
   Authorized Admin Suite Controllers (Unslopped Linear / Vercel Density)
   - Interactive Leaflet Pin-Drop Evacuation Center Manager + Haversine Snap
   - Right-aligned numeric columns (Tip 17)
   - Destructive actions separated from safe actions + Undo toast (Tip 5)
   ========================================================================== */

import { api, haversineMeters, computeNearestRoadSnap, projectLatLngToSchematic, projectSchematicToLatLng } from "./api.js";
import { createSchematicMap } from "./map-svg.js";
import { createLeafletMap } from "./map-leaflet.js";
import {
  icon,
  SCENARIO_META,
  formatScenario,
  formatFacilityType,
  formatDistance,
  escapeHtml
} from "./icons.js";
import { toast } from "./toast.js";

async function syncPendingReportBadge() {
  const badge = document.getElementById("admin-pending-reports-count");
  if (!badge) return;
  const pending = await api.getHazardReports("pending");
  badge.textContent = String(pending.length);
  badge.hidden = pending.length === 0;
}

/* 1. Admin Sign In */
export function initAdminLoginPage() {
  const form = document.getElementById("admin-login-form");
  const userEl = document.getElementById("admin-username");
  const passEl = document.getElementById("admin-password");
  const errBox = document.getElementById("login-error-box");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errBox.hidden = true;
    const username = userEl.value.trim();
    const password = passEl.value;

    if (!username || !password) {
      errBox.hidden = false;
      errBox.textContent = "Enter both your username and password.";
      return;
    }

    try {
      await api.loginAdmin(username, password);
      window.location.assign("/admin");
    } catch (err) {
      errBox.hidden = false;
      errBox.textContent = err.message || "Invalid credentials.";
    }
  });
}

/* 2. Admin Per-Scenario Road Accessibility Table (admin.html) */
export async function initAdminDashboardPage() {
  await syncPendingReportBadge();

  const tabsEl = document.getElementById("admin-scenario-tabs");
  const searchEl = document.getElementById("admin-road-search");
  const tbodyEl = document.getElementById("admin-roads-tbody");
  const statPassable = document.getElementById("stat-passable");
  const statBlocked = document.getElementById("stat-blocked");
  const statUnknown = document.getElementById("stat-unknown");
  const holdResetBtn = document.getElementById("hold-reset-scenario-btn");
  if (!tbodyEl) return;

  let activeScenario = "flooding";
  let searchQuery = "";
  let graph = await api.getGraph(activeScenario);

  function renderTabs() {
    if (!tabsEl) return;
    tabsEl.innerHTML = Object.values(SCENARIO_META)
      .map((meta) => {
        const active = meta.id === activeScenario;
        return `
          <button type="button" class="scenario-btn ${active ? "is-selected" : ""}"
                  data-admin-scenario="${meta.id}" aria-pressed="${active ? "true" : "false"}">
            ${icon(meta.icon, 14)}
            <span>${escapeHtml(meta.label)}</span>
          </button>
        `;
      })
      .join("");

    tabsEl.querySelectorAll("[data-admin-scenario]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        activeScenario = btn.dataset.adminScenario;
        graph = await api.getGraph(activeScenario);
        renderTabs();
        renderTable();
      });
    });
  }

  function renderTable() {
    const locMap = new Map(graph.locations.map((l) => [Number(l.location_id), l]));
    const q = searchQuery.toLowerCase();

    let pCount = 0;
    let bCount = 0;
    let uCount = 0;
    for (const r of graph.roads) {
      if (r.status === "passable") pCount++;
      else if (r.status === "blocked") bCount++;
      else uCount++;
    }
    if (statPassable) statPassable.textContent = String(pCount);
    if (statBlocked) statBlocked.textContent = String(bCount);
    if (statUnknown) statUnknown.textContent = String(uCount);

    const filtered = graph.roads.filter((r) => {
      if (!q) return true;
      const aName = locMap.get(Number(r.location_a))?.name || "";
      const bName = locMap.get(Number(r.location_b))?.name || "";
      return (
        String(r.road_id).includes(q) ||
        aName.toLowerCase().includes(q) ||
        bName.toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      tbodyEl.innerHTML = `
        <tr>
          <td colspan="4" style="padding:32px 20px;">
            <strong style="font-weight:500;">No matching roads</strong>
            <p style="margin-top:4px;font-size:var(--text-small);color:var(--color-ink-muted);">
              No road segments match "${escapeHtml(searchQuery)}".
            </p>
            <button type="button" class="btn btn--secondary btn--compact" id="clear-road-search-btn" style="margin-top:12px;">
              Clear search
            </button>
          </td>
        </tr>
      `;
      document.getElementById("clear-road-search-btn")?.addEventListener("click", () => {
        searchQuery = "";
        if (searchEl) searchEl.value = "";
        renderTable();
      });
      return;
    }

    tbodyEl.innerHTML = filtered
      .map((r) => {
        const a = locMap.get(Number(r.location_a));
        const b = locMap.get(Number(r.location_b));
        const st = r.status || "unknown";
        return `
          <tr data-road-row="${r.road_id}">
            <td class="mono-id">#${r.road_id}</td>
            <td class="road-endpoints">
              ${escapeHtml(a?.name || `Location #${r.location_a}`)} – ${escapeHtml(b?.name || `Location #${r.location_b}`)}
            </td>
            <td class="num-col">${escapeHtml(formatDistance(r.distance_m))}</td>
            <td>
              <div class="status-toggle-group" role="group" aria-label="Status for road #${r.road_id}">
                <button type="button" class="status-opt-btn ${st === "passable" ? "is-passable" : ""}"
                        data-set-status="passable" data-road-id="${r.road_id}">Passable</button>
                <button type="button" class="status-opt-btn ${st === "blocked" ? "is-blocked" : ""}"
                        data-set-status="blocked" data-road-id="${r.road_id}">Blocked</button>
                <button type="button" class="status-opt-btn ${st === "unknown" ? "is-unknown" : ""}"
                        data-set-status="unknown" data-road-id="${r.road_id}">Unverified</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    tbodyEl.querySelectorAll("[data-set-status]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const roadId = Number(btn.dataset.roadId);
        const nextStatus = btn.dataset.setStatus;
        const target = graph.roads.find((x) => Number(x.road_id) === roadId);
        if (!target || target.status === nextStatus) return;

        const previousStatus = target.status || "unknown";
        target.status = nextStatus;
        renderTable();

        try {
          await api.updateRoadAccessibility(roadId, activeScenario, nextStatus);
          const aName = locMap.get(Number(target.location_a))?.name || `#${target.location_a}`;
          const bName = locMap.get(Number(target.location_b))?.name || `#${target.location_b}`;
          toast.success(`Road #${roadId} marked ${nextStatus === "unknown" ? "unverified" : nextStatus}`, {
            id: `road-save-${roadId}`,
            description: `${aName} – ${bName}`,
            action: {
              label: "Undo",
              onClick: async () => {
                target.status = previousStatus;
                renderTable();
                await api.updateRoadAccessibility(roadId, activeScenario, previousStatus);
                toast.info(`Reverted road #${roadId}`);
              }
            }
          });
        } catch (err) {
          target.status = previousStatus;
          renderTable();
          toast.error(err.message || "Failed to update road status.");
        }
      });
    });
  }

  searchEl?.addEventListener("input", () => {
    searchQuery = searchEl.value.trim();
    renderTable();
  });

  if (holdResetBtn) {
    let holdTimer = null;
    const cancelHold = () => {
      holdResetBtn.classList.remove("is-holding");
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    };
    holdResetBtn.addEventListener("pointerdown", (e) => {
      if (e.button && e.button !== 0) return;
      holdResetBtn.classList.add("is-holding");
      holdTimer = setTimeout(async () => {
        holdResetBtn.classList.remove("is-holding");
        holdTimer = null;
        try {
          await api.resetScenarioAccessibility(activeScenario);
          graph = await api.getGraph(activeScenario);
          renderTable();
          toast.warning(`Reset ${formatScenario(activeScenario).toLowerCase()} roads to unverified`);
        } catch (err) {
          toast.error(err.message || "Unable to reset scenario roads");
        }
      }, 1800);
    });
    holdResetBtn.addEventListener("pointerup", cancelHold);
    holdResetBtn.addEventListener("pointerleave", cancelHold);
    holdResetBtn.addEventListener("pointercancel", cancelHold);
  }

  renderTabs();
  renderTable();
}

/* 3. Evacuation Centers (Pin-Drop) & Road Network Manager (manage_locations.html) */
export async function initManageLocationsPage() {
  await syncPendingReportBadge();

  const centersPanel = document.getElementById("admin-centers-panel");
  const networkPanel = document.getElementById("admin-network-panel");
  const centersTableSec = document.getElementById("admin-centers-table-section");
  const networkTableSec = document.getElementById("admin-network-table-section");
  const leafletWrap = document.getElementById("admin-leaflet-picker-wrap");
  const leafletEl = document.getElementById("admin-leaflet-picker");
  const svgWrap = document.getElementById("admin-svg-picker-wrap");
  const svgEl = document.getElementById("admin-coord-picker-svg");
  const pickerHeading = document.getElementById("admin-map-picker-heading");
  const pickerSub = document.getElementById("admin-map-picker-sub");

  // Evacuation Center Pin-Drop Form Elements
  const ecForm = document.getElementById("evac-center-form");
  const ecIdInput = document.getElementById("ec-id-input");
  const ecNameInput = document.getElementById("ec-name-input");
  const ecLngInput = document.getElementById("ec-lng-input");
  const ecLatInput = document.getElementById("ec-lat-input");
  const ecAddressInput = document.getElementById("ec-address-input");
  const ecFacilitySelect = document.getElementById("ec-facility-select");
  const ecStatusSelect = document.getElementById("ec-status-select");
  const ecPrioritySelect = document.getElementById("ec-priority-select");
  const ecCapPaxInput = document.getElementById("ec-cap-pax-input");
  const ecCapFamInput = document.getElementById("ec-cap-fam-input");
  const ecHazardsGroup = document.getElementById("ec-hazards-group");
  const ecAmenitiesGroup = document.getElementById("ec-amenities-group");
  const ecSnapNodeSelect = document.getElementById("ec-snap-node-select");
  const ecSnapReadout = document.getElementById("ec-snap-distance-readout");
  const ecSnapWarning = document.getElementById("ec-snap-warning");
  const ecAuditMeta = document.getElementById("ec-audit-meta");
  const ecFormHeading = document.getElementById("ec-form-heading");
  const ecCancelEditBtn = document.getElementById("ec-cancel-edit-btn");
  const ecSubmitBtn = document.getElementById("ec-submit-btn");
  const ecDeleteBtn = document.getElementById("ec-delete-btn");
  const ecTableBody = document.getElementById("evac-centers-tbody");
  const ecTotalCount = document.getElementById("centers-total-count");
  const ecSearchInput = document.getElementById("admin-center-search");

  // Secondary Network Node & Road Form Elements
  const locForm = document.getElementById("location-editor-form");
  const roadForm = document.getElementById("road-editor-form");
  const locIdInput = document.getElementById("loc-id-input");
  const locNameInput = document.getElementById("loc-name-input");
  const locTypeSelect = document.getElementById("loc-type-select");
  const locXInput = document.getElementById("loc-x-input");
  const locYInput = document.getElementById("loc-y-input");
  const locLatInput = document.getElementById("loc-lat-input");
  const locLngInput = document.getElementById("loc-lng-input");
  const locFormHeading = document.getElementById("loc-form-heading");
  const cancelEditBtn = document.getElementById("loc-cancel-edit-btn");
  const roadASelect = document.getElementById("road-a-select");
  const roadBSelect = document.getElementById("road-b-select");
  const roadDistInput = document.getElementById("road-distance-input");
  const locTableBody = document.getElementById("locations-table-tbody");

  if (!ecForm && !locForm) return;

  let activeMode = "centers"; // "centers" | "network"
  let activeLayer = "leaflet"; // "leaflet" | "svg"
  let centerSearchQuery = "";
  let confirmDeleteFormArm = false;
  let armedTableDeleteId = null;

  const ALL_HAZARDS = ["typhoon", "flooding", "landslide", "earthquake", "volcanic_eruption"];
  let selectedHazards = new Set(ALL_HAZARDS);
  let graph = await api.getGraph("flooding");

  function renderHazardButtons() {
    if (!ecHazardsGroup) return;
    ecHazardsGroup.innerHTML = ALL_HAZARDS.map((hz) => {
      const meta = SCENARIO_META[hz] || { label: hz, icon: "warning" };
      const pressed = selectedHazards.has(hz);
      return `
        <button type="button" class="scenario-btn ${pressed ? "is-selected" : ""}"
                data-ec-hazard="${hz}" aria-pressed="${pressed ? "true" : "false"}">
          ${icon(meta.icon, 14)}
          <span>${escapeHtml(meta.label)}</span>
        </button>
      `;
    }).join("");

    ecHazardsGroup.querySelectorAll("[data-ec-hazard]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hz = btn.dataset.ecHazard;
        if (selectedHazards.has(hz)) {
          selectedHazards.delete(hz);
        } else {
          selectedHazards.add(hz);
        }
        renderHazardButtons();
      });
    });
  }

  ecAmenitiesGroup?.querySelectorAll("[data-ec-amenity]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", next ? "true" : "false");
      btn.classList.toggle("is-selected", next);
    });
  });

  function setAmenitiesState(obj = {}) {
    const defaults = {
      has_restrooms: true,
      has_water: true,
      has_generator: false,
      has_medical_area: false,
      wheelchair_accessible: true,
      ...obj
    };
    ecAmenitiesGroup?.querySelectorAll("[data-ec-amenity]").forEach((btn) => {
      const key = btn.dataset.ecAmenity;
      const on = Boolean(defaults[key]);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.classList.toggle("is-selected", on);
    });
  }

  function readAmenitiesState() {
    const out = {};
    ecAmenitiesGroup?.querySelectorAll("[data-ec-amenity]").forEach((btn) => {
      out[btn.dataset.ecAmenity] = btn.getAttribute("aria-pressed") === "true";
    });
    return out;
  }

  function getCurrentPinCoords() {
    const lat = ecLatInput?.value !== "" ? Number(ecLatInput.value) : NaN;
    const lng = ecLngInput?.value !== "" ? Number(ecLngInput.value) : NaN;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { latitude: lat, longitude: lng };
  }

  function computeDraftSnapState() {
    const coords = getCurrentPinCoords();
    if (!coords) {
      if (ecSnapReadout) ecSnapReadout.textContent = "Drop pin to compute";
      if (ecSnapWarning) ecSnapWarning.hidden = true;
      return null;
    }

    const editingId = ecIdInput?.value ? Number(ecIdInput.value) : null;
    const overrideId = ecSnapNodeSelect?.value ? Number(ecSnapNodeSelect.value) : null;
    let snap = null;

    if (overrideId) {
      const target = graph.locations.find(
        (l) => Number(l.location_id) === overrideId && Number(l.location_id) !== editingId
      );
      if (target && target.latitude != null && target.longitude != null) {
        const dist = Math.round(haversineMeters(coords.latitude, coords.longitude, target.latitude, target.longitude) * 10) / 10;
        snap = {
          nearest_road_node_id: Number(target.location_id),
          nearest_road_node_name: target.name,
          latitude: Number(target.latitude),
          longitude: Number(target.longitude),
          distance_m: dist
        };
      }
    }

    if (!snap) {
      snap = computeNearestRoadSnap(coords.latitude, coords.longitude, graph.locations, graph.roads, editingId);
    }

    if (snap && ecSnapReadout) {
      ecSnapReadout.textContent = `${formatDistance(snap.distance_m)} to #${snap.nearest_road_node_id} ${snap.nearest_road_node_name}`;
    }
    if (ecSnapWarning) {
      if (snap && snap.distance_m > 350) {
        ecSnapWarning.hidden = false;
        ecSnapWarning.textContent = `Pin is ${formatDistance(snap.distance_m)} from the nearest mapped vertex (${snap.nearest_road_node_name}). Verify access corridor or select an adjacent road junction.`;
      } else {
        ecSnapWarning.hidden = true;
      }
    }

    return {
      latitude: coords.latitude,
      longitude: coords.longitude,
      label: ecNameInput?.value.trim() || (editingId ? `Editing #${editingId}` : "New evacuation center"),
      snapTarget: snap
    };
  }

  function waitForLeafletAndCreate() {
    return createLeafletMap(leafletEl, {
      showZoomControl: true,
      onPickLatLng: ({ latitude, longitude }) => {
        if (activeMode === "centers") {
          ecLatInput.value = String(latitude);
          ecLngInput.value = String(longitude);
          syncPickerMaps();
          toast.info(`Pin placed at [${longitude.toFixed(5)}, ${latitude.toFixed(5)}]`, {
            id: "admin-pin-drop",
            duration: 1800
          });
        } else {
          locLatInput.value = String(latitude);
          locLngInput.value = String(longitude);
          const proj = projectLatLngToSchematic(latitude, longitude, graph.locations);
          locXInput.value = String(Math.round(proj.x));
          locYInput.value = String(Math.round(proj.y));
          toast.info(`Coordinates set to ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, {
            id: "admin-pin-drop",
            duration: 1800
          });
        }
      },
      onSelectVertex: (loc) => {
        if (loc.type === "center" && activeMode === "centers") {
          populateCenterForm(loc);
        } else if (activeMode === "network") {
          populateLocationForm(loc);
        }
      }
    });
  }

  let leafletPicker = waitForLeafletAndCreate();

  const svgPicker = createSchematicMap(svgEl, {
    showAllWeights: true,
    onPickCoords: ({ x, y }) => {
      if (activeMode === "centers") {
        const approx = projectSchematicToLatLng(x, y, graph.locations);
        ecLatInput.value = String(approx.latitude);
        ecLngInput.value = String(approx.longitude);
        syncPickerMaps();
        toast.info(`Schematic pin mapped to [${approx.longitude.toFixed(5)}, ${approx.latitude.toFixed(5)}]`, {
          id: "admin-pin-drop",
          duration: 1800
        });
      } else {
        locXInput.value = String(x);
        locYInput.value = String(y);
        toast.info(`Schematic coordinates set to ${x}, ${y}`, { duration: 1600 });
      }
    },
    onSelectVertex: (loc) => {
      if (loc.type === "center" && activeMode === "centers") {
        populateCenterForm(loc);
      } else {
        populateLocationForm(loc);
      }
    }
  });

  // Mode Switch: Evacuation centers vs. Landmarks and roads
  document.querySelectorAll("[data-admin-loc-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeMode = btn.dataset.adminLocMode;
      document.querySelectorAll("[data-admin-loc-mode]").forEach((b) => {
        const active = b.dataset.adminLocMode === activeMode;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      const isCenters = activeMode === "centers";
      if (centersPanel) centersPanel.hidden = !isCenters;
      if (centersTableSec) centersTableSec.hidden = !isCenters;
      if (networkPanel) networkPanel.hidden = isCenters;
      if (networkTableSec) networkTableSec.hidden = isCenters;
      if (pickerHeading) {
        pickerHeading.textContent = isCenters
          ? "Click street map to drop pin"
          : "Click map to set node coordinates";
      }
      if (pickerSub) {
        pickerSub.textContent = isCenters
          ? "Select an existing shelter marker to edit, or click any street/lot to place a new building."
          : "Click on the street or schematic canvas to set coordinates for starting landmarks and intersections.";
      }
      syncPickerMaps();
    });
  });

  // Picker Map Layer Switch: Street map vs. Schematic
  document.querySelectorAll("[data-picker-layer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeLayer = btn.dataset.pickerLayer;
      document.querySelectorAll("[data-picker-layer]").forEach((b) => {
        const active = b.dataset.pickerLayer === activeLayer;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (leafletWrap) leafletWrap.hidden = activeLayer !== "leaflet";
      if (svgWrap) svgWrap.hidden = activeLayer !== "svg";
      syncPickerMaps();
    });
  });

  function disarmDeleteFormBtn() {
    confirmDeleteFormArm = false;
    if (ecDeleteBtn) {
      ecDeleteBtn.textContent = "Remove center";
    }
  }

  function populateCenterForm(center) {
    disarmDeleteFormBtn();
    ecIdInput.value = String(center.location_id);
    ecNameInput.value = center.name || "";
    ecLngInput.value = center.longitude ?? "";
    ecLatInput.value = center.latitude ?? "";
    ecAddressInput.value = center.address_text || "";
    ecFacilitySelect.value = center.facility_type || "covered_court";
    ecStatusSelect.value = center.operational_status || "open";
    ecPrioritySelect.value = String(center.priority_level || 1);
    ecCapPaxInput.value = center.capacity_pax ?? "";
    ecCapFamInput.value = center.capacity_families ?? "";

    const hzList = Array.isArray(center.supported_hazards) && center.supported_hazards.length > 0
      ? center.supported_hazards
      : ALL_HAZARDS;
    selectedHazards = new Set(hzList);
    renderHazardButtons();

    setAmenitiesState({
      has_restrooms: center.has_restrooms,
      has_water: center.has_water,
      has_generator: center.has_generator,
      has_medical_area: center.has_medical_area,
      wheelchair_accessible: center.wheelchair_accessible
    });

    if (ecSnapNodeSelect) {
      ecSnapNodeSelect.value = center.nearest_road_node_id ? String(center.nearest_road_node_id) : "";
    }

    ecFormHeading.textContent = `Edit center #${center.location_id}`;
    ecSubmitBtn.textContent = "Update evacuation center";
    ecCancelEditBtn.hidden = false;
    ecDeleteBtn.hidden = false;

    if (ecAuditMeta) {
      const src = center.source_type || "official_map";
      const ver = center.verification_status || "manually_added_verified";
      const author = center.created_by ? `Added by ${escapeHtml(center.created_by)}` : "Seeded shelter";
      const stamp = center.updated_at ? ` · Updated ${escapeHtml(String(center.updated_at).slice(0, 16).replace("T", " "))}` : "";
      ecAuditMeta.innerHTML = `${author}${stamp} · <span class="mono-id">${escapeHtml(src)}</span> (<span class="mono-id">${escapeHtml(ver)}</span>)`;
    }

    syncPickerMaps();
    if (center.latitude != null && center.longitude != null) {
      leafletPicker?.panToPin(Number(center.latitude), Number(center.longitude), 15);
    }
    ecNameInput.focus();
  }

  function resetCenterForm() {
    disarmDeleteFormBtn();
    ecForm?.reset();
    ecIdInput.value = "";
    ecLngInput.value = "";
    ecLatInput.value = "";
    ecAddressInput.value = "";
    ecFacilitySelect.value = "covered_court";
    ecStatusSelect.value = "open";
    ecPrioritySelect.value = "1";
    ecCapPaxInput.value = "";
    ecCapFamInput.value = "";
    if (ecSnapNodeSelect) ecSnapNodeSelect.value = "";
    selectedHazards = new Set(ALL_HAZARDS);
    renderHazardButtons();
    setAmenitiesState();
    ecFormHeading.textContent = "Add evacuation center";
    ecSubmitBtn.textContent = "Save evacuation center";
    ecCancelEditBtn.hidden = true;
    ecDeleteBtn.hidden = true;
    if (ecAuditMeta) {
      ecAuditMeta.innerHTML =
        'Source: <span class="mono-id">manual_pin_drop</span> · Goes live immediately (<span class="mono-id">manually_added_verified</span>)';
    }
    syncPickerMaps();
  }

  ecCancelEditBtn?.addEventListener("click", resetCenterForm);

  [ecLngInput, ecLatInput, ecNameInput].forEach((el) => {
    el?.addEventListener("input", () => syncPickerMaps());
  });
  ecSnapNodeSelect?.addEventListener("change", () => syncPickerMaps());

  async function handleRemoveCenter(locationId) {
    try {
      const res = await api.deleteEvacuationCenter(locationId);
      const removed = res?.deleted_location;
      if (Number(ecIdInput.value) === Number(locationId)) {
        resetCenterForm();
      }
      armedTableDeleteId = null;
      graph = await api.getGraph("flooding");
      renderAll();

      toast.warning(`Removed ${removed?.name || `center #${locationId}`}`, {
        id: `remove-center-${locationId}`,
        description: "Removed from evacuation directory and disconnected road link",
        action: removed
          ? {
              label: "Undo",
              onClick: async () => {
                await api.saveEvacuationCenter({
                  name: removed.name,
                  latitude: removed.latitude,
                  longitude: removed.longitude,
                  pin_location:
                    removed.longitude != null && removed.latitude != null
                      ? [removed.longitude, removed.latitude]
                      : undefined,
                  address_text: removed.address_text || "",
                  facility_type: removed.facility_type || "covered_court",
                  capacity_pax: removed.capacity_pax,
                  capacity_families: removed.capacity_families,
                  operational_status: removed.operational_status || "open",
                  supported_hazards: removed.supported_hazards || ALL_HAZARDS,
                  priority_level: removed.priority_level || 1,
                  has_restrooms: removed.has_restrooms,
                  has_water: removed.has_water,
                  has_generator: removed.has_generator,
                  has_medical_area: removed.has_medical_area,
                  wheelchair_accessible: removed.wheelchair_accessible,
                  source_type: removed.source_type || "manual_pin_drop",
                  verification_status: removed.verification_status || "manually_added_verified",
                  nearest_road_node_id: removed.nearest_road_node_id
                });
                graph = await api.getGraph("flooding");
                renderAll();
                toast.success(`Restored ${removed.name}`);
              }
            }
          : undefined
      });
    } catch (err) {
      toast.error(err.message || "Unable to remove evacuation center.");
    }
  }

  ecDeleteBtn?.addEventListener("click", async () => {
    const id = Number(ecIdInput.value);
    if (!id) return;
    if (!confirmDeleteFormArm) {
      confirmDeleteFormArm = true;
      ecDeleteBtn.textContent = "Confirm remove";
      return;
    }
    await handleRemoveCenter(id);
  });

  ecForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = ecNameInput.value.trim();
    if (!name) {
      toast.error("Enter a building or site name");
      ecNameInput.focus();
      return;
    }

    const coords = getCurrentPinCoords();
    if (!coords) {
      toast.error("Drop a pin on the street map or enter longitude and latitude");
      ecLngInput.focus();
      return;
    }

    const opStatus = ecStatusSelect.value;
    const hazards = Array.from(selectedHazards);
    if ((opStatus === "open" || opStatus === "standby") && hazards.length === 0) {
      toast.error("Select at least one supported hazard for an open or standby shelter");
      return;
    }

    const editingId = ecIdInput.value ? Number(ecIdInput.value) : undefined;
    const existingCenter = editingId
      ? graph.locations.find((l) => Number(l.location_id) === editingId)
      : null;

    const amenities = readAmenitiesState();
    const payload = {
      location_id: editingId,
      name,
      pin_location: [coords.longitude, coords.latitude],
      longitude: coords.longitude,
      latitude: coords.latitude,
      address_text: ecAddressInput.value.trim(),
      facility_type: ecFacilitySelect.value,
      operational_status: opStatus,
      priority_level: Number(ecPrioritySelect.value) || 1,
      capacity_pax: ecCapPaxInput.value !== "" ? Number(ecCapPaxInput.value) : null,
      capacity_families: ecCapFamInput.value !== "" ? Number(ecCapFamInput.value) : null,
      supported_hazards: hazards,
      ...amenities,
      is_evacuation_center: true,
      verification_status: "manually_added_verified",
      source_type: existingCenter?.source_type || "manual_pin_drop",
      nearest_road_node_id: ecSnapNodeSelect?.value ? Number(ecSnapNodeSelect.value) : null
    };

    try {
      const saved = await api.saveEvacuationCenter(payload);
      const locMap = new Map(graph.locations.map((l) => [Number(l.location_id), l]));
      const snapName = saved.nearest_road_node_id
        ? locMap.get(Number(saved.nearest_road_node_id))?.name || `Vertex #${saved.nearest_road_node_id}`
        : "network";
      const snapDist = saved.distance_to_road_m != null ? ` (${formatDistance(saved.distance_to_road_m)})` : "";

      toast.success(editingId ? `Updated ${saved.name}` : `Added ${saved.name}`, {
        description: `Connected to ${snapName}${snapDist}`
      });

      resetCenterForm();
      graph = await api.getGraph("flooding");
      renderAll();
    } catch (err) {
      toast.error(err.message || "Could not save evacuation center.");
    }
  });

  ecSearchInput?.addEventListener("input", () => {
    centerSearchQuery = ecSearchInput.value.trim();
    renderCentersTable();
  });

  /* Secondary Landmark / Road Form Handlers */
  function populateLocationForm(loc) {
    locIdInput.value = String(loc.location_id);
    locNameInput.value = loc.name;
    locTypeSelect.value = loc.type;
    locXInput.value = loc.x ?? 400;
    locYInput.value = loc.y ?? 260;
    locLatInput.value = loc.latitude ?? "";
    locLngInput.value = loc.longitude ?? "";
    locFormHeading.textContent = `Edit location #${loc.location_id}`;
    cancelEditBtn.hidden = false;
    locNameInput.focus();
  }

  function resetLocationForm() {
    locForm?.reset();
    if (locIdInput) locIdInput.value = "";
    if (locXInput) locXInput.value = "410";
    if (locYInput) locYInput.value = "260";
    if (locFormHeading) locFormHeading.textContent = "Add landmark or intersection";
    if (cancelEditBtn) cancelEditBtn.hidden = true;
  }

  cancelEditBtn?.addEventListener("click", resetLocationForm);

  function syncPickerMaps() {
    const draftPin = activeMode === "centers" ? computeDraftSnapState() : null;
    const editingId = activeMode === "centers" && ecIdInput?.value ? Number(ecIdInput.value) : null;

    if (!leafletPicker && typeof window.L !== "undefined") {
      leafletPicker = waitForLeafletAndCreate();
    }
    if (activeLayer === "leaflet") {
      leafletPicker?.render({
        locations: graph.locations,
        roads: graph.roads,
        draftPin,
        editingLocationId: editingId
      });
    } else {
      const pickedPoint =
        draftPin
          ? projectLatLngToSchematic(draftPin.latitude, draftPin.longitude, graph.locations)
          : null;
      svgPicker?.render({
        locations: graph.locations,
        roads: graph.roads,
        pickedPoint
      });
    }
  }

  function renderCentersTable() {
    if (!ecTableBody) return;
    const locMap = new Map(graph.locations.map((l) => [Number(l.location_id), l]));
    const allCenters = graph.locations.filter((l) => l.type === "center");
    if (ecTotalCount) ecTotalCount.textContent = String(allCenters.length);

    const q = centerSearchQuery.toLowerCase();
    const filtered = allCenters.filter((c) => {
      if (!q) return true;
      return (
        String(c.location_id).includes(q) ||
        (c.name || "").toLowerCase().includes(q) ||
        (c.address_text || "").toLowerCase().includes(q) ||
        formatFacilityType(c.facility_type).toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      ecTableBody.innerHTML = `
        <tr>
          <td colspan="7" style="padding:28px 20px;">
            <strong style="font-weight:500;">${allCenters.length === 0 ? "No evacuation centers registered" : "No matching evacuation centers"}</strong>
            <p style="margin-top:4px;font-size:var(--text-small);color:var(--color-ink-muted);">
              ${
                allCenters.length === 0
                  ? "Click on the street map above to drop a pin and register your first evacuation facility."
                  : `No evacuation centers match "${escapeHtml(centerSearchQuery)}".`
              }
            </p>
            ${
              allCenters.length > 0
                ? `<button type="button" class="btn btn--secondary btn--compact" id="clear-center-search-btn" style="margin-top:12px;">Clear search</button>`
                : ""
            }
          </td>
        </tr>
      `;
      document.getElementById("clear-center-search-btn")?.addEventListener("click", () => {
        centerSearchQuery = "";
        if (ecSearchInput) ecSearchInput.value = "";
        renderCentersTable();
      });
      return;
    }

    ecTableBody.innerHTML = filtered
      .map((c) => {
        const st = c.operational_status || "open";
        const statusChip =
          st === "open"
            ? `<span class="status-chip status-chip--passable">Open</span>`
            : st === "standby"
            ? `<span class="status-chip status-chip--unknown">Standby</span>`
            : `<span class="status-chip status-chip--blocked">${st === "full" ? "Full" : "Closed"}</span>`;

        const isManual = c.source_type === "manual_pin_drop";
        const snapNode = c.nearest_road_node_id ? locMap.get(Number(c.nearest_road_node_id)) : null;
        const snapLabel =
          c.distance_to_road_m != null
            ? `${formatDistance(c.distance_to_road_m)}`
            : "—";
        const capLabel =
          c.capacity_pax != null
            ? `${new Intl.NumberFormat("en-PH").format(Number(c.capacity_pax))} pax`
            : "—";
        const isArmed = armedTableDeleteId === Number(c.location_id);

        return `
          <tr>
            <td class="mono-id">#${c.location_id}</td>
            <td style="min-width:190px;">
              <span style="font-weight:500;overflow-wrap:anywhere;">${escapeHtml(c.name)}</span>
              <span class="center-submeta">
                ${escapeHtml(formatFacilityType(c.facility_type))}${c.address_text ? ` · ${escapeHtml(c.address_text)}` : ""}${isManual ? " · Manual pin" : ""}
              </span>
            </td>
            <td>${statusChip}</td>
            <td class="num-col">${Number(c.priority_level || 1) === 2 ? "P2 overflow" : "P1 primary"}</td>
            <td class="num-col">${escapeHtml(capLabel)}</td>
            <td class="num-col" title="${snapNode ? escapeHtml(snapNode.name) : ""}">${escapeHtml(snapLabel)}</td>
            <td style="text-align:right;white-space:nowrap;">
              <div class="row-actions-group">
                <button type="button" class="btn btn--subtle btn--compact" data-edit-center="${c.location_id}">
                  Edit
                </button>
                <button type="button" class="btn ${isArmed ? "btn--danger" : "btn--quiet-danger"} btn--compact" data-remove-center="${c.location_id}">
                  ${isArmed ? "Confirm" : "Remove"}
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    ecTableBody.querySelectorAll("[data-edit-center]").forEach((btn) => {
      btn.addEventListener("click", () => {
        armedTableDeleteId = null;
        const target = graph.locations.find((x) => Number(x.location_id) === Number(btn.dataset.editCenter));
        if (target) populateCenterForm(target);
      });
    });

    ecTableBody.querySelectorAll("[data-remove-center]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.removeCenter);
        if (armedTableDeleteId !== id) {
          armedTableDeleteId = id;
          renderCentersTable();
          return;
        }
        await handleRemoveCenter(id);
      });
    });
  }

  function renderAll() {
    // Populate snap override dropdown with road vertices (prefer start & intersection first)
    if (ecSnapNodeSelect) {
      const currentVal = ecSnapNodeSelect.value;
      const roadNodes = graph.locations.filter((l) => l.type !== "center");
      const centerNodes = graph.locations.filter((l) => l.type === "center");
      ecSnapNodeSelect.innerHTML =
        `<option value="">Automatic nearest road node</option>` +
        (roadNodes.length
          ? `<optgroup label="Intersections and landmarks">${roadNodes
              .map((l) => `<option value="${l.location_id}">#${l.location_id} ${escapeHtml(l.name)}</option>`)
              .join("")}</optgroup>`
          : "") +
        (centerNodes.length
          ? `<optgroup label="Existing shelters">${centerNodes
              .map((l) => `<option value="${l.location_id}">#${l.location_id} ${escapeHtml(l.name)}</option>`)
              .join("")}</optgroup>`
          : "");
      ecSnapNodeSelect.value = currentVal;
    }

    const opts = graph.locations
      .map((l) => `<option value="${l.location_id}">#${l.location_id} ${escapeHtml(l.name)}</option>`)
      .join("");
    if (roadASelect) roadASelect.innerHTML = opts;
    if (roadBSelect) {
      roadBSelect.innerHTML = opts;
      if (graph.locations.length > 1) roadBSelect.selectedIndex = 1;
    }

    if (locTableBody) {
      locTableBody.innerHTML = graph.locations
        .map(
          (l) => `
          <tr>
            <td class="mono-id">#${l.location_id}</td>
            <td style="font-weight:500;overflow-wrap:anywhere;">${escapeHtml(l.name)}</td>
            <td style="color:var(--color-ink-muted);">${l.type === "center" ? "Shelter" : l.type === "start" ? "Start" : "Intersection"}</td>
            <td class="num-col">${Math.round(l.x ?? 0)}, ${Math.round(l.y ?? 0)}</td>
            <td style="text-align:right;">
              <button type="button" class="btn btn--subtle btn--compact" data-edit-loc="${l.location_id}">
                Edit
              </button>
            </td>
          </tr>`
        )
        .join("");

      locTableBody.querySelectorAll("[data-edit-loc]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const loc = graph.locations.find((x) => Number(x.location_id) === Number(btn.dataset.editLoc));
          if (loc) populateLocationForm(loc);
        });
      });
    }

    renderCentersTable();
    syncPickerMaps();
  }

  locForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = locNameInput.value.trim();
    if (!name) {
      toast.error("Enter a location name");
      return;
    }
    try {
      const saved = await api.addOrUpdateLocation({
        location_id: locIdInput.value ? Number(locIdInput.value) : undefined,
        name,
        type: locTypeSelect.value,
        x: Number(locXInput.value) || 410,
        y: Number(locYInput.value) || 260,
        latitude: locLatInput.value ? Number(locLatInput.value) : null,
        longitude: locLngInput.value ? Number(locLngInput.value) : null
      });
      toast.success(`Saved ${saved.name}`);
      resetLocationForm();
      graph = await api.getGraph("flooding");
      renderAll();
    } catch (err) {
      toast.error(err.message || "Unable to save location");
    }
  });

  roadForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const road = await api.addRoad({
        location_a: Number(roadASelect.value),
        location_b: Number(roadBSelect.value),
        distance_m: Number(roadDistInput.value)
      });
      toast.success(`Added road #${road.road_id} (${formatDistance(road.distance_m)})`);
      roadDistInput.value = "";
      graph = await api.getGraph("flooding");
      renderAll();
    } catch (err) {
      toast.error(err.message);
    }
  });

  renderHazardButtons();
  setAmenitiesState();
  renderAll();

  // Re-render Leaflet once deferred script finishes if needed
  window.addEventListener("load", () => {
    if (!leafletPicker && typeof window.L !== "undefined") {
      leafletPicker = waitForLeafletAndCreate();
      syncPickerMaps();
    }
  });
}

/* 4. Resident Hazard Report Verification Queue (admin_reports.html) */
export async function initAdminReportsPage() {
  const filterTabs = document.getElementById("report-status-tabs");
  const listEl = document.getElementById("admin-reports-list");
  if (!listEl) return;

  let activeFilter = "pending";
  const graph = await api.getGraph("flooding");
  const locMap = new Map(graph.locations.map((l) => [Number(l.location_id), l]));
  const roadMap = new Map(graph.roads.map((r) => [Number(r.road_id), r]));

  async function render() {
    await syncPendingReportBadge();
    const allReports = await api.getHazardReports("all");
    const counts = {
      pending: allReports.filter((r) => r.status === "pending").length,
      approved: allReports.filter((r) => r.status === "approved").length,
      rejected: allReports.filter((r) => r.status === "rejected").length,
      all: allReports.length
    };

    if (filterTabs) {
      const tabs = [
        { id: "pending", label: `Pending (${counts.pending})` },
        { id: "approved", label: `Approved (${counts.approved})` },
        { id: "rejected", label: `Rejected (${counts.rejected})` },
        { id: "all", label: `All (${counts.all})` }
      ];
      filterTabs.innerHTML = `<div class="scenario-tabs">${tabs
        .map(
          (t) => `
          <button type="button" class="scenario-btn ${t.id === activeFilter ? "is-selected" : ""}"
                  data-report-tab="${t.id}" aria-pressed="${t.id === activeFilter ? "true" : "false"}">
            ${escapeHtml(t.label)}
          </button>`
        )
        .join("")}</div>`;

      filterTabs.querySelectorAll("[data-report-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeFilter = btn.dataset.reportTab;
          render();
        });
      });
    }

    const filtered = activeFilter === "all" ? allReports : allReports.filter((r) => r.status === activeFilter);
    if (filtered.length === 0) {
      const hasAny = allReports.length > 0 && activeFilter !== "all";
      listEl.innerHTML = `
        <div class="card">
          <h2>No ${activeFilter === "all" ? "resident" : escapeHtml(activeFilter)} reports</h2>
          <p style="margin-top:6px;color:var(--color-ink-muted);max-width:52ch;">
            ${
              hasAny
                ? `All ${allReports.length} resident hazard reports are in other review states.`
                : "When residents report flooded or blocked road segments, they wait here for verification."
            }
          </p>
          <div style="margin-top:16px;">
            ${
              hasAny
                ? `<button type="button" class="btn btn--secondary btn--compact" id="show-all-reports-btn">View all reports</button>`
                : `<a class="btn btn--secondary btn--compact" href="/admin">Review road table</a>`
            }
          </div>
        </div>
      `;
      document.getElementById("show-all-reports-btn")?.addEventListener("click", () => {
        activeFilter = "all";
        render();
      });
      return;
    }

    const visible = filtered.slice(0, 120);
    listEl.innerHTML =
      visible
        .map((rep) => {
          const road = roadMap.get(Number(rep.road_id));
          const aName = road ? locMap.get(Number(road.location_a))?.name : null;
          const bName = road ? locMap.get(Number(road.location_b))?.name : null;
          const roadLabel = aName && bName ? `${aName} – ${bName}` : `Road #${rep.road_id}`;

          const chip =
            rep.status === "approved"
              ? `<span class="status-chip status-chip--passable">Approved</span>`
              : rep.status === "rejected"
              ? `<span class="status-chip status-chip--neutral">Rejected</span>`
              : `<span class="status-chip status-chip--unknown">Pending</span>`;

          return `
            <article class="report-card">
              <div style="min-width:0;overflow-wrap:anywhere;">
                <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:baseline;margin-bottom:6px;">
                  <span class="mono-id">#${rep.report_id}</span>
                  ${chip}
                  <span style="font-size:var(--text-caption);color:var(--color-ink-muted);">${escapeHtml(formatScenario(rep.hazard_type))}</span>
                </div>
                <h3>${escapeHtml(roadLabel)}</h3>
                <p style="margin-top:4px;color:var(--color-ink);line-height:1.5;">${escapeHtml(rep.description)}</p>
                <p style="margin-top:8px;font-size:var(--text-caption);color:var(--color-ink-subtle);">
                  ${escapeHtml(rep.submitted_by || "Anonymous")}
                  ${rep.observed_at ? `, observed <time>${escapeHtml(rep.observed_at.replace("T", " "))}</time>` : ""}
                </p>
              </div>
              ${
                rep.status === "pending"
                  ? `<div class="report-card-actions">
                       <button type="button" class="btn btn--secondary btn--compact" data-reject-report="${rep.report_id}">
                         Reject
                       </button>
                       <button type="button" class="btn btn--danger btn--compact" data-approve-report="${rep.report_id}" style="margin-inline-start:12px;">
                         Approve and block road
                       </button>
                     </div>`
                  : ""
              }
            </article>
          `;
        })
        .join("") +
      (filtered.length > 120
        ? `<div class="card card--compact" style="color:var(--color-ink-muted);font-size:var(--text-small);">
             Showing 120 of <span class="tabular">${new Intl.NumberFormat("en-PH").format(filtered.length)}</span> reports.
           </div>`
        : "");

    listEl.querySelectorAll("[data-approve-report]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.approveReport);
        try {
          const updated = await api.reviewHazardReport(id, "approved");
          toast.success(`Approved report #${id}`, {
            description: `Road #${updated.road_id} marked blocked for ${formatScenario(updated.hazard_type).toLowerCase()}`
          });
          render();
        } catch (err) {
          toast.error(err.message || "Unable to approve report");
        }
      });
    });

    listEl.querySelectorAll("[data-reject-report]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.rejectReport);
        try {
          await api.reviewHazardReport(id, "rejected");
          toast.info(`Rejected report #${id}`, {
            description: "Road status kept unchanged"
          });
          render();
        } catch (err) {
          toast.error(err.message || "Unable to reject report");
        }
      });
    });
  }

  await render();
}

/* 5. Official Announcements Publisher (admin_announcements.html) */
export async function initAdminAnnouncementsPage() {
  await syncPendingReportBadge();

  const form = document.getElementById("admin-announcement-form");
  const titleInput = document.getElementById("ann-title-input");
  const scenarioSelect = document.getElementById("ann-scenario-select");
  const msgInput = document.getElementById("ann-message-input");
  const previewEl = document.getElementById("ann-live-preview");
  const listEl = document.getElementById("admin-published-announcements");
  if (!form) return;

  function updatePreview() {
    if (!previewEl) return;
    const sc = scenarioSelect.value || "flooding";
    const title = titleInput.value.trim() || "Advisory headline";
    const msg = msgInput.value.trim() || "Specify closed road segments, affected Sitios, and passable corridors.";
    previewEl.innerHTML = `
      <div class="advisory-meta">
        <span class="status-chip status-chip--neutral">${escapeHtml(formatScenario(sc))}</span>
        <span>Preview</span>
      </div>
      <h3 style="overflow-wrap:anywhere;">${escapeHtml(title)}</h3>
      <p class="advisory-prose">${escapeHtml(msg)}</p>
    `;
  }

  async function renderPublishedList() {
    if (!listEl) return;
    const list = await api.getAnnouncements("all");
    listEl.innerHTML = list.length
      ? list
          .map(
            (a) => `
          <div class="card card--compact" style="display:flex;flex-direction:column;gap:6px;">
            <div class="advisory-meta">
              <span class="status-chip status-chip--neutral">${escapeHtml(formatScenario(a.scenario))}</span>
              <time>${escapeHtml(a.published_at?.slice(0, 16).replace("T", " ") || "Published")}</time>
            </div>
            <span style="font-weight:500;overflow-wrap:anywhere;">${escapeHtml(a.title)}</span>
            <p style="font-size:var(--text-small);color:var(--color-ink-muted);overflow-wrap:anywhere;">${escapeHtml(a.message)}</p>
          </div>`
          )
          .join("")
      : `<div class="card card--compact" style="color:var(--color-ink-muted);font-size:var(--text-small);">No published bulletins yet.</div>`;
  }

  titleInput?.addEventListener("input", updatePreview);
  scenarioSelect?.addEventListener("change", updatePreview);
  msgInput?.addEventListener("input", updatePreview);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = titleInput.value.trim();
    const message = msgInput.value.trim();
    if (!title || !message) {
      toast.error("Enter both a headline and message");
      return;
    }
    try {
      await api.createAnnouncement({
        title,
        scenario: scenarioSelect.value,
        message
      });
      toast.success("Published advisory", {
        description: `Live on the ${formatScenario(scenarioSelect.value).toLowerCase()} planner and bulletin feed`
      });
      titleInput.value = "";
      msgInput.value = "";
      updatePreview();
      await renderPublishedList();
    } catch (err) {
      toast.error(err.message || "Unable to publish advisory");
    }
  });

  updatePreview();
  await renderPublishedList();
}
