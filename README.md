# ui

UI kits.

- `basic/` — clean, minimal kit: `ui.css` + `ui.js`. Open `basic/index.html` for the docs (live preview, code and copy button per component) and `basic/example.html` for a demo page.
- `tacticsjournal/` — the look of tacticsjournal.com. Class names match the site, so markup drops straight in. Same layout: `index.html` docs, `example.html` article page.

`index.html` at the root lists every kit; add a `<li>` there for each new kit folder. Published at https://ui.kyleboas.com by Cloudflare Pages, which deploys `main` as-is (no build step, output directory is the repo root).

Serve locally: `python3 -m http.server 8816` from the repo root.
