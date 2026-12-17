---
name: Barangay Sta. Cruz Evacuation Route Planner
description: Daylight-first 60-30-10 municipal evacuation route planning and road dispatch system for Barangay Sta. Cruz, Antipolo City
colors:
  cartographic-stone: "#e4e8ef"
  canvas-stone: "#eaedf2"
  surface-pure: "#ffffff"
  surface-panel: "#f4f6f9"
  surface-hover: "#eaeef4"
  rail-graphite: "#16181d"
  rail-surface: "#20232a"
  rail-ink: "#f2f4f8"
  rail-muted: "#bec6d4"
  ink-primary: "#16181d"
  ink-muted: "#4a5362"
  ink-subtle: "#5c6677"
  border-hairline: "#dde2ea"
  border-strong: "#c2cad6"
  signal-cobalt: "#0b57d0"
  signal-cobalt-hover: "#0846ab"
  signal-cobalt-tint: "#eef4fe"
  signal-cobalt-border: "#bfd6fb"
  passable-forest: "#1e6b43"
  passable-tint: "#edf6f1"
  passable-border: "#bce0cc"
  blocked-crimson: "#b42318"
  blocked-tint: "#fdf1f0"
  blocked-border: "#f4c3bf"
  unverified-ochre: "#694a10"
  unverified-stroke: "#7d8797"
  unverified-tint: "#faf5eb"
  unverified-border: "#e9d7b3"
typography:
  display:
    fontFamily: "Public Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Public Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.18
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Public Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 500
    lineHeight: 1.25
  body:
    fontFamily: "Public Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: "Public Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "Public Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "Public Sans, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  2xs: "3px"
  xs: "6px"
  sm: "8px"
  md: "10px"
  lg: "14px"
  pill: "999px"
spacing:
  1: "4px"
  2: "8px"
  3: "12px"
  4: "16px"
  5: "20px"
  6: "24px"
  8: "32px"
  10: "40px"
components:
  button-primary:
    backgroundColor: "{colors.signal-cobalt}"
    textColor: "{colors.surface-pure}"
    rounded: "{rounded.sm}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.signal-cobalt-hover}"
  button-secondary:
    backgroundColor: "{colors.surface-pure}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.sm}"
    padding: "10px 20px"
  button-danger:
    backgroundColor: "{colors.blocked-crimson}"
    textColor: "{colors.surface-pure}"
    rounded: "{rounded.sm}"
    padding: "10px 20px"
  card-surface:
    backgroundColor: "{colors.surface-pure}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "20px"
  chip-passable:
    backgroundColor: "{colors.passable-tint}"
    textColor: "{colors.passable-forest}"
    rounded: "{rounded.xs}"
    padding: "2px 8px"
  chip-blocked:
    backgroundColor: "{colors.blocked-tint}"
    textColor: "{colors.blocked-crimson}"
    rounded: "{rounded.xs}"
    padding: "2px 8px"
  chip-unknown:
    backgroundColor: "{colors.unverified-tint}"
    textColor: "{colors.unverified-ochre}"
    rounded: "{rounded.xs}"
    padding: "2px 8px"
---

# Design System: Barangay Sta. Cruz Evacuation Route Planner

<!-- impeccable:design-map -->
Name: Barangay Sta. Cruz Evacuation Route Planner
Colors: primary: signal-cobalt #0b57d0; secondary: passable-forest #1e6b43; tertiary: unverified-ochre #694a10; neutral: cartographic-stone #e4e8ef; secondary: blocked-crimson #b42318 (+1 more in the sidecar)
Fonts: Public Sans (display, headline, title, body, small, label, caption)
Spacing: 1 4px, 2 8px, 3 12px, 4 16px, 5 20px, 6 24px, 8 32px, 10 40px
Radius: 2xs 3px, xs 6px, sm 8px, md 10px, lg 14px, pill 999px
North Star: "The Daylight Cartographic Dispatch"
Rules:
- The 60-30-10 Proportion Rule. Neutral stone grounds hold ~60% of the viewport, white structural panels plus graphite navigation hold ~30%, and Signal Cobalt (`#0b57d0`) never exceeds 10% of screen area so the evacuation path pops immediately.
- The Double-Encoding Without Dots Rule. Road accessibility is communicated by both stroke geometry and iconography—solid green for passable, gapped crimson with a cross badge for blocked, thin solid slate for unverified—never decorative dotted lines.
- The Sentence Case & Two-Weight Rule. Every heading, navigation link, table header, chip, and button uses sentence case with `400` or `500` weight (`600` only on `h1` and the hero meter readout); uppercase kickers and `700`+ UI labels are prohibited.
- The Right-Aligned Tabular Rule. Every distance column, cumulative step meter post, and count uses `font-variant-numeric: tabular-nums` and right-aligns in tables and lists so digits line up vertically.
- (+1 more)
Elevation:
- Floating Chrome: 0 0 0 1px rgba(22, 24, 29, 0.06), 0 2px 4px rgba(22, 24, 29, 0.05), 0 12px 24px -6px rgba(22, 24, 29, 0.12)
- Bottom Sheet: 0 -1px 0 0 rgba(22, 24, 29, 0.08), 0 -4px 10px rgba(22, 24, 29, 0.05), 0 -16px 28px -6px rgba(22, 24, 29, 0.12)
Don't:
- Don't add GPS/live-geolocation buttons, `navigator.geolocation` calls, shelter capacity meters, or guaranteed-safety claims anywhere in the interface.
- Don't stack horizontal and vertical navigation bars on the same screen or repeat active-filter metadata inside every table row.
- Don't use Title Case on buttons/headings, uppercase eyebrow kickers, middle-dot metadata chains, decorative dotted lines, or emoji icons.
Full: .impeccable/design-full.md (read a section when you need its detail)
