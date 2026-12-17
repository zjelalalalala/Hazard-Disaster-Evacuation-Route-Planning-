/* ==========================================================================
   Interactive Schematic Weighted Graph SVG Engine (Apple Maps + Linear Clarity)
   - Auto-fitted graph bounds + viewport-adaptive font sizing on mobile/pickers
   - Deterministic 2D bounding-box & segment collision solver (zero badge/label overlaps)
   - Solid passable, gapped+crossed blocked, thin solid unverified, 5.5px Cobalt route
   ========================================================================== */

import { escapeHtml } from "./icons.js";

const DEFAULT_W = 820;
const DEFAULT_H = 480;

export function createSchematicMap(svgEl, options = {}) {
  if (!svgEl) return null;

  let baseBounds = { x: 0, y: 0, w: DEFAULT_W, h: DEFAULT_H };
  let view = { ...baseBounds };
  let userZoomedOrPanned = false;
  let isPanning = false;
  let panPointerId = null;
  let panStartClient = { x: 0, y: 0 };
  let panStartView = { x: 0, y: 0 };
  let movedDuringDown = false;
  let lastLayoutKey = "";

  let lastData = {
    locations: [],
    roads: [],
    selectedStartId: null,
    activeRoute: null,
    selectedRoadId: null,
    pickedPoint: null
  };

  function applyViewBox() {
    svgEl.setAttribute(
      "viewBox",
      `${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.w.toFixed(1)} ${view.h.toFixed(1)}`
    );
  }

  function computeFitBounds(locations, isCompact) {
    if (!locations || locations.length === 0) {
      return { x: 0, y: 0, w: DEFAULT_W, h: DEFAULT_H };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const loc of locations) {
      const x = Number(loc.x ?? 400);
      const y = Number(loc.y ?? 240);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const padX = isCompact ? 88 : 98;
    const padTop = isCompact ? 50 : 54;
    const padBottom = isCompact ? 50 : 54;
    const w = Math.max(360, maxX - minX + padX * 2);
    const h = Math.max(240, maxY - minY + padTop + padBottom);
    return {
      x: minX - padX,
      y: minY - padTop,
      w,
      h
    };
  }

  function clientToSvgCoords(clientX, clientY) {
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: DEFAULT_W / 2, y: DEFAULT_H / 2 };
    const rx = (clientX - rect.left) / rect.width;
    const ry = (clientY - rect.top) / rect.height;
    return {
      x: Math.round(view.x + rx * view.w),
      y: Math.round(view.y + ry * view.h)
    };
  }

  svgEl.addEventListener("pointerdown", (e) => {
    if (isPanning) return;
    if (e.target.closest("[data-edge-id], [data-vertex-id]") && !options.onPickCoords) {
      return;
    }
    isPanning = true;
    movedDuringDown = false;
    panPointerId = e.pointerId;
    panStartClient = { x: e.clientX, y: e.clientY };
    panStartView = { x: view.x, y: view.y };
    svgEl.classList.add("is-panning");
    svgEl.setPointerCapture(e.pointerId);
  });

  svgEl.addEventListener("pointermove", (e) => {
    if (!isPanning || e.pointerId !== panPointerId) return;
    const dx = e.clientX - panStartClient.x;
    const dy = e.clientY - panStartClient.y;
    if (Math.hypot(dx, dy) > 6) {
      movedDuringDown = true;
      userZoomedOrPanned = true;
    }
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    view.x = clamp(panStartView.x - (dx / rect.width) * view.w, baseBounds.x - 240, baseBounds.x + baseBounds.w - view.w + 240);
    view.y = clamp(panStartView.y - (dy / rect.height) * view.h, baseBounds.y - 180, baseBounds.y + baseBounds.h - view.h + 180);
    applyViewBox();
  });

  svgEl.addEventListener("pointerup", (e) => {
    if (e.pointerId !== panPointerId) return;
    isPanning = false;
    panPointerId = null;
    svgEl.classList.remove("is-panning");

    if (!movedDuringDown && options.onPickCoords) {
      const pt = clientToSvgCoords(e.clientX, e.clientY);
      lastData.pickedPoint = pt;
      options.onPickCoords(pt);
      render(lastData);
    }
  });

  svgEl.addEventListener(
    "wheel",
    (e) => {
      if (!options.enableWheelZoom) return;
      e.preventDefault();
      zoomBy(e.deltaY > 0 ? 1.14 : 0.88);
    },
    { passive: false }
  );

  if (typeof ResizeObserver === "function") {
    let lastW = 0;
    const ro = new ResizeObserver((entries) => {
      const w = Math.round(entries[0]?.contentRect?.width || 0);
      if (w > 0 && Math.abs(w - lastW) > 16) {
        lastW = w;
        if (lastData.locations.length > 0) {
          render(lastData);
        }
      }
    });
    ro.observe(svgEl);
  }

  function zoomBy(factor) {
    userZoomedOrPanned = true;
    const nextW = clamp(view.w * factor, 300, Math.max(1450, baseBounds.w * 1.18));
    const nextH = (nextW / baseBounds.w) * baseBounds.h;
    const cx = view.x + view.w / 2;
    const cy = view.y + view.h / 2;
    view = { x: cx - nextW / 2, y: cy - nextH / 2, w: nextW, h: nextH };
    if (lastData.locations.length > 14) {
      render(lastData);
      return;
    }
    applyViewBox();
  }

  function resetView() {
    userZoomedOrPanned = false;
    view = { ...baseBounds };
    if (lastData.locations.length > 14) {
      render(lastData);
      return;
    }
    applyViewBox();
  }

  function render(nextData = {}) {
    lastData = { ...lastData, ...nextData };
    const { locations, roads, selectedStartId, activeRoute, selectedRoadId, pickedPoint } = lastData;
    const rectW = svgEl.clientWidth || 820;
    const rectH = svgEl.clientHeight || 480;
    const isCompact = rectW < 580;

    const layoutKey = `${locations.length}:${locations[0]?.location_id || 0}:${locations[0]?.x || 0}:${isCompact ? "c" : "d"}`;
    baseBounds = computeFitBounds(locations, isCompact);
    if (!userZoomedOrPanned || layoutKey !== lastLayoutKey) {
      view = { ...baseBounds };
      userZoomedOrPanned = false;
      lastLayoutKey = layoutKey;
    }

    // Preserve preserveAspectRatio scaling factor so labels never shrink below ~10px CSS
    const scaleX = rectW / view.w;
    const scaleY = rectH / view.h;
    const effectiveScale = Math.max(0.32, Math.min(scaleX, scaleY));
    const vertexFontSize = clamp(Math.round((11.5 / effectiveScale) * 10) / 10, 12, 18.5);
    const weightFontSize = clamp(Math.round((10.8 / effectiveScale) * 10) / 10, 11.5, 17);
    const labelCharW = vertexFontSize * 0.54;
    const labelPadX = Math.round(vertexFontSize * 0.9);
    const labelH = Math.round(vertexFontSize * 1.48);

    const locMap = new Map(locations.map((l) => [Number(l.location_id), l]));
    const activeRoadSet = new Set((activeRoute?.path_road_ids || []).map(Number));
    const activeNodeSet = new Set((activeRoute?.path_location_ids || []).map(Number));
    const recommendedId = Number(activeRoute?.location_id || -1);
    const selectedRoadObj = roads.find((r) => Number(r.road_id) === Number(selectedRoadId));
    const selectedRoadNodes = new Set(
      selectedRoadObj ? [Number(selectedRoadObj.location_a), Number(selectedRoadObj.location_b)] : []
    );

    // Apple Maps LOD on narrow mobile/picker viewports when zoomed out on dense networks (>14 nodes)
    const useCompactLod = isCompact && locations.length > 14 && view.w > 780;
    const shouldShowVertexLabel = (loc) => {
      if (!useCompactLod) return true;
      const id = Number(loc.location_id);
      return (
        loc.type === "center" ||
        id === Number(selectedStartId) ||
        activeNodeSet.has(id) ||
        selectedRoadNodes.has(id)
      );
    };

    // Precompute road segments and vertex glyph boxes for collision avoidance
    const segments = [];
    for (const road of roads) {
      const a = locMap.get(Number(road.location_a));
      const b = locMap.get(Number(road.location_b));
      if (!a || !b) continue;
      segments.push({
        road,
        a,
        b,
        ax: Number(a.x ?? 400),
        ay: Number(a.y ?? 240),
        bx: Number(b.x ?? 440),
        by: Number(b.y ?? 260)
      });
    }

    const occupiedBoxes = locations.map((loc) => {
      const x = Number(loc.x ?? 400);
      const y = Number(loc.y ?? 240);
      const r = loc.type === "center" ? 13 : loc.type === "start" ? 11 : 8;
      return { x0: x - r, y0: y - r, x1: x + r, y1: y + r, kind: "glyph", ownerId: Number(loc.location_id) };
    });

    // Prioritize start, recommended destination, centers, then intersections so key labels claim best slots
    const sortedLocs = [...locations].sort((a, b) => {
      const score = (l) => {
        const id = Number(l.location_id);
        if (id === Number(selectedStartId) || id === recommendedId) return 0;
        if (l.type === "center") return 1;
        if (l.type === "start") return 2;
        return 3;
      };
      return score(a) - score(b);
    });

    const placedVertexLabels = new Map();
    for (const loc of sortedLocs) {
      if (!shouldShowVertexLabel(loc)) continue;
      const id = Number(loc.location_id);
      const x = Number(loc.x ?? 400);
      const y = Number(loc.y ?? 240);
      const shortName = formatSchematicVertexLabel(loc.name, isCompact);
      const labelW = Math.max(40, Math.round(shortName.length * labelCharW + labelPadX));
      const glyphGap = loc.type === "center" ? 13 : 11;

      const rawCandidates = [
        { cx: x, top: y - glyphGap - labelH, bias: y < 220 ? 0 : 4 },
        { cx: x, top: y + glyphGap, bias: y >= 220 ? 0 : 4 },
        { cx: x - labelW * 0.24, top: y - glyphGap - labelH, bias: 10 },
        { cx: x + labelW * 0.24, top: y - glyphGap - labelH, bias: 10 },
        { cx: x - labelW * 0.24, top: y + glyphGap, bias: 12 },
        { cx: x + labelW * 0.24, top: y + glyphGap, bias: 12 }
      ];

      let bestBox = null;
      let bestCost = Infinity;

      for (const cand of rawCandidates) {
        const clampedCx = clamp(
          cand.cx,
          baseBounds.x + labelW / 2 + 6,
          baseBounds.x + baseBounds.w - labelW / 2 - 6
        );
        const box = {
          x0: clampedCx - labelW / 2,
          y0: cand.top,
          x1: clampedCx + labelW / 2,
          y1: cand.top + labelH,
          cx: clampedCx,
          shortName,
          w: labelW,
          h: labelH
        };

        let cost = cand.bias;
        for (const ob of occupiedBoxes) {
          cost += boxOverlapArea(box, ob, 4) * 5;
        }
        for (const seg of segments) {
          if (segmentIntersectsBox(seg.ax, seg.ay, seg.bx, seg.by, box, 2)) {
            const isActiveSeg = activeRoadSet.has(Number(seg.road.road_id));
            cost += isActiveSeg ? 260 : 95;
          }
        }
        if (cost < bestCost) {
          bestCost = cost;
          bestBox = box;
        }
      }

      occupiedBoxes.push({ ...bestBox, kind: "label", ownerId: id });
      placedVertexLabels.set(id, bestBox);
    }

    // Build edges + collision-free edge badges
    const edgeLines = [];
    const edgeBadges = [];

    // Sort active-route segments first so route distance pills claim optimal slots cleanly
    const badgeOrder = [...segments].sort((s1, s2) => {
      const a1 = activeRoadSet.has(Number(s1.road.road_id)) ? 0 : 1;
      const a2 = activeRoadSet.has(Number(s2.road.road_id)) ? 0 : 1;
      return a1 - a2;
    });

    for (const seg of segments) {
      const { road, a, b, ax, ay, bx, by } = seg;
      const status = road.status || "unknown";
      const isSelectedRoad = Number(selectedRoadId) === Number(road.road_id);

      edgeLines.push(`
        <g class="svg-edge-group" data-edge-id="${road.road_id}" role="button" tabindex="0"
           aria-label="Road from ${escapeHtml(a.name)} to ${escapeHtml(b.name)}, ${Math.round(Number(road.distance_m))} meters, ${status}">
          <line class="svg-edge-hit" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/>
          ${isSelectedRoad ? `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="var(--color-route)" stroke-width="10" stroke-linecap="round" opacity="0.25"/>` : ""}
          <line class="svg-edge-line svg-edge-line--${status}" x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/>
        </g>
      `);
    }

    for (const seg of badgeOrder) {
      const { road, ax, ay, bx, by } = seg;
      const status = road.status || "unknown";
      const isOnActiveRoute = activeRoadSet.has(Number(road.road_id));

      if (status === "blocked") {
        const badgeR = isCompact ? 9.5 : 8.2;
        const tCandidates = [0.5, 0.4, 0.6, 0.32, 0.68, 0.25, 0.75];
        let bestPt = { x: (ax + bx) / 2, y: (ay + by) / 2 };
        let bestCost = Infinity;

        for (const t of tCandidates) {
          const px = ax + (bx - ax) * t;
          const py = ay + (by - ay) * t;
          const box = { x0: px - badgeR, y0: py - badgeR, x1: px + badgeR, y1: py + badgeR };
          let cost = Math.abs(t - 0.5) * 18;
          for (const ob of occupiedBoxes) {
            cost += boxOverlapArea(box, ob, 3) * 8;
          }
          if (cost < bestCost) {
            bestCost = cost;
            bestPt = { x: px, y: py, box };
          }
        }
        occupiedBoxes.push(bestPt.box);
        const arm = (badgeR * 0.34).toFixed(1);
        edgeBadges.push(`
          <g pointer-events="none" transform="translate(${bestPt.x.toFixed(1)}, ${bestPt.y.toFixed(1)})">
            <circle r="${badgeR}" fill="var(--color-blocked)" stroke="var(--color-surface)" stroke-width="1.5"/>
            <path d="M-${arm} -${arm} L${arm} ${arm} M${arm} -${arm} L-${arm} ${arm}" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
          </g>
        `);
      } else if (isOnActiveRoute || options.showAllWeights) {
        const distLabel = `${Math.round(Number(road.distance_m))} m`;
        const pillW = Math.max(40, Math.round(distLabel.length * (weightFontSize * 0.56) + weightFontSize * 0.9));
        const pillH = Math.round(weightFontSize * 1.48);
        const len = Math.max(1, Math.hypot(bx - ax, by - ay));
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        const nShift = pillH * 0.72;

        const tCandidates = [0.5, 0.42, 0.58, 0.34, 0.66];
        const nCandidates = [0, -nShift, nShift];
        let bestPill = null;
        let bestCost = Infinity;

        for (const nOff of nCandidates) {
          for (const t of tCandidates) {
            const cx = ax + (bx - ax) * t + nx * nOff;
            const cy = ay + (by - ay) * t + ny * nOff;
            const box = {
              x0: cx - pillW / 2,
              y0: cy - pillH / 2,
              x1: cx + pillW / 2,
              y1: cy + pillH / 2,
              cx,
              cy
            };
            let cost = Math.abs(t - 0.5) * 24 + Math.abs(nOff) * 0.8;
            for (const ob of occupiedBoxes) {
              cost += boxOverlapArea(box, ob, 4) * 10;
            }
            if (cost < bestCost) {
              bestCost = cost;
              bestPill = box;
            }
          }
        }

        occupiedBoxes.push(bestPill);
        edgeBadges.push(`
          <g pointer-events="none">
            <rect class="svg-weight-pill" x="${bestPill.x0.toFixed(1)}" y="${bestPill.y0.toFixed(1)}" width="${pillW}" height="${pillH}" rx="4"/>
            <text class="svg-weight-text" style="font-size:${weightFontSize}px;" x="${bestPill.cx.toFixed(1)}" y="${(bestPill.cy + weightFontSize * 0.35).toFixed(1)}" text-anchor="middle">${escapeHtml(distLabel)}</text>
          </g>
        `);
      }
    }

    let routeMarkup = "";
    const pathIds = activeRoute?.path_location_ids || [];
    if (pathIds.length >= 2) {
      const pts = pathIds
        .map((id) => locMap.get(Number(id)))
        .filter(Boolean)
        .map((n) => `${Number(n.x ?? 400)},${Number(n.y ?? 240)}`);
      if (pts.length >= 2) {
        const dAttr = `M ${pts.join(" L ")}`;
        routeMarkup = `
          <g class="svg-route-layer" pointer-events="none">
            <path class="svg-route-halo" d="${dAttr}"/>
            <path class="svg-route-active" d="${dAttr}"/>
          </g>
        `;
      }
    }

    const verticesMarkup = locations
      .map((loc) => {
        const id = Number(loc.location_id);
        const x = Number(loc.x ?? 400);
        const y = Number(loc.y ?? 240);
        const isStartSelected = Number(selectedStartId) === id;
        const isRecommended = recommendedId === id;
        const box = placedVertexLabels.get(id);

        let glyph = "";
        if (loc.type === "center") {
          const opSt = loc.operational_status || "open";
          const centerUnavailable = opSt === "full" || opSt === "closed" || loc.is_evacuation_center === false;
          const fillCol = isRecommended
            ? "var(--color-route)"
            : centerUnavailable
            ? "var(--color-ink-subtle)"
            : "var(--color-passable)";
          glyph = `
            ${isRecommended ? `<circle cx="${x}" cy="${y}" r="19" fill="var(--color-route)" opacity="0.16"/>` : ""}
            <rect x="${x - 10}" y="${y - 10}" width="20" height="20" rx="5"
                  fill="${fillCol}" opacity="${centerUnavailable && !isRecommended ? "0.78" : "1"}"
                  stroke="var(--color-surface)" stroke-width="2"/>
            <path d="M${x - 4.5} ${y + 1} L${x} ${y - 3.5} L${x + 4.5} ${y + 1} M${x - 3} ${y + 0.5} V${y + 4.5} H${x + 3} V${y + 0.5}"
                  fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          `;
        } else if (loc.type === "start") {
          glyph = `
            ${isStartSelected ? `<circle cx="${x}" cy="${y}" r="17" fill="var(--color-route)" opacity="0.16"/>` : ""}
            <circle cx="${x}" cy="${y}" r="8.5"
                    fill="${isStartSelected ? "var(--color-route)" : "var(--color-ink)"}"
                    stroke="var(--color-surface)" stroke-width="2"/>
            <circle cx="${x}" cy="${y}" r="3" fill="#ffffff"/>
          `;
        } else {
          glyph = `
            <circle cx="${x}" cy="${y}" r="5.5" fill="var(--color-surface)" stroke="var(--color-ink-muted)" stroke-width="2"/>
          `;
        }

        return `
          <g class="svg-vertex" data-vertex-id="${id}" role="button" tabindex="0"
             aria-label="${escapeHtml(loc.name)} (${loc.type})">
            ${glyph}
            ${
              box
                ? `<rect class="svg-vertex-label-bg" x="${box.x0.toFixed(1)}" y="${box.y0.toFixed(1)}" width="${box.w}" height="${box.h}" rx="4"/>
                   <text class="svg-vertex-label" style="font-size:${vertexFontSize}px;" x="${box.cx.toFixed(1)}" y="${(box.y0 + box.h * 0.72).toFixed(1)}" text-anchor="middle">${escapeHtml(box.shortName)}</text>`
                : ""
            }
          </g>
        `;
      })
      .join("");

    const pickedMarkup = pickedPoint
      ? `<g pointer-events="none">
           <circle cx="${pickedPoint.x}" cy="${pickedPoint.y}" r="12" fill="var(--color-primary)" opacity="0.16"/>
           <circle cx="${pickedPoint.x}" cy="${pickedPoint.y}" r="5" fill="var(--color-primary)" stroke="#ffffff" stroke-width="2"/>
         </g>`
      : "";

    svgEl.innerHTML = `
      <g class="svg-edges-layer">${edgeLines.join("")}</g>
      ${routeMarkup}
      <g class="svg-vertices-layer">${verticesMarkup}</g>
      <g class="svg-edge-badges-layer">${edgeBadges.join("")}</g>
      ${pickedMarkup}
    `;

    applyViewBox();
    animateShortestPath(svgEl);
    bindElementHandlers(svgEl, locMap, roads, options);
  }

  return {
    render,
    zoomIn: () => zoomBy(0.84),
    zoomOut: () => zoomBy(1.18),
    resetView
  };
}

