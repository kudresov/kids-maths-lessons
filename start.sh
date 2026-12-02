#!/bin/sh
# Serves the app locally so photo feedback in feedback/ can load. Open http://localhost:8765
cd "$(dirname "$0")"
PORT=${PORT:-8765}
( sleep 1; open "http://localhost:$PORT" 2>/dev/null ) &
exec python3 -m http.server "$PORT"
