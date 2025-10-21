Luke Angel OS 1.0.0 — Installable Ubuntu 25.04 (live-build)

Overview
Luke Angel OS (v1.0.0) is an installable Ubuntu-based OS (Ubuntu 25.04 “Plucky Puffin”) featuring a macOS-style KDE Plasma desktop, with a live environment and installer. This repository contains reproducible scripts to build a bootable ISO using live-build in Ubuntu mode.

What you'll get
- Bootable ISO (BIOS/UEFI)
- Live session auto-login to KDE Plasma, pre-configured with a macOS-like layout (top menu bar + bottom dock, acrylic blur)
- Basic apps (Firefox via Flatpak, file manager, terminal, text editor)
- Windows app support: Wine + DXVK + winetricks + Bottles GUI
- Gaming support: Steam (native), Steam Flatpak, Proton-GE pre-bundled, ProtonUp-Qt, Gamemode, MangoHud, Heroic Games Launcher
- Installer option (Ubiquity) to install to disk

Prerequisites (build machine)
- OS: Ubuntu 24.04/24.10 or Debian 12 with Ubuntu repos reachable
- Disk space: 15–30 GB free
- Packages: live-build, debootstrap, xorriso, squashfs-tools, syslinux, grub-pc-bin, grub-efi-amd64-bin, ca-certificates, rsync

Quick start
1) Install prerequisites (Ubuntu/Debian):
   sudo apt update
   sudo apt install -y live-build debootstrap xorriso squashfs-tools syslinux isolinux grub-pc-bin grub-efi-amd64-bin ca-certificates rsync

2) Add your wallpaper (optional):
   - Put an image at os/assets/wallpaper.png (or .jpg/.jpeg/.webp)

3) Build the ISO:
   cd os
   ./build.sh

4) Output:
   - The ISO will be created in os/build/ as luke-angel-os-1.0.0-plucky-amd64.iso

5) Test in a VM:
   - Use VirtualBox, VMware, QEMU, or Hyper-V and boot the ISO
   - Default live user: genie (no password)
   - Installer: Launch “Install” (Ubiquity) from the menu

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
- Controller support: steam-devices, joystick

Desktop shortcuts
- Bottles (Windows Apps)
- Heroic Games Launcher
- Luke Angel OS Wine Setup (DXVK + fonts)
- Luke Angel OS Win Runtimes (VC++ redistributables)
- Steam and Steam (Optimized)
- ProtonUp-Qt (Proton-GE Manager)

Notes
- For best GPU performance on bare metal, install the appropriate drivers post-install.
  - NVIDIA: First-boot wizard can run ubuntu-drivers autoinstall.
  - AMD/Intel: Mesa is included; wizard can install extra Vulkan bits if needed.
- Some Windows apps may need more winetricks components (e.g., dotnet48). Use Bottles or winetricks.

Customization pointers
- Packages: os/live/config/package-lists/genieos.list.chroot
- Hooks: os/live/config/hooks/live/020-genie-setup.chroot (post-setup), os/live/config/hooks/live/025-genie-first-boot.chroot (wizard), os/live/config/hooks/live/030-proton-ge.chroot (Proton-GE), os/live/config/hooks/live/040-whitesur-theme.chroot (icons/cursors)
- Autologin and display manager: os/live/config/includes.chroot/etc/sddm.conf.d/autologin.conf
- User defaults (skel): os/live/config/includes.chroot/etc/skel/
- Assets (wallpaper/branding): os/assets/

Troubleshooting
- If the build fails on a non-Ubuntu host, try building on Ubuntu 24.04 or in an Ubuntu container/VM.
- Clean previous outputs: lb clean --purge