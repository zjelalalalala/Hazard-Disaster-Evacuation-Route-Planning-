/* ==========================================================================
   Main Frontend Bootstrap — Daylight-First Theme, Mobile Nav, break-ui Toggle
   ========================================================================== */

import { icon } from "./icons.js";
import { getActiveDataMode, api } from "./api.js";
import { initPlannerPage, initPrintableResultsPage } from "./planner.js";
import { initReportHazardPage, initAnnouncementsPage } from "./public-pages.js";
import {
  initAdminLoginPage,
  initAdminDashboardPage,
  initManageLocationsPage,
  initAdminReportsPage,
  initAdminAnnouncementsPage
} from "./admin.js";

const THEME_KEY = "brgy_stacruz_theme_v2";

function initTheme() {
  // Daylight-first by commitment (prevents 90% dark-navy dashboard default)
  const saved = localStorage.getItem(THEME_KEY);
  const initial = saved === "dark" ? "dark" : "light";
  applyTheme(initial);

  const toggle = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  };

  document.getElementById("theme-toggle-btn")?.addEventListener("click", toggle);
  document.querySelectorAll("[data-admin-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", toggle);
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const color = theme === "dark" ? "#0f1013" : "#16181d";
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute("content", color);
  });
  const btn = document.getElementById("theme-toggle-btn");
  if (btn) {
    btn.innerHTML = theme === "dark" ? icon("sun", 16) : icon("moon", 16);
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
}

function initMobileNav() {
  const toggle = document.getElementById("mobile-nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.innerHTML = open ? icon("close", 18) : icon("menu", 18);
  });
}

/* Dev-only break-ui switcher (activates when ?data= or ?dev=1 is present) */
function initBreakUiSwitcher() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has("data") && !params.has("dev")) return;

  const active = getActiveDataMode();
  const modes = [
    { id: "demo", label: "Demo data" },
    { id: "worst", label: "Worst case" },
    { id: "empty", label: "Empty" },
    { id: "one", label: "One" },
    { id: "huge", label: "1,000 rows" }
  ];

  const bar = document.createElement("div");
  bar.className = "dev-switcher";
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Dataset switcher");
  bar.innerHTML = `
    <span class="dev-switcher-label">Data</span>
    ${modes
      .map(
        (m) => `
      <button type="button" class="${m.id === active ? "is-active" : ""}" data-fixture-mode="${m.id}"
              aria-pressed="${m.id === active ? "true" : "false"}">
        ${m.label}
      </button>`
      )
      .join("")}
  `;

  bar.querySelectorAll("[data-fixture-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const url = new URL(window.location.href);
      url.searchParams.set("data", btn.dataset.fixtureMode);
      window.location.assign(url.toString());
    });
  });

  document.body.appendChild(bar);
}

async function initAdminLogout() {
  const logoutBtn = document.getElementById("admin-logout-btn");
  if (!logoutBtn) return;
  logoutBtn.addEventListener("click", async () => {
    await api.logoutAdmin();
    window.location.assign("/admin/login");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initMobileNav();
  initBreakUiSwitcher();
  initAdminLogout();

  const page = document.body.dataset.page;
  if (page === "planner") initPlannerPage();
  else if (page === "results") initPrintableResultsPage();
  else if (page === "report-hazard") initReportHazardPage();
  else if (page === "announcements") initAnnouncementsPage();
  else if (page === "login") initAdminLoginPage();
  else if (page === "admin-roads") initAdminDashboardPage();
  else if (page === "admin-locations") initManageLocationsPage();
  else if (page === "admin-reports") initAdminReportsPage();
  else if (page === "admin-announcements") initAdminAnnouncementsPage();
});
