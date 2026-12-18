/* Public route planner and printable directions */

import { api, getActiveDataMode } from "./api.js";
import { createStore, INITIAL_PLANNER_STATE } from "./state.js";
import { createSchematicMap } from "./map-svg.js";
import { createLeafletMap } from "./map-leaflet.js";
import { initMobileBottomSheet } from "./sheet.js";
import {
  icon,
  SCENARIO_META,
  formatScenario,
  formatFacilityType,
  formatDistance,
  escapeHtml
} from "./icons.js";
import { toast } from "./toast.js";

function formatCenterAmenitiesLine(center) {
  if (!center) return "";
  const items = [];
  if (center.has_restrooms) items.push("restrooms");
  if (center.has_water) items.push("water");
  if (center.has_generator) items.push("generator");
  if (center.has_medical_area) items.push("medical area");
  if (center.wheelchair_accessible) items.push("ground-floor access");
  if (items.length === 0) return "";
  const sentence = items.join(", ");
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function formatCenterCapacityMeta(center) {
  if (!center) return "";
  const parts = [];
  if (center.facility_type) {
    parts.push(formatFacilityType(center.facility_type));
  }
  if (center.capacity_pax != null) {
    parts.push(`estimated capacity of ${new Intl.NumberFormat("en-PH").format(Number(center.capacity_pax))} people`);
  }
  if (center.operational_status === "standby") {
    parts.push("standby");
  }
  return parts.join(", ");
}

export async function initPlannerPage() {
  const store = createStore({ ...INITIAL_PLANNER_STATE, dataMode: getActiveDataMode() });

  const startSelect = document.getElementById("start-location-select");
  const scenarioGrid = document.getElementById("scenario-selector-grid");
  const form = document.getElementById("route-planner-form");
  const calcBtnLabel = document.getElementById("find-route-btn-label");
  const resultsEl = document.getElementById("route-results-region");
  const sampleBanner = document.getElementById("sample-data-strip");
  const advisoryStrip = document.getElementById("active-scenario-advisory");
  const mapScenarioLabel = document.getElementById("map-active-scenario-label");
  const svgLayer = document.getElementById("svg-map-layer");
  const leafletLayer = document.getElementById("leaflet-map-layer");
  const svgEl = document.getElementById("schematic-svg");
  const popoverEl = document.getElementById("map-inspect-popover");
  const sheetEl = document.getElementById("planner-sheet");
  const sheetHandleEl = document.getElementById("sheet-handle");
  const sheetSummaryEl = document.getElementById("sheet-snap-summary");

  const sheetCtrl = initMobileBottomSheet(sheetEl, sheetHandleEl);
  sheetEl.addEventListener("snap", () => { popoverEl.hidden = true; });

  const svgMap = createSchematicMap(svgEl, {
    enableWheelZoom: true,
    onSelectEdge: (road, a, b, targetEl) => openEdgePopover(popoverEl, road, a, b, store.get().selectedScenario, targetEl),
    onSelectVertex: (loc, targetEl) => openVertexPopover(popoverEl, loc, store, refreshRoute, targetEl)
  });

  const leafletMap = createLeafletMap(leafletLayer, {
    onSelectEdge: (road, a, b) => openEdgePopover(popoverEl, road, a, b, store.get().selectedScenario, null),
    onSelectVertex: (loc) => openVertexPopover(popoverEl, loc, store, refreshRoute, null),
    onPan: () => {
      if (sheetEl.dataset.snap === "mid") sheetCtrl.snapTo("collapsed", false);
    },
    onOffline: () => {
      if (store.get().mapMode !== "leaflet") return;
      setMapView("svg");
      toast.warning("Street map unavailable", { description: "Showing the schematic road network." });
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") popoverEl.hidden = true;
  });
  document.addEventListener("click", (e) => {
    if (popoverEl && !popoverEl.hidden && !e.target.closest("#map-inspect-popover, [data-edge-id], [data-vertex-id], .leaflet-interactive")) {
      popoverEl.hidden = true;
    }
  });

  function setMapView(mode) {
    store.set({ mapMode: mode });
    popoverEl.hidden = true;
    document.querySelectorAll("[data-map-view]").forEach((btn) => {
      const active = btn.dataset.mapView === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    svgLayer.hidden = mode !== "svg";
    leafletLayer.hidden = mode !== "leaflet";
    if (store.get().locations.length) syncMaps(store.get(), svgMap, leafletMap);
  }

  document.querySelectorAll("[data-map-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setMapView(btn.dataset.mapView);
      document.getElementById("layers-dialog").close();
      const url = new URL(location.href);
      url.searchParams.set("map", btn.dataset.mapView);
      history.replaceState({}, "", url);
    });
  });

  document.getElementById("map-zoom-in")?.addEventListener("click", () => {
    store.get().mapMode === "svg" ? svgMap?.zoomIn() : leafletMap?.zoomIn();
  });
  document.getElementById("map-zoom-out")?.addEventListener("click", () => {
    store.get().mapMode === "svg" ? svgMap?.zoomOut() : leafletMap?.zoomOut();
  });
  document.getElementById("map-zoom-reset")?.addEventListener("click", () => {
    store.get().mapMode === "svg" ? svgMap?.resetView() : leafletMap?.resetView();
  });

  resultsEl.addEventListener("click", (event) => {
    if (!event.target.closest("#show-route-map")) return;
    if (sheetEl.dataset.snap !== "desktop") {
      sheetCtrl.snapTo("collapsed");
      sheetHandleEl.focus({ preventScroll: true });
    }
    if (store.get().mapMode === "svg") svgMap?.resetView();
    else if (sheetEl.dataset.snap === "desktop") leafletMap?.focusRoute();
  });

  const params = new URLSearchParams(window.location.search);
  const initialScenario = params.get("scenario");
  const initialStart = params.get("start") ?? (getActiveDataMode() === "sample" ? "5" : null);
  setMapView(params.get("map") === "svg" ? "svg" : "leaflet");

  const scenarios = await api.getScenarios();
  const validScenario = scenarios.includes(initialScenario) ? initialScenario : scenarios[0] || "flooding";

  const [graph, announcements] = await Promise.all([
    api.getGraph(validScenario),
    api.getAnnouncements("all")
  ]);

  const defaultStart = graph.locations.find((l) =>
    ["start", "intersection"].includes(l.type) && String(l.location_id) === initialStart
  );
  store.set({
    scenarios, selectedScenario: validScenario,
    selectedStartId: defaultStart ? Number(defaultStart.location_id) : null,
    locations: graph.locations, roads: graph.roads, announcements,
    usingFallbackData: Boolean(graph.usingFallbackData)
  });

  const originDialog = document.getElementById("origin-dialog");
  const originFilter = document.getElementById("origin-filter");
  const options = document.getElementById("origin-options");
  const shortcuts = document.getElementById("quick-locations");
  const candidates = () => store.get().locations.filter((l) => ["start", "intersection"].includes(l.type));
  function showLocations() {
    const query = originFilter.value.trim().toLowerCase();
    const matches = candidates().filter((l) => l.name.toLowerCase().includes(query));
    options.innerHTML = locationRows(matches) || "<p>No matching locations. Try another name.</p>";
  }
  startSelect.disabled = false;
  startSelect.addEventListener("click", () => {
    originFilter.value = "";
    showLocations();
    originDialog.showModal();
    options.scrollTop = 0;
  });
  originFilter.addEventListener("input", showLocations);
  for (const list of [options, shortcuts]) {
    list.addEventListener("click", (event) => {
      const button = event.target.closest("[data-origin]");
      if (!button) return;
      originDialog.close();
      store.set({ selectedStartId: Number(button.dataset.origin) });
      startSelect.focus({ preventScroll: true });
      refreshRoute();
    });
  }

  let scenarioRequest = 0;
  let routeRequest = 0;
  renderScenarioButtons(scenarioGrid, scenarios, validScenario);
  scenarioGrid.addEventListener("click", async (event) => {
    const next = event.target.closest("[data-scenario]")?.dataset.scenario;
    if (!next) return;
    const token = ++scenarioRequest;
    popoverEl.hidden = true;
    const nextGraph = await api.getGraph(next);
    if (token !== scenarioRequest) return;
    store.set({
      selectedScenario: next, locations: nextGraph.locations, roads: nextGraph.roads,
      usingFallbackData: Boolean(nextGraph.usingFallbackData)
    });
    for (const button of scenarioGrid.children) {
      const active = button.dataset.scenario === next;
      button.classList.toggle("is-selected", active);
      button.setAttribute("aria-pressed", String(active));
    }
    await refreshRoute();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!store.get().selectedStartId) return startSelect.click();
    refreshRoute({ showResult: true });
  });

  await refreshRoute({ showResult: Boolean(defaultStart) });

  function revealResult() {
    const scroll = sheetEl.querySelector(".planner-rail-scroll");
    sheetCtrl.snapTo("mid");
    resultsEl.focus({ preventScroll: true });
    scroll.scrollTo({
      top: scroll.scrollTop + resultsEl.getBoundingClientRect().top - scroll.getBoundingClientRect().top,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
    });
  }

  function handleSelectPreview(previewCandidate) {
    const cur = store.get();
    store.set({
      routeState: {
        ...cur.routeState,
        activePreview: previewCandidate
      }
    });
    renderResultsRegion(resultsEl, store.get(), handleSelectPreview);
    syncMaps(store.get(), svgMap, leafletMap);
    updateMobileSheetSummary(sheetSummaryEl, store.get());
    revealResult();
  }

  async function refreshRoute(opts = {}) {
    const { selectedStartId, selectedScenario } = store.get();
    const request = ++routeRequest;
    const state = store.get();
    updateScenarioContext(state, sampleBanner, advisoryStrip, mapScenarioLabel);
    const origin = candidates().find(l => Number(l.location_id) === selectedStartId);
    document.getElementById("origin-name").textContent = origin?.name || "Where are you starting?";
    const hadOrigin = sheetEl.dataset.hasOrigin === "true";
    sheetEl.dataset.hasOrigin = String(Boolean(origin));
    shortcuts.innerHTML = origin ? "" : locationRows(candidates().filter(l => l.type === "start").slice(0, 2));
    if ((hadOrigin !== Boolean(origin) && sheetEl.dataset.snap === "mid") || sheetEl.dataset.snap === "collapsed") {
      sheetCtrl.snapTo("mid");
    }
    if (!origin) {
      if (!candidates().length) {
        startSelect.disabled = true;
        document.getElementById("origin-name").textContent = "No starting locations available";
        document.getElementById("find-route-btn").disabled = true;
      }
      syncMaps(state, svgMap, leafletMap);
      return;
    }
    resultsEl.replaceChildren();
    store.set({ routeState: { kind: "calculating" } });

    const url = new URL(window.location.href);
    url.searchParams.set("scenario", selectedScenario);
    url.searchParams.set("start", String(selectedStartId));
    window.history.replaceState({}, "", url.toString());

    const calcIndicatorTimer = setTimeout(() => {
      if (request === routeRequest) calcBtnLabel.textContent = "Calculating…";
    }, 180);

    try {
      const routeRes = await api.calculateRoute(selectedStartId, selectedScenario);
      if (request !== routeRequest) return;
      if (routeRes.status === "ok" && routeRes.recommended_center) {
        store.set({
          routeState: {
            kind: "routed",
            result: routeRes,
            activePreview: routeRes.recommended_center
          }
        });
      } else {
        store.set({
          routeState: {
            kind: "no_route",
            result: routeRes
          }
        });
      }
    } catch (err) {
      if (request !== routeRequest) return;
      store.set({
        routeState: {
          kind: "error",
          message: err.message || "Could not calculate evacuation route."
        }
      });
    } finally {
      clearTimeout(calcIndicatorTimer);
      if (request === routeRequest) calcBtnLabel.textContent = "Find nearest center";
    }

    const st = store.get();
    if (st.routeState.kind === "routed") advisoryStrip.hidden = true;
    renderResultsRegion(resultsEl, st, handleSelectPreview);
    updateMobileSheetSummary(sheetSummaryEl, st);
    syncMaps(st, svgMap, leafletMap);
    if (opts.showResult) {
      revealResult();
    }
  }
}

