#!/bin/sh
# Redraw the social images: og/render.sh            every kit and the home page
#                           og/render.sh scope deck  just those kits
# Needs a Chrome: set CHROME to its path if it is not found below.
set -e
cd "$(dirname "$0")/.."

if [ -z "$CHROME" ]; then
  for c in "$HOME"/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell \
           "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
    [ -x "$c" ] && CHROME=$c
  done
fi
[ -n "$CHROME" ] || { echo "No Chrome found; set CHROME to its path." >&2; exit 1; }

port=${PORT:-8817}
python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1 &
server=$!
trap 'kill $server' EXIT
sleep 1

draw() { # draw <output> <query>
  "$CHROME" --headless --hide-scrollbars --window-size=1200,630 --virtual-time-budget=6000 \
    --screenshot="$PWD/$1" "http://127.0.0.1:$port/og/card.html$2" 2>/dev/null
  echo "$1"
}

if [ $# -eq 0 ]; then
  draw og.png ""
  for d in */ui.css; do set -- "$@" "${d%/ui.css}"; done
fi
for kit in "$@"; do draw "$kit/og.png" "?kit=$kit"; done
