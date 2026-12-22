// ui.js — behaviour for the kyleboas.com kit. Load it in <head>; it wires the page up once it is ready.
// Nothing here makes a network request.
//   ui.loader(kind, variant, text)  the full markup of a loader, for pages without this script
//   ui.fill(root)                   fill empty .tl-loader / .il-loader / .iml-loader elements added later
const ui = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  document.documentElement.classList.add("js");

  // Durations come from the stylesheet so JS and CSS never drift apart.
  const ms = (name, fallback) => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const n = parseFloat(raw);
    if (Number.isNaN(n)) return fallback;
    return raw.endsWith("ms") ? n : n * 1000;
  };

  /* ---- loaders ----
     Geometry and markup ported from Generative Loaders by Kasturi Khanke and
     Generative Loaders contributors (c) 2026, MIT licensed. The full notice is
     in ui.css and GENERATIVE_LOADERS_LICENSE.md; keep it with this code. */
    const scrambleGlyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789()[]{}:;?/";
  const particleOffsets = [[-16, -9], [13, -13], [-9, 12], [17, 7], [1, -18]];
  const dissolveParticles = [[30, -11], [21, -6], [36, -1], [16, 4], [28, 9], [12, 13]];
  const fragmentOffsets = [[-8, -6], [8, -5], [-7, 7], [7, 6]];

  /* --- inline loaders --- */

  const matrixDots = Array.from({ length: 25 }, (_, index) => {
    const x = index % 5;
    const y = Math.floor(index / 5);
    return { index, distance: Math.abs(x - 2) + Math.abs(y - 2) };
  });

  const vortexDots = [8, 12, 16].flatMap((count, ring) => Array.from({ length: count }, (_, index) => ({
    id: `${ring}-${index}`,
    x: 50 + Math.sin((index * (360 / count) + ring * 11) * Math.PI / 180) * (18 + ring * 14),
    y: 50 - Math.cos((index * (360 / count) + ring * 11) * Math.PI / 180) * (18 + ring * 14),
    delay: -(ring * .12 + index / count),
    scale: 1 - ring * .12,
  })));

  /* --- image loaders --- */

  const imageTiles = Array.from({ length: 16 }, (_, index) => ({
    index,
    x: index % 4,
    y: Math.floor(index / 4),
  }));

  const resolutionCells = Array.from({ length: 36 }, (_, index) => {
    const x = index % 6;
    const y = Math.floor(index / 6);
    return { index, distance: Math.abs(x - 2.5) + Math.abs(y - 2.5), tone: 28 + ((x * 13 + y * 9) % 34) };
  });

  const coalesceParticles = Array.from({ length: 24 }, (_, index) => {
    const angle = index * 137.508 * Math.PI / 180;
    const radiusX = 42 + ((index * 7) % 8);
    const radiusY = 38 + ((index * 11) % 10);
    const startX = 50 + Math.cos(angle) * radiusX;
    const startY = 50 + Math.sin(angle) * radiusY;
    const bend = ((index % 5) - 2) * 1.8;
    return {
      index,
      startX,
      startY,
      midX: startX * .46 + 50 * .54 - Math.sin(angle) * bend,
      midY: startY * .46 + 50 * .54 + Math.cos(angle) * bend,
      endX: 50 + Math.cos(angle * 1.7) * (1.2 + index % 3 * .55),
      endY: 50 + Math.sin(angle * 1.7) * (1.2 + index % 3 * .55),
      size: 1.35 + ((index * 7) % 5) * .32,
      delay: -((index * 11) % 24) / 24,
      opacity: .42 + (index % 4) * .12,
    };
  });

  const diffusionParticles = Array.from({ length: 28 }, (_, index) => ({
    index,
    x: 8 + ((index * 37) % 84),
    y: 8 + ((index * 53) % 84),
    size: 1.8 + ((index * 7) % 5) * .7,
    delay: -((index * 13) % 28) / 28,
  }));

  const esc = (char) => char === '&' ? '&amp;' : char === '<' ? '&lt;' : char === '>' ? '&gt;' : char;
  const glyph = (char) => char === ' ' ? '&nbsp;' : esc(char);

  /* --- text loaders: upstream charNodes() word/space grouping --- */

  function charNodes(text, render) {
    let offset = 0;
    return text.split(/(\s+)/).filter(Boolean).map((token) => {
      const start = offset;
      offset += Array.from(token).length;
      /* Upstream drops the raw whitespace into .tl-space (which is pre-wrap) and
         only routes word characters through the per-character render. */
      if (/^\s+$/.test(token)) {
        const parts = token.split('\n');
        return `<span class="tl-space">${parts
          .map((part, i) => `<span>${part}${i < parts.length - 1 ? '<br>' : ''}</span>`).join('')}</span>`;
      }
      return `<span class="tl-word">${Array.from(token).map((char, i) => render(char, start + i)).join('')}</span>`;
    }).join('');
  }

  /* Every reveal is driven by the shared CSS loop keyed on --gl-i, standing in
     for the per-character framer-motion transitions upstream runs on a stream. */
  const plainChar = (char, index) =>
    `<span class="tl-char gl-text-char" style="--gl-i:${index}">${glyph(char)}</span>`;

  const decodeChar = (char, index) => char === ' '
    ? `<span class="tl-decode-char" style="--gl-i:${index}"><b>${glyph(char)}</b></span>`
    : `<span class="tl-decode-char" style="--gl-i:${index}"><b>${glyph(char)}</b><i>${esc(scrambleGlyphs[index % scrambleGlyphs.length])}</i></span>`;

  const dissolveChar = (char, index) => {
    const particles = char === ' ' ? '' : dissolveParticles
      .map(([x, y], p) => `<i aria-hidden="true" style="--gl-px:${x}px;--gl-py:${y}px;--gl-p:${p}"></i>`)
      .join('');
    return `<span class="tl-dissolve-char" style="--gl-i:${index}"><b>${glyph(char)}</b>${particles}</span>`;
  };

  const coalesceChar = (char, index) => {
    /* Upstream leaves coalesce's debris unmarked; only dissolve's is aria-hidden. */
    const particles = char === ' ' ? '' : particleOffsets.slice(0, 3)
      .map(([x, y], p) => `<i style="--gl-px:${x * .55}px;--gl-py:${y * .55}px;--gl-p:${p}"></i>`)
      .join('');
    return `<span class="tl-coalesce-char" style="--gl-i:${index}"><b>${glyph(char)}</b>${particles}</span>`;
  };

  /* Upstream shears the three bands apart before they settle: x = -3, 3, 2. */
  const sliceOffsets = [-3, 3, 2];

  const sliceChar = (char, index) =>
    `<span class="tl-slice-char" style="--gl-i:${index}">${sliceOffsets
      .map((x, part) => `<i class="tl-slice-part tl-slice-part-${part + 1}" style="--gl-px:${x}px;--gl-p:${part}">${glyph(char)}</i>`).join('')}</span>`;

  const fragmentChar = (char, index) =>
    `<span class="tl-fragment-char" style="--gl-i:${index}">${fragmentOffsets
      .map(([x, y], f) => `<i class="tl-fragment tl-fragment-${f + 1}" style="--gl-px:${x}px;--gl-py:${y}px;--gl-f:${f}">${glyph(char)}</i>`).join('')}</span>`;

  /* Upstream's stream variants never run through charNodes(). SkeletonText,
     WipeText, RedactText and LineText splitAt() the stream cursor and animate the
     incoming remainder as a single element over an already-settled stable half.
     The gallery replays one loop from a cursor at 0, so the stable span is empty
     and the whole phrase is the incoming token. */
  const streamText = (text) => Array.from(text).map(esc).join('');

  function textVisual(variant, text) {
    /* Upstream only falls back to shimmer bars while the stream is still empty. */
    if (variant === 'skeleton') return text
      ? `<span class="tl-copy tl-skeleton-stream"><span></span><span class="tl-skeleton-token">${streamText(text)}</span></span>`
      : `<span class="tl-copy tl-skeleton-wrap"><span class="tl-skeleton"><i></i><i></i></span></span>`;
    if (variant === 'wipe') return `<span class="tl-copy tl-wipe-stream"><span></span><span>${streamText(text)}</span></span>`;
    if (variant === 'line') return `<span class="tl-copy tl-line-stream"><span></span><span>${streamText(text)}</span></span>`;
    if (variant === 'redact') return `<span class="tl-copy tl-redact"><span></span><span class="tl-redact-word"><span>${streamText(text)}</span><i></i></span></span>`;
    if (variant === 'decode') return `<span class="tl-copy tl-decode">${charNodes(text, decodeChar)}</span>`;
    if (variant === 'dissolve') return `<span class="tl-copy tl-dissolve">${charNodes(text, dissolveChar)}</span>`;
    if (variant === 'coalesce') return `<span class="tl-copy tl-coalesce">${charNodes(text, coalesceChar)}</span>`;
    if (variant === 'slice') return `<span class="tl-copy tl-slice">${charNodes(text, sliceChar)}</span>`;
    if (variant === 'fragments') return `<span class="tl-copy tl-fragments">${charNodes(text, fragmentChar)}</span>`;
    if (variant === 'typewriter') return `<span class="tl-copy tl-typewriter">${charNodes(text, plainChar)}<i class="tl-cursor"></i></span>`;
    /* Terminal streams too: upstream fades the incoming remainder in as one span
       behind the prompt glyph, with no charNodes() splitting. */
    if (variant === 'terminal') return `<span class="tl-copy tl-terminal"><b aria-hidden="true">&rsaquo;</b><span><span>${streamText(text)}</span></span><i class="tl-terminal-cursor"></i></span>`;
    return `<span class="tl-copy tl-${variant}">${charNodes(text, plainChar)}</span>`;
  }

  /* --- inline loaders --- */

  function inlineVisual(variant) {
    const i = (n, style) => Array.from({ length: n }, (_, index) => `<i${style ? ` style="${style(index)}"` : ''}></i>`).join('');
    if (variant === 'glyph') return `<span class="il-glyph">${i(9, (n) => `--il-i:${n};--il-delay:${n * -.11}s`)}</span>`;
    if (variant === 'matrix') return `<span class="il-matrix">${matrixDots.map(({ index, distance }) => `<i style="--il-i:${index};--il-distance:${distance};--il-delay:${distance * -.13 - index * .008}s"></i>`).join('')}</span>`;
    if (variant === 'orbit') return `<span class="il-orbit"><i></i><i></i><i></i><b></b></span>`;
    if (variant === 'ripple') return `<span class="il-ripple"><i></i><i></i><i></i><b></b></span>`;
    if (variant === 'signal') return `<span class="il-signal">${i(5, (n) => `--il-i:${n};--il-delay:${n * -.12}s`)}</span>`;
    if (variant === 'spark') return `<span class="il-spark"><i></i><i></i><i></i></span>`;
    if (variant === 'rotor') return `<span class="il-rotor"><svg aria-hidden="true" viewBox="0 0 100 100"><path class="il-rotor-spokes" d="M50 56 L50 22 M50 56 L79.45 73 M50 56 L20.55 73"></path><circle class="il-rotor-ring il-rotor-ring-top" cx="50" cy="18" r="13"></circle><circle class="il-rotor-ring il-rotor-ring-right" cx="82.91" cy="75" r="13"></circle><circle class="il-rotor-ring il-rotor-ring-left" cx="17.09" cy="75" r="13"></circle><circle class="il-rotor-hub-glow" cx="50" cy="56" r="12"></circle><circle class="il-rotor-hub" cx="50" cy="56" r="8.5"></circle></svg></span>`;
    if (variant === 'pixel-drift') return `<span class="il-pixel-drift">${i(16, (n) => `--il-i:${n};--il-delay:${((n % 4) + Math.floor(n / 4)) * -.1}s`)}</span>`;
    if (variant === 'chomp') return `<span class="il-chomp"><b></b>${i(4, (n) => `--il-delay:${n * -.24}s`)}</span>`;
    if (variant === 'snake') return `<span class="il-snake">${i(7, (n) => `--il-i:${n};--il-scale:${1 - n * .075}`)}<b></b></span>`;
    if (variant === 'fold') return `<span class="il-fold">${i(4, (n) => `--il-delay:${n * -.18}s`)}</span>`;
    if (variant === 'gravity') return `<span class="il-gravity">${i(5, (n) => `--il-angle:${n * 72}deg;--il-delay:${n * -.19}s`)}<b></b></span>`;
    if (variant === 'domino') return `<span class="il-domino">${i(4, (n) => `--il-delay:calc(var(--il-duration) * ${(3 - n) * -.115})`)}</span>`;
    if (variant === 'aperture') return `<span class="il-aperture">${i(6, (n) => `--il-angle:${n * 60}deg;--il-delay:${n * -.08}s`)}<b></b></span>`;
    if (variant === 'dot-pulse') return `<span class="il-dot-pulse">${i(4, (n) => `--il-i:${3 - n}`)}</span>`;
    if (variant === 'vortex') return `<span class="il-vortex">${vortexDots.map((d) => `<i style="--il-x:${d.x}%;--il-y:${d.y}%;--il-delay:${d.delay}s;--il-scale:${d.scale}"></i>`).join('')}<b></b></span>`;
    if (variant === 'halo') return `<span class="il-halo">${i(8, (n) => `--il-angle:${n * 45}deg;--il-i:${n}`)}</span>`;
    /* count-up ticks 0 to 100 in generative-loaders.js; 0 is the no-JS resting frame. */
    return `<span class="il-count-up" data-gl-count-up data-value="0">0</span>`;
  }

  /* --- image loaders --- */

  function imageVisual(variant) {
    if (variant === 'skeleton') return `<span class="iml-skeleton"><i></i><b></b></span>`;
    if (variant === 'bands') return `<span class="iml-bands"><i></i><i></i><i></i><b></b></span>`;
    if (variant === 'tiles') return `<span class="iml-tiles">${imageTiles.map(({ index, x, y }) => `<i style="--iml-i:${index};--iml-delay:${(Math.abs(x - 1.5) + Math.abs(y - 1.5) - 4) * .12}s"></i>`).join('')}</span>`;
    if (variant === 'scan') return `<span class="iml-scan"><i></i><b></b><em></em></span>`;
    if (variant === 'pixel-grid') return `<span class="iml-pixel-grid">${imageTiles.map(({ x, y }) => `<i style="--iml-x:${x};--iml-y:${y};--iml-delay:${(x + y - 6) * .09}s"></i>`).join('')}</span>`;
    if (variant === 'resolution') return `<span class="iml-resolution">${resolutionCells.map(({ distance, tone }) => `<i style="--iml-delay:${(distance - 6) * .055}s;--iml-tone:${tone}%"></i>`).join('')}</span>`;
    if (variant === 'coalesce') return `<span class="iml-coalesce">${coalesceParticles.map((p) => `<i style="--iml-start-x:${p.startX}%;--iml-start-y:${p.startY}%;--iml-mid-x:${p.midX}%;--iml-mid-y:${p.midY}%;--iml-end-x:${p.endX}%;--iml-end-y:${p.endY}%;--iml-particle-size:${p.size}%;--iml-delay:calc(var(--iml-duration) * ${p.delay});--iml-particle-opacity:${p.opacity}"></i>`).join('')}<b></b></span>`;
    if (variant === 'diffusion') return `<span class="iml-diffusion">${diffusionParticles.map((p) => `<i style="--iml-x:${p.x}%;--iml-y:${p.y}%;--iml-dot-size:${p.size}%;--iml-delay:calc(var(--iml-duration) * ${p.delay})"></i>`).join('')}</span>`;
    if (variant === 'raster') return `<span class="iml-raster">${Array.from({ length: 8 }, (_, n) => `<i style="--iml-i:${n};--iml-delay:calc(var(--iml-duration) * ${n * -.035})"></i>`).join('')}</span>`;
    if (variant === 'bloom') return `<span class="iml-bloom"><i></i><b></b><em></em></span>`;
    if (variant === 'focus') return `<span class="iml-focus"><i></i><i></i><i></i><b></b></span>`;
    return `<span class="iml-shutter"><i></i><i></i><b></b><em></em></span>`;
  }

  const inside = {
    text: (variant, text) => `<span class="tl-visual" aria-hidden="true">${textVisual(variant, text)}</span>`,
    inline: (variant) => inlineVisual(variant),
    image: (variant) => `<span class="iml-visual" aria-hidden="true">${imageVisual(variant)}</span>`,
  };
  const classes = { text: "tl-loader", inline: "il-loader", image: "iml-loader" };
  const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

  function loader(kind, variant, text = "Loading") {
    return `<span class="${classes[kind]}" data-variant="${variant}" role="status" aria-label="${attr(text)}">${inside[kind](variant, text)}</span>`;
  }

  // <span class="tl-loader" data-variant="wave">Thinking</span> becomes the full loader.
  function fill(root = document) {
    for (const [kind, name] of Object.entries(classes)) {
      root.querySelectorAll(`.${name}[data-variant]`).forEach((el) => {
        if (el.children.length) return;
        const text = el.textContent.trim();
        if (!el.hasAttribute("role")) el.setAttribute("role", "status");
        if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", text || "Loading");
        el.innerHTML = inside[kind](el.dataset.variant, text);
      });
    }
    root.querySelectorAll("[data-gl-count-up]").forEach((node) => { if (!timers.has(node)) count(node); });
  }

  // The count-up loader walks 0 to 100 at 45ms a step and rests 800ms at the top.
  const timers = new Map();
  function count(node) {
    clearTimeout(timers.get(node));
    timers.delete(node);
    if (!node.isConnected || reduced.matches || node.closest('.is-paused, [data-paused="true"]')) return;
    const gallery = node.closest(".gl-gallery");
    const value = Number(node.dataset.value);
    timers.set(node, setTimeout(() => {
      node.dataset.value = node.textContent = String(value === 100 ? 0 : value + 1);
      count(node);
    }, (value === 100 ? 800 : 45) / (Number(gallery?.dataset.rate) || 1)));
  }
  const countAll = (root = document) => root.querySelectorAll("[data-gl-count-up]").forEach(count);
  reduced.addEventListener("change", () => countAll());

  /* ---- loader gallery: speed, pause, restart ---- */
  document.addEventListener("click", (e) => {
    const gallery = e.target.closest?.(".gl-gallery");
    if (!gallery) return;
    const speed = e.target.closest("[data-gl-speed]");
    const pause = e.target.closest("[data-gl-pause]");
    if (speed) {
      const rate = Number(speed.dataset.glSpeed);
      gallery.dataset.rate = rate;
      gallery.style.setProperty("--gl-text-duration", `${1.2 / rate}s`);
      gallery.querySelectorAll(".il-loader").forEach((l) => l.style.setProperty("--il-duration", `${1.2 / rate}s`));
      gallery.querySelectorAll(".iml-loader").forEach((l) => l.style.setProperty("--iml-duration", `${2.35 / rate}s`));
      gallery.querySelectorAll("[data-gl-speed]").forEach((b) => b.setAttribute("aria-pressed", String(b === speed)));
    } else if (pause) {
      const paused = gallery.classList.toggle("is-paused");
      pause.textContent = paused ? "Play" : "Pause";
      pause.setAttribute("aria-pressed", String(paused));
      countAll(gallery);
    } else if (e.target.closest("[data-gl-restart]")) {
      gallery.classList.add("is-restarting");
      void gallery.offsetWidth;
      gallery.classList.remove("is-restarting");
      gallery.querySelectorAll("[data-gl-count-up]").forEach((n) => { n.dataset.value = n.textContent = "0"; });
      countAll(gallery);
    }
  });

  /* ---- entrance: .fade lifts out of its blur when it scrolls into view ---- */
  function initFade() {
    const io = new IntersectionObserver((entries) => entries.forEach((x) => {
      if (x.isIntersecting) { x.target.classList.add("v"); io.unobserve(x.target); }
    }), { threshold: .1, rootMargin: "0px 0px -50px 0px" });
    document.querySelectorAll('header.fade, section[data-s="1"]').forEach((el) => el.classList.add("v"));
    setTimeout(() => document.querySelectorAll(".fade").forEach((el) => io.observe(el)), 100);
  }

  /* ---- typed line: <span class="tw" data-phrases="one|two"></span> ---- */
  function initTyped() {
    document.querySelectorAll(".tw[data-phrases]").forEach((tw) => {
      const p = tw.dataset.phrases.split("|");
      if (reduced.matches) { tw.textContent = p[0]; return; }
      let i = 0, c = 0, d = false;
      (function t() {
        const s = p[i];
        tw.textContent = s.substring(0, d ? --c : ++c);
        let n = d ? 50 : 100;
        if (!d && c === s.length) { n = 1500; d = true; }
        else if (d && c === 0) { d = false; i = (i + 1) % p.length; n = 500; }
        setTimeout(t, n);
      })();
    });
  }

  /* ---- newsletter sheet ----
     Submitting never leaves the page. It fires a "newsletter-submit" event with
     { email, done(message, "success" | "error") }: call preventDefault() on it
     and send the address yourself. */
  function initNewsletter() {
    document.querySelectorAll("[data-newsletter-cta]").forEach((cta) => {
      const open = cta.querySelector("[data-newsletter-open]"), sheet = cta.querySelector(".newsletter-sheet");
      const scrim = cta.querySelector(".newsletter-scrim");
      const show = (on, focus = true) => {
        if (sheet.hidden === !on) return;
        sheet.hidden = !on;
        if (scrim) scrim.hidden = !on;
        open.setAttribute("aria-expanded", String(on));
        say(sheet, "", "idle");
        if (on) sheet.querySelector("input").focus(); else if (focus) open.focus();
      };
      open.addEventListener("click", () => show(true));
      sheet.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); show(false); } });
      document.addEventListener("pointerdown", (e) => {
        if (!sheet.hidden && (e.target === scrim || !cta.contains(e.target))) show(false, false);
      });
    });
  }
  const say = (sheet, message, state) => {
    const status = sheet.querySelector(".newsletter-sheet-status");
    if (status) { status.textContent = message; status.dataset.state = state; }
  };
  document.addEventListener("submit", (e) => {
    const sheet = e.target.closest(".newsletter-sheet");
    if (!sheet) return;
    e.preventDefault();
    const input = sheet.querySelector("input"), go = sheet.querySelector(".newsletter-sheet-go"), label = go.textContent;
    const done = (message, state) => {
      go.disabled = false; go.textContent = label;
      if (state === "success") input.value = "";
      say(sheet, message, state);
    };
    const event = new CustomEvent("newsletter-submit", { bubbles: true, cancelable: true, detail: { email: input.value.trim(), done } });
    go.disabled = true; go.textContent = "Subscribing…";
    say(sheet, "Submitting your email…", "submitting");
    if (sheet.dispatchEvent(event)) done("Nothing was sent: this form is not connected yet.", "idle");
  });

  /* ---- surfaces: variant tabs, replay, copy, view code ---- */
  const stageOf = (el) => el.closest(".surface")?.querySelector(".stage");
  const status = (el, text) => {
    const line = el.closest(".spec")?.querySelector(".spec-status");
    if (line) line.textContent = text;
  };
  const codeOf = (el) => (el.closest(".spec")?.querySelector(".spec-src code")?.textContent || "").trimEnd();

  async function copy(btn, text) {
    try {
      await navigator.clipboard.writeText(text);
      btn.setAttribute("data-copied", "");
      setTimeout(() => btn.removeAttribute("data-copied"), ms("--duration-very-slow", 500) * 3);
      return "Code copied to the clipboard.";
    } catch { return "Copy was blocked. Select the code and copy it manually."; }
  }

  const playing = new WeakMap();
  function play(stage, note) {
    clearTimeout(playing.get(stage));
    stage.classList.remove("is-playing", "is-done");
    if (reduced.matches) {
      stage.classList.add("is-done");
      status(stage, "Reduced motion: end state shown immediately.");
      return;
    }
    void stage.offsetWidth;
    stage.classList.add("is-playing");
    status(stage, note);
    playing.set(stage, setTimeout(() => stage.classList.remove("is-playing"), ms("--duration-very-slow", 500) * 3));
  }

  function initVariants() {
    document.querySelectorAll(".variants").forEach((group) => {
      const buttons = [...group.querySelectorAll("button")], pill = group.querySelector(".variants-pill"), stage = stageOf(group);
      const move = (btn, animate) => {
        if (!pill) return;
        if (!animate) pill.style.transition = "none";
        pill.style.width = `${btn.offsetWidth}px`;
        pill.style.transform = `translateX(${btn.offsetLeft}px)`;
        if (!animate) { void pill.offsetWidth; pill.style.transition = ""; }
      };
      const select = (btn) => {
        buttons.forEach((b) => { b.setAttribute("aria-checked", String(b === btn)); b.tabIndex = b === btn ? 0 : -1; });
        if (stage) {
          stage.dataset.variant = btn.dataset.variant;
          stage.dispatchEvent(new CustomEvent("variantchange", { detail: btn.dataset.variant }));
          if (group.closest(".surface").querySelector("[data-replay]")) play(stage, `Playing: ${btn.textContent}.`);
        }
        move(btn, true);
      };
      const current = () => buttons.find((b) => b.getAttribute("aria-checked") === "true") || buttons[0];
      group.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) select(b); });
      group.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = buttons.indexOf(document.activeElement);
        if (!step || i < 0) return;
        e.preventDefault();
        const next = buttons[(i + step + buttons.length) % buttons.length];
        next.focus(); select(next);
      });
      buttons.forEach((b) => { b.tabIndex = b === current() ? 0 : -1; });
      new ResizeObserver(() => move(current(), false)).observe(group);
    });
  }

  let opener = null;
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest?.(".surface-actions button");
    if (!btn) return;
    if ("replay" in btn.dataset) play(stageOf(btn), "Replayed.");
    if ("copy" in btn.dataset) status(btn, await copy(btn, codeOf(btn)));
    if ("code" in btn.dataset) {
      const dialog = document.querySelector(".code-dialog");
      if (!dialog) return;
      opener = btn;
      dialog.querySelector(".code-dialog-t").textContent = btn.closest(".spec").querySelector("h2").textContent;
      dialog.querySelector("[data-dialog-code]").textContent = codeOf(btn);
      dialog.showModal();
      dialog.querySelector("[data-dialog-close]").focus();
    }
  });

  function initDialog() {
    document.querySelectorAll(".code-dialog").forEach((dialog) => {
      const live = dialog.querySelector(".code-dialog-live");
      const close = () => {
        if (reduced.matches) return dialog.close();
        dialog.classList.add("is-closing");
        setTimeout(() => { dialog.classList.remove("is-closing"); dialog.close(); }, ms("--duration-quick", 150));
      };
      dialog.addEventListener("close", () => { if (live) live.textContent = ""; opener?.focus(); opener = null; });
      dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
      dialog.addEventListener("click", async (e) => {
        const tool = e.target.closest("button");
        if (e.target === dialog || tool?.matches("[data-dialog-close]")) close();
        else if (tool?.matches("[data-dialog-copy]")) {
          const said = await copy(tool, dialog.querySelector("[data-dialog-code]").textContent);
          if (live) live.textContent = said;
        }
      });
    });
  }

  /* ---- one-purpose tool: empty, has value, copied, cleared ---- */
  const SAMPLE = "The second half was the same shape as the first, played faster.";
  function initTool() {
    document.querySelectorAll(".demo-tool").forEach((tool) => {
      const field = tool.querySelector("textarea"), hint = tool.querySelector(".demo-tool-hint");
      const go = tool.querySelector(".demo-tool-go"), label = go.querySelector("span"), clear = tool.querySelector(".demo-tool-clear");
      const idle = label.textContent, intro = hint.textContent;
      const swap = (el, mark, text) => {
        if (el.textContent === text) return;
        mark.classList.remove("is-swapping");
        void mark.offsetWidth;
        el.textContent = text;
        mark.classList.add("is-swapping");
      };
      let timer = 0;
      const render = (state) => {
        clearTimeout(timer);
        const n = field.value.trim().length;
        tool.dataset.state = state || (n ? "filled" : "empty");
        go.disabled = clear.disabled = !n;
        swap(label, go, state === "copied" ? "Copied" : idle);
        swap(hint, hint, state === "copied" ? `${n} characters on the clipboard.` : state === "cleared" ? "Cleared." : n ? `${n} characters ready.` : intro);
        if (state) timer = setTimeout(render, 2000);
      };
      field.addEventListener("input", () => render());
      tool.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!field.value.trim()) return;
        try { await navigator.clipboard.writeText(field.value); render("copied"); }
        catch { swap(hint, hint, "Copy was blocked. Select the text and copy it manually."); }
      });
      clear.addEventListener("click", () => {
        tool.classList.add("is-clearing");
        setTimeout(() => { tool.classList.remove("is-clearing"); field.value = ""; render("cleared"); }, reduced.matches ? 0 : ms("--duration-slow", 400));
      });
      stageOf(tool)?.addEventListener("variantchange", (e) => { field.value = e.detail === "filled" ? SAMPLE : ""; render(); });
      render();
    });
  }

  /* The duration comparison keeps looping while it is on screen. */
  function initAmbient() {
    if (reduced.matches) return;
    const io = new IntersectionObserver((entries) => entries.forEach((x) => x.target.classList.toggle("is-ambient", x.isIntersecting)), { threshold: .55 });
    document.querySelectorAll(".motion-tokens-stage").forEach((el) => io.observe(el));
  }

  document.addEventListener("DOMContentLoaded", () => {
    fill(); initFade(); initTyped(); initNewsletter(); initVariants(); initDialog(); initTool(); initAmbient();
  });

  return { loader, fill };
})();
