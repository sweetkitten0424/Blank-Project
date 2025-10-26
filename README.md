OpenCore EFI scaffold for Dell G3 3579 (Coffee Lake, i5-8300H, UHD 630 + GTX 1050 Ti, Intel 9462, ALC256)

Overview
This repository contains a clean, scriptable OpenCore setup tailored for your Dell G3 3579:
- Coffee Lake-H i5-8300H (UHD 630 iGPU)
- NVIDIA GTX 1050 Ti dGPU (disabled via ACPI)
- Intel 9462 Wi‑Fi/BT (supported via itlwm + IntelBluetoothFirmware)
- Realtek ALC256 audio
- Synaptics/ELAN I2C touchpad

What you get
- EFI/OC/config.plist: Preconfigured template for Sequoia with sane defaults
- EFI/OC/ACPI/Source: SSDT .dsl sources you can compile locally
- scripts/fetch_oc_efi.sh: Fetches latest OpenCore release and required UEFI drivers
- scripts/fetch_kexts.sh: Fetches latest compatible kexts (Lilu, WEG, VirtualSMC, AppleALC, NVMeFix, IntelMausi, VoodooI2C, itlwm, IntelBluetooth, USBToolBox)
- Makefile under EFI/OC/ACPI to compile .dsl into .aml using iasl

What you still need to do
1) Build the macOS Sequoia installer USB
- On macOS:
  - Format a 16GB+ USB as GUID Partition Map + Mac OS Extended (Journaled).
  - Run:
    sudo /Applications/Install macOS Sequoia.app/Contents/Resources/createinstallmedia --volume /Volumes/MyUSB

- On Windows: use gibMacOS to download the Sequoia installer and create the USB in a macOS VM; or use macrecovery.py (OpenCore docs). I can provide a Windows-only path if needed.

2) Populate this EFI
- Run:
  - bash scripts/fetch_oc_efi.sh
  - bash scripts/fetch_kexts.sh
- Compile SSDTs:
  - brew install acpica  # if not installed
  - make -C EFI/OC/ACPI
- After those steps:
  - EFI/OC/Drivers will have: OpenRuntime.efi, HfsPlus.efi, OpenCanopy.efi (optional)
  - EFI/OC/Kexts will have all kexts listed in config.plist
  - EFI/OC/ACPI will contain compiled .aml files

3) Mount your USB’s EFI partition and copy the EFI folder to it
- On macOS you can use MountEFI or:
  - diskutil list
  - sudo diskutil mount diskXs1
  - Then copy the EFI directory onto the mounted EFI volume.

4) Generate SMBIOS
- Use GenSMBIOS or ProperTree’s PlatformInfo generator.
- Recommended SMBIOS: MacBookPro15,2
- Fill PlatformInfo → Generic → SystemProductName, MLB, SystemSerialNumber, SystemUUID.

5) BIOS settings
- AHCI, Secure Boot: Disabled
- CFG Lock: Disabled (if not available, we enable Kernel quirk)
- VT-d: Disabled (or keep enabled and keep DisableIoMapper true)
- DVMT Pre-Alloc: 64MB or 128MB if available
- Disable dGPU in BIOS if possible; otherwise SSDT-dGPU-Off handles it

6) First boot and install
- F12 → boot from USB → OpenCore → Install macOS Sequoia
- After first stage install, still boot from USB and choose the macOS volume
- Once at desktop, copy the working EFI to your internal disk’s EFI partition

7) Post-install
- Build a proper USB map (replace temporary USBToolBox/UTBMap with a custom UTBMap for stability and sleep)
- Audio layout-id (alcid) options for ALC256: 17, 66, 21. We default to 17.
- For Intel 9462 Wi‑Fi:
  - itlwm.kext + HeliPort app works across macOS versions without needing a version-matched AirportItlwm.
  - If you insist on native Wi‑Fi (en0), use AirportItlwm built for your exact macOS 15.x version (check OpenIntelWireless releases) and remove itlwm.kext.

Notes specific to Dell G3 3579
- iGPU: UHD 630 injected with platform-id 00009B3E; WEG handles backlight and connector patches
- dGPU: NVIDIA GTX 1050/Ti disabled via SSDT-dGPU-Off.aml
- Touchpad: VoodooI2C + VoodooI2CHID; GPIO interrupt SSDT usually not needed, but can be added if gestures lag
- Sleep: Requires proper USB mapping and dGPU off

Troubleshooting quick tips
- Black screen after Apple logo: try igfxonln=1 (enabled by default) and confirm AAPL,ig-platform-id; also try 07009B3E
- No audio: try alcid=66 or alcid=21 in NVRAM boot-args
- Trackpad not working: ensure VoodooI2C loads and attaches to the correct I2C controller (check ioreg)
- Kernel panic early in boot: recheck CFG Lock and DisableIoMapper; ensure drivers are minimal
- Wi‑Fi: itlwm requires HeliPort app. Don’t use both itlwm and AirportItlwm at the same time.

Next steps
- Run the two fetch scripts, compile SSDTs, generate SMBIOS, and try booting.
- Share a photo of any kernel panic or verbose log where it stops; I’ll iterate the config with you.