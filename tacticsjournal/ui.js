// ui.js — the few behaviours the Tactics Journal kit needs. Optional.
const ui = {
  // Theme: ui.setTheme("system" | "light" | "dark"). Remembered across visits.
  setTheme(mode) {
    if (mode !== "light" && mode !== "dark") mode = "system";
    if (mode === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.dataset.theme = mode;
    try { localStorage.setItem("tj-theme", mode); } catch (e) {}
    document.querySelectorAll("[data-theme-select]").forEach((s) => { s.value = mode; });
  },

  // Theme setting: <select data-theme-select> with System / Light / Dark
  initTheme(root = document) {
    let saved = "system";
    try { saved = localStorage.getItem("tj-theme") || "system"; } catch (e) {}
    ui.setTheme(saved);
    root.querySelectorAll("[data-theme-select]").forEach((s) => {
      s.addEventListener("change", () => ui.setTheme(s.value));
    });
  },

  // Segmented filter: <div class="archive-filter"> of .archive-filter-btn.
  // Keeps .active and aria-pressed in sync and fires "change" with the
  // button's data-filter. With data-filter-target="#list", rows carrying
  // data-archive-type are hidden unless they match (or the filter is "all").
  initFilters(root = document) {
    root.querySelectorAll(".archive-filter").forEach((group) => {
      const buttons = [...group.querySelectorAll(".archive-filter-btn")];
      const target = group.dataset.filterTarget && document.querySelector(group.dataset.filterTarget);
      const apply = (btn) => {
        buttons.forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        const value = btn.dataset.filter || btn.textContent.trim().toLowerCase();
        if (target) {
          target.querySelectorAll("[data-archive-type]").forEach((row) => {
            row.hidden = value !== "all" && row.dataset.archiveType !== value;
          });
        }
        group.dispatchEvent(new CustomEvent("change", { detail: value }));
      };
      buttons.forEach((b) => b.addEventListener("click", () => apply(b)));
      const current = buttons.find((b) => b.classList.contains("active"));
      if (current && target) apply(current);
    });
  },

  // Close the mobile menu (<details class="site-menu">) on Escape or outside click
  initMenu(root = document) {
    root.querySelectorAll(".site-menu").forEach((menu) => {
      document.addEventListener("click", (e) => { if (!menu.contains(e.target)) menu.removeAttribute("open"); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") menu.removeAttribute("open"); });
    });
  },
};

document.addEventListener("DOMContentLoaded", () => { ui.initTheme(); ui.initFilters(); ui.initMenu(); });