function locationRows(items) {
  return items.map(l => {
    const [name, street] = l.name.split(" – ");
    return `<button type="button" class="place-row" data-origin="${Number(l.location_id)}">
      ${icon("startPin", 23)}
      <span>${escapeHtml(name)}<small>${escapeHtml(street || (l.type === "start" ? "Starting landmark" : "Intersection"))}</small></span>
    </button>`;
  }).join("");
}

function renderScenarioButtons(container, scenarios, selectedScenario) {
  container.innerHTML = scenarios
    .map((sc) => {
      const meta = SCENARIO_META[sc] || { label: sc, icon: "warning" };
      const isSelected = sc === selectedScenario;
      return `
        <button type="button" class="scenario-btn ${isSelected ? "is-selected" : ""}"
                data-scenario="${escapeHtml(sc)}" aria-pressed="${isSelected ? "true" : "false"}">
          ${icon(meta.icon, 32, "scenario-icon")}
          ${icon("passable", 18, "scenario-check")}
          <span>${escapeHtml(meta.label)}</span>
        </button>
      `;
    })
    .join("");

}

function updateScenarioContext(state, sampleBanner, advisoryStrip, mapScenarioLabel) {
  const hasSample = state.usingFallbackData || state.locations.some((l) => Number(l.is_sample) === 1);
  if (sampleBanner) {
    sampleBanner.hidden = !hasSample;
  }

  if (mapScenarioLabel) {
    const passableCount = state.roads.filter((r) => r.status === "passable").length;
    const blockedCount = state.roads.filter((r) => r.status === "blocked").length;
    const unknownCount = state.roads.length - passableCount - blockedCount;
    mapScenarioLabel.innerHTML = `
      <span class="tabular" style="color:var(--color-ink);font-weight:500;">${passableCount} passable</span>
      <span style="color:var(--color-border-strong);">/</span>
      <span class="tabular">${blockedCount} blocked</span>
      ${unknownCount > 0 ? `<span style="color:var(--color-border-strong);">/</span><span class="tabular">${unknownCount} unverified</span>` : ""}
    `;
  }

  if (advisoryStrip) {
    const matching = (state.announcements || []).find((a) => a.scenario === state.selectedScenario);
    if (matching) {
      advisoryStrip.hidden = false;
      advisoryStrip.innerHTML = `
        <a href="/announcements?scenario=${encodeURIComponent(matching.scenario)}">
          ${icon("advisory", 24)}
          <span>${escapeHtml(matching.title)}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </a>`;
    } else {
      advisoryStrip.hidden = true;
    }
  }
}

