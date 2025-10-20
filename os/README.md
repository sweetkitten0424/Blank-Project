GenieOS — Installable, Windows-styled Linux Distribution (Debian live-build)

Overview
GenieOS is an installable Linux-based OS that boots to a Windows-inspired desktop UI (KDE Plasma), with a live environment and optional installer. This repository contains reproducible scripts to build a bootable ISO using Debian's live-build.

What you'll get
- Bootable ISO (BIOS/UEFI)
- Live session auto-login to KDE Plasma, pre-configured with a Windows-like theme
- Basic apps (Firefox, File manager, Terminal, text editor)
- Windows app support via Wine, DXVK, and Bottles (GUI), plus Steam + Proton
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

Windows app support
- Wine + winetricks + Vulkan drivers (both 64-bit and 32-bit) are included.
- Desktop shortcuts:
  - Bottles (Windows Apps): GUI to install/manage Windows apps.
  - GenieOS Wine Setup: Initializes a Wine prefix with DXVK and fonts.
  - GenieOS Win Runtimes: Installs common VC++ redistributables.
  - Steam and ProtonUp-Qt: Install/manage Proton and Proton-GE for Windows games.
- GPU drivers: For best results on real hardware, install proprietary drivers (e.g., NVIDIA) post-install.

Notes
- KDE Plasma is installed with a Win-like theme and some defaults. You can refine the look by adding additional themes or wallpapers to config/includes.chroot and post-install hooks.
- The live-installer is the standard Debian installer triggered from a live session. A full graphical installer (Calamares) is possible but needs more integration; we can add it if you prefer.

Customization pointers
- Packages: os/live/config/package-lists/genieos.list.chroot
- Autologin and display manager: os/live/config/includes.chroot/etc/sddm.conf.d/autologin.conf
- User defaults (skel): os/live/config/includes.chroot/etc/skel/
- Post-setup hook (runs in live system build): os/live/config/hooks/live/020-genie-setup.chroot

Troubleshooting
- If the build fails on a non-Debian host, try building inside a Debian 12 container/VM.
- You can clean previous outputs with: lb clean --purge

Next steps we can implement on request
- Add Calamares graphical installer and branding
- Ship Windows 11-like icon packs, cursors, and Kvantum themes
- Pre-configure Plasma layout (taskbar, Start-like menu, shortcuts)
- Create OEM mode and first-run setup wizard