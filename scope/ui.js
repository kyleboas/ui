// ui.js — the few behaviours the scope kit needs. Optional; the markup works without it.
const ui = {
  // Pop-overs: <button data-toggle="#layers"> shows or hides its panel (adds .on to the button).
  // A pointer down outside the panel and its button closes it, as on the site; so does Escape.
  initToggles(root = document) {
    root.querySelectorAll("[data-toggle]").forEach((btn) => {
      const panel = document.querySelector(btn.dataset.toggle);
      if (!panel || btn._ui) return;
      btn._ui = true;
      const show = (on) => { panel.hidden = !on; btn.classList.toggle("on", on); btn.setAttribute("aria-expanded", on); };
      btn.addEventListener("click", () => show(panel.hidden));
      document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) show(false); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) show(false); });
    });
  },

  // One-of groups: <div class="flt" data-seg> (also .views, .sp, .tb, .srvs). A click on a button
  // moves .on to it and fires "change" on the group with the button's data-v / data-f / data-sp / text.
  // Buttons with data-toggle, data-layers, data-layout, data-h or data-tl are left alone.
  initSegs(root = document) {
    root.querySelectorAll("[data-seg]").forEach((group) => {
      const skip = "[data-toggle],[data-layers],[data-layout],[data-h],[data-tl],[data-apt],[data-bm]";
      const buttons = [...group.querySelectorAll("button")].filter((b) => !b.matches(skip));
      buttons.forEach((b) => b.addEventListener("click", () => {
        buttons.forEach((o) => o.classList.toggle("on", o === b));
        const d = b.dataset, value = d.v || d.f || d.sp || d.bt || d.srv || b.textContent.trim();
        group.dispatchEvent(new CustomEvent("change", { detail: value }));
      }));
    });
  },

  // Altitude filter: <label class="altf">: ALT (.alt-t) turns it off and on; .alt-m cycles
  // what the aircraft outside it look like. .on while a box has a value and it's on.
  initAltFilter(root = document) {
    const modes = ["TAGS", "SHORT", "DOTS", "HIDE"];
    root.querySelectorAll(".altf").forEach((f) => {
      const inputs = [...f.querySelectorAll("input")], t = f.querySelector(".alt-t"), m = f.querySelector(".alt-m");
      const sync = () => {
        const any = inputs.some((i) => i.value.trim());
        f.classList.toggle("on", any && !f.classList.contains("off"));
        if (m) m.hidden = !any;
      };
      if (t) t.addEventListener("click", (e) => { e.preventDefault(); f.classList.toggle("off"); sync(); });
      if (m) m.addEventListener("click", (e) => { e.preventDefault(); m.textContent = modes[(modes.indexOf(m.textContent) + 1) % modes.length]; });
      inputs.forEach((i) => i.addEventListener("input", sync));
      sync();
    });
  },

  // Layers: a .lr.sub[data-up="key"] row dims (.off) while the checkbox data-l="key" is off;
  // .tagsz − / + step the number between them.
  initLayers(root = document) {
    root.querySelectorAll(".layers").forEach((lp) => {
      const dim = () => lp.querySelectorAll("[data-up]").forEach((r) => {
        const on = r.dataset.up.split(" ").some((k) => { const c = lp.querySelector(`[data-l="${k}"]`); return c && c.checked; });
        r.classList.toggle("off", !on);
        r.querySelectorAll("input").forEach((i) => (i.disabled = !on));
      });
      lp.addEventListener("change", dim);
      lp.querySelectorAll(".tagsz").forEach((z) => {
        const b = z.querySelector("b"), [lo, hi, step] = (z.dataset.range || "4,18,1").split(",").map(Number), pct = /%$/.test(b.textContent);
        z.querySelectorAll("button").forEach((btn) => btn.addEventListener("click", () => {
          const v = Math.min(hi, Math.max(lo, parseInt(b.textContent, 10) + (btn.textContent.trim() === "+" ? step : -step)));
          b.textContent = v + (pct ? "%" : "");
        }));
      });
      dim();
    });
  },

  // Procedure chips in the card: a click picks one (.on), a second click lets it go.
  initChips(root = document) {
    root.querySelectorAll(".pr").forEach((pr) => pr.addEventListener("click", (e) => {
      const c = e.target.closest("span[data-pk]"); if (!c) return;
      const was = c.classList.contains("on");
      pr.closest(".card, .pr").querySelectorAll("span[data-pk].on").forEach((o) => o.classList.remove("on"));
      c.classList.toggle("on", !was);
    }));
  },

  // The card's ✕ hides the card; <button data-info> (the header's airport button) toggles
  // .list-open on the .scope, which shows the side panel as a sheet on phones.
  initCard(root = document) {
    root.querySelectorAll(".card .x").forEach((x) => x.addEventListener("click", () => {
      const scope = x.closest(".scope");
      if (scope) { scope.classList.remove("list-open"); scope.classList.add("no-side"); }
      else x.closest(".card").hidden = true;
      root.querySelectorAll("[data-info]").forEach((b) => b.classList.remove("on"));
    }));
    root.querySelectorAll("[data-info]").forEach((b) => b.addEventListener("click", () => {
      const scope = b.closest(".scope"); if (!scope) return;
      const phone = matchMedia("(max-width: 820px), (max-height: 500px)").matches;
      if (phone) b.classList.toggle("on", scope.classList.toggle("list-open"));
      else b.classList.toggle("on", !scope.classList.toggle("no-side"));
    }));
  },

  // Split view: <button data-layout data-target=".tiles"> cycles one → big → even.
  initLayout(root = document) {
    const ICO = {
      one: '<path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
      big: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm11-2v16"/>',
      even: '<path d="M3 4a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zm9-1v18"/>',
    };
    const order = ["one", "big", "even"];
    root.querySelectorAll("[data-layout]").forEach((b) => {
      const tiles = b.closest(".tiles") || document.querySelector(b.dataset.target || ".tiles");
      if (!tiles) return;
      const show = () => {
        const m = order.find((k) => tiles.classList.contains(k)) || "one";
        b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">${ICO[m]}</g></svg>`;
        b.title = "Scope layout: one / big + small / even split (click to change)";
        b.setAttribute("aria-label", "Scope layout");
      };
      b.addEventListener("click", () => {
        const m = order.find((k) => tiles.classList.contains(k)) || "one";
        tiles.classList.remove(m); tiles.classList.add(order[(order.indexOf(m) + 1) % order.length]);
        show();
      });
      show();
    });
  },

  // Replay bar: [data-tl=play] flips ▶ / ❚❚; TAGS, FOLLOW, TRAFFIC, PROFILE toggle .on.
  initReplay(root = document) {
    root.querySelectorAll(".tlbar").forEach((bar) => {
      const play = bar.querySelector("[data-tl=play]");
      if (play) {
        if (!play.textContent.trim()) play.textContent = "▶";
        play.addEventListener("click", () => (play.textContent = play.textContent.trim() === "▶" ? "❚❚" : "▶"));
      }
      bar.querySelectorAll("[data-tl=tags],[data-tl=follow],[data-tl=traffic],[data-tl=prof]").forEach((b) =>
        b.addEventListener("click", () => b.classList.toggle("on")));
    });
  },

  // A UTC clock: <span class="clock" data-clock>. Ticks every second.
  initClock() {
    const tick = () => { const t = new Date().toISOString().slice(11, 19) + "Z"; document.querySelectorAll("[data-clock]").forEach((e) => (e.textContent = t)); };
    tick();
    if (!ui._clock) ui._clock = setInterval(tick, 1000);
  },

  init(root = document) {
    ui.initToggles(root); ui.initSegs(root); ui.initAltFilter(root); ui.initLayers(root);
    ui.initChips(root); ui.initCard(root); ui.initLayout(root); ui.initReplay(root); ui.initClock(root);
  },
};

document.addEventListener("DOMContentLoaded", () => ui.init());