function syncMaps(state, svgMap, leafletMap) {
  const activeRoute =
    state.routeState.kind === "routed"
      ? state.routeState.activePreview || state.routeState.result.recommended_center
      : null;

  if (state.mapMode === "svg") svgMap?.render({
    locations: state.locations,
    roads: state.roads,
    selectedStartId: state.selectedStartId,
    activeRoute
  });

  if (state.mapMode === "leaflet") {
    const res = leafletMap?.render({
      locations: state.locations,
      roads: state.roads,
      selectedStartId: state.selectedStartId,
      activeRoute
    });
    if (res?.missingCoordsCount > 0) {
      toast.warning("Missing street coordinates", {
        id: "missing-latlng",
        description: `${res.missingCoordsCount} location(s) only have schematic coordinates. Switch to Schematic to see all nodes.`
      });
    }
  }
}

function updateMobileSheetSummary(el, state) {
  if (!el) return;
  if (state.routeState.kind === "routed") {
    const rec = state.routeState.activePreview || state.routeState.result.recommended_center;
    el.textContent = `${rec.name} (${formatDistance(rec.total_distance_m)})`;
  } else if (state.routeState.kind === "no_route") {
    el.textContent = "No reachable evacuation center";
  } else {
    el.textContent = "Drag up to plan route";
  }
}

