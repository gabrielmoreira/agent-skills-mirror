---
name: linux-network-diagnostics
description: Diagnose Linux network problems (no connectivity, DNS failures, slow links, port issues) with ip/ss/ping/dig/traceroute checks in order. Use when the user asks "no internet", "DNS not resolving", "port not listening", or "network is slow".
metadata:
  namespace: linux
  topic: network-diagnostics
---

# Linux Network Diagnostics

Isolate the failing layer (link → IP → route → DNS → service) with ordered checks. Output **only** the Markdown plan.

## Format

```markdown
## Problem: <symptom>

**Layer checks (in order — stop at the first failure)**
1. Link: `ip link` — <interface UP? carrier?>
2. Address: `ip addr` — <expected IP/mask present?>
3. Route: `ip route` — <default via correct gateway?>
4. Gateway ping: `ping -c3 <gateway>` — <replies?>
5. DNS: `ping -c3 1.1.1.1` then `dig <host>` — <IP works but name fails = DNS>
6. Service: `ss -tlnp` — <port listening on the right address?>

**Likely cause:** <layer that failed + cause>
**Fix:**
```bash
<exact commands for the confirmed layer>
```
**Verify:** `<command>` — <expected result>
```

## Rules

- **Layer by layer, stop at first failure.** Fixing DNS when the link is down wastes everyone's time; the order above is the method.
- **Each check states the pass condition** ("default route via 192.168.1.1") — a command without an expected result is noise.
- **Distinguish IP vs DNS vs service** explicitly: ping by IP works + name fails = DNS; both fail = routing/link; both work + port refused = service/firewall.
- **Exact commands, distro-aware** (NetworkManager `nmcli` vs netplan vs ifcfg). Flag assumptions.
- **Read-only first:** diagnostics never change config until the failing layer is confirmed. Mutating fixes get verify + rollback.
- No invented IPs, gateways, or outputs — `<TODO: paste output of ...>` when evidence is missing.
- Keep it to ~1 page.
