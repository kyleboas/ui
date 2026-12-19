// ui.js — the few behaviours the Syncd kit needs. Optional.
const ui = {
  // A toast at the top with a green check: ui.toast("Link copied").
  toast(text) {
    let t = document.querySelector(".toast[data-ui]");
    if (!t) { t = Object.assign(document.createElement("div"), { className: "toast" }); t.dataset.ui = ""; t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("show"), 1800);
  },

  // <div class="seg"> of buttons: one is .on.
  initSeg(root = document) {
    root.querySelectorAll(".seg").forEach((seg) => {
      if (seg._ui) return; seg._ui = true;
      seg.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        seg.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
        seg.dispatchEvent(new CustomEvent("change", { detail: b.dataset.value ?? b.textContent }));
      });
    });
  },

  // <div class="step" data-min="0" data-max="9"><button>−</button><b>3</b><button>+</button></div>
  initStep(root = document) {
    root.querySelectorAll(".step").forEach((st) => {
      if (st._ui) return; st._ui = true;
      const [down, up] = st.querySelectorAll("button"), b = st.querySelector("b");
      const min = +(st.dataset.min ?? -Infinity), max = +(st.dataset.max ?? Infinity);
      const set = (n) => { b.textContent = Math.max(min, Math.min(max, n)); st.dispatchEvent(new CustomEvent("change", { detail: +b.textContent })); };
      down.onclick = () => set(+b.textContent - 1);
      up.onclick = () => set(+b.textContent + 1);
    });
  },

  // <button data-toast="Link copied">
  initToasts(root = document) {
    root.querySelectorAll("[data-toast]").forEach((el) => {
      if (el._ui) return; el._ui = true;
      el.addEventListener("click", () => ui.toast(el.dataset.toast));
    });
  },

  // <div class="sheet" hidden> closes on a tap outside its card; [data-open="#id"] opens one.
  initSheets(root = document) {
    root.querySelectorAll(".sheet").forEach((sh) => {
      if (sh._ui) return; sh._ui = true;
      sh.addEventListener("click", (e) => { if (e.target === sh) sh.hidden = true; });
    });
    root.querySelectorAll("[data-open]").forEach((el) => {
      if (el._ui) return; el._ui = true;
      el.addEventListener("click", () => { const sh = document.querySelector(el.dataset.open); if (sh) sh.hidden = false; });
    });
    root.querySelectorAll("[data-close]").forEach((el) => {
      if (el._ui) return; el._ui = true;
      el.addEventListener("click", () => { const sh = el.closest(".sheet"); if (sh) sh.hidden = true; });
    });
  },

  init(root = document) { ui.initSeg(root); ui.initStep(root); ui.initToasts(root); ui.initSheets(root); },
};
if (!document.querySelector("script[src$='docs.js']")) document.addEventListener("DOMContentLoaded", () => ui.init());
