# ui

UI kits.

- `basic/` — Orbit, a clean, minimal kit (the folder keeps its old name so links still work): `ui.css` + `ui.js`. Open `basic/index.html` for the docs (live preview, code and copy button per component) and `basic/example.html` for a demo page.
- `tacticsjournal/` — the look of tacticsjournal.com. Class names match the site, so markup drops straight in. Same layout: `index.html` docs, `example.html` article page.
- `deck/` — the look of Deck, the native Mac and iPhone multi-column reader (kyleboas/deck), as a web rendition: column headers, reader, tiles, menus, settings. Same layout: `index.html` docs, `example.html` a Deck window of columns (one per screen on a phone). Not public for now: it is left off the root `index.html`, and `_redirects` sends `/deck` to the home page on the published site. To publish it, remove those `_redirects` lines and add its `<li>` back.
- `scope/` — the look of livescope / infinitescope (kyleboas/scope), the STARS-style radar scope. Dark only, like the site. Class names follow the site (its element ids become classes). Same layout: `index.html` docs, `example.html` a full scope screen.
- `divernote/` — Divernote's terminal look (kyleboas/divernote): monospace rows, cursor, composer, phone sheets. Dark only, like the app. Same layout: `index.html` docs, `example.html` a Notes timeline.
- `diverfeed/` — the diverfeed reader (kyleboas/diverfeed): Verdana rows, monospaced cursor and icons, feed list, open post. Same layout: `index.html` docs, `example.html` the phone-style app.
- `syncdchat/` — the Syncd watch room (syncd.chat): near-black, one blue, pill buttons, poll, chat. Dark only. Class names follow the room (its element ids become classes). The second half is the games kit every Syncd game is built from: seats, boards, pieces, answer options. Same layout: `index.html` docs, `example.html` a room playing trivia.
- `flightspoke/` — the look of flightspoke (kyleboas/flightspoke), the airport hub-and-spoke routes map: black world map, blue spokes, orange hub, side panel that becomes a bottom sheet on phones. Dark only. Class names follow the site (its element ids become classes; `body` is `.fs`). The map is SVG with the site's canvas colours. Same layout: `index.html` docs, `example.html` KPHL with a route open.

`index.html` at the root lists every kit; add a `<li>` there for each new kit folder.

Every page has a social sharing image: `<kit>/og.png`, and `og.png` for the home page (1200x630). They are drawn from `og/card.html`, which sets each kit's name, line and colours beside its live example page. After changing a kit's look, run `og/render.sh <kit>`; for a new kit, add its entry in `og/card.html`, run the script, and copy the `og:` tags from another kit's `index.html` and `example.html`.

Published at https://ui.kyleboas.com by Cloudflare Pages, which deploys `main` as-is (no build step, output directory is the repo root).

Serve locally: `python3 -m http.server 8816` from the repo root.

## License

MIT, see [LICENSE](LICENSE). The home page and every kit's docs page say so at the bottom, with a link to the source; copy the `.docs-foot` footer into a new kit's `index.html`.
