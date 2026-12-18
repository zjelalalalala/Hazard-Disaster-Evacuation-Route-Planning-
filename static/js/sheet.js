/* Drag at pointer speed, then project a short release velocity onto three stops. */
export function initMobileBottomSheet(sheet, handle) {
  const mobile = matchMedia("(max-width: 739px)");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const scroll = sheet.querySelector(".planner-rail-scroll");
  let snap = "mid";
  let drag;
  let moved = false;

  function stops(height) {
    const mid = sheet.dataset.hasOrigin !== "true" ? Math.max(height * .22, height - 610) : height * .34;
    return { expanded: 0, mid, collapsed: Math.max(0, height - 98) };
  }

  function snapTo(name, reframe = true) {
    snap = name;
    drag = null;
    sheet.classList.remove("is-dragging");
    const height = sheet.offsetHeight;
    const offset = mobile.matches ? stops(height)[snap] : 0;
    sheet.dataset.snap = mobile.matches ? snap : "desktop";
    sheet.style.transform = mobile.matches ? `translateY(${offset}px)` : "";
    sheet.style.setProperty("--sheet-offset", offset + "px");
    sheet.parentElement.style.setProperty("--sheet-visible", (mobile.matches ? height - offset : 0) + "px");
    handle.setAttribute("aria-label", snap === "expanded" ? "Minimize route panel" : "Expand route panel");
    scroll.inert = mobile.matches && snap === "collapsed";
    if (reframe) sheet.dispatchEvent(new Event("snap"));
  }

  handle.addEventListener("pointerdown", (event) => {
    if (!mobile.matches || drag || event.button !== 0) return;
    moved = false;
    const { clientY: y, pointerId: id } = event;
    const base = new DOMMatrixReadOnly(getComputedStyle(sheet).transform).m42;
    drag = { id, base, y, stops: stops(sheet.offsetHeight), samples: [] };
    sheet.classList.add("is-dragging");
    sheet.style.transform = `translateY(${base}px)`;
    handle.setPointerCapture(id);
  });
  handle.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.id) return;
    const dy = event.clientY - drag.y;
    moved ||= Math.abs(dy) > 5;
    const raw = drag.base + dy;
    const clamped = Math.max(0, Math.min(drag.stops.collapsed, raw));
    const offset = clamped + (raw - clamped) * .16;
    sheet.style.transform = `translateY(${offset}px)`;
    drag.samples.push({ y: event.clientY, time: event.timeStamp });
    if (drag.samples.length > 6) drag.samples.shift();
  });
  handle.addEventListener("pointerup", (event) => {
    if (event.pointerId !== drag?.id) return;
    const sample = drag.samples[0];
    const dt = event.timeStamp - sample?.time;
    const speed = !reduceMotion.matches && dt < 120 ? (event.clientY - sample.y) / Math.max(16, dt) : 0;
    const target = drag.base + event.clientY - drag.y + speed * 170;
    const distance = key => Math.abs(drag.stops[key] - target);
    const nearest = Object.keys(drag.stops).sort((a, b) => distance(a) - distance(b))[0];
    snapTo(moved ? nearest : snap, moved && nearest !== snap);
  });
  handle.addEventListener("lostpointercapture", () => { if (drag) snapTo(snap); });
  handle.addEventListener("click", event => {
    if (event.detail && moved) return;
    snapTo(snap === "expanded" ? "collapsed" : snap === "collapsed" ? "mid" : "expanded");
  });
  window.addEventListener("resize", () => snapTo(snap));
  snapTo("mid");
  return { snapTo };
}
