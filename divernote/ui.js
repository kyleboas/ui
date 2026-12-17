// ui.js — the few behaviours the Divernote kit needs. Optional.
const ui = {
  _wired: new WeakSet(),

  // Appearance, as /settings sets it: ui.setAppearance("font", "menlo").
  // Names: font, text-size, line-spacing, margins. "default" clears it.
  setAppearance(name, value) {
    const attr = "data-" + name;
    if (!value || value === "default") document.documentElement.removeAttribute(attr);
    else document.documentElement.setAttribute(attr, value);
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("divernote-appearance") || "{}"); } catch (e) {}
    saved[name] = value || "default";
    try { localStorage.setItem("divernote-appearance", JSON.stringify(saved)); } catch (e) {}
    document.querySelectorAll(`[data-appearance="${name}"]`).forEach((s) => { s.value = value || "default"; });
  },

  // <select data-appearance="font"> and friends
  initAppearance(root = document) {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("divernote-appearance") || "{}"); } catch (e) {}
    Object.entries(saved).forEach(([name, value]) => ui.setAppearance(name, value));
    root.querySelectorAll("[data-appearance]").forEach((s) => {
      if (ui._wired.has(s)) return;
      ui._wired.add(s);
      s.addEventListener("change", () => ui.setAppearance(s.dataset.appearance, s.value));
    });
  },

  // Lists: <div class="scroller" data-list tabindex="0"> of .row elements.
  // Click or up/down moves the ">" cursor (.selected). Enter on a task row
  // (data-task) ticks it: ☐ becomes ☑ and the row goes dim. Fires "select".
  initLists(root = document) {
    root.querySelectorAll("[data-list]").forEach((list) => {
      if (ui._wired.has(list)) return;
      ui._wired.add(list);
      const rows = () => [...list.querySelectorAll(".row")].filter((r) => !r.hidden);
      const select = (row) => {
        if (!row) return;
        list.querySelectorAll(".row.selected").forEach((r) => r.classList.remove("selected"));
        row.classList.add("selected");
        row.scrollIntoView({ block: "nearest" });
        list.dispatchEvent(new CustomEvent("select", { detail: row }));
      };
      list.addEventListener("click", (e) => {
        const row = e.target.closest(".row");
        if (!row || !list.contains(row)) return;
        if (row.classList.contains("selected") && row.hasAttribute("data-task")) ui.toggleTask(row);
        else select(row);
      });
      list.addEventListener("keydown", (e) => {
        const all = rows();
        const at = all.findIndex((r) => r.classList.contains("selected"));
        if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); select(all[Math.min(all.length - 1, at + 1)]); }
        else if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); select(all[Math.max(0, at - 1)]); }
        else if (e.key === "Enter" && all[at]?.hasAttribute("data-task")) { e.preventDefault(); ui.toggleTask(all[at]); }
      });
    });
  },

  // Ticks or unticks a task row
  toggleTask(row) {
    const glyph = row.querySelector(".row-glyph");
    const done = !row.classList.contains("done");
    row.classList.toggle("done", done);
    if (glyph) glyph.textContent = done ? "☑" : "☐";
  },

  // Composer: <label class="composer-input"> holding an <input class="composer-field">
  // and an empty <span class="composer-mirror">. The mirror draws the text with
  // the terminal's block cursor; data-placeholder shows when it is empty.
  // Enter fires "submit" on the label with the text, then clears it.
  // The landing waitlist (.landing-composer) works the same way.
  initComposers(root = document) {
    root.querySelectorAll(".composer-input, .landing-composer").forEach((box) => {
      if (ui._wired.has(box)) return;
      ui._wired.add(box);
      const field = box.querySelector("input, textarea");
      const mirror = box.querySelector(".composer-mirror, .landing-mirror");
      if (!field || !mirror) return;
      const landing = box.classList.contains("landing-composer");
      const cursorClass = landing ? "landing-cursor" : "cursor";
      const placeholderClass = landing ? "landing-placeholder" : "composer-placeholder";
      const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      const draw = () => {
        const text = field.value;
        const focused = document.activeElement === field;
        if (!text) {
          const hint = box.dataset.placeholder || "";
          mirror.innerHTML = (focused || landing ? `<span class="${cursorClass}"> </span>` : "") + (hint ? `<span class="${placeholderClass}">${esc(hint)}</span>` : "");
          return;
        }
        if (!focused) { mirror.textContent = text; return; }
        const at = field.selectionStart ?? text.length;
        const ch = text[at] ?? " ";
        mirror.innerHTML = esc(text.slice(0, at)) + `<span class="${cursorClass}">${esc(ch)}</span>` + esc(text.slice(at + 1));
      };
      ["input", "focus", "blur", "keyup", "click", "select"].forEach((t) => field.addEventListener(t, draw));
      document.addEventListener("selectionchange", () => { if (document.activeElement === field) draw(); });
      field.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || e.shiftKey || landing) return;
        e.preventDefault();
        const text = field.value.trim();
        if (!text) return;
        box.dispatchEvent(new CustomEvent("submit", { detail: text, bubbles: true }));
        field.value = "";
        draw();
      });
      draw();
    });
  },

  // Spinner: <span class="spinner"></span> turns through Pi's braille frames
  initSpinners(root = document) {
    const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
    const spinners = [...root.querySelectorAll(".spinner")].filter((s) => !ui._wired.has(s));
    if (!spinners.length) return;
    spinners.forEach((s) => { ui._wired.add(s); s.textContent = frames[0]; });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    setInterval(() => { i = (i + 1) % frames.length; spinners.forEach((s) => { s.textContent = frames[i]; }); }, 80);
  },

  // Action sheet: <button data-actions="#sheet"> opens <div class="actions" id="sheet" hidden>.
  // The scrim, .actions-cancel, any .action or Escape closes it.
  initActions(root = document) {
    root.querySelectorAll("[data-actions]").forEach((btn) => {
      if (ui._wired.has(btn)) return;
      ui._wired.add(btn);
      const sheet = document.querySelector(btn.dataset.actions);
      if (!sheet) return;
      btn.addEventListener("click", () => { sheet.hidden = false; sheet.querySelector(".action")?.focus(); });
      sheet.addEventListener("click", (e) => { if (e.target === sheet || e.target.closest(".action")) sheet.hidden = true; });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") sheet.hidden = true; });
    });
  },

  init(root = document) {
    ui.initAppearance(root); ui.initLists(root); ui.initComposers(root); ui.initSpinners(root); ui.initActions(root);
  },
};

document.addEventListener("DOMContentLoaded", () => ui.init());
