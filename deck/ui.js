// ui.js — the few behaviours the Deck kit needs. Optional.
const ui = {
  // Theme: ui.setTheme("system" | "light" | "dark"). Remembered across visits.
  setTheme(mode) {
    if (mode !== "light" && mode !== "dark") mode = "system";
    if (mode === "system") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.dataset.theme = mode;
    try { localStorage.setItem("deck-theme", mode); } catch (e) {}
    document.querySelectorAll("[data-theme-select]").forEach((s) => { s.value = mode; });
  },

  // Theme setting: <select data-theme-select> with System / Light / Dark.
  initTheme(root = document) {
    let saved = "system";
    try { saved = localStorage.getItem("deck-theme") || "system"; } catch (e) {}
    ui.setTheme(saved);
    root.querySelectorAll("[data-theme-select]").forEach((s) => {
      s.addEventListener("change", () => ui.setTheme(s.value));
    });
  },

  // Segmented control: <div class="seg"> of buttons. One is .on (aria-pressed); fires "change".
  initSegmented(root = document) {
    root.querySelectorAll(".seg").forEach((group) => {
      const buttons = [...group.querySelectorAll("button")];
      buttons.forEach((b) => b.addEventListener("click", () => {
        buttons.forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        group.dispatchEvent(new CustomEvent("change", { detail: b.dataset.value || b.textContent.trim() }));
      }));
    });
  },

  // Menus: a button with [data-menu] opens the .menu next to it in its .menu-wrap. Escape, an
  // outside click or picking an item closes it. A .menu-item[role=menuitemcheckbox] toggles its check.
  initMenus(root = document) {
    const closeAll = (except) => document.querySelectorAll(".menu-wrap > .menu:not([hidden])").forEach((m) => {
      if (m === except) return;
      m.hidden = true;
      m.parentElement.querySelector("[data-menu]")?.setAttribute("aria-expanded", "false");
    });
    root.querySelectorAll("[data-menu]").forEach((btn) => {
      const menu = btn.parentElement.querySelector(".menu");
      if (!menu) return;
      menu.hidden = true;
      btn.setAttribute("aria-haspopup", "menu");
      btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = menu.hidden;
        closeAll(menu);
        menu.hidden = !open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      menu.addEventListener("click", (e) => {
        const item = e.target.closest(".menu-item");
        if (!item || item.disabled || item.classList.contains("disabled") || item.classList.contains("menu-sub")) return;
        if (item.getAttribute("role") === "menuitemcheckbox") {
          item.setAttribute("aria-checked", item.getAttribute("aria-checked") === "true" ? "false" : "true");
        }
        closeAll();
      });
    });
    if (ui._menusBound) return;
    ui._menusBound = true;
    document.addEventListener("click", (e) => { if (!e.target.closest(".menu")) closeAll(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  },

  // On/off header buttons: .icon-btn.toggle flips .on and aria-pressed on click.
  initToggles(root = document) {
    root.querySelectorAll(".icon-btn.toggle").forEach((b) => {
      b.setAttribute("aria-pressed", b.classList.contains("on") ? "true" : "false");
      b.addEventListener("click", () => {
        const on = !b.classList.contains("on");
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    });
  },

  // Address field (website columns): reads as the column's name; click to type an address.
  initAddress(root = document) {
    root.querySelectorAll(".column-address").forEach((f) => {
      f.readOnly = true;
      f.dataset.name = f.value;
      f.addEventListener("click", () => { if (f.readOnly) { f.readOnly = false; f.select(); } });
      const done = () => { f.readOnly = true; f.value = f.dataset.name; };
      f.addEventListener("blur", done);
      f.addEventListener("keydown", (e) => { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); f.blur(); } });
    });
  },

  // Reader tabs: click a title to select it, × to close it. With none left, .reader-empty shows.
  initReaderTabs(root = document) {
    root.querySelectorAll(".reader-tabs").forEach((bar) => {
      const empty = bar.closest(".column")?.querySelector(".reader-empty");
      const tabs = () => [...bar.querySelectorAll(".reader-tab")];
      const select = (tab) => tabs().forEach((t) => {
        t.classList.toggle("selected", t === tab);
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      });
      bar.addEventListener("click", (e) => {
        const tab = e.target.closest(".reader-tab");
        if (!tab) return;
        if (e.target.closest(".reader-tab-close")) {
          const list = tabs(), i = list.indexOf(tab), was = tab.classList.contains("selected");
          tab.remove();
          const rest = tabs();
          if (was && rest.length) select(rest[Math.min(i, rest.length - 1)]);
          if (!rest.length && empty) {
            empty.hidden = false;
            empty.parentElement.querySelectorAll(":scope > :not(.reader-empty)").forEach((el) => { el.hidden = true; });
          }
        } else select(tab);
      });
    });
  },

  // Settings tabs: .settings-tab[data-tab="x"] shows the .settings-page[data-page="x"] beside it.
  initSettings(root = document) {
    root.querySelectorAll(".settings").forEach((win) => {
      const tabs = [...win.querySelectorAll(".settings-tab")];
      const show = (tab) => {
        tabs.forEach((t) => { t.classList.toggle("on", t === tab); t.setAttribute("aria-selected", t === tab ? "true" : "false"); });
        win.querySelectorAll(".settings-page[data-page]").forEach((p) => { p.hidden = p.dataset.page !== tab.dataset.tab; });
      };
      tabs.forEach((t) => t.addEventListener("click", () => show(t)));
    });
  },

  // Lists and picker rows: a click selects one row.
  initLists(root = document) {
    root.querySelectorAll(".list, .picker-rows").forEach((list) => {
      list.addEventListener("click", (e) => {
        const row = e.target.closest(".list-row, .picker-row");
        if (!row) return;
        list.querySelectorAll(".list-row, .picker-row").forEach((r) => {
          r.classList.toggle("selected", r === row);
          r.setAttribute("aria-selected", r === row ? "true" : "false");
        });
      });
    });
  },

  // iPhone pages: in a .deck-area[data-pages] the [data-page-title] element names the column on
  // screen (its data-title), as the iPhone app's top bar does.
  initPages(root = document) {
    root.querySelectorAll(".deck-area[data-pages]").forEach((area) => {
      const label = document.querySelector(area.dataset.pages || "[data-page-title]");
      if (!label) return;
      const update = () => {
        const cols = [...area.querySelectorAll(".column")];
        const left = area.getBoundingClientRect().left;
        const current = cols.find((c) => Math.abs(c.getBoundingClientRect().left - left) < c.offsetWidth / 2) || cols[0];
        if (current) label.textContent = current.dataset.title || "";
      };
      area.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
      addEventListener("resize", update);
      update();
    });
  },

  init(root = document) {
    ui.initTheme(root); ui.initSegmented(root); ui.initMenus(root); ui.initToggles(root);
    ui.initAddress(root); ui.initReaderTabs(root); ui.initSettings(root); ui.initLists(root); ui.initPages(root);
  },
};

document.addEventListener("DOMContentLoaded", () => ui.init());
