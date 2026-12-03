# Diagram themes (colour and design choices)

Ask which theme to use when creating a new diagram (or restyling one) unless the repository
already has a convention. Themes change colours and strokes only: layout, routing, icons,
labels and the verification checklist stay the same.

| Theme | Look | Best for |
|---|---|---|
| `default` | Coloured dashed lanes on white, coloured component rectangles, palette per domain | Technical docs, READMEs |
| `prevaiq` | Tinted dashed lanes, white nodes outlined in the lane accent, one navy primary node, teal pills and bullets | Decks, executive or customer-facing architecture |

## `prevaiq`

Light canvas, calm tints, one strong focal point (the primary node, usually the agent or core service).

### Palette (lane accent → lane tint)

| Role | Accent (lane stroke, node outline, edges) | Tint (lane fill) |
|---|---|---|
| Neutral: users, operations, external | `#8A96A3` | `#F7F8FA` |
| Navy: AI platform / core project | `#1B2A4A` | `#F3F5FA` |
| Purple: knowledge, data, security | `#7B3FBF` | `#F6F1FD` |
| Teal: analytics, apps | `#0E8F8A` | `#EAF7F5` |
| Orange: governance, cost | `#C2410C` | `#FDF3EE` |

Fixed colours: primary node `#1B2A4A` (white text), pill fill `#2BB5A5` (white bold text),
bullet `#2EC4B6`, title text `#1B2A4A` with the second half of the title in teal `#0E8F8A`.

### Role styles (drawio)

- **Lane**: `container=1;dashed=1;rounded=0;strokeColor=<accent>;fillColor=<tint>;strokeWidth=1.5;`
  lane title top-left in the accent colour, bold, with a small product icon when one is verified.
- **Node**: `shape=label;rounded=0;fillColor=#FFFFFF;strokeColor=<lane accent>;strokeWidth=1.5;`
  icon left, bold name, grey (`#5B6573`) detail lines.
- **Primary node** (one per diagram): `fillColor=#1B2A4A;fontColor=#FFFFFF;` with a "•" list of
  its tools or capabilities; bullets in `#2EC4B6`.
- **Pill** (status/SKU badge inside a node, e.g. "preview", "DataZoneStandard"):
  `rounded=1;arcSize=50;fillColor=#2BB5A5;fontColor=#FFFFFF;fontStyle=1;strokeColor=none;`
- **Edges**: colour by interaction type and match the legend, e.g. request `#1B2A4A`, tool call
  `#7B3FBF`, data access `#0E8F8A`, telemetry `#8A96A3` dashed, governance `#C2410C` dotted.
- **Legend**: one row at the bottom, each item drawn with its real edge style and colour.

### Applying it

Build the diagram with the default rules, then run:

```
python scripts/theme_prevaiq.py <diagram>.drawio [--lane-icon <nodeId>[,<nodeId>...]]
```

The script detects roles from existing styles (works with nodes parented to their lane or drawn at
absolute coordinates), applies the palette, and turns bullets teal. `--lane-icon` copies the lane's
title icon onto a node that should carry the same product logo. Then re-render SVG/PNG and re-run
the geometry and visual checks. Unknown lane accents fall back to the neutral tint: add them to
both this table and `PALETTE` in the script.
