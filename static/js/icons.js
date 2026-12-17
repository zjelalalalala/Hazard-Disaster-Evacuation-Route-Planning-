/* ==========================================================================
   1.5px Stroke Line Icon Set (charles-unslop Pass 3: matched to 400/500 type)
   ========================================================================== */

const SVG_ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

export const PATHS = {
  flooding: '<path d="M2 15c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><path d="M2 19.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><path d="M12 3v7"/><path d="m8.5 7.5 3.5 3.5 3.5-3.5"/>',
  typhoon: '<path d="M12 12a3 3 0 1 0 0-6 9 9 0 0 0-9 9c0 3.5 2.5 6 6 6"/><path d="M12 12a3 3 0 1 0 0 6 9 9 0 0 0 9-9c0-3.5-2.5-6-6-6"/>',
  earthquake: '<path d="M2 12h4l2.5-6 4 12 3-8 2.5 2H22"/>',
  landslide: '<path d="M3 20h18L13 5 3 20Z"/><circle cx="18.5" cy="10.5" r="1.5"/><circle cx="16.5" cy="6.5" r="1"/>',
  volcanic_eruption: '<path d="m4 20 5-9h6l5 9H4Z"/><path d="M9.5 11c0-2.5-2-4-2-6"/><path d="M12 11V3"/><path d="M14.5 11c0-2.5 2-4 2-6"/>',
  shelter: '<path d="M12 3 4 7v6c0 5 3.5 7.8 8 9 4.5-1.2 8-4 8-9V7l-8-4Z"/><path d="m9 12 3-2.5 3 2.5"/><path d="M10 11.5V15h4v-3.5"/>',
  startPin: '<path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z"/><circle cx="12" cy="11" r="2.2"/>',
  pinDrop: '<path d="M12 20s-5.5-4.8-5.5-9.2a5.5 5.5 0 1 1 11 0C17.5 15.2 12 20 12 20Z"/><path d="M12 8.5v4.5"/><path d="M9.75 10.75h4.5"/><path d="M7 22h10"/>',
  trash: '<path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7"/>',
  passable: '<path d="M20 6 9 17l-5-5"/>',
  blocked: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6"/><path d="m15 9-6 6"/>',
  unknown: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 4.6 1.3c0 1.7-2.1 2-2.1 3.2"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>',
  warning: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4.5"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.5" r="0.6" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>'
};

export function icon(name, size = 16, className = "") {
  const inner = PATHS[name] || PATHS.info;
  const cls = className ? ` class="${className}"` : "";
  return `<svg width="${size}" height="${size}" ${SVG_ATTRS}${cls}>${inner}</svg>`;
}

export const SCENARIO_META = {
  flooding: { id: "flooding", label: "Flooding", icon: "flooding" },
  typhoon: { id: "typhoon", label: "Typhoon", icon: "typhoon" },
  earthquake: { id: "earthquake", label: "Earthquake", icon: "earthquake" },
  landslide: { id: "landslide", label: "Landslide", icon: "landslide" },
  volcanic_eruption: { id: "volcanic_eruption", label: "Volcanic eruption", icon: "volcanic_eruption" }
};

export const FACILITY_LABELS = {
  covered_court: "Covered court",
  school_building: "School building",
  multi_purpose_hall: "Multi-purpose hall",
  barangay_facility: "Barangay facility",
  chapel_center: "Chapel or parish center",
  open_space: "Open assembly space",
  other: "Other facility"
};

export function formatFacilityType(id) {
  return FACILITY_LABELS[id] || "Evacuation facility";
}

export function formatScenario(id) {
  return SCENARIO_META[id]?.label || id;
}

export function formatDistance(meters) {
  if (meters === null || meters === undefined || Number.isNaN(Number(meters))) {
    return "—";
  }
  const n = Number(meters);
  return `${new Intl.NumberFormat("en-PH", { maximumFractionDigits: 0 }).format(Math.round(n))} m`;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