function renderResultsRegion(container, state, onSelectPreview) {
  if (!container) return;
  const { routeState, selectedScenario, selectedStartId, locations } = state;
  const locMap = new Map(locations.map((l) => [Number(l.location_id), l]));

  if (routeState.kind === "error") {
    container.innerHTML = `
      <section class="callout callout--blocked" role="alert">
        <h3 style="color:var(--color-blocked);">Unable to calculate route</h3>
        <p style="margin-top:4px;">${escapeHtml(routeState.message)}</p>
        <div style="margin-top:12px;">
          <button type="button" class="btn btn--secondary btn--compact" id="retry-route-btn">Try again</button>
        </div>
      </section>
    `;
    document.getElementById("retry-route-btn")?.addEventListener("click", () => {
      document.getElementById("find-route-btn")?.click();
    });
    return;
  }

  if (routeState.kind === "no_route") {
    container.innerHTML = `
      <section class="callout callout--blocked choreo-support" role="alert">
        <h3 style="color:var(--color-blocked);">No evacuation center reachable</h3>
        <p style="margin-top:6px;color:var(--color-ink);line-height:1.5;">
          ${escapeHtml(routeState.result.no_route_reason)}
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;">
          <a class="btn btn--secondary btn--compact" href="/announcements?scenario=${encodeURIComponent(selectedScenario)}">
            View advisories
          </a>
          <a class="btn btn--subtle btn--compact" href="/report?scenario=${encodeURIComponent(selectedScenario)}">
            Report road hazard
          </a>
        </div>
      </section>
    `;
    return;
  }

  if (routeState.kind !== "routed") {
    container.innerHTML = "";
    return;
  }

  const { recommended_center: rec, alternatives = [], fallback_used: fallbackUsed } = routeState.result;
  const active = routeState.activePreview || rec;
  const center = { ...locMap.get(Number(active.location_id)), ...active };
  const isAlternative = Number(active.location_id) !== Number(rec.location_id);
  const steps = active.steps || [];
  const advisory = state.announcements.find(a => a.scenario === selectedScenario);
  const facilities = [formatCenterCapacityMeta(center), formatCenterAmenitiesLine(center)].filter(Boolean);
  const params = new URLSearchParams({ start: selectedStartId, scenario: selectedScenario, center: active.location_id });
  if (state.dataMode !== "demo") params.set("data", state.dataMode);

  container.innerHTML = `
    <section class="route-summary-block choreo-support" aria-labelledby="rec-heading">
      ${routeHeading(center, locMap.get(Number(selectedStartId))?.name, isAlternative, fallbackUsed)}
      ${steps.length ? `
        <div class="route-current" aria-live="polite" aria-atomic="true">
          ${steps.map((step, index) => `
            <div class="route-instruction" aria-hidden="${index !== 0}">
              <p>Step ${index + 1} of ${steps.length}</p>
              <h3>Go ${formatDistance(step.distance_m)} <span>to ${escapeHtml(stepDestination(step, locMap))}</span></h3>
            </div>
          `).join("")}
        </div>
      ` : '<p>Step-by-step directions are unavailable.</p>'}
      ${steps.length > 1 ? `
        <div class="route-controls">
          <button type="button" class="btn btn--secondary" id="step-prev" disabled>Previous</button>
          <button type="button" class="btn btn--primary" id="step-next">Next step →</button>
        </div>
      ` : ""}
      ${isAlternative ? `
        <button type="button" class="btn btn--subtle" id="restore-primary-route-btn">
          Return to ${escapeHtml(rec.name)}
        </button>
      ` : ""}
    </section>
    ${steps.length > 1 ? `
      <details class="route-details">
        <summary>All ${steps.length} steps</summary>
        ${routeStepList(steps, locMap)}
      </details>
    ` : ""}
    ${facilities.length ? `
      <details class="route-details">
        <summary>Center facilities</summary>
        ${facilities.map(line => `<p>${escapeHtml(line)}</p>`).join("")}
      </details>
    ` : ""}
    ${alternatives.length ? `
      <details class="route-details">
        <summary>Other evacuation centers (${alternatives.length})</summary>
        <div class="alt-list" id="alt-centers-list">
          ${alternatives.map(alt => `
            <button type="button" class="alt-row" data-alt-id="${Number(alt.location_id)}"
                    aria-pressed="${Number(active.location_id) === Number(alt.location_id)}">
              <span class="alt-row-info">${escapeHtml(alt.name)}${centerStatus(alt)}</span>
              <span class="tabular">${formatDistance(alt.total_distance_m)}</span>
            </button>
          `).join("")}
        </div>
      </details>
    ` : ""}
    ${advisory ? `
      <details class="route-details">
        <summary>${escapeHtml(selectedScenario === "flooding" ? "Flood" : formatScenario(selectedScenario))} advisory</summary>
        <p><strong>${escapeHtml(advisory.title)}</strong></p>
        <p>${escapeHtml(advisory.message)}</p>
        <a href="/announcements?scenario=${encodeURIComponent(selectedScenario)}">View advisories</a>
      </details>
    ` : ""}
    <section class="route-tools" aria-label="Route actions">
      <button type="button" class="btn btn--secondary" id="show-route-map">Show route on map</button>
      <a class="btn btn--subtle" href="/results?${escapeHtml(params.toString())}">Print directions</a>
      <a class="btn btn--subtle" href="/report?scenario=${encodeURIComponent(selectedScenario)}">Report road hazard</a>
      <p class="safety-disclaimer">Only roads marked passable are included. Follow on-site Barangay Sta. Cruz DRRMO guidance.</p>
    </section>
  `;

  const instructions = container.querySelectorAll(".route-instruction");
  const previous = container.querySelector("#step-prev");
  const next = container.querySelector("#step-next");
  let current = 0;
  function showStep(index) {
    instructions[current].setAttribute("aria-hidden", "true");
    current = index;
    instructions[current].setAttribute("aria-hidden", "false");
    if (current === 0 && document.activeElement === previous) next.focus({ preventScroll: true });
    previous.disabled = current === 0;
    next.textContent = current === steps.length - 1 ? "Start over" : "Next step →";
  }
  previous?.addEventListener("click", () => showStep(current - 1));
  next?.addEventListener("click", () => showStep((current + 1) % steps.length));

  container.querySelector("#restore-primary-route-btn")?.addEventListener("click", () => onSelectPreview(rec));
  container.querySelectorAll("[data-alt-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = alternatives.find((a) => Number(a.location_id) === Number(btn.dataset.altId));
      if (chosen) onSelectPreview(chosen);
    });
  });
}

