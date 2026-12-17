/* ==========================================================================
   Sonner-Inspired Toast Manager (ask-sonner + emil-design-eng + gestures)
   - Single root #toaster mount
   - CSS transitions (400ms ease), never @keyframes, so rapid updates retarget
   - Auto-pauses timers on pointer hover or hidden browser tab
   - Velocity-aware swipe-to-dismiss (> 0.11 px/ms) + Undo action support
   ========================================================================== */

import { icon, escapeHtml } from "./icons.js";

const activeToasts = new Map();
let seq = 0;

function getRegion() {
  let region = document.getElementById("toaster");
  if (!region) {
    region = document.createElement("div");
    region.id = "toaster";
    region.className = "toaster-region";
    region.setAttribute("aria-live", "polite");
    region.setAttribute("aria-atomic", "false");
    document.body.appendChild(region);
  }
  return region;
}

function iconForVariant(variant) {
  if (variant === "success") return icon("passable", 18);
  if (variant === "error") return icon("blocked", 18);
  if (variant === "warning") return icon("warning", 18);
  return icon("info", 18);
}

export function dismissToast(id) {
  const entry = activeToasts.get(id);
  if (!entry) return;
  clearTimeout(entry.timer);
  entry.el.dataset.closing = "true";
  activeToasts.delete(id);
  setTimeout(() => {
    entry.el.remove();
  }, 380);
}

export function toast(title, options = {}) {
  const region = getRegion();
  const id = options.id || `t-${++seq}`;
  const variant = options.variant || "info";
  const duration = options.duration ?? 4500;
  const description = options.description || "";
  const action = options.action || null;

  let entry = activeToasts.get(id);
  const html = `
    <div class="toast-body">
      <span class="toast-icon">${iconForVariant(variant)}</span>
      <div>
        <div class="toast-title">${escapeHtml(title)}</div>
        ${description ? `<div class="toast-desc">${escapeHtml(description)}</div>` : ""}
      </div>
    </div>
    <div class="toast-actions">
      ${action ? `<button type="button" class="toast-action-btn" data-toast-action>${escapeHtml(action.label)}</button>` : ""}
      <button type="button" class="toast-action-btn" aria-label="Dismiss notification" data-toast-close>${icon("close", 14)}</button>
    </div>
  `;

  if (entry) {
    clearTimeout(entry.timer);
    entry.el.className = `toast-card toast-card--${variant}`;
    entry.el.innerHTML = html;
  } else {
    const el = document.createElement("div");
    el.className = `toast-card toast-card--${variant}`;
    el.setAttribute("role", variant === "error" ? "alert" : "status");
    el.innerHTML = html;
    region.appendChild(el);
    entry = { el, timer: null, remaining: duration, startedAt: Date.now() };
    activeToasts.set(id, entry);
    bindToastInteractions(id, entry);
  }

  wireButtons(id, entry, action);
  scheduleAutoClose(id, entry, duration);
  return id;
}

function wireButtons(id, entry, action) {
  const closeBtn = entry.el.querySelector("[data-toast-close]");
  if (closeBtn) {
    closeBtn.onclick = () => dismissToast(id);
  }
  const actionBtn = entry.el.querySelector("[data-toast-action]");
  if (actionBtn && action?.onClick) {
    actionBtn.onclick = (ev) => {
      action.onClick(ev);
      if (!ev.defaultPrevented) dismissToast(id);
    };
  }
}

function scheduleAutoClose(id, entry, duration) {
  if (!Number.isFinite(duration) || duration <= 0) return;
  entry.remaining = duration;
  entry.startedAt = Date.now();
  entry.timer = setTimeout(() => dismissToast(id), duration);
}

function bindToastInteractions(id, entry) {
  const { el } = entry;
  let dragStartY = 0;
  let dragStartTime = 0;
  let dragging = false;

  el.addEventListener("pointerenter", () => {
    if (entry.timer) {
      clearTimeout(entry.timer);
      entry.timer = null;
      entry.remaining = Math.max(800, entry.remaining - (Date.now() - entry.startedAt));
    }
  });

  el.addEventListener("pointerleave", () => {
    if (!entry.timer && Number.isFinite(entry.remaining)) {
      entry.startedAt = Date.now();
      entry.timer = setTimeout(() => dismissToast(id), entry.remaining);
    }
  });

  // Swipe down to dismiss (spatial consistency: enters from bottom, exits downward)
  el.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    dragging = true;
    dragStartY = e.clientY;
    dragStartTime = Date.now();
    el.style.transition = "none";
    el.setPointerCapture(e.pointerId);
  });

  el.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dy = e.clientY - dragStartY;
    const clamped = dy < 0 ? dy * 0.2 : dy; // Rubber-band upward, 1:1 downward
    el.style.transform = `translateY(${clamped}px)`;
  });

  el.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    el.style.transition = "";
    const dy = e.clientY - dragStartY;
    const elapsed = Math.max(1, Date.now() - dragStartTime);
    const velocity = dy / elapsed;
    if (dy > 44 || velocity > 0.11) {
      dismissToast(id);
    } else {
      el.style.transform = "";
    }
  });
}

document.addEventListener("visibilitychange", () => {
  for (const [id, entry] of activeToasts.entries()) {
    if (document.hidden && entry.timer) {
      clearTimeout(entry.timer);
      entry.timer = null;
      entry.remaining = Math.max(800, entry.remaining - (Date.now() - entry.startedAt));
    } else if (!document.hidden && !entry.timer && Number.isFinite(entry.remaining)) {
      entry.startedAt = Date.now();
      entry.timer = setTimeout(() => dismissToast(id), entry.remaining);
    }
  }
});

toast.success = (title, opts = {}) => toast(title, { ...opts, variant: "success" });
toast.error = (title, opts = {}) => toast(title, { ...opts, variant: "error" });
toast.warning = (title, opts = {}) => toast(title, { ...opts, variant: "warning" });
toast.info = (title, opts = {}) => toast(title, { ...opts, variant: "info" });
