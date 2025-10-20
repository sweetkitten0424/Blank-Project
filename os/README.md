GenieOS — Installable, Windows-styled Linux Distribution (Debian live-build)

Overview
GenieOS is an installable Linux-based OS that boots to a Windows-inspired desktop UI (KDE Plasma), with a live environment and optional installer. This repository contains reproducible scripts to build a bootable ISO using Debian's live-build.

What you'll get
- Bootable ISO (BIOS/UEFI)
- Live session auto-login to KDE Plasma, pre-configured with a Windows-like theme
- Basic apps (Firefox, File manager, Terminal, text editor)
- Windows app support: Wine + DXVK + winetricks + Bottles GUI
- Gaming support: Steam (native), Steam Flatpak, Proton-GE pre-bundled, ProtonUp-Qt, Gamemode, MangoHud, Heroic Games Launcher
- Installer option (Debian live-installer) to install to disk

Prerequisites (build machine)
- OS: Debian 12 (Bookworm) or Ubuntu 22.04/24.04 recommended
- Disk space: 15–30 GB free
- Packages: live-build, debootstrap, xorriso, squashfs-tools, syslinux, grub-pc-bin, grub-efi-amd64-bin, ca-certificates

Quick start
1) Install prerequisites (Debian/Ubuntu):
   sudo apt update
   sudo apt install -y live-build debootstrap xorriso squashfs-tools syslinux isolinux grub-pc-bin grub-efi-amd64-bin ca-certificates

2) Build the ISO:
   cd os
   ./build.sh

3) Output:
   - The ISO will be created in os/build/ as genieos-bookworm-amd64.iso

4) Test in a VM:
   - Use VirtualBox, VMware, QEMU, or Hyper-V and boot the ISO
   - Default live user: genie (no password)
   - Installer: Launch "Install Debian" from the applications menu

Windows and game support
- Wine stack: wine/wine64/wine32 (multiarch), winetricks, Vulkan drivers (both 64-bit and 32-bit)
- Helpers:
  - Bottles (Flatpak): GUI to install/manage Windows apps
  - ProtonUp-Qt (Flatpak): install/manage Proton-GE
  - Proton-GE: downloaded and installed system-wide during build
  - Gamemode + MangoHud: performance and HUD overlay
  - Heroic Games Launcher (Flatpak): Epic/GOG launcher with Wine/Proton
  - Steam (native via apt) + Steam (Flatpak alternative)
  - Steam (Optimized) launcher: runs Steam with GameMode and MangoHud by default
- Controller support: steam-devices, game-devices-udev, joystick

Desktop shortcuts
- Bottles (Windows Apps)
- Heroic Games Launcher
- GenieOS Wine Setup (DXVK + fonts)
- GenieOS Win Runtimes (VC++ redistributables)
- Steam and Steam (Optimized)
- ProtonUp-Qt (Proton-GE Manager)

Notes
- For best GPU performance on bare metal, install the appropriate graphics drivers post-install (e.g., NVIDIA proprietary).
- Some apps may need additional winetricks components (e.g., dotnet48). Use Bottles or winetricks as needed.

Customization pointers
- Packages: os/live/config/package-lists/genieos.list.chroot
- Hooks: os/live/config/hooks/live/020-genie-setup.chroot (post-setup), os/live/config/hooks/live/030-proton-ge.chroot (Proton-GE)
- Autologin and display manager: os/live/config/includes.chroot/etc/sddm.conf.d/autologin.conf
- User defaults (skel): os/live/config/includes.chroot/etc/skel/

Troubleshooting
- If the build fails on a non-Debian host, try building inside a Debian 12 container/VM.
- Clean previous outputs: lb clean --purge