function readablePlace(name) {
  return name.replace(/\bHwy\b/g, "Highway").replace(/\bRd\b/g, "Road").replace(/\bJct\b/g, "junction");
}

function stepDestination(step, locMap) {
  return readablePlace(step.to_name || locMap.get(Number(step.to_id))?.name || `Location #${step.to_id}`);
}

function routeStepList(steps, locMap) {
  return `<ol class="route-directions">${steps.map(step => `
    <li><strong>${formatDistance(step.distance_m)}</strong> to ${escapeHtml(stepDestination(step, locMap))}</li>
  `).join("")}</ol>`;
}

function centerStatus(center) {
  if (center.operational_status === "standby") return " (Standby)";
  return Number(center.priority_level) === 2 ? " (Overflow)" : "";
}

function routeHeading(center, start, isAlternative, fallbackUsed) {
  const label = isAlternative ? "Alternative evacuation center" : "Evacuation center";
  return `
    <header class="route-heading">
      <p>${getActiveDataMode() === "sample" ? "Sample · " : ""}${label}${centerStatus(center)}</p>
      <h2 id="rec-heading">${escapeHtml(center.name)}</h2>
      <strong class="tabular">${formatDistance(center.total_distance_m)} total</strong>
      ${fallbackUsed && !isAlternative ? "<p>No primary center is reachable.</p>" : ""}
    </header>
    <p class="route-start"><strong>Start</strong> · ${escapeHtml(readablePlace(start || center.steps?.[0]?.from_name || "Selected location"))}</p>
  `;
}

