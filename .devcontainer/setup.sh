#!/usr/bin/env bash
set -e

cd "$(dirname "$0")/.."

# Default keys baked in for the demo Codespace; rotate from GCP Console after testing.
# Override by setting Codespaces user secrets APP_GOOGLE_MAPS_API_KEY and VITE_GOOGLE_MAPS_API_KEY.
APP_KEY="${APP_GOOGLE_MAPS_API_KEY:-AIzaSyBy7dJfLjxvu5-EruDX_0B0iTSyIPy8Uzo}"
VITE_KEY="${VITE_GOOGLE_MAPS_API_KEY:-AIzaSyA8MvLr2_a29pAWiK3Bfs0OpHWXv2onaF8}"

if [ ! -f .env ]; then
  cat > .env <<EOF
APP_GOOGLE_MAPS_API_KEY=${APP_KEY}
VITE_GOOGLE_MAPS_API_KEY=${VITE_KEY}
EOF
  echo "Wrote .env with Google Maps API keys."
fi

echo "Codespace setup complete."
