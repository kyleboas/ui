// ui.js — the behaviours the Board kit needs. Optional.
const ui = {
  // ---- Theme: ui.setTheme("system" | "light" | "dark"). Remembered across visits.
  // The board reads html[data-theme-resolved], so "system" is resolved here.
  setTheme(mode) {
    if (mode !== "light" && mode !== "dark") mode = "system";
    const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = mode;
    document.documentElement.dataset.themeResolved = dark ? "dark" : "light";
    try { localStorage.setItem("board-theme", mode); } catch (e) {}
    document.querySelectorAll("[data-theme-select]").forEach((s) => { s.value = mode; });
  },

  initTheme(root = document) {
    let saved = "system";
    try { saved = localStorage.getItem("board-theme") || "system"; } catch (e) {}
    ui.setTheme(saved);
    root.querySelectorAll("[data-theme-select]").forEach((s) => s.addEventListener("change", () => ui.setTheme(s.value)));
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (document.documentElement.dataset.theme === "system") ui.setTheme("system");
    });
  },

  // ---- Toast: ui.toast("Saved") or ui.toast("Deleted", { action: "Undo", run: fn })
  toast(text, { action, run, time = 2400 } = {}) {
    let band = document.querySelector("body > .toastBand");
    if (!band) {
      band = Object.assign(document.createElement("div"), { className: "toastBand" });
      band.setAttribute("role", "status");
      document.body.append(band);
    }
    const t = Object.assign(document.createElement("div"), { className: "toast t-toast" + (action ? " toast--action" : "") });
    t.append(Object.assign(document.createElement("span"), { textContent: text }));
    const close = () => { t.classList.remove("is-open"); setTimeout(() => t.remove(), 250); };
    if (action) {
      const b = Object.assign(document.createElement("button"), { className: "toastAction", type: "button", textContent: action });
      b.onclick = () => { if (run) run(); close(); };
      t.append(b);
    }
    band.replaceChildren(t);
    t.getBoundingClientRect(); // settle the start state, so it eases in
    t.classList.add("is-open");
    setTimeout(close, time);
  },

  // ---- One choice of several. Marks the pressed button and fires "change" on
  // the group with the button's data-value.
  initChoices(root = document) {
    const groups = [
      [".seg", "button", "active"], [".setSeg", "button", "active"], [".styleTabList", ".styleTab", "on"],
      [".styleRings", ".styleRing", "on"], [".swRow", ".sw", "active"], [".lookSwatches", ".lookSwatch, .lookSwatchAuto", "on"],
      [".pitchGrid", ".pitchTile", "on"], [".rosterList", ".rosterRow", "on"], [".shelfRailList", "button", "active"],
      [".panelChips", "button", ""], [".pickerTabs", "button", ""], [".pickerSwatches", ".pickerSwatch", ""],
    ];
    groups.forEach(([group, item, cls]) => root.querySelectorAll(group).forEach((g) => g.addEventListener("click", (e) => {
      const hit = e.target.closest(item);
      if (!hit || !g.contains(hit) || hit.disabled) return;
      ui.choose(g, hit, item, cls);
      g.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: hit.dataset.value ?? hit.textContent.trim() }));
    })));
    root.querySelectorAll(".numToggle:not(input), .rosterBtn").forEach((b) => b.addEventListener("click", () => {
      b.setAttribute("aria-pressed", b.classList.toggle("on"));
    }));
  },
  choose(group, hit, item, cls) {
    group.querySelectorAll(item).forEach((b) => {
      const on = b === hit;
      if (cls) b.classList.toggle(cls, on);
      if (b.getAttribute("role") === "tab") b.setAttribute("aria-selected", on);
      else b.setAttribute("aria-pressed", on);
    });
  },

  // ---- Switches, steppers and rails
  initControls(root = document) {
    root.querySelectorAll('[role="switch"]').forEach((b) => b.addEventListener("click", () => {
      const on = b.getAttribute("aria-checked") !== "true";
      b.setAttribute("aria-checked", on);
      if (b.classList.contains("mSwitch")) b.classList.toggle("on", on);
      b.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: on }));
    }));
    root.querySelectorAll(".stepper").forEach((s) => {
      const input = s.querySelector("input");
      s.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        const to = (Number(input.value) || 0) + Number(b.dataset.step);
        input.value = Math.min(Number(input.max || 99), Math.max(Number(input.min || 0), to));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }));
    });
    const fill = (r) => {
      const min = Number(r.min || 0), max = Number(r.max || 100);
      r.style.setProperty("--pct", ((r.value - min) / (max - min)) * 100 + "%");
      const out = r.closest(".lookRow")?.querySelector(".lookValue");
      if (out) out.textContent = r.value;
    };
    root.querySelectorAll(".styleRail, .lookRange").forEach((r) => { fill(r); r.addEventListener("input", () => fill(r)); });
  },

  // ---- Menus: <button data-menu="#id"> opens a .barMenu, .linkMenu or .exportMenu
  initMenus(root = document) {
    const all = () => document.querySelectorAll("[data-menu]");
    const shut = (except) => all().forEach((b) => {
      const m = document.querySelector(b.dataset.menu);
      if (!m || m === except || m.hidden) return;
      m.hidden = true;
      b.setAttribute("aria-expanded", "false");
    });
    root.querySelectorAll("[data-menu]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation();
      const m = document.querySelector(b.dataset.menu);
      shut(m);
      m.hidden = !m.hidden;
      b.setAttribute("aria-expanded", !m.hidden);
      // the bar menu hangs under its button, and never off the edge of a phone
      if (!m.hidden && m.classList.contains("barMenu")) {
        const bar = m.offsetParent.getBoundingClientRect(), at = b.getBoundingClientRect();
        m.style.left = Math.max(8, Math.min(at.left - bar.left - 20, bar.width - m.offsetWidth - 8)) + "px";
      }
    }));
    document.addEventListener("click", () => shut());
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") shut(); });
  },

  // ---- Sheets: <button data-open="#id"> shows a .modal (or a <dialog>);
  // [data-close], the dimmed ground and Escape put it away.
  openSheet(el) {
    if (el.showModal) { el.showModal(); return; }
    el._from = document.activeElement;
    el.classList.remove("hidden");
    (el.querySelector("[data-close]") || el.querySelector("button"))?.focus();
  },
  closeSheet(el) {
    if (el.close) { el.close(); return; }
    if (getComputedStyle(el).position !== "fixed") return; // laid out in the page, not over it
    el.classList.add("hidden");
    el._from?.focus?.();
  },
  initSheets(root = document) {
    root.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => {
      const el = document.querySelector(b.dataset.open);
      if (el?.matches(".modal, dialog")) ui.openSheet(el);
    }));
    root.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => ui.closeSheet(b.closest(".modal, dialog"))));
    root.querySelectorAll(".modal").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) ui.closeSheet(m); }));
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const open = [...document.querySelectorAll(".modal:not(.hidden)")].pop();
      if (open && getComputedStyle(open).position === "fixed") ui.closeSheet(open);
    });
  },

  // ---- Editor layout. A phone stacks board, panel and rooms; from 1024px the
  // same elements stand beside the board. Marks <body class="deskMode"> and
  // moves the selection controls and the tray into the bar over the board.
  initLayout(app = document.querySelector(".app[data-editor]")) {
    if (!app) return;
    const $ = (s) => app.querySelector(s);
    const stage = $(".boardArea"), dock = $(".panelDock"), bar = $(".ctxDock");
    const rooms = $(".toolbar[data-rooms]"), rail = $(".toolbar[data-rail-tools]");
    const wide = matchMedia("(min-width: 1024px)");
    let room = "shapes", open = true;

    const paint = () => {
      const desk = wide.matches;
      app.querySelectorAll("[data-panel]").forEach((p) => p.classList.toggle("hidden", desk ? p.dataset.panel !== "shapes" : !open || p.dataset.panel !== room));
      dock.classList.toggle("folded", desk && !open);
      rooms.classList.toggle("hidden", desk);
      rail.classList.toggle("hidden", !desk);
      rooms.querySelectorAll("button").forEach((b) => {
        const on = open && b.dataset.room === room;
        b.classList.toggle("active", on);
        b.setAttribute("aria-expanded", on);
      });
      rail.querySelectorAll("[data-tool]").forEach((b) => b.classList.toggle("collapsed", !open));
      const fold = $(".panelFold");
      if (fold) fold.setAttribute("aria-expanded", open);
      requestAnimationFrame(() => app.style.setProperty("--panelH", desk ? "0px" : dock.offsetHeight + "px"));
    };
    const place = () => {
      const desk = wide.matches;
      document.body.classList.toggle("deskMode", desk);
      const col = $(".fabCol"), link = $(".fabBL"), tray = $(".options");
      if (desk) bar.append(...[col, link, tray].filter(Boolean));
      else { stage.append(...[col, link].filter(Boolean)); if (tray) dock.append(tray); }
      paint();
    };
    rooms.addEventListener("click", (e) => {
      const b = e.target.closest("[data-room]");
      if (!b) return;
      open = !(open && room === b.dataset.room);
      room = b.dataset.room;
      paint();
    });
    rail.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tool]");
      if (!b) return;
      const same = b.classList.contains("active");
      rail.querySelectorAll("[data-tool]").forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
      open = !(same && open);
      paint();
      const sec = app.querySelector(`.shelfSec[data-sec="${b.dataset.tool}"]`);
      const scroll = $(".shelfScroll");
      if (sec) scroll.scrollTop += sec.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
    });
    // the words under the phone's shelf jump along it
    $(".shelfRailList")?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-value]"), scroll = $(".shelfScroll");
      const sec = b && app.querySelector(`.shelfSec[data-sec="${b.dataset.value}"]`);
      if (sec) scroll.scrollLeft += sec.getBoundingClientRect().left - scroll.getBoundingClientRect().left;
    });
    $(".panelFold")?.addEventListener("click", () => { open = false; paint(); });
    wide.addEventListener("change", place);
    new ResizeObserver(() => { if (!wide.matches) app.style.setProperty("--panelH", dock.offsetHeight + "px"); }).observe(dock);
    place();
  },

  // ---- Arrow geometry, as the board draws it. Points are [x, y]; `mid` is the
  // point a curved arrow passes through. Returns the insides of an .obj group.
  arrow({ from, to, mid, width = 4.5, dash = "solid", head = true }) {
    const c = mid ? [2 * mid[0] - (from[0] + to[0]) / 2, 2 * mid[1] - (from[1] + to[1]) / 2] : null;
    const tail = c || from;
    const len = Math.hypot(to[0] - tail[0], to[1] - tail[1]) || 1;
    const u = [(to[0] - tail[0]) / len, (to[1] - tail[1]) / len];
    const size = (width / 4.5) * 14, half = size * 0.62;
    const at = (back, side) => [to[0] - u[0] * back - u[1] * side, to[1] - u[1] * back + u[0] * side].map((n) => +n.toFixed(1)).join(" ");
    const end = head ? at(size * 0.8, 0) : to.join(" ");
    const d = `M${from.join(" ")}` + (c ? `Q${c.map((n) => +n.toFixed(1)).join(" ")} ${end}` : `L${end}`);
    const stroke = dash === "dotted" ? Math.max(width * 1.8, 7) : width;
    const gaps = dash === "dashed" ? `${width * 2.4} ${width * 2}` : dash === "dotted" ? `.001 ${+(stroke * 2.1).toFixed(1)}` : "";
    return `<path class="shaft" d="${d}" stroke-width="${+stroke.toFixed(1)}"${gaps ? ` stroke-dasharray="${gaps}"` : ""}/>` +
      (head ? `<path class="head" d="M${to.join(" ")}L${at(size, half)}Q${at(size * 0.8, 0)} ${at(size, -half)}Z"/>` : "");
  },

  // ---- A working board on <svg class="scene" data-edit>. Pick, drag, resize,
  // recolour, place, order, copy, delete, undo. Not the app's engine: enough to
  // design against. Controls are found inside the nearest [data-editor].
  initBoard(svg) {
    const app = svg.closest("[data-editor]") || document;
    const layer = svg.querySelector(".objs");
    const NS = "http://www.w3.org/2000/svg";
    const past = [], future = [];
    let picked = null, armed = null, drag = null;

    const pt = (e, el = svg) => new DOMPoint(e.clientX, e.clientY).matrixTransform(el.getScreenCTM().inverse());
    const num = (s) => s.split(",").map(Number);
    const type = () => picked?.dataset.type;
    const put = (g) => g.setAttribute("transform", `translate(${+(+g.dataset.x || 0).toFixed(1)} ${+(+g.dataset.y || 0).toFixed(1)})` + (+g.dataset.r ? ` rotate(${g.dataset.r})` : ""));
    const draw = (g) => {
      const d = g.dataset;
      if (d.type === "arrow") g.innerHTML = ui.arrow({ from: num(d.from), to: num(d.to), mid: d.mid && num(d.mid), width: +d.w || 4.5, dash: d.dash, head: d.head !== "no" });
      if (d.type === "box") g.innerHTML = ui.box(d.shape, +d.w, +d.h);
      put(g);
    };
    const clean = () => layer.querySelectorAll(".selBox").forEach((s) => s.remove());
    const snap = () => { const c = layer.cloneNode(true); c.querySelectorAll(".selBox").forEach((s) => s.remove()); return c.innerHTML; };
    const history = () => {
      app.querySelectorAll('[data-act="undo"]').forEach((b) => { b.disabled = !past.length; });
      app.querySelectorAll('[data-act="redo"]').forEach((b) => { b.disabled = !future.length; });
    };
    const save = (before = snap()) => { past.push(before); if (past.length > 50) past.shift(); future.length = 0; history(); };
    const restore = (from, to) => { if (!from.length) return; to.push(snap()); layer.innerHTML = from.pop(); pick(null); history(); };

    const box = () => {
      clean();
      if (!picked) return;
      const b = picked.getBBox(), s = document.createElementNS(NS, "g"), d = picked.dataset, pad = 5;
      s.setAttribute("class", "selBox");
      const dot = (x, y, h) => `<circle class="handle" data-h="${h}" cx="${x}" cy="${y}" r="6"/>`;
      let html = "";
      if (d.type === "arrow") html = dot(...num(d.from), "from") + dot(...num(d.to), "to") + (d.mid ? dot(...num(d.mid), "mid") : "");
      else {
        html = `<rect class="selRect" x="${b.x - pad}" y="${b.y - pad}" width="${b.width + pad * 2}" height="${b.height + pad * 2}"/>`;
        if (d.type === "box") html += [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => dot((x * d.w) / 2, (y * d.h) / 2, "corner")).join("");
      }
      s.innerHTML = html;
      picked.append(s);
    };
    const pick = (g) => {
      picked = g;
      box();
      // controls name the types they serve: data-when="player box", "any", "none"
      app.querySelectorAll("[data-when]").forEach((el) => {
        const want = el.dataset.when.split(" ");
        el.classList.toggle("hidden", !(g ? want.includes("any") || want.includes(type()) : want.includes("none")));
      });
      const styles = app.querySelector('[data-room="styles"]');
      if (styles) {
        // nothing picked leaves Styles nothing to change
        if (!g && styles.classList.contains("active")) app.querySelector('[data-room="shapes"]').click();
        styles.disabled = !g;
      }
      if (!g) return;
      const colour = g.style.getPropertyValue("--c").trim().toLowerCase();
      app.querySelectorAll(".swRow").forEach((r) => ui.choose(r, [...r.querySelectorAll(".sw")].find((s) => s.dataset.value === colour), ".sw", "active"));
      app.querySelectorAll("[data-bind]").forEach((el) => {
        const k = el.dataset.bind;
        if (["name", "no", "label"].includes(k)) { el.value = g.querySelector("." + k)?.textContent || ""; return; }
        const v = k === "head" ? g.dataset.head || "yes" : k === "w" && !g.dataset.w ? "4.5" : g.dataset[k] || "solid";
        if (el.matches("input")) { el.value = v; el.style.setProperty("--pct", ((v - el.min) / (el.max - el.min)) * 100 + "%"); return; }
        const item = el.matches(".styleRings") ? ".styleRing" : "button";
        ui.choose(el, [...el.querySelectorAll(item)].find((b) => b.dataset.value === v), item, item === "button" ? "active" : "on");
      });
      app.querySelectorAll(".styleKit span").forEach((s) => { s.style.background = colour; });
    };
    const arm = (cell) => {
      armed = cell && cell !== armed ? cell : null;
      app.querySelectorAll("[data-place]").forEach((c) => { c.classList.toggle("active", c === armed); c.setAttribute("aria-pressed", c === armed); });
      svg.classList.toggle("is-placing", !!armed);
      if (armed) pick(null);
    };
    const add = (p) => {
      const d = armed.dataset, g = document.createElementNS(NS, "g");
      g.setAttribute("class", "obj");
      g.dataset.type = d.place;
      if (d.c) g.style.setProperty("--c", d.c);
      if (d.place === "arrow") Object.assign(g.dataset, { from: `${p.x | 0},${p.y | 0}`, to: `${p.x | 0},${p.y | 0}`, dash: d.dash || "solid", head: d.head || "yes" });
      else Object.assign(g.dataset, { x: p.x.toFixed(0), y: p.y.toFixed(0) });
      if (d.place === "box") Object.assign(g.dataset, { shape: d.shape, w: 130, h: 100 });
      if (d.place === "player") g.innerHTML = `<circle r="13"/><text class="no" y="5"></text><text class="name" y="36"></text>`;
      if (d.place === "text") g.innerHTML = `<text class="label">Label</text>`;
      if (d.art) g.innerHTML = `<image href="${d.art}" x="${-d.w / 2}" y="${-d.h / 2}" width="${d.w}" height="${d.h}"/>`;
      layer.append(g);
      draw(g);
      return g;
    };

    svg.addEventListener("pointerdown", (e) => {
      const before = snap(), h = e.target.closest(".handle"), g = e.target.closest(".obj");
      if (armed) {
        const made = add(pt(e)), arrow = made.dataset.type === "arrow";
        if (!arrow) { save(before); arm(null); pick(made); return; }
        drag = { g: made, h: "to", before, made: true };
      } else if (h) drag = { g: picked, h: h.dataset.h, before };
      else {
        if (g !== picked) pick(g);
        if (!g) return;
        const p = pt(e);
        drag = { g, before, dx: p.x - (+g.dataset.x || 0), dy: p.y - (+g.dataset.y || 0) };
      }
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    svg.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const { g, h } = drag, d = g.dataset;
      drag.moved = true;
      if (!h) {
        const p = pt(e);
        d.x = Math.max(0, Math.min(800, p.x - drag.dx)).toFixed(1);
        d.y = Math.max(0, Math.min(618, p.y - drag.dy)).toFixed(1);
        if (d.type === "arrow") { d.x = (p.x - drag.dx).toFixed(1); d.y = (p.y - drag.dy).toFixed(1); }
        put(g);
        return;
      }
      const p = pt(e, g);
      if (h === "corner") { d.w = Math.max(24, Math.abs(p.x) * 2).toFixed(0); d.h = Math.max(24, Math.abs(p.y) * 2).toFixed(0); }
      else d[h] = `${p.x.toFixed(0)},${p.y.toFixed(0)}`;
      draw(g);
      if (picked === g) box();
    });
    const drop = () => {
      if (!drag) return;
      const { g, before, moved, made } = drag, d = g.dataset;
      drag = null;
      if (made) {
        const [a, b] = [num(d.from), num(d.to)];
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 12) { d.to = `${a[0] + 90},${a[1]}`; draw(g); }
        save(before); arm(null); pick(g);
      } else if (moved) save(before);
    };
    svg.addEventListener("pointerup", drop);
    svg.addEventListener("pointercancel", drop);

    const change = (fn) => { if (!picked) return; const g = picked; save(); fn(g); if (g.isConnected) { draw(g); pick(g); } };
    const acts = {
      undo: () => restore(past, future),
      redo: () => restore(future, past),
      front: () => change((g) => layer.append(g)),
      back: () => change((g) => layer.prepend(g)),
      delete: () => { change((g) => { g.remove(); pick(null); }); ui.toast("Deleted", { action: "Undo", run: acts.undo }); },
      dup: () => { if (!picked) return; const c = (clean(), picked.cloneNode(true)); save(); c.dataset.x = (+c.dataset.x || 0) + 24; c.dataset.y = (+c.dataset.y || 0) + 24; layer.append(c); draw(c); pick(c); },
      rotate: () => change((g) => { g.dataset.r = ((+g.dataset.r || 0) + 45) % 360; }),
      straighten: () => change((g) => { delete g.dataset.mid; }),
      flip: () => change((g) => { const d = g.dataset; [d.from, d.to] = [d.to, d.from]; }),
    };
    app.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (acts[act]) acts[act]();
      const cell = e.target.closest("[data-place]");
      if (cell) arm(cell);
    });
    app.addEventListener("change", (e) => {
      const el = e.target;
      if (!picked) return;
      if (el.matches(".swRow")) change((g) => g.style.setProperty("--c", e.detail));
      else if (el.matches(".seg[data-bind], .styleRings[data-bind]")) change((g) => { g.dataset[el.dataset.bind] = e.detail; });
      else if (el.matches("input[type=range][data-bind]")) change((g) => { g.dataset[el.dataset.bind] = el.value; });
    });
    app.addEventListener("input", (e) => {
      const k = e.target.dataset.bind, t = k && picked?.querySelector("." + k);
      if ((["name", "no", "label"].includes(k)) && t) { t.textContent = e.target.value; box(); }
    });
    document.addEventListener("keydown", (e) => {
      if (e.target.closest?.("input, textarea, select, dialog") || document.querySelector("body > .modal:not(.hidden)")) return;
      if (e.key === "Escape") { arm(null); pick(null); }
      if (picked && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); acts.delete(); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") { e.preventDefault(); acts[e.shiftKey ? "redo" : "undo"](); }
    });
    history();
    pick(layer.querySelector(".obj[data-picked]"));
    return { pick, arm, acts };
  },
  box(shape, w, h) {
    if (shape === "ellipse") return `<ellipse rx="${w / 2}" ry="${h / 2}"/>`;
    if (shape === "triangle") return `<polygon points="0,${-h / 2} ${w / 2},${h / 2} ${-w / 2},${h / 2}"/>`;
    return `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"${shape === "outline" ? ' class="outline"' : ""}/>`;
  },

  init(root = document) {
    ui.initTheme(root); ui.initChoices(root); ui.initControls(root); ui.initMenus(root); ui.initSheets(root);
    ui.initLayout();
    root.querySelectorAll("svg.scene[data-edit]").forEach((s) => ui.initBoard(s));
  },
};

document.addEventListener("DOMContentLoaded", () => ui.init());
