// ui.js — the few behaviours the diverfeed kit needs. Optional.
// The real app draws every screen from src/app.mjs; these stand in for it on
// static pages: a cursor that taps and keys move, pages that turn, the
// actions menu, and dots that hide when they do not fit.
const ui = {
  // Theme: ui.setTheme("system" | "light" | "dark"). The app follows the
  // system; forcing one is for previews. Remembered across visits.
  setTheme(mode) {
    if (mode !== "light" && mode !== "dark") mode = "system";
    if (mode === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.dataset.theme = mode;
    try { localStorage.setItem("diverfeed-theme", mode); } catch (e) {}
    document.querySelectorAll("[data-theme-select]").forEach((s) => { s.value = mode; });
  },

  // <select data-theme-select> with System / Light / Dark.
  initTheme(root = document) {
    let saved = "system";
    try { saved = localStorage.getItem("diverfeed-theme") || "system"; } catch (e) {}
    ui.setTheme(saved);
    root.querySelectorAll("[data-theme-select]").forEach((s) => {
      s.addEventListener("change", () => ui.setTheme(s.value));
    });
  },

  // Puts the cursor (">") on a .row.choice and keeps it in the middle of its
  // scroller, as the terminal does.
  moveCursor(row) {
    const list = row.closest("[data-rows]") || row.parentElement;
    list.querySelectorAll(".row.choice").forEach((r) => {
      const cursor = r.querySelector(".cursor");
      if (cursor) cursor.textContent = r === row ? ">" : "";
    });
    const box = row.closest(".scroller, .menu");
    if (box && box.scrollHeight > box.clientHeight) box.scrollTop = row.offsetTop - (box.clientHeight - row.offsetHeight) / 2;
  },
  cursorRow(list) {
    return [...list.querySelectorAll(".row.choice")].find((r) => r.querySelector(".cursor")?.textContent === ">");
  },

  // [data-rows]: a tap on a row moves the cursor there; a tap on the row
  // under the cursor opens it (its data-go page, or a "choose" event).
  // Give tappable rows the .tap class, as the app does.
  initRows(root = document) {
    root.querySelectorAll("[data-rows]").forEach((list) => {
      list.addEventListener("click", (e) => {
        const row = e.target.closest(".row.choice");
        if (!row || !list.contains(row)) return;
        if (ui.cursorRow(list) === row) ui.choose(row);
        else ui.moveCursor(row);
      });
      list.addEventListener("contextmenu", (e) => {
        const row = e.target.closest(".row.choice");
        const page = list.closest("[data-page]") || list.closest(".app");
        if (!row || !page?.querySelector(".menu")) return;
        e.preventDefault();
        ui.moveCursor(row);
        ui.toggleMenu(page, true);
      });
    });
  },
  choose(row) {
    if (row.dataset.go) ui.go(row.closest(".app"), row.dataset.go, 1);
    row.dispatchEvent(new CustomEvent("choose", { bubbles: true }));
  },

  // .app holding pages (<section data-page="list">): [data-go="name"] shows
  // that page; data-dir="-1" turns back. The app's data-animation is
  // "slide" (default), "fade" or "off".
  go(app, name, direction = 1) {
    const page = app?.querySelector(`[data-page="${name}"]`);
    if (!page) return;
    app.querySelectorAll("[data-page]").forEach((p) => { p.hidden = p !== page; });
    ui.toggleMenu(page, false);
    const moving = page.querySelector(".post:not([hidden])") || page.querySelector(".scroller");
    const animation = app.dataset.animation || "slide";
    if (moving && animation !== "off") {
      moving.classList.remove("turn-in", "turn-back", "turn-fade");
      void moving.offsetWidth;
      moving.classList.add(animation === "fade" ? "turn-fade" : direction > 0 ? "turn-in" : "turn-back");
    }
    ui.fitDots(page);
  },
  initPages(root = document) {
    root.querySelectorAll("[data-go]:not(.row)").forEach((el) => {
      el.addEventListener("click", () => ui.go(el.closest(".app"), el.dataset.go, Number(el.dataset.dir || 1)));
    });
  },

  // The actions menu: a .menu inside .under, opened by [data-menu-toggle]
  // (the foot's "more"), a hold or right-click on a row, or the . key.
  // A tap on a menu row, or on the page behind it, closes it.
  toggleMenu(page, open) {
    const menu = page?.querySelector(".menu");
    if (!menu) return;
    const show = open ?? menu.hidden;
    menu.hidden = !show;
    page.querySelector(".screen")?.classList.toggle("behind", show);
  },
  initMenus(root = document) {
    root.querySelectorAll("[data-menu-toggle]").forEach((btn) => {
      btn.addEventListener("click", (e) => { e.stopPropagation(); ui.toggleMenu(btn.closest("[data-page]") || btn.closest(".app")); });
    });
    root.querySelectorAll(".menu").forEach((menu) => {
      const page = menu.closest("[data-page]") || menu.closest(".app");
      menu.addEventListener("click", (e) => { if (e.target.closest(".row.choice")) ui.toggleMenu(page, false); });
      page?.querySelector(".screen")?.addEventListener("click", (e) => {
        if (menu.hidden) return;
        e.preventDefault(); e.stopPropagation();
        ui.toggleMenu(page, false);
      }, true);
    });
  },

  // Keys on an .app[data-keys], as in the terminal: ↑ ↓ or j k move, enter
  // or → opens, ← goes back, . opens the actions menu.
  initKeys(root = document) {
    root.querySelectorAll(".app[data-keys]").forEach((app) => {
      document.addEventListener("keydown", (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea, select")) return;
        const page = [...app.querySelectorAll("[data-page]")].find((p) => !p.hidden) || app;
        const menu = page.querySelector(".menu:not([hidden])");
        const list = menu || page.querySelector("[data-rows]");
        const at = list && ui.cursorRow(list);
        const rows = list ? [...list.querySelectorAll(".row.choice")] : [];
        const step = (d) => { const next = rows[Math.max(0, Math.min(rows.length - 1, rows.indexOf(at) + d))]; if (next) ui.moveCursor(next); };
        const key = e.key;
        if (key === "ArrowDown" || key === "j") step(1);
        else if (key === "ArrowUp" || key === "k") step(-1);
        else if ((key === "Enter" || key === "ArrowRight") && at) { if (menu) { ui.toggleMenu(page, false); } else ui.choose(at); }
        else if (key === "ArrowRight") page.querySelector(".page-go-forward")?.click();
        else if (key === "ArrowLeft" || key === "Escape") { if (menu) ui.toggleMenu(page, false); else page.querySelector(".page-go-back")?.click(); }
        else if (key === ".") ui.toggleMenu(page);
        else return;
        e.preventDefault();
      });
    });
  },

  // The dots show only where they all fit beside the foot's links.
  fitDots(root = document) {
    root.querySelectorAll(".page-nav .dots").forEach((dots) => {
      if (dots.style.visibility) dots.style.removeProperty("visibility");
      if (dots.scrollWidth > dots.clientWidth) dots.style.visibility = "hidden";
    });
  },
};

document.addEventListener("DOMContentLoaded", () => {
  ui.initTheme(); ui.initRows(); ui.initPages(); ui.initMenus(); ui.initKeys(); ui.fitDots();
  addEventListener("resize", () => ui.fitDots());
});
