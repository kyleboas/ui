// docs.js — turns each .ex block into preview + code + copy. Docs page only.
(() => {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const dedent = (s) => {
    const lines = s.replace(/^\s*\n|\n\s*$/g, "").split("\n");
    const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return lines.map((l) => l.slice(pad)).join("\n");
  };
  // One pass over the raw HTML: tags and attributes get colored, text is escaped.
  const highlight = (code) => code.replace(/<(\/?)([a-zA-Z0-9-]+)([^>]*)>|([^<]+)/g, (m, slash, tag, attrs, text) => {
    if (text != null) return esc(text);
    const a = attrs.replace(/([^\s=]+)(?:=("[^"]*"))?/g, (am, name, val) =>
      `<span class="tok-attr">${esc(name)}</span>` + (val ? `=<span class="tok-str">${esc(val)}</span>` : ""));
    return `&lt;${slash}<span class="tok-tag">${tag}</span>${a}&gt;`;
  });

  function build(ex) {
    const raw = dedent(ex.innerHTML).replace(/=""/g, "");
    const preview = document.createElement("div");
    preview.className = "ex-preview " + (ex.dataset.bg || "");
    preview.innerHTML = ex.innerHTML;
    ex.innerHTML = "";
    if (ex.dataset.title) ex.append(Object.assign(document.createElement("div"), { className: "ex-title", textContent: ex.dataset.title }));
    ex.append(preview);
    const code = document.createElement("div");
    code.className = "ex-code" + (ex.dataset.collapsed != null ? " collapsed" : "");
    code.innerHTML = `<pre><code>${highlight(raw)}</code></pre>`;
    const bar = document.createElement("div");
    bar.className = "ex-bar";
    const toggle = Object.assign(document.createElement("button"), { className: "docs-btn", textContent: code.classList.contains("collapsed") ? "Show code" : "Hide code" });
    toggle.onclick = () => { code.classList.toggle("collapsed"); toggle.textContent = code.classList.contains("collapsed") ? "Show code" : "Hide code"; };
    const copy = Object.assign(document.createElement("button"), { className: "docs-btn", textContent: "Copy" });
    copy.onclick = async () => { await navigator.clipboard.writeText(raw); toast("Copied"); };
    bar.append(toggle, copy);
    ex.append(bar, code);
  }

  // Each loader card gets its own Copy, for the short markup ui.js fills in.
  function cards() {
    document.querySelectorAll(".gl-card").forEach((card) => {
      const markup = card.querySelector(".gl-demo").innerHTML.trim();
      const name = card.querySelector("h4").textContent;
      const btn = Object.assign(document.createElement("button"), { type: "button", className: "docs-copy", textContent: "Copy" });
      btn.setAttribute("aria-label", `Copy ${name}`);
      btn.onclick = async () => { await navigator.clipboard.writeText(markup); toast(`${name} copied`); };
      card.append(btn);
    });
  }

  function toast(text) {
    let box = document.querySelector(".toasts");
    if (!box) {
      box = Object.assign(document.createElement("div"), { className: "toasts" });
      box.setAttribute("aria-live", "polite");
      document.body.append(box);
    }
    const t = Object.assign(document.createElement("div"), { className: "toast", textContent: text });
    box.append(t);
    setTimeout(() => t.remove(), 2000);
  }

  function tokens() {
    const css = getComputedStyle(document.documentElement);
    document.querySelectorAll("[data-token]").forEach((el) => {
      el.querySelector(".val").textContent = css.getPropertyValue(el.dataset.token).trim();
    });
  }

  function sidebar() {
    const side = document.querySelector(".docs-side");
    const links = [...side.querySelectorAll("a[href^='#']")];
    const search = side.querySelector(".docs-search");
    search.addEventListener("input", () => {
      const q = search.value.toLowerCase();
      links.forEach((a) => (a.style.display = a.textContent.toLowerCase().includes(q) ? "" : "none"));
      side.querySelectorAll("h6").forEach((h) => {
        let n = h.nextElementSibling, any = false;
        while (n && n.tagName === "A") { if (n.style.display !== "none") any = true; n = n.nextElementSibling; }
        h.style.display = any ? "" : "none";
      });
    });
    document.querySelector(".docs-menu").onclick = () => side.classList.toggle("open");
    links.forEach((a) => a.addEventListener("click", () => side.classList.remove("open")));
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    }), { rootMargin: "-60px 0px -70% 0px" });
    document.querySelectorAll(".doc[id]").forEach((d) => io.observe(d));
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".ex").forEach(build); cards();
    // docs.js loads before ui.js, so the previews are built before ui.js wires them up
    tokens(); sidebar();
  });
})();
