/* ==========================================================================
   Discriminated Union State Store (write-swift value/enum modeling discipline)
   Replaces loose boolean flags with explicit mutually-exclusive route states.
   ========================================================================== */

export function createStore(initialState) {
  let state = structuredClone(initialState);
  const listeners = new Set();

  return {
    get() {
      return state;
    },
    set(updater) {
      const next = typeof updater === "function" ? updater(state) : { ...state, ...updater };
      state = next;
      for (const fn of listeners) {
        fn(state);
      }
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
}

/* RouteState discriminated union:
   - { kind: "idle" }
   - { kind: "calculating", startId, scenario }
   - { kind: "routed", result, activePreviewId }
   - { kind: "no_route", result }
   - { kind: "error", message }
*/
export const INITIAL_PLANNER_STATE = {
  dataMode: "demo",
  mapMode: "leaflet", // "svg" | "leaflet"
  scenarios: ["flooding", "typhoon", "earthquake", "landslide", "volcanic_eruption"],
  selectedScenario: "flooding",
  selectedStartId: null,
  locations: [],
  roads: [],
  announcements: [],
  usingFallbackData: false,
  routeState: { kind: "idle" }
};
