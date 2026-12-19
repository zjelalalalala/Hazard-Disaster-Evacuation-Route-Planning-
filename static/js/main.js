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
  const saved = document.documentElement.dataset.theme;
  const initial = saved === "dark" ? "dark" : "light";
  applyTheme(initial);

  const toggle = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(THEME_KEY, next); } catch {}
    applyTheme(next);
  };

  document.getElementById("theme-toggle-btn")?.addEventListener("click", toggle);
  document.querySelectorAll("[data-admin-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", toggle);
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const color = theme === "dark" ? "#212121" : "#ffffff";
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute("content", color);
  });
  const btn = document.getElementById("theme-toggle-btn");
  if (btn) {
    btn.innerHTML = theme === "dark" ? icon("sun", 21) : icon("moon", 21);
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
}

function initDialogs() {
  for (const dialog of document.querySelectorAll(".app-dialog")) {
    const close = dialog.querySelector("[data-close]");
    close.innerHTML = icon("close", 21);
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
  }
  document.getElementById("mobile-nav-toggle")?.addEventListener("click", () => {
    document.getElementById("nav-drawer").showModal();
  });
  document.getElementById("layers-btn")?.addEventListener("click", () => {
    document.getElementById("layers-dialog").showModal();
  });
}

/* Dev-only break-ui switcher (activates when ?data= or ?dev=1 is present) */
function initBreakUiSwitcher() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has("data") && !params.has("dev")) return;

  const active = getActiveDataMode();
  if (active === "sample") return;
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

function initServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initDialogs();
  initBreakUiSwitcher();
  initAdminLogout();
  initServiceWorker();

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
