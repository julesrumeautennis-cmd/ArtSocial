#!/bin/sh
set -eu
if [ -n "${GRAPHIFY_PYTHON:-}" ]; then
  exec "$GRAPHIFY_PYTHON" scripts/graph.py
fi
if command -v graphify >/dev/null 2>&1; then
  interpreter=$(head -n 1 "$(command -v graphify)" | cut -c 3-)
  if [ -x "$interpreter" ]; then exec "$interpreter" scripts/graph.py; fi
fi
exec python3 scripts/graph.py
