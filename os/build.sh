#!/usr/bin/env bash
set -euo pipefail

# Build GenieOS ISO using Debian live-build
# Tested on Debian 12 (bookworm)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" &>/dev/null && pwd)"
cd "$SCRIPT_DIR/live"

# Ensure live-build exists
if ! command -v lb &>/dev/null; then
  echo "live-build is not installed. On Debian/Ubuntu: sudo apt install live-build"
  exit 1
fi

# Configure
lb clean --purge || true

# Use auto/config
chmod +x auto/config
./auto/config

# Build
lb build

# Move output to build/
mkdir -p "$SCRIPT_DIR/build"
ISO="$(ls -1t *.iso 2>/dev/null | head -n1 || true)"
if [[ -n "$ISO" ]]; then
  OUT="$SCRIPT_DIR/build/genieos-bookworm-amd64.iso"
  mv "$ISO" "$OUT"
  echo "ISO created: $OUT"
else
  echo "No ISO found. Build may have failed."
  exit 2
fi