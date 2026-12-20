---
name: linux-disk-partitioning
description: Plan and execute Linux disk partitioning (lsblk/fdisk/parted, GPT/MBR, LVM basics, mounting, fstab) with safety checks. Use when the user asks "partition this disk", "create LVM volume", "mount new drive", or needs fdisk/parted/fstab guidance.
metadata:
  namespace: linux
  topic: disk-partitioning
---

# Linux Disk Partitioning

Identify the right disk, partition it, format, mount, and persist — with backups and verification at each step. Output **only** the Markdown plan with exact commands.

## Format

```markdown
## Task: <partition/format/mount> — <disk>

**⚠️ Identify the target disk first (wrong disk = data loss)**
```bash
lsblk -o NAME,SIZE,TYPE,MOUNTPOINT,FSTYPE,UUID
sudo fdisk -l /dev/<disk>        # confirm model/size before touching
```

**Backup check:** <what is on the disk now; backup command or "empty/new disk confirmed">

**Partition (GPT preferred)**
```bash
sudo parted /dev/<disk> mklabel gpt
sudo parted /dev/<disk> mkpart primary ext4 0% 100%
sudo partprobe /dev/<disk> && lsblk
```

**Format + mount**
```bash
sudo mkfs.ext4 /dev/<disk>1
sudo mkdir -p /mnt/<name>
sudo mount /dev/<disk>1 /mnt/<name>
echo "UUID=<uuid> /mnt/<name> ext4 defaults,noatime 0 2" | sudo tee -a /etc/fstab
sudo mount -a                    # test fstab before rebooting
```

**LVM variant (when resizing matters)**
```bash
sudo pvcreate /dev/<disk>1 && sudo vgcreate vgdata /dev/<disk>1
sudo lvcreate -L <size> -n data vgdata && sudo mkfs.ext4 /dev/mapper/vgdata-data
```

**Verify:** `df -h /mnt/<name>` + `findmnt` — <expected mount>
**Rollback:** <unmount + remove fstab line; repartition only on empty disks>
```

## Rules

- **Disk identification is step zero:** `lsblk` + `fdisk -l` output reviewed before any write command. State the target disk's size/model so a human can sanity-check it.
- **Backup/empty confirmation before partitioning** — partitioning destroys data. Require explicit confirmation; never assume a disk is disposable.
- **GPT over MBR** for new disks (>2TB, UEFI, >4 partitions); note MBR only for legacy BIOS needs.
- **fstab by UUID, tested with `mount -a`** before reboot — a bad fstab line bricks boot. Always show the test step.
- **LVM when resizing/snapshots matter**, plain partitions otherwise — one-line trade-off, don't force LVM everywhere.
- Exact commands with verification + rollback. No invented device names, sizes, or UUIDs — `<TODO>` placeholders.