function openEdgePopover(popoverEl, road, a, b, scenario, anchorEl) {
  if (!popoverEl) return;
  const status = road.status || "unknown";
  const statusChip =
    status === "passable"
      ? `<span class="status-chip status-chip--passable">Passable</span>`
      : status === "blocked"
      ? `<span class="status-chip status-chip--blocked">Blocked</span>`
      : `<span class="status-chip status-chip--unknown">Unverified</span>`;

  popoverEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
      <span style="font-size:var(--text-small);font-weight:500;">${escapeHtml(a?.name || "Node A")} – ${escapeHtml(b?.name || "Node B")}</span>
      <button type="button" class="toast-action-btn" id="close-map-popover" aria-label="Close details">${icon("close", 12)}</button>
    </div>
    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:10px;">
      ${statusChip}
      <span class="tabular" style="font-size:var(--text-small);font-weight:500;">${escapeHtml(formatDistance(road.distance_m))}</span>
    </div>
    <div style="margin-top:12px;">
      <a class="btn btn--secondary btn--compact btn--full"
         href="/report?road_id=${encodeURIComponent(road.road_id)}&scenario=${encodeURIComponent(scenario)}">
        Report road hazard
      </a>
    </div>
  `;

  positionOriginAwarePopover(popoverEl, anchorEl);
  document.getElementById("close-map-popover")?.addEventListener("click", () => {
    popoverEl.hidden = true;
  });
}

function openVertexPopover(popoverEl, loc, store, refreshRoute, anchorEl) {
  if (!popoverEl) return;
  const canStart = loc.type === "start" || loc.type === "intersection";
  let centerExtra = "";

  if (loc.type === "center") {
    const st = loc.operational_status || "open";
    const statusChip =
      st === "open"
        ? `<span class="status-chip status-chip--passable">Open</span>`
        : st === "standby"
        ? `<span class="status-chip status-chip--unknown">Standby</span>`
        : `<span class="status-chip status-chip--blocked">${st === "full" ? "Full" : "Closed"}</span>`;
    const prio = Number(loc.priority_level || 1) === 2 ? "Overflow (P2)" : "Primary (P1)";
    const capMeta = formatCenterCapacityMeta(loc);
    const amenLine = formatCenterAmenitiesLine(loc);
    centerExtra = `
      <div style="display:flex;align-items:center;gap:8px;margin-top:8px;">
        ${statusChip}
        <span style="font-size:var(--text-caption);color:var(--color-ink-muted);">${escapeHtml(prio)}</span>
      </div>
      ${capMeta ? `<p style="margin-top:6px;font-size:var(--text-caption);color:var(--color-ink);">${escapeHtml(capMeta)}</p>` : ""}
      ${amenLine ? `<p style="margin-top:3px;font-size:var(--text-caption);color:var(--color-ink-subtle);">${escapeHtml(amenLine)}</p>` : ""}
    `;
  }

  popoverEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
      <span style="font-size:var(--text-small);font-weight:500;">${escapeHtml(loc.name)}</span>
      <button type="button" class="toast-action-btn" id="close-map-popover" aria-label="Close details">${icon("close", 12)}</button>
    </div>
    <p style="margin-top:4px;font-size:var(--text-caption);color:var(--color-ink-muted);">
      ${loc.type === "center" ? (loc.address_text ? escapeHtml(loc.address_text) : "Evacuation center") : loc.type === "start" ? "Starting landmark" : "Intersection"}
    </p>
    ${centerExtra}
    ${
      canStart
        ? `<div style="margin-top:12px;">
             <button type="button" class="btn btn--primary btn--compact btn--full" id="set-vertex-start-btn">
               Start from here
             </button>
           </div>`
        : ""
    }
  `;

  positionOriginAwarePopover(popoverEl, anchorEl);
  document.getElementById("close-map-popover")?.addEventListener("click", () => {
    popoverEl.hidden = true;
  });
  document.getElementById("set-vertex-start-btn")?.addEventListener("click", () => {
    store.set({ selectedStartId: Number(loc.location_id) });

    popoverEl.hidden = true;
    refreshRoute();
  });
}

