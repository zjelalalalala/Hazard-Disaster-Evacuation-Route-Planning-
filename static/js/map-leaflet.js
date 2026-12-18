/* ==========================================================================
   Leaflet + OpenStreetMap Street Visualization & Admin Pin-Drop Engine
   - Draws multi-point OpenStreetMap street polylines (road.path_coords)
   - Supports interactive Admin Pin-Drop (click map or drag pin + live snap preview)
   - Zero geolocation calls; double-encoded blocked badges & shelter states
   ========================================================================== */

import { escapeHtml, formatDistance } from "./icons.js";

const STACRUZ_CENTER = [14.6145, 121.1645];
const DEFAULT_ZOOM = 14;

export function createLeafletMap(containerEl, options = {}) {
  if (!containerEl) return null;

  let map = null;
  let layerGroup = null;
  let networkBounds = null;
  let lastFocusSignature = "";
  let routeBounds = null;
  const panel = document.getElementById("planner-sheet");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  function frameView(overview = false) {
    if (!map || !networkBounds || containerEl.hidden) return;
    map.invalidateSize({ pan: false });
    const phone = panel && matchMedia("(max-width: 739px)").matches;
    const left = panel && !phone ? panel.getBoundingClientRect().right : 0;
    const bottom = phone ? parseFloat(panel.parentElement.style.getPropertyValue("--sheet-visible")) : 0;
    const narrow = map.getSize().x - left < 600;
    const bounds = overview || !routeBounds ? networkBounds : routeBounds;
    const isRoute = bounds === routeBounds;
    const pad = isRoute ? (narrow ? 84 : 126) : 48;
    const top = panel ? (phone && !isRoute ? 64 : 110) : 32;
    const fit = {
      paddingTopLeft: [left + pad, top],
      paddingBottomRight: [pad + (panel ? 30 : 0), bottom + (panel ? (isRoute ? 112 : 76) : 32)],
      maxZoom: panel ? 17 : 16, animate: !reduced.matches && !!lastFocusSignature
    };
    if (phone && panel.dataset.snap === "expanded") return;
    if (phone && map.getSize().y - bottom < 290) {
      fit.paddingTopLeft[1] = 78;
      fit.paddingBottomRight[1] = bottom + 84;
    }
    if (panel && !overview && !routeBounds) {
      // Open at neighborhood scale on the northern corridor. Reset shows all roads.
      const center = networkBounds.getCenter();
      center.lat += (networkBounds.getNorth() - center.lat) * (phone ? .87 : .64);
      map.fitBounds([center, center], { ...fit, maxZoom: phone ? 15.5 : left && map.getSize().x < 1350 ? 15 : 16 });
    } else {
      map.fitBounds(bounds, fit);
    }
  }

  function ensureInit() {
    if (map) return true;
    if (typeof window.L === "undefined") {
      if (options.onOffline) { options.onOffline(); return false; }
      containerEl.innerHTML = `
        <div style="display:flex;height:100%;align-items:center;justify-content:center;padding:24px;">
          <div class="card" style="max-width:380px;">
            <h3>Street map offline</h3>
            <p style="margin-top:8px;color:var(--color-ink-muted);font-size:var(--text-small);">
              OpenStreetMap tiles need an internet connection. Switch to Schematic to view or place coordinates offline.
            </p>
          </div>
        </div>
      `;
      return false;
    }

    map = window.L.map(containerEl, {
      center: STACRUZ_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: Boolean(options.showZoomControl),
      zoomSnap: .5,
      zoomAnimation: !reduced.matches,
      fadeAnimation: !reduced.matches,
      inertia: !reduced.matches,
      attributionControl: true
    });

    const tiles = window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    let loaded = 0;
    tiles.on("loading", () => { loaded = 0; });
    tiles.on("tileload", () => loaded++);
    tiles.on("load", () => {
      if (!loaded && !containerEl.hidden && ![...containerEl.querySelectorAll(".leaflet-tile")].some(tile => tile.naturalWidth > 0)) options.onOffline?.();
    });
    if (panel) {
      panel.addEventListener("snap", () => frameView());
      map.on("dragstart", () => options.onPan?.());
      map.on("zoomend", () => containerEl.classList.toggle("wide-area", map.getZoom() < 15));
    }

    layerGroup = window.L.layerGroup().addTo(map);

    if (options.onPickLatLng) {
      containerEl.style.cursor = "crosshair";
      map.on("click", (ev) => {
        if (!ev?.latlng) return;
        options.onPickLatLng({
          latitude: Number(ev.latlng.lat.toFixed(6)),
          longitude: Number(ev.latlng.lng.toFixed(6))
        });
      });
    }

    return true;
  }

  function getRoadLatLngs(road, locMap) {
    if (Array.isArray(road.path_coords) && road.path_coords.length >= 2) {
      return road.path_coords.map((pt) => [Number(pt[0]), Number(pt[1])]);
    }
    const a = locMap.get(Number(road.location_a));
    const b = locMap.get(Number(road.location_b));
    if (!a || !b) return null;
    return [
      [Number(a.latitude), Number(a.longitude)],
      [Number(b.latitude), Number(b.longitude)]
    ];
  }

  function midpointAlongPolyline(pts) {
    if (!pts || pts.length === 0) return null;
    if (pts.length === 1) return pts[0];
    let total = 0;
    const segLens = [];
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      segLens.push(len);
      total += len;
    }
    const half = total / 2;
    let acc = 0;
    for (let i = 0; i < segLens.length; i++) {
      if (acc + segLens[i] >= half && segLens[i] > 0) {
        const t = (half - acc) / segLens[i];
        return [
          pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t,
          pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t
        ];
      }
      acc += segLens[i];
    }
    return pts[Math.floor(pts.length / 2)];
  }

  function render({
    locations = [],
    roads = [],
    selectedStartId = null,
    activeRoute = null,
    draftPin = null,
    editingLocationId = null
  }) {
    if (!ensureInit() || !map || !layerGroup) return { missingCoordsCount: locations.length };
    layerGroup.clearLayers();

    const validLocs = locations.filter(
      (l) => l.latitude !== null && l.latitude !== undefined && l.longitude !== null && l.longitude !== undefined
    );
    const missingCoordsCount = locations.length - validLocs.length;
    const locMap = new Map(validLocs.map((l) => [Number(l.location_id), l]));
    const roadMap = new Map(roads.map((r) => [Number(r.road_id), r]));
    const activeNodeSet = new Set((activeRoute?.path_location_ids || []).map(Number));

    if (validLocs.length >= 2) {
      networkBounds = window.L.latLngBounds(validLocs.map((l) => [Number(l.latitude), Number(l.longitude)]));
    }

    // 1. Base street network (passable, blocked with X badge, unverified)
    for (const road of roads) {
      const a = locMap.get(Number(road.location_a));
      const b = locMap.get(Number(road.location_b));
      if (!a || !b) continue;
      const latlngs = getRoadLatLngs(road, locMap);
      if (!latlngs) continue;

      const status = road.status || "unknown";
      const style =
        status === "passable"
          ? { className: "street-passable", weight: 3.5, opacity: 0.88, lineCap: "round", lineJoin: "round" }
          : status === "blocked"
          ? { className: "street-blocked", weight: 3.25, dashArray: "9, 7", opacity: 0.9, lineCap: "round" }
          : { className: "street-unknown", weight: 2.25, opacity: 0.72, lineCap: "round" };

      const poly = window.L.polyline(latlngs, style).addTo(layerGroup);
      poly.bindTooltip(
        `<span style="font-weight:500;">${escapeHtml(a.name)} – ${escapeHtml(b.name)}</span><br/>` +
          `<span class="tabular">${escapeHtml(formatDistance(road.distance_m))} (${escapeHtml(status)})</span>`,
        { sticky: true, direction: "top", className: "leaflet-clean-tooltip" }
      );
      if (options.onSelectEdge) {
        poly.on("click", (ev) => {
          window.L.DomEvent.stopPropagation(ev);
          options.onSelectEdge(road, a, b, null);
        });
      }

      if (status === "blocked") {
        const mid = midpointAlongPolyline(latlngs);
        if (mid) {
          const blockIcon = window.L.divIcon({
            className: "leaflet-div-marker",
            iconSize: [16, 16],
            iconAnchor: [8, 8],
            html: `<div style="width:16px;height:16px;border-radius:50%;background:#b42318;border:1.5px solid #ffffff;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(22,24,29,0.25);">
                     <svg width="8" height="8" viewBox="0 0 10 10" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"><path d="M2 2l6 6M8 2L2 8"/></svg>
                   </div>`
          });
          window.L.marker(mid, { icon: blockIcon, interactive: false }).addTo(layerGroup);
        }
      }
    }

    // 2. Active Dijkstra shortest route stitched along exact street polylines
    const stitchedRoutePts = [];
    const steps = activeRoute?.steps || [];
    if (steps.length > 0) {
      for (const step of steps) {
        const road = roadMap.get(Number(step.road_id));
        if (!road) continue;
        const pts = getRoadLatLngs(road, locMap);
        if (!pts || pts.length < 2) continue;
        const ordered =
          Number(road.location_a) === Number(step.from_id) ? pts : [...pts].reverse();
        if (stitchedRoutePts.length === 0) {
          stitchedRoutePts.push(...ordered);
        } else {
          stitchedRoutePts.push(...ordered.slice(1));
        }

        const segMid = midpointAlongPolyline(ordered);
        if (segMid) {
          const distText = formatDistance(step.distance_m);
          const distPill = window.L.divIcon({
            className: "leaflet-div-marker",
            iconSize: [52, 20],
            iconAnchor: [26, 10],
            html: `<div class="leaflet-dist-pill">${escapeHtml(distText)}</div>`
          });
          window.L.marker(segMid, { icon: distPill, interactive: false }).addTo(layerGroup);
        }
      }
    } else if ((activeRoute?.path_location_ids || []).length >= 2) {
      for (const id of activeRoute.path_location_ids) {
        const l = locMap.get(Number(id));
        if (l) stitchedRoutePts.push([Number(l.latitude), Number(l.longitude)]);
      }
    }

    if (stitchedRoutePts.length >= 2) {
      window.L.polyline(stitchedRoutePts, {
        interactive: false,
        color: "#ffffff",
        weight: 10,
        opacity: 0.96,
        lineCap: "round",
        lineJoin: "round"
      }).addTo(layerGroup);
      window.L.polyline(stitchedRoutePts, {
        interactive: false,
        color: "#296eff",
        weight: 6,
        opacity: 1,
        lineCap: "round",
        lineJoin: "round"
      }).addTo(layerGroup);
    }

    // 3. Vertex markers (Shelter roof squares, Start bullseyes, Intersection rings)
    const recommendedId = Number(activeRoute?.location_id || -1);
    const startObj = locMap.get(Number(selectedStartId));
    const recObj = locMap.get(recommendedId);
    const startIsNorthOfRec =
      startObj && recObj ? Number(startObj.latitude) >= Number(recObj.latitude) : true;

    for (const loc of validLocs) {
      const id = Number(loc.location_id);
      if (editingLocationId && Number(editingLocationId) === id && draftPin) {
        // Rendered via the draggable draftPin marker instead
        continue;
      }
      const isStart = Number(selectedStartId) === id;
      const isRec = recommendedId === id;
      const onRoute = activeNodeSet.has(id);

      const center = loc.type === "center";
      const unavailable = ["closed", "full"].includes(loc.operational_status) || loc.is_evacuation_center === false;
      const size = isStart || isRec ? 34 : center ? 28 : loc.type === "start" ? 20 : 13;
      const iconSize = [size, size];
      const kind = isStart ? "origin" : isRec ? "destination" : center ? "center" : loc.type;
      const markerHtml = `<span class="street-pin pin-${kind} ${unavailable && center ? "unavailable" : ""} ${onRoute ? "on-route" : ""}">
        ${center ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 11 12 2l10 9h-3v10h-5v-7h-4v7H5V11Z"/></svg>' : ""}
      </span>`;

      const divIcon = window.L.divIcon({
        className: "leaflet-div-marker",
        iconSize,
        iconAnchor: [iconSize[0] / 2, iconSize[1] / 2],
        html: markerHtml
      });

      const marker = window.L.marker([Number(loc.latitude), Number(loc.longitude)], {
        icon: divIcon,
        title: loc.name,
        zIndexOffset: isRec || isStart ? 600 : loc.type === "center" ? 300 : 0
      }).addTo(layerGroup);

      marker.getElement()?.setAttribute("aria-label", loc.name);
      if (isStart || isRec) {
        const goTop = isStart ? startIsNorthOfRec : !startIsNorthOfRec;
        marker.bindTooltip(`<small>${isStart ? "Starting point" : "Evacuation center"}</small>${escapeHtml(loc.name)}`, {
          opacity: 1,
          permanent: true,
          direction: goTop ? "top" : "bottom",
          offset: [0, goTop ? -21 : 21],
          className: "leaflet-pin-label"
        });
      } else {
        const statusExtra =
          loc.type === "center" && loc.operational_status && loc.operational_status !== "open"
            ? ` (${escapeHtml(loc.operational_status)})`
            : "";
        marker.bindTooltip(`${escapeHtml(loc.name)}${statusExtra}`, {
          direction: "top",
          offset: [0, -8],
          className: "leaflet-clean-tooltip"
        });
      }

      if (options.onSelectVertex) {
        marker.on("click", (ev) => {
          window.L.DomEvent.stopPropagation(ev);
          options.onSelectVertex(loc, null);
        });
      }
    }

    // 4. Admin Pin-Drop Preview & Draggable Shelter Pin + Nearest Road Snap Line
    if (draftPin && Number.isFinite(Number(draftPin.latitude)) && Number.isFinite(Number(draftPin.longitude))) {
      const pinLatLng = [Number(draftPin.latitude), Number(draftPin.longitude)];
      if (
        draftPin.snapTarget &&
        Number.isFinite(Number(draftPin.snapTarget.latitude)) &&
        Number.isFinite(Number(draftPin.snapTarget.longitude))
      ) {
        const targetLatLng = [Number(draftPin.snapTarget.latitude), Number(draftPin.snapTarget.longitude)];
        window.L.polyline([pinLatLng, targetLatLng], {
          color: "#ffffff",
          weight: 6.5,
          opacity: 0.9,
          lineCap: "round"
        }).addTo(layerGroup);
        window.L.polyline([pinLatLng, targetLatLng], {
          color: "#0b57d0",
          weight: 3,
          dashArray: "8, 6",
          opacity: 0.96,
          lineCap: "round"
        }).addTo(layerGroup);

        const mid = [
          (pinLatLng[0] + targetLatLng[0]) / 2,
          (pinLatLng[1] + targetLatLng[1]) / 2
        ];
        const snapPill = window.L.divIcon({
          className: "leaflet-div-marker",
          iconSize: [64, 20],
          iconAnchor: [32, 10],
          html: `<div class="leaflet-dist-pill">${escapeHtml(formatDistance(draftPin.snapTarget.distance_m))}</div>`
        });
        window.L.marker(mid, { icon: snapPill, interactive: false, zIndexOffset: 700 }).addTo(layerGroup);
      }

      const draftIcon = window.L.divIcon({
        className: "leaflet-div-marker",
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        html: `
          <div style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;position:relative;cursor:grab;">
            <span style="position:absolute;inset:0;border-radius:50%;background:rgba(11,87,208,0.22);"></span>
            <span style="width:24px;height:24px;border-radius:6px;background:#0b57d0;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(22,24,29,0.34);display:flex;align-items:center;justify-content:center;position:relative;">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1.5 6L6 2l4.5 4M3 5.5v4.5h6V5.5"/>
              </svg>
            </span>
          </div>`
      });

      const draftMarker = window.L.marker(pinLatLng, {
        icon: draftIcon,
        draggable: Boolean(options.onPickLatLng),
        zIndexOffset: 900
      }).addTo(layerGroup);

      draftMarker.bindTooltip(escapeHtml(draftPin.label || "New evacuation center (drag to adjust)"), {
        permanent: true,
        direction: "top",
        offset: [0, -16],
        className: "leaflet-pin-label"
      });

      if (options.onPickLatLng) {
        draftMarker.on("dragend", () => {
          const ll = draftMarker.getLatLng();
          options.onPickLatLng({
            latitude: Number(ll.lat.toFixed(6)),
            longitude: Number(ll.lng.toFixed(6))
          });
        });
      }
    }

    // 5. Frame the active street route or initial network cleanly
    const focusSig = options.onPickLatLng
      ? "admin-picker-initial"
      : `${selectedStartId || ""}:${recommendedId}:${stitchedRoutePts.length}`;
    routeBounds = stitchedRoutePts.length >= 2 ? window.L.latLngBounds(stitchedRoutePts)
      : startObj ? window.L.latLngBounds([[startObj.latitude, startObj.longitude]]) : null;
    map.invalidateSize();
    if (focusSig !== lastFocusSignature) {
      frameView();
      lastFocusSignature = focusSig;
    }
    containerEl.classList.toggle("wide-area", map.getZoom() < 15);

    return { missingCoordsCount };
  }

  return {
    render,
    invalidate: () => map && map.invalidateSize(),
    panToPin: (lat, lng, zoom = 16) => {
      if (!map || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
      map.setView([lat, lng], Math.max(map.getZoom(), zoom), { animate: true });
    },
    zoomIn: () => map && map.zoomIn(),
    zoomOut: () => map && map.zoomOut(),
    focusRoute: () => frameView(),
    resetView: () => {
      if (!map) return;
      if (networkBounds) frameView(true);
      else map.setView(STACRUZ_CENTER, DEFAULT_ZOOM);
    }
  };
}
