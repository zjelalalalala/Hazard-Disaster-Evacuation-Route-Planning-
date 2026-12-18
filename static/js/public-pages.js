/* ==========================================================================
   Public Resident Controllers: Hazard Reporting & Official Advisories
   ========================================================================== */

import { api } from "./api.js";
import { createSchematicMap } from "./map-svg.js";
import { icon, SCENARIO_META, formatScenario, formatDistance, escapeHtml } from "./icons.js";
import { toast } from "./toast.js";

export async function initReportHazardPage() {
  const form = document.getElementById("hazard-report-form");
  const roadSelect = document.getElementById("report-road-select");
  const scenarioSelect = document.getElementById("report-scenario-select");
  const observedInput = document.getElementById("report-observed-input");
  const descInput = document.getElementById("report-description-input");
  const nameInput = document.getElementById("report-submitter-input");
  const svgEl = document.getElementById("report-picker-svg");
  const confirmBox = document.getElementById("report-confirmation-box");
  if (!form || !roadSelect) return;

  const params = new URLSearchParams(window.location.search);
  const initialScenario = params.get("scenario") || "flooding";
  const initialRoadId = params.get("road_id");

  if (scenarioSelect && SCENARIO_META[initialScenario]) {
    scenarioSelect.value = initialScenario;
  }

  if (observedInput && !observedInput.value) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    observedInput.value = now.toISOString().slice(0, 16);
  }

  let graph = await api.getGraph(scenarioSelect?.value || "flooding");
  const locMap = new Map(graph.locations.map((l) => [Number(l.location_id), l]));
  const sampleStrip = document.getElementById("sample-data-strip");
  if (sampleStrip) {
    sampleStrip.hidden = !graph.locations.some((l) => Number(l.is_sample) === 1);
  }

  const miniMap = createSchematicMap(svgEl, {
    onSelectEdge: (road) => {
      roadSelect.value = String(road.road_id);
      clearFieldError(roadSelect);
      syncMiniMap(Number(road.road_id));
      toast.info(`Selected road #${road.road_id}`, { duration: 2000 });
    }
  });

  function populateRoadOptions(selectedId) {
    roadSelect.innerHTML =
      `<option value="">Select road segment</option>` +
      graph.roads
        .map((r) => {
          const a = locMap.get(Number(r.location_a))?.name || `Node #${r.location_a}`;
          const b = locMap.get(Number(r.location_b))?.name || `Node #${r.location_b}`;
          const sel = Number(selectedId) === Number(r.road_id) ? "selected" : "";
          return `<option value="${r.road_id}" ${sel}>${escapeHtml(a)} – ${escapeHtml(b)} (${formatDistance(r.distance_m)})</option>`;
        })
        .join("");
  }

  function syncMiniMap(selectedRoadId) {
    miniMap?.render({
      locations: graph.locations,
      roads: graph.roads,
      selectedRoadId
    });
  }

  populateRoadOptions(initialRoadId);
  syncMiniMap(initialRoadId ? Number(initialRoadId) : null);

  roadSelect.addEventListener("change", () => {
    clearFieldError(roadSelect);
    syncMiniMap(Number(roadSelect.value) || null);
  });

  scenarioSelect?.addEventListener("change", async () => {
    graph = await api.getGraph(scenarioSelect.value);
    syncMiniMap(Number(roadSelect.value) || null);
  });

  descInput?.addEventListener("input", () => clearFieldError(descInput));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let hasError = false;

    if (!roadSelect.value) {
      setFieldError(roadSelect, "Select the affected road from the list or click it on the map");
      hasError = true;
    }
    if (!descInput.value.trim() || descInput.value.trim().length < 10) {
      setFieldError(descInput, "Describe what is blocking the road (at least 10 characters)");
      hasError = true;
    }
    if (hasError) return;

    try {
      const created = await api.submitHazardReport({
        road_id: Number(roadSelect.value),
        hazard_type: scenarioSelect.value,
        description: descInput.value.trim(),
        observed_at: observedInput.value,
        submitted_by: nameInput.value.trim() || "Barangay Sta. Cruz resident"
      });

      toast.success(`Report #${created.report_id} sent`, {
        description: "Saved as pending for administrator verification"
      });

      if (confirmBox) {
        confirmBox.hidden = false;
        confirmBox.innerHTML = `
          <strong>Report #${created.report_id} saved as pending review.</strong>
          Authorized Barangay Sta. Cruz personnel will verify it before changing ${escapeHtml(formatScenario(scenarioSelect.value))} routes.
        `;
      }
      descInput.value = "";
    } catch (err) {
      toast.error(err.message || "Unable to submit hazard report");
    }
  });
}