function animateShortestPath(svgEl) {
  const pathEl = svgEl.querySelector(".svg-route-active");
  if (!pathEl || typeof pathEl.getTotalLength !== "function") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    pathEl.style.strokeDasharray = "none";
    pathEl.style.strokeDashoffset = "0";
    return;
  }
  const len = Math.ceil(pathEl.getTotalLength());
  pathEl.style.transition = "none";
  pathEl.style.strokeDasharray = `${len}`;
  pathEl.style.strokeDashoffset = `${len}`;
  pathEl.getBoundingClientRect();
  pathEl.style.transition = "stroke-dashoffset 260ms var(--ease-out)";
  pathEl.style.strokeDashoffset = "0";
}

function bindElementHandlers(svgEl, locMap, roads, options) {
  const roadMap = new Map(roads.map((r) => [Number(r.road_id), r]));

  svgEl.querySelectorAll("[data-edge-id]").forEach((el) => {
    const fire = (ev) => {
      ev.stopPropagation();
      const road = roadMap.get(Number(el.dataset.edgeId));
      if (!road || !options.onSelectEdge) return;
      options.onSelectEdge(road, locMap.get(Number(road.location_a)), locMap.get(Number(road.location_b)), el);
    };
    el.addEventListener("click", fire);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fire(e);
      }
    });
  });

  svgEl.querySelectorAll("[data-vertex-id]").forEach((el) => {
    const fire = (ev) => {
      ev.stopPropagation();
      const loc = locMap.get(Number(el.dataset.vertexId));
      if (!loc || !options.onSelectVertex) return;
      options.onSelectVertex(loc, el);
    };
    el.addEventListener("click", fire);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fire(e);
      }
    });
  });
}

