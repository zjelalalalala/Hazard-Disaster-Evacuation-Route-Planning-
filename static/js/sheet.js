/* ==========================================================================
   Mobile Vaul-Inspired Gesture Bottom Sheet (gestures + apple-design)
   - Strict Track vs. Release phase split:
     * Track phase: 1:1 pointer tracking via direct sheetEl.style.transform,
       pointer capture, grab offset respected, multi-touch lock, rubber-band
       progressive resistance at boundaries, ZERO inherited CSS variables.
     * Release phase: Apple momentum projection + velocity/distance snap across
       3 detents (Expanded 0%, Mid 38%, Collapsed 74%).
   ========================================================================== */

function rubberband(overshoot, dimension, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function project(initialVelocityPxPerSec, decelerationRate = 0.996) {
  return ((initialVelocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

export function initMobileBottomSheet(sheetEl, handleEl) {
  if (!sheetEl || !handleEl) return null;

  // Detents expressed as fraction of sheet height translated downward
  const DETENTS = {
    expanded: 0,
    mid: 0.38,
    collapsed: 0.74
  };

  let currentSnap = "mid";
  let isDragging = false;
  let activePointerId = null;
  let startY = 0;
  let baseTranslatePx = 0;
  let history = [];

  function isMobileViewport() {
    return window.matchMedia("(max-width: 899px)").matches;
  }

  function getSheetHeight() {
    return sheetEl.getBoundingClientRect().height || window.innerHeight * 0.82;
  }

  function snapTo(snapName) {
    currentSnap = DETENTS[snapName] !== undefined ? snapName : "mid";
    if (!isMobileViewport()) {
      sheetEl.style.transform = "";
      return;
    }
    const pct = DETENTS[currentSnap] * 100;
    sheetEl.classList.remove("is-dragging");
    sheetEl.style.transform = `translateY(${pct}%)`;
    sheetEl.dataset.snap = currentSnap;
  }

  handleEl.addEventListener("pointerdown", (e) => {
    if (!isMobileViewport()) return;
    if (isDragging) return; // Multi-touch guard (gestures Hard Rule)

    isDragging = true;
    activePointerId = e.pointerId;
    startY = e.clientY;

    // Read live presentation value so interrupting mid-transition never jumps!
    const computed = window.getComputedStyle(sheetEl).transform;
    if (computed && computed !== "none") {
      const matrix = new DOMMatrixReadOnly(computed);
      baseTranslatePx = matrix.m42;
    } else {
      baseTranslatePx = DETENTS[currentSnap] * getSheetHeight();
    }

    history = [{ y: e.clientY, t: performance.now() }];
    sheetEl.classList.add("is-dragging");
    handleEl.setPointerCapture(e.pointerId);
  });

  handleEl.addEventListener("pointermove", (e) => {
    if (!isDragging || e.pointerId !== activePointerId) return;
    const h = getSheetHeight();
    const minPx = 0;
    const maxPx = h * DETENTS.collapsed;
    const rawPx = baseTranslatePx + (e.clientY - startY);

    let finalPx = rawPx;
    if (rawPx < minPx) {
      finalPx = minPx - rubberband(minPx - rawPx, h);
    } else if (rawPx > maxPx) {
      finalPx = maxPx + rubberband(rawPx - maxPx, h);
    }

    // Write transform directly on sheet element (never a parent CSS variable)
    sheetEl.style.transform = `translateY(${finalPx.toFixed(1)}px)`;

    const now = performance.now();
    history.push({ y: e.clientY, t: now });
    if (history.length > 5) history.shift();
  });

  function finishDrag(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;

    const h = getSheetHeight();
    const rawPx = baseTranslatePx + (e.clientY - startY);

    // Compute release velocity (px/s)
    let velocityPxPerSec = 0;
    if (history.length >= 2) {
      const first = history[0];
      const last = history[history.length - 1];
      const dt = Math.max(8, last.t - first.t);
      velocityPxPerSec = ((last.y - first.y) / dt) * 1000;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const projectedPx = reduceMotion ? rawPx : rawPx + project(velocityPxPerSec);

    let bestSnap = "mid";
    let bestDist = Infinity;
    for (const [name, ratio] of Object.entries(DETENTS)) {
      const targetPx = ratio * h;
      const d = Math.abs(projectedPx - targetPx);
      if (d < bestDist) {
        bestDist = d;
        bestSnap = name;
      }
    }

    snapTo(bestSnap);
  }

  handleEl.addEventListener("pointerup", finishDrag);
  handleEl.addEventListener("pointercancel", finishDrag);

  // Tap grabber cycles mid <-> expanded for accessibility
  handleEl.addEventListener("click", () => {
    if (!isMobileViewport()) return;
    if (Math.abs(history.at(-1)?.y - startY || 0) > 6) return;
    snapTo(currentSnap === "expanded" ? "mid" : "expanded");
  });

  window.addEventListener("resize", () => {
    if (!isMobileViewport()) {
      sheetEl.style.transform = "";
    } else {
      snapTo(currentSnap);
    }
  });

  snapTo("mid");
  return { snapTo };
}
