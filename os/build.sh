#!/usr/bin/env bash
set -euo pipefail

# Build Luke Angel OS ISO using live-build
# Target: Ubuntu 25.04 (Plucky Puffin)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" &>/dev/null && pwd)"
LIVE_DIR="$SCRIPT_DIR/live"
ASSETS_DIR="$SCRIPT_DIR/assets"
INCLUDES_DIR="$LIVE_DIR/config/includes.chroot"
mkdir -p "$INCLUDES_DIR"
cd "$LIVE_DIR"

# Ensure live-build exists
if ! command -v lb &>/dev/null; then
  echo "live-build is not installed. On Debian/Ubuntu: sudo apt install live-build"
  exit 1
fi

# Configure
lb clean --purge || true

# Pre-stage assets if present (wallpaper, branding)
if [[ -d "$ASSETS_DIR" ]]; then
  # Copy all assets into /opt/luke-angel-os-assets in the live filesystem
  mkdir -p "$INCLUDES_DIR/opt/luke-angel-os-assets"
  rsync -a --delete "$ASSETS_DIR"/ "$INCLUDES_DIR/opt/luke-angel-os-assets"/ 2>/dev/null || true

  # Copy any wallpapers found in assets to system backgrounds, preserving names
  mapfile -t wps < <(ls -1 "$ASSETS_DIR"/*.{jpg,jpeg,png,JPG,JPEG,PNG} 2>/dev/null || true)
  if [[ "${#wps[@]}" -gt 0 ]]; then
    mkdir -p "$INCLUDES_DIR/usr/share/backgrounds/luke-angel-os"
    for f in "${wps[@]}"; do
      base="$(basename "$f")"
      cp -f "$f" "$INCLUDES_DIR/usr/share/backgrounds/luke-angel-os/$base" || true
    done
    # If a sequoia dark exists, prefer that as default; else first file
    preferred="$(ls -1 "$ASSETS_DIR"/*sequoia*dark* 2>/dev/null | head -n1 || true)"
    if [[ -n "${preferred:-}" ]]; then
      ext="${preferred##*.}"
      cp -f "$preferred" "$INCLUDES_DIR/usr/share/backgrounds/luke-angel-os/default.${ext}" || true
    else
      first="${wps[0]}"
      ext="${first##*.}"
      cp -f "$first" "$INCLUDES_DIR/usr/share/backgrounds/luke-angel-os/default.${ext}" || true
    fi
  fi
fi

# Use auto/config
chmod +x auto/config
./auto/config

# Build
lb build

# Move output to build/
mkdir -p "$SCRIPT_DIR/build"
ISO="$(ls -1t *.iso 2>/dev/null | head -n1 || true)"
if [[ -n "$ISO" ]]; then
  OUT="$SCRIPT_DIR/build/luke-angel-os-1.0.0-plucky-amd64.iso"
  mv "$ISO" "$OUT"
  echo "ISO created: $OUT"
else
  echo "No ISO found. Build may have failed."
  exit 2
fi