function positionOriginAwarePopover(popoverEl, anchorEl) {
  const stageRect = popoverEl.parentElement.getBoundingClientRect();
  const rail = document.getElementById("planner-sheet");
  const edge = matchMedia("(min-width: 740px)").matches ? rail.getBoundingClientRect().right : 0;
  let left = Math.max(12, (edge + stageRect.width - 272) / 2);
  let top = 68;
  let origin = "top left";

  if (anchorEl) {
    const r = anchorEl.getBoundingClientRect();
    const cx = r.left + r.width / 2 - stageRect.left;
    const cy = r.top + r.height / 2 - stageRect.top;
    left = Math.max(12, Math.min(stageRect.width - 284, cx - 136));
    if (cy > stageRect.height * 0.55) {
      top = Math.max(12, cy - 160);
      origin = "bottom center";
    } else {
      top = Math.min(stageRect.height - 165, cy + 18);
      origin = "top center";
    }
  }

  left = Math.max(edge + 12, left);
  popoverEl.style.left = `${left}px`;
  popoverEl.hidden = false;
  const available = edge ? stageRect.height : rail.getBoundingClientRect().top;
  popoverEl.style.top = `${Math.max(12, Math.min(top, available - popoverEl.offsetHeight - 20))}px`;
  popoverEl.style.setProperty("--popover-origin", origin);
  popoverEl.dataset.starting = "true";
  popoverEl.getBoundingClientRect();
  delete popoverEl.dataset.starting;
}

