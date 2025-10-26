#!/usr/bin/env bash
set -euo pipefail

# Fetch latest OpenCore RELEASE pack and extract minimal drivers for UEFI boot

WORKDIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." &>/dev/null && pwd)"
OC_DIR="$WORKDIR/EFI/OC"
DRV_DIR="$OC_DIR/Drivers"
TMP_DIR="$WORKDIR/.tmp_oc"

mkdir -p "$DRV_DIR" "$TMP_DIR"

echo "[*] Downloading latest OpenCore RELEASE..."
OC_ZIP="$TMP_DIR/OpenCore-RELEASE.zip"
curl -L -o "$OC_ZIP" https://github.com/acidanthera/OpenCorePkg/releases/latest/download/OpenCore-RELEASE.zip

echo "[*] Extracting..."
unzip -q -o "$OC_ZIP" -d "$TMP_DIR/ocpkg"

# Copy drivers we need (avoid extras)
echo "[*] Installing UEFI drivers to EFI/OC/Drivers..."
# HfsPlus.efi lives under X64/Drivers in the OpenCore package Extras or Drivers folder
# OpenRuntime.efi and OpenCanopy.efi under X64/EFI/OC/Drivers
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
copy_efi "OpenCanopy.efi"   # optional GUI
copy_efi "HfsPlus.efi"

echo "[*] Done. Drivers installed in $DRV_DIR"
echo "    If HfsPlus.efi was not found, consider using HfsPlus from OcBinaryData or use VBoxHfs.efi as a fallback."