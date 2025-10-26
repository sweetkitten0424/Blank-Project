#!/usr/bin/env bash
set -euo pipefail

# Fetch latest compatible kexts for macOS Sequoia and Dell G3 3579
# Kexts: Lilu, VirtualSMC (+SMCBatteryManager), WhateverGreen, AppleALC, NVMeFix, IntelMausi,
#        VoodooI2C (+VoodooI2CHID), itlwm (Intel 9462), IntelBluetoothFirmware (+BlueToolFixup),
#        USBToolBox (+UTBMap placeholder)

WORKDIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." &>/dev/null && pwd)"
KX_DIR="$WORKDIR/EFI/OC/Kexts"
TMP_DIR="$WORKDIR/.tmp_kexts"

mkdir -p "$KX_DIR" "$TMP_DIR"

download_and_extract() {
  local url="$1"
  local zip="$TMP_DIR/$(basename "$url")"
  echo "[*] Downloading $(basename "$url")"
  curl -L -o "$zip" "$url"
  unzip -q -o "$zip" -d "$TMP_DIR/extract"
}

copy_kext() {
  local name="$1"
  local src
  src="$(find "$TMP_DIR/extract" -maxdepth 4 -type d -name "$name" | head -n1 || true)"
  if [[ -n "$src" ]]; then
    cp -R "$src" "$KX_DIR/"
    echo "  - $name"
  else
    echo "  ! WARNING: $name not found"
  fi
}

# Acidanthera kexts (latest release artifacts)
download_and_extract "https://github.com/acidanthera/Lilu/releases/latest/download/Lilu-Release.zip"
download_and_extract "https://github.com/acidanthera/VirtualSMC/releases/latest/download/VirtualSMC-Release.zip"
download_and_extract "https://github.com/acidanthera/WhateverGreen/releases/latest/download/WhateverGreen-Release.zip"
download_and_extract "https://github.com/acidanthera/AppleALC/releases/latest/download/AppleALC-Release.zip"
download_and_extract "https://github.com/acidanthera/NVMeFix/releases/latest/download/NVMeFix-Release.zip"
download_and_extract "https://github.com/acidanthera/IntelMausi/releases/latest/download/IntelMausi-Release.zip"

# VoodooI2C for I2C touchpad
download_and_extract "https://github.com/VoodooI2C/VoodooI2C/releases/latest/download/VoodooI2C.zip"

# Intel Wi-Fi (itlwm) and Bluetooth
download_and_extract "https://github.com/OpenIntelWireless/itlwm/releases/latest/download/itlwm_big_sur.zip" || true
download_and_extract "https://github.com/OpenIntelWireless/itlwm/releases/latest/download/itlwm_sonoma.zip" || true
# We will prefer generic itlwm.kext (non-Airport) to avoid exact macOS-version coupling
# HeliPort app is separate and optional.
download_and_extract "https://github.com/OpenIntelWireless/IntelBluetoothFirmware/releases/latest/download/IntelBluetoothFirmware.zip"

# USBToolBox
download_and_extract "https://github.com/USBToolBox/kext/releases/latest/download/USBToolBox.kext.zip"
download_and_extract "https://github.com/USBToolBox/tool/releases/latest/download/UTBMap.kext.zip"

echo "[*] Installing kexts into $KX_DIR ..."
# Core
copy_kext "Lilu.kext"
copy_kext "VirtualSMC.kext"
copy_kext "SMCBatteryManager.kext"
copy_kext "WhateverGreen.kext"
copy_kext "AppleALC.kext"
copy_kext "NVMeFix.kext"
copy_kext "IntelMausi.kext"

# Input
copy_kext "VoodooI2C.kext"
copy_kext "VoodooI2CHID.kext"

# Wi-Fi (prefer itlwm non-Airport)
copy_kext "itlwm.kext"

# Bluetooth
copy_kext "IntelBluetoothFirmware.kext"
copy_kext "IntelBluetoothInjector.kext"   # may not exist on newer versions; BlueToolFixup is used instead
copy_kext "BlueToolFixup.kext"

# USB (temporary mapping)
copy_kext "USBToolBox.kext"
copy_kext "UTBMap.kext"

echo "[*] Done. Review which Wi‑Fi method you prefer:"
echo "    - itlwm.kext + HeliPort (included here)"
echo "    - AirportItlwm.kext (NOT auto-downloaded; must match macOS Sequoia version exactly)"