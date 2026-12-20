---
name: linux-boot-recovery
description: Recover a Linux system that fails to boot (GRUB rescue, initramfs, chroot repair, fsck, bootloader reinstall) with ordered safe steps. Use when the user asks "won't boot", "GRUB rescue", "kernel panic", "repair bootloader", or the system drops to emergency mode.
metadata:
  namespace: linux
  topic: boot-recovery
---

# Linux Boot Recovery

Diagnose the boot stage that failed, fix in order, verify before rebooting. Output **only** the Markdown recovery plan.

## Format

```markdown
## Problem: <boot symptom> — <stage: firmware/GRUB/kernel/initramfs/login>

**Identify the stage**
- <symptom → stage mapping: e.g. "grub rescue>" = GRUB core missing; kernel panic = kernel/initramfs; emergency shell = failed mount/service>

**From live USB (read-only first)**
```bash
lsblk -f                                   # find root partition + UUIDs
sudo mount /dev/<root> /mnt
sudo mount --bind /dev /mnt/dev && sudo mount --bind /proc /mnt/proc && sudo mount --bind /sys /mnt/sys
sudo chroot /mnt                           # now repair inside the real system
```

**Common repairs**
```bash
# Filesystem check (UNMOUNTED partition only — never on a mounted fs)
sudo fsck -y /dev/<partition>

# GRUB reinstall (UEFI)
sudo grub-install --target=x86_64-efi --efi-directory=/boot/efi
sudo update-grub                           # Debian/Ubuntu (grub2-mkconfig on Fedora/RHEL)

# fstab errors: boot to emergency, fix the UUID/line, then mount -a to test
```

**Verify before reboot:** `mount -a` clean + `ls /boot` sane + `grub.cfg` present
**Reboot:** `sudo reboot` — <expected: normal login>
```

## Rules

- **Stage first, fix second.** GRUB rescue, kernel panic, and emergency-mode failures have different fixes; misdiagnosing the stage wastes hours. State the mapping explicitly.
- **Never `fsck` a mounted filesystem** and never write to the disk until the target partition is confirmed (`lsblk -f` + sizes). Wrong-partition writes are unrecoverable.
- **Chroot properly:** bind-mount `/dev`, `/proc`, `/sys` (and `/run` when needed) before `chroot`; unmount in reverse when done.
- **UEFI vs BIOS paths differ** (`--efi-directory`, `efibootmgr` vs MBR `grub-install /dev/sda`). Flag the firmware assumption.
- **Test fstab with `mount -a`** before rebooting — a bad fstab line re-breaks boot.
- Exact commands with verification. No invented device names, UUIDs, or partition layouts — `<TODO>` placeholders.
