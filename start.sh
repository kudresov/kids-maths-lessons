#!/bin/sh
# Serves the app locally (photo feedback in feedback/ and lesson-review notes need a server).
# Open http://localhost:8765 — the lesson review portal is at http://localhost:8765/#/review
cd "$(dirname "$0")"
PORT=${PORT:-8765}
( sleep 1; open "http://localhost:$PORT/#/review" 2>/dev/null ) &
if command -v node >/dev/null 2>&1; then PORT=$PORT exec node tools/serve.mjs; fi
exec python3 -m http.server "$PORT"