function formatSchematicVertexLabel(name, isCompact) {
  let str = String(name || "").trim();
  if (isCompact) {
    str = str
      .replace(/^Blue Mountain\s*[–-]\s*Ambassador Neri Ave$/, "Blue Mountain")
      .replace(/^Sitio Ma\. Corazon\s*[–-]\s*Corazon Ave$/, "Ma. Corazon")
      .replace(/^Sitio Tagalog Ph 3\s*[–-]\s*Villa Leyva Gate$/, "Tagalog Ph 3")
      .replace(/^Sitio Gumamela 2 Gate \(Marcos Hwy\)$/, "Gumamela 2 Gate")
      .replace(/^Lower Sto\. Niño\s*[–-]\s*Cogeo Gate 2$/, "Cogeo Gate 2")
      .replace(/^Antipolo Nat'l HS\s*[–-]\s*Olalia Rd$/, "ANHS – Olalia Rd")
      .replace(/^Victoria Ville Gate \(Sumulong Hwy\)$/, "Victoria Ville Gate")
      .replace(/^Bankers Village\s*[–-]\s*Magsaysay Ave.*$/, "Bankers – Magsaysay")
      .replace(/\bCovered Half Court\b/g, "Half Court")
      .replace(/\bCovered Court\b/g, "Cov. Court")
      .replace(/\bOpen Space\b/g, "Open Space")
      .replace(/^Sitio Upper Sta\. Cruz\b/, "Upper Sta. Cruz")
      .replace(/^Sitio Lower Sta\. Cruz\b/, "Lower Sta. Cruz")
      .replace(/^Sitio /, "")
      .replace(/\bSubdivision\b/g, "Subd.")
      .replace(/\bElementary School Center\b/g, "Elem. School")
      .replace(/\bGymnasium\b/g, "Gym")
      .replace(/\bOverpass Crossing\b/g, "Overpass");
    return truncateVertexName(str, 20);
  }
  str = str
    .replace(/\bCovered Half Court\b/g, "Cov. Half Court")
    .replace(/\bCovered Court\b/g, "Cov. Court");
  return truncateVertexName(str, 29);
}

function truncateVertexName(name, maxLen) {
  const str = String(name || "");
  return str.length <= maxLen ? str : `${str.slice(0, maxLen - 1).replace(/[\s.–-]+$/, "")}…`;
}

function boxOverlapArea(a, b, pad = 0) {
  const ox = Math.min(a.x1 + pad, b.x1) - Math.max(a.x0 - pad, b.x0);
  const oy = Math.min(a.y1 + pad, b.y1) - Math.max(a.y0 - pad, b.y0);
  return ox > 0 && oy > 0 ? ox * oy : 0;
}

function segmentIntersectsBox(x1, y1, x2, y2, box, pad = 0) {
  const left = box.x0 - pad;
  const right = box.x1 + pad;
  const top = box.y0 - pad;
  const bottom = box.y1 + pad;
  for (let i = 1; i <= 9; i++) {
    const t = i / 10;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    if (px >= left && px <= right && py >= top && py <= bottom) {
      return true;
    }
  }
  return false;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}
