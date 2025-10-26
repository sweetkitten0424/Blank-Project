#!/usr/bin/env bash
set -euo pipefail

# Fetch latest OpenCore RELEASE pack and extract minimal drivers and Resources for GUI picker

WORKDIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." &>/dev/null && pwd)"
OC_DIR="$WORKDIR/EFI/OC"
DRV_DIR="$OC_DIR/Drivers"
RES_DIR="$OC_DIR/Resources"
TMP_DIR="$WORKDIR/.tmp_oc"

mkdir -p "$DRV_DIR" "$RES_DIR" "$TMP_DIR"

echo "[*] Downloading latest OpenCore RELEASE..."
OC_ZIP="$TMP_DIR/OpenCore-RELEASE.zip"
curl -L -o "$OC_ZIP" https://github.com/acidanthera/OpenCorePkg/releases/latest/download/OpenCore-RELEASE.zip

echo "[*] Extracting..."
unzip -q -o "$OC_ZIP" -d "$TMP_DIR/ocpkg"

# Copy drivers we need (avoid extras)
echo "[*] Installing UEFI drivers to EFI/OC/Drivers..."
# We'll search within the extracted tree to be resilient to structure changes.
function copy_efi() {
  local name="$1"
  local src
  src="$(find "$TMP_DIR/ocpkg" -type f -name "$name" | head -n1 || true)"
  if [[ -n "$src" ]]; then
    cp -f "$src" "$DRV_DIR/$name"
    echo "  - $name"
  else
    echo "  ! WARNING: $name not found in OpenCore package"
  fi
}

copy_efi "OpenRuntime.efi"
copy_efi "OpenCanopy.efi"   # GUI picker
copy_efi "HfsPlus.efi"

# Copy Resources (Fonts, Images, Audio) for OpenCanopy
echo "[*] Installing OpenCore Resources to EFI/OC/Resources..."
RES_SRC="$(find "$TMP_DIR/ocpkg" -type d -path "*/X64/EFI/OC/Resources" | head -n1 || true)"
if [[ -z "$RES_SRC" ]]; then
  # Some packages place Resources directly under EFI/OC/Resources
  RES_SRC="$(find "$TMP_DIR/ocpkg" -type d -path "*/EFI/OC/Resources" | head -n1 || true)"
fi

if [[ -n "$RES_SRC" ]]; then
  rsync -a --delete "$RES_SRC"/ "$RES_DIR"/
  echo "  - Copied Resources (Fonts, Images, Audio)"
else
  echo "  ! WARNING: OpenCore Resources directory not found in release archive."
  echo "    GUI picker requires EFI/OC/Resources alongside OpenCanopy.efi."
fi

echo "[*] Done. Drivers installed in $DRV_DIR"
echo "    If HfsPlus.efi was not found, consider using HfsPlus from OcBinaryData or use VBoxHfs.efi as a fallback."