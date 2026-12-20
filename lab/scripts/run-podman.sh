#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

bun run build

IMAGE="${WORKERD_IMAGE:-docker.io/cloudflare/workerd:latest}"
PORT="${PORT:-8787}"

if ! command -v podman >/dev/null 2>&1; then
  echo "Podman is not installed." >&2
  exit 1
fi

echo "workerd with D1/R2/DO needs --experimental."
echo "Open http://localhost:$PORT"

exec podman run --rm \
  -p "$PORT:8787" \
  -v "$ROOT/workerd:/app:ro" \
  -v "learn-workerd-data:/data" \
  "$IMAGE" \
  --experimental \
  --data-dir=/data