function setFieldError(inputEl, message) {
  inputEl.setAttribute("aria-invalid", "true");
  let err = inputEl.parentElement.querySelector(".field-error");
  if (!err) {
    err = document.createElement("p");
    err.className = "field-error";
    inputEl.parentElement.appendChild(err);
  }
  err.innerHTML = `${icon("warning", 14)} <span>${escapeHtml(message)}</span>`;
}

function clearFieldError(inputEl) {
  inputEl.removeAttribute("aria-invalid");
  inputEl.parentElement.querySelector(".field-error")?.remove();
}

/* Public Disaster Announcements Feed (announcements.html — Read Mode, Tip 19 3-part empty state) */
export async function initAnnouncementsPage() {
  const filterBar = document.getElementById("announcements-filter-bar");
  const feedEl = document.getElementById("announcements-feed");
  const sampleStrip = document.getElementById("sample-data-strip");
  const sampleNote = document.getElementById("announcements-sample-note");
  if (!feedEl) return;

  const graphCheck = await api.getGraph("flooding");
  const isSampleEnv = Boolean(graphCheck.locations.some((l) => Number(l.is_sample) === 1));
  if (sampleStrip) sampleStrip.hidden = !isSampleEnv;
  if (sampleNote) sampleNote.hidden = !isSampleEnv;

  const params = new URLSearchParams(window.location.search);
  let activeScenario = params.get("scenario") || "all";

  const scenarios = ["all", "flooding", "typhoon", "earthquake", "landslide", "volcanic_eruption"];

  async function render() {
    if (filterBar) {
      filterBar.innerHTML = `<div class="scenario-tabs">${scenarios
        .map((sc) => {
          const active = sc === activeScenario;
          const label = sc === "all" ? "All scenarios" : formatScenario(sc);
          return `
            <button type="button" class="scenario-btn ${active ? "is-selected" : ""}"
                    data-filter-scenario="${sc}" aria-pressed="${active ? "true" : "false"}">
              ${sc !== "all" ? icon(SCENARIO_META[sc]?.icon || "info", 14) : ""}
              <span>${escapeHtml(label)}</span>
            </button>
          `;
        })
        .join("")}</div>`;

      filterBar.querySelectorAll("[data-filter-scenario]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeScenario = btn.dataset.filterScenario;
          const url = new URL(window.location.href);
          if (activeScenario === "all") url.searchParams.delete("scenario");
          else url.searchParams.set("scenario", activeScenario);
          window.history.replaceState({}, "", url.toString());
          render();
        });
      });
    }

    const items = await api.getAnnouncements(activeScenario);
    if (items.length === 0) {
      const isFiltered = activeScenario !== "all";
      feedEl.innerHTML = `
        <div class="card">
          <h2>${isFiltered ? `No ${escapeHtml(formatScenario(activeScenario).toLowerCase())} advisories` : "No published advisories yet"}</h2>
          <p style="margin-top:6px;color:var(--color-ink-muted);max-width:52ch;">
            ${
              isFiltered
                ? "No road closure or evacuation bulletins match this scenario filter."
                : "Official road closure bulletins and evacuation notices from Barangay Sta. Cruz personnel appear here."
            }
          </p>
          <div style="margin-top:16px;">
            ${
              isFiltered
                ? `<button type="button" class="btn btn--secondary btn--compact" id="clear-advisory-filter">Clear filter</button>`
                : `<a class="btn btn--primary btn--compact" href="/">Open route planner</a>`
            }
          </div>
        </div>
      `;
      document.getElementById("clear-advisory-filter")?.addEventListener("click", () => {
        activeScenario = "all";
        render();
      });
      return;
    }

    feedEl.innerHTML = items
      .map((item) => {
        const dt = formatAdvisoryDate(item.published_at);
        return `
          <article class="advisory-card">
            <div class="advisory-meta">
              <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="status-chip status-chip--neutral">${escapeHtml(formatScenario(item.scenario))}</span>
                ${isSampleEnv ? `<span class="status-chip status-chip--unknown">Sample advisory</span>` : ""}
              </div>
              <time datetime="${escapeHtml(item.published_at)}">${escapeHtml(dt)}</time>
            </div>
            <h2 style="overflow-wrap:anywhere;">${escapeHtml(item.title)}</h2>
            <p class="advisory-prose">${escapeHtml(item.message)}</p>
            <div style="padding-top:4px;">
              <a class="btn btn--secondary btn--compact" href="/?scenario=${encodeURIComponent(item.scenario)}">
                Plan ${escapeHtml(formatScenario(item.scenario).toLowerCase())} route
              </a>
            </div>
          </article>
        `;
      })
      .join("");
  }

  await render();
}

function formatAdvisoryDate(iso) {
  if (!iso) return "Published recently";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(d);
}
