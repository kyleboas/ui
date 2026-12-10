// ui.js — tiny helpers for the parts CSS can't do alone. Optional.
const ui = {
  // Tabs: <div class="tabs" data-tabs> <button aria-controls="panelId">…
  initTabs(root = document) {
    root.querySelectorAll("[data-tabs]").forEach((tabs) => {
      const buttons = [...tabs.querySelectorAll("button")];
      tabs.setAttribute("role", "tablist");
      const select = (btn) => buttons.forEach((b) => {
        const on = b === btn;
        b.setAttribute("aria-selected", on);
        b.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(b.getAttribute("aria-controls"));
        if (panel) { panel.setAttribute("role", "tabpanel"); panel.hidden = !on; }
      });
      buttons.forEach((b, i) => {
        b.setAttribute("role", "tab");
        b.addEventListener("click", () => select(b));
        b.addEventListener("keydown", (e) => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!step) return;
          const next = buttons[(i + step + buttons.length) % buttons.length];
          select(next); next.focus();
        });
      });
      select(buttons.find((b) => b.getAttribute("aria-selected") === "true") || buttons[0]);
    });
  },

  // Segmented controls + swatches: <div data-segmented><button aria-pressed>…
  initSegmented(root = document) {
    root.querySelectorAll("[data-segmented]").forEach((group) => {
      const buttons = [...group.querySelectorAll("button")];
      buttons.forEach((b) => b.addEventListener("click", () => {
        buttons.forEach((x) => x.setAttribute("aria-pressed", x === b));
        group.dispatchEvent(new CustomEvent("change", { detail: b.value || b.textContent.trim() }));
      }));
    });
  },

  // Fade elements with class="reveal" in as they scroll into view
  initReveal(root = document) {
    const els = root.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) return els.forEach((e) => e.classList.add("in"));
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.15 });
    els.forEach((e) => io.observe(e));
  },

  // Toast: ui.toast("Saved")
  toast(text, ms = 2500) {
    let box = document.querySelector(".toasts");
    if (!box) {
      box = Object.assign(document.createElement("div"), { className: "toasts" });
      box.setAttribute("aria-live", "polite");
      document.body.append(box);
    }
    const t = Object.assign(document.createElement("div"), { className: "toast", textContent: text });
    box.append(t);
    setTimeout(() => t.remove(), ms);
  },

  // Theme: ui.setTheme("light" | "dark" | "auto")
  setTheme(mode) {
    if (mode === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.dataset.theme = mode;
  },
};

document.addEventListener("DOMContentLoaded", () => { ui.initTabs(); ui.initSegmented(); ui.initReveal(); });
