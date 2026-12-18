/* ==========================================================================
   Public Route Planner & Printable Results Controller (index.html / results.html)
   - Transit station spine signature (○──●──■) with right-aligned meter posts
   - Priority 1 -> Priority 2 overflow fallback & shelter attribute disclosure
   - Zero nested tinted boxes, zero repeated scenario words, sentence case
   ========================================================================== */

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
    parts.push(`est. ${new Intl.NumberFormat("en-PH").format(Number(center.capacity_pax))} pax`);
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

  const params = new URLSearchParams(window.location.search);
  const initialScenario = params.get("scenario");
  const initialStart = params.get("start");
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
    refreshRoute({ expandMobileSheet: true });
  });

  await refreshRoute();

  function revealResult() {
    const scroll = sheetEl.querySelector(".planner-rail-scroll");
    sheetCtrl.snapTo("expanded");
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
    renderResultsRegion(resultsEl, st, handleSelectPreview);
    updateMobileSheetSummary(sheetSummaryEl, st);
    syncMaps(st, svgMap, leafletMap);
    if (opts.expandMobileSheet) {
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
  const activePreview = routeState.activePreview || rec;
  const fullCenter = { ...locMap.get(Number(activePreview.location_id)), ...activePreview };
  const isViewingAlt = Number(activePreview.location_id) !== Number(rec.location_id);
  const stepCount = activePreview.steps?.length || Math.max(0, (activePreview.path_location_ids?.length || 1) - 1);
  const isOverflowChoice =
    (!isViewingAlt && fallbackUsed) ||
    Number(fullCenter.priority_level || 1) === 2 ||
    fullCenter.operational_status === "standby";

  const capMeta = formatCenterCapacityMeta(fullCenter);
  const amenitiesLine = formatCenterAmenitiesLine(fullCenter);

  const stepsItems = buildStepSequenceMarkup(activePreview, locMap);
  const shareHref = `/results?start=${encodeURIComponent(selectedStartId)}&scenario=${encodeURIComponent(selectedScenario)}${
    state.dataMode !== "demo" ? `&data=${encodeURIComponent(state.dataMode)}` : ""
  }`;

  const roleLabel = isViewingAlt
    ? "Alternative route preview"
    : fallbackUsed
    ? "Secondary overflow center (no primary center reachable)"
    : "Nearest primary center";

  container.innerHTML = `
    <section class="route-summary-block choreo-support" aria-labelledby="rec-heading">
      <div class="recommended-head">
        <div class="recommended-title-wrap">
          <h2 id="rec-heading">${escapeHtml(activePreview.name)}</h2>
          <p style="margin-top:3px;font-size:var(--text-caption);color:${isOverflowChoice && !isViewingAlt ? "var(--color-unknown)" : "var(--color-ink-muted)"};">
            ${escapeHtml(roleLabel)}${rec.tie_break_applied && !isViewingAlt ? ` (tie-break ID #${rec.location_id})` : ""}, ${stepCount} passable segment${stepCount === 1 ? "" : "s"}
          </p>
          ${
            capMeta || amenitiesLine
              ? `<p style="margin-top:3px;font-size:var(--text-caption);color:var(--color-ink-subtle);">
                   ${escapeHtml([capMeta, amenitiesLine].filter(Boolean).join(" — "))}
                 </p>`
              : ""
          }
        </div>
        <div class="recommended-distance">
          <span class="distance-value">${escapeHtml(formatDistance(activePreview.total_distance_m))}</span>
          <span class="distance-unit-label">Shortest path</span>
        </div>
      </div>

      ${
        isViewingAlt
          ? `<div>
               <button type="button" class="btn btn--subtle btn--compact" id="restore-primary-route-btn">
                 Return to ${escapeHtml(rec.name)}
               </button>
             </div>`
          : ""
      }

      <ol class="route-steps" aria-label="Evacuation route steps">
        ${stepsItems}
      </ol>

      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <a href="${shareHref}" class="btn btn--secondary btn--compact">Print route sheet</a>
        <a href="/report?scenario=${encodeURIComponent(selectedScenario)}" class="btn btn--subtle btn--compact">Report road hazard</a>
      </div>

      <p class="safety-disclaimer">
        Only roads marked passable are included. Follow on-site Barangay Sta. Cruz DRRMO guidance.
      </p>
    </section>

    ${
      alternatives.length > 0
        ? `
      <section style="border-top:1px solid var(--color-border);padding-top:12px;" aria-labelledby="alt-centers-heading">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;">
          <h3 id="alt-centers-heading">Other reachable centers</h3>
          <span class="tabular" style="font-size:var(--text-caption);color:var(--color-ink-subtle);">${alternatives.length}</span>
        </div>
        <div class="alt-list" id="alt-centers-list">
          ${alternatives
            .map((alt, idx) => {
              const previewed = Number(activePreview.location_id) === Number(alt.location_id);
              const hiddenExtra = idx >= 3 && !previewed;
              const isSecondary = Number(alt.priority_level || 1) === 2 || alt.operational_status === "standby";
              return `
                <button type="button" class="alt-row choreo-item ${previewed ? "is-previewed" : ""}"
                        data-alt-id="${alt.location_id}" ${hiddenExtra ? 'data-extra-alt="true" hidden' : ""}>
                  <span class="alt-row-info">
                    <span class="mono-id" style="margin-right:6px;">#${idx + 2}</span>
                    <span class="alt-row-title">${escapeHtml(alt.name)}</span>
                    ${isSecondary ? `<span style="margin-left:6px;font-size:var(--text-caption);color:var(--color-ink-subtle);">Overflow</span>` : ""}
                  </span>
                  <span class="tabular" style="font-weight:500;white-space:nowrap;flex-shrink:0;">
                    ${escapeHtml(formatDistance(alt.total_distance_m))}
                  </span>
                </button>
              `;
            })
            .join("")}
        </div>
        ${
          alternatives.length > 3
            ? `<button type="button" class="btn btn--subtle btn--compact btn--full" id="show-more-alts-btn" style="margin-top:6px;">
                 Show ${alternatives.length - 3} more reachable center${alternatives.length - 3 === 1 ? "" : "s"}
               </button>`
            : ""
        }
      </section>`
        : ""
    }
  `;

  document.getElementById("show-more-alts-btn")?.addEventListener("click", (e) => {
    container.querySelectorAll('[data-extra-alt="true"]').forEach((el) => {
      el.hidden = false;
    });
    e.currentTarget.remove();
  });

  document.getElementById("restore-primary-route-btn")?.addEventListener("click", () => {
    onSelectPreview(rec);
  });

  container.querySelectorAll("[data-alt-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosen = alternatives.find((a) => Number(a.location_id) === Number(btn.dataset.altId));
      if (chosen) onSelectPreview(chosen);
    });
  });
}

function buildStepSequenceMarkup(candidate, locMap) {
  const pathIds = candidate.path_location_ids || [];
  const steps = candidate.steps || [];
  if (pathIds.length === 0) return "";

  let cumulative = 0;
  return pathIds
    .map((nodeId, idx) => {
      const loc = locMap.get(Number(nodeId));
      const name = loc?.name || `Location #${nodeId}`;
      const isFirst = idx === 0;
      const isLast = idx === pathIds.length - 1;
      const incomingStep = idx > 0 ? steps[idx - 1] : null;
      if (incomingStep) cumulative += Number(incomingStep.distance_m || 0);

      const mod = isFirst ? "route-step--start" : isLast ? "route-step--final" : "";
      return `
        <li class="route-step ${mod}">
          <span class="route-step-tick" aria-hidden="true"></span>
          <div class="route-step-body">
            <div class="route-step-name">${escapeHtml(name)}</div>
            <div class="route-step-meta">
              ${isFirst ? "Start" : isLast ? "Evacuation center" : `+${formatDistance(incomingStep?.distance_m || 0)} segment`}
            </div>
          </div>
          <span class="tabular" style="font-size:var(--text-caption);color:var(--color-ink-muted);white-space:nowrap;">
            ${formatDistance(cumulative)}
          </span>
        </li>
      `;
    })
    .join("");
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

  const rec = res.recommended_center;
  const fullRec = { ...locMap.get(Number(rec.location_id)), ...rec };
  const capMeta = formatCenterCapacityMeta(fullRec);
  container.innerHTML = `
    <div class="card">
      <div class="recommended-head">
        <div>
          <h2>${escapeHtml(rec.name)}</h2>
          <p style="margin-top:4px;font-size:var(--text-caption);color:var(--color-ink-subtle);">
            From ${escapeHtml(startLoc?.name || `#${startId}`)} (${escapeHtml(formatScenario(scenario))} scenario)${capMeta ? ` · ${escapeHtml(capMeta)}` : ""}
          </p>
        </div>
        <div class="recommended-distance">
          <span class="distance-value">${escapeHtml(formatDistance(rec.total_distance_m))}</span>
          <span class="distance-unit-label">Shortest path</span>
        </div>
      </div>
      <ol class="route-steps" style="margin-top:20px;">
        ${buildStepSequenceMarkup(rec, locMap)}
      </ol>
      ${
        res.alternatives?.length
          ? `<div style="margin-top:24px;padding-top:16px;border-top:1px solid var(--color-border);">
               <h3>Other reachable centers</h3>
               <div class="alt-list">
                 ${res.alternatives
                   .map(
                     (a, i) => `
                   <div class="alt-row" style="cursor:default;">
                     <span><span class="mono-id" style="margin-right:6px;">#${i + 2}</span>${escapeHtml(a.name)}${Number(a.priority_level || 1) === 2 ? " (Overflow)" : ""}</span>
                     <span class="tabular" style="font-weight:500;">${escapeHtml(formatDistance(a.total_distance_m))}</span>
                   </div>`
                   )
                   .join("")}
               </div>
             </div>`
          : ""
      }
    </div>
  `;

  document.getElementById("print-summary-btn")?.addEventListener("click", () => window.print());
}