/* Printable Route Summary (results.html) */
export async function initPrintableResultsPage() {
  const container = document.getElementById("printable-results-box");
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const scenario = params.get("scenario") || "flooding";
  const graph = await api.getGraph(scenario);
  const startId = Number(params.get("start") || graph.locations.find((l) => l.type === "start")?.location_id || 1);
  const res = await api.calculateRoute(startId, scenario);
  const locMap = new Map(graph.locations.map((l) => [Number(l.location_id), l]));
  const startLoc = locMap.get(startId);

  if (res.status !== "ok" || !res.recommended_center) {
    container.innerHTML = `
      <div class="callout callout--blocked">
        <h2>No evacuation center reachable</h2>
        <p style="margin-top:6px;">${escapeHtml(res.no_route_reason)}</p>
        <div style="margin-top:12px;">
          <a class="btn btn--secondary btn--compact" href="/">Choose another starting point</a>
        </div>
      </div>
    `;
    return;
  }

  const hasSample = graph.locations.some((l) => Number(l.is_sample) === 1);
  const sampleStrip = document.getElementById("sample-data-strip");
  if (sampleStrip) sampleStrip.hidden = !hasSample;

  const requested = params.get("center");
  const choices = [res.recommended_center, ...(res.alternatives || [])];
  const selected = requested ? choices.find(c => String(c.location_id) === requested) : res.recommended_center;
  if (!selected) {
    container.innerHTML = '<p class="callout callout--blocked" role="alert">This center is no longer listed for this route. Return to the map to choose another center.</p>';
    return;
  }
  const center = { ...locMap.get(Number(selected.location_id)), ...selected };
  const others = choices.filter(c => c !== selected);
  container.innerHTML = `
    <div class="card route-print">
      ${routeHeading(center, startLoc?.name, selected !== res.recommended_center, res.fallback_used)}
      <p>${escapeHtml(formatScenario(scenario))} · ${escapeHtml(formatCenterCapacityMeta(center))}</p>
      ${routeStepList(center.steps || [], locMap)}
      ${others.length ? `
        <h3>Other reachable centers</h3>
        <ul class="alt-list">
          ${others.map(c => `
            <li class="alt-row">
              <span class="alt-row-info">${escapeHtml(c.name)}${centerStatus(c)}</span>
              <span class="tabular">${formatDistance(c.total_distance_m)}</span>
            </li>
          `).join("")}
        </ul>
      ` : ""}
    </div>
  `;

  document.getElementById("print-summary-btn").addEventListener("click", () => window.print());
}
