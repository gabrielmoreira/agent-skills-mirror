---
name: linux-virtualization-helper
description: Manage Linux VMs with libvirt/KVM/QEMU (virsh lifecycle, snapshots, networks, console access) and VirtualBox basics. Use when the user asks "create a VM", "virsh commands", "VM snapshot", "connect to VM console", or needs virtualization operations.
metadata:
  namespace: linux
  topic: virtualization-helper
---

# Linux Virtualization Helper

Lifecycle, snapshots, and console access for libvirt/KVM (VirtualBox equivalents noted). Output **only** the Markdown with exact commands.

## Format

```markdown
## Task: <create/start/snapshot/console> — <libvirt|VirtualBox>

**Inventory**
```bash
virsh list --all                 # VMs + state
virsh dominfo <vm>               # vCPU/RAM/disks/networks
virsh net-list                   # virtual networks
```

**Lifecycle**
```bash
virsh start <vm>                 # boot
virsh shutdown <vm>              # graceful ACPI shutdown
virsh destroy <vm>               # force power-off (data-loss risk — last resort)
virsh autostart <vm>             # start at host boot
```

**Snapshots (before risky changes)**
```bash
virsh snapshot-create-as <vm> pre-change "before upgrade"
virsh snapshot-list <vm>
virsh snapshot-revert <vm> pre-change
```

**Console**
```bash
virsh console <vm>               # serial console (Ctrl-] to detach)
virt-viewer --connect qemu:///system <vm>   # graphical console when available
```

**Verify:** `virsh list` — <expected state>
```

## Rules

- **Graceful before force:** `shutdown` (ACPI) before `destroy`; `destroy` is a power pull — flag the filesystem-corruption risk.
- **Snapshot before mutation:** upgrades, partitioning, and config experiments get a named snapshot first, with the revert command shown.
- **Console detach keys stated** (`Ctrl-]` for virsh console) — operators stuck in a console is a classic time sink.
- **Networks:** default NAT vs bridged trade-off in one line; don't change the default network blindly (breaks existing VMs).
- **VirtualBox equivalents** one line when asked (`VBoxManage startvm/list vms/snapshot`); libvirt is the default recommendation for headless Linux hosts.
- Exact commands with verification. No invented VM names, networks, or paths — `<TODO>` placeholders.
