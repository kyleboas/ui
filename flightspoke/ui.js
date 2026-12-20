// ui.js — the few behaviours the flightspoke kit needs. Optional; the markup works without it.
const ui = {
  // Pop-overs: <button data-toggle="#setp"> shows or hides its panel and sets aria-expanded.
  // A pointer down outside the panel and its button closes it, as on the site; so does Escape.
  initToggles(root = document) {
    root.querySelectorAll("[data-toggle]").forEach((btn) => {
      const panel = document.querySelector(btn.dataset.toggle);
      if (!panel || btn._ui) return;
      btn._ui = true;
      const show = (on) => { panel.hidden = !on; btn.setAttribute("aria-expanded", on); };
      btn.addEventListener("click", (e) => { e.stopPropagation(); show(panel.hidden); });
      document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) show(false); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) show(false); });
    });
  },

  // One-of groups: <div class="mode" data-seg> or <div class="tabs" data-seg>. A click moves .on
  // to the button and fires "change" on the group with its data-v (or its text). In .tabs,
  // the list search's placeholder follows the tab (data-q="airlines"), and hides when data-q is empty.
  initSegs(root = document) {
    root.querySelectorAll("[data-seg]").forEach((group) => {
      const buttons = [...group.querySelectorAll("button")].filter((b) => !b.matches(".lqx"));
      const lq = group.querySelector(".lq");
      buttons.forEach((b) => b.addEventListener("click", () => {
        buttons.forEach((o) => o.classList.toggle("on", o === b));
        if (lq && "q" in b.dataset) { lq.hidden = !b.dataset.q; lq.placeholder = `Search ${b.dataset.q}…`; }
        group.dispatchEvent(new CustomEvent("change", { detail: b.dataset.v || b.textContent.trim() }));
      }));
    });
  },

  // Rows: in a group marked data-pick, a click on a .row picks it (.on); a second click lets it go.
  // Fires "pick" on the group with the row's data-v (or null when let go).
  initRows(root = document) {
    root.querySelectorAll("[data-pick]").forEach((group) => group.addEventListener("click", (e) => {
      const r = e.target.closest(".row"); if (!r || !group.contains(r)) return;
      const was = r.classList.contains("on");
      group.querySelectorAll(".row.on").forEach((o) => o.classList.remove("on"));
      r.classList.toggle("on", !was);
      group.dispatchEvent(new CustomEvent("pick", { detail: was ? null : r.dataset.v || null }));
    }));
  },

  // Type chips: in .chips.pick a click picks one chip (.on); a second click lets it go.
  initChips(root = document) {
    root.querySelectorAll(".chips.pick").forEach((c) => c.addEventListener("click", (e) => {
      const s = e.target.closest("span"); if (!s) return;
      const was = s.classList.contains("on");
      c.querySelectorAll("span.on").forEach((o) => o.classList.remove("on"));
      s.classList.toggle("on", !was);
    }));
  },

  // Filter chips: a click on a .fchips button removes it (the filter is let go).
  initFchips(root = document) {
    root.querySelectorAll(".fchips").forEach((f) => f.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (b) b.remove();
    }));
  },

  // List search: <input class="lq"> hides the rows with data-k that don't have every word typed,
  // in the closest .list (or the element named by data-in). .lqx clears it. Enter picks the first row left.
  initListSearch(root = document) {
    root.querySelectorAll(".lq").forEach((lq) => {
      const list = lq.dataset.in ? document.querySelector(lq.dataset.in) : lq.closest(".list") || document;
      const x = lq.parentElement.querySelector(".lqx");
      const run = () => {
        const words = lq.value.toLowerCase().split(/\s+/).filter(Boolean);
        list.querySelectorAll("[data-k]").forEach((r) => { const k = r.dataset.k.toLowerCase(); r.style.display = words.every((w) => k.includes(w)) ? "" : "none"; });
        if (x) x.hidden = !lq.value;
      };
      lq.addEventListener("input", run);
      lq.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { lq.value = ""; run(); lq.blur(); }
        else if (e.key === "Enter") { const r = [...list.querySelectorAll("[data-k]")].find((r) => r.style.display !== "none"); if (r) r.click(); }
      });
      if (x) x.addEventListener("click", () => { lq.value = ""; run(); lq.focus(); });
      run();
    });
  },

  // Range with a readout: <input type="range" data-out="#lwv" data-unit="×">; a button with
  // data-reset="#lw" puts the range back to its data-default.
  initRanges(root = document) {
    root.querySelectorAll("input[type=range][data-out]").forEach((r) => {
      const out = document.querySelector(r.dataset.out), show = () => { if (out) out.textContent = r.value + (r.dataset.unit || ""); };
      r.addEventListener("input", show); show();
    });
    root.querySelectorAll("[data-reset]").forEach((b) => b.addEventListener("click", () => {
      const r = document.querySelector(b.dataset.reset); if (!r) return;
      r.value = r.dataset.default ?? r.defaultValue; r.dispatchEvent(new Event("input"));
    }));
  },

  // Airport search: arrow keys move .sel through the .results under a .q; Escape clears.
  initSearch(root = document) {
    root.querySelectorAll(".srch").forEach((s) => {
      const q = s.querySelector(".q"), res = s.querySelector(".results"); if (!q || !res) return;
      q.addEventListener("keydown", (e) => {
        const rows = [...res.querySelectorAll("div:not(.dim)")]; if (!rows.length) return;
        let i = rows.findIndex((r) => r.classList.contains("sel"));
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          i = Math.max(0, Math.min(rows.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
          rows.forEach((r, j) => r.classList.toggle("sel", j === i)); e.preventDefault();
        } else if (e.key === "Escape") { q.value = ""; }
      });
    });
  },

  // The frame: .phone while the .fs is 820px wide or less (data-phone keeps it on); the summary bar
  // opens and closes the sheet (.open, grip ▴ / ▾); the card's .x closes the route (.leg off).
  initFrame(root = document) {
    root.querySelectorAll(".fs").forEach((fs) => {
      if (fs._ui) return; fs._ui = true;
      const grip = fs.querySelector(".grip");
      const paint = () => { if (grip) grip.textContent = fs.classList.contains("open") ? "▾" : "▴"; };
      if (!("phone" in fs.dataset)) new ResizeObserver(() => fs.classList.toggle("phone", fs.clientWidth <= 820)).observe(fs);
      const bar = fs.querySelector(".sumbar");
      if (bar) bar.addEventListener("click", () => { if (fs.classList.contains("phone")) { fs.classList.toggle("open"); paint(); } });
      fs.querySelectorAll(".card .x").forEach((x) => x.addEventListener("click", () => fs.classList.remove("leg")));
      paint();
    });
  },

  // Map tooltip: any element with data-tip inside a .map shows it in a .tip that follows the pointer.
  // The tip text may use <b> for the code. Hovering a .spoke or .dest also marks its spoke .hov.
  initTips(root = document) {
    let tip = document.querySelector(".tip");
    root.querySelectorAll(".map").forEach((map) => {
      if (map._ui) return; map._ui = true;
      if (!tip) { tip = Object.assign(document.createElement("div"), { className: "tip" }); document.body.append(tip); }
      let hov = null;
      map.addEventListener("pointermove", (e) => {
        const t = e.target.closest("[data-tip]");
        const sp = t && t.dataset.to ? map.querySelector(`.spoke[data-to="${t.dataset.to}"]`) : null;
        if (hov !== sp) { if (hov) hov.classList.remove("hov"); hov = sp; if (hov) hov.classList.add("hov"); }
        if (!t || e.pointerType !== "mouse") { tip.classList.remove("show"); return; }
        tip.innerHTML = t.dataset.tip; tip.classList.add("show");
        tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + "px"; tip.style.top = e.clientY + 14 + "px";
      });
      map.addEventListener("pointerleave", () => { tip.classList.remove("show"); if (hov) { hov.classList.remove("hov"); hov = null; } });
    });
  },

  init(root = document) {
    ui.initToggles(root); ui.initSegs(root); ui.initRows(root); ui.initChips(root); ui.initFchips(root);
    ui.initListSearch(root); ui.initRanges(root); ui.initSearch(root); ui.initFrame(root); ui.initTips(root);
  },
};

document.addEventListener("DOMContentLoaded", () => ui.init());
