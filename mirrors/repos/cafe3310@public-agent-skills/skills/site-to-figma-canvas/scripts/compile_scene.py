#!/usr/bin/env python3
"""
Step 3: Compile sitemap-data.json into a site-agnostic non-linear scene.json + scene-data.js,
with collision-free multi-row layout, verified cross-links, and per-page + global unlocalized
link boundary bubbles.

Usage:
  python3 compile_scene.py --data "./output/sitemap-data.json" --out-dir "./output" --copy-template
"""
import argparse
import json
import os
import shutil
from collections import Counter, OrderedDict
from urllib.parse import urlparse

PALETTE = [
    ("#0F172A", "rgba(255, 255, 255, 0.78)", [252, 253, 255], "rgba(15, 23, 42, 0.18)", [203, 213, 225], "arr-slate"),
    ("#2563EB", "rgba(239, 246, 255, 0.78)", [241, 246, 255], "rgba(37, 99, 235, 0.24)", [186, 211, 252], "arr-blue"),
    ("#7C3AED", "rgba(245, 243, 255, 0.78)", [246, 243, 255], "rgba(124, 58, 237, 0.24)", [214, 200, 252], "arr-purple"),
    ("#059669", "rgba(236, 253, 245, 0.78)", [238, 252, 245], "rgba(5, 150, 105, 0.24)", [167, 236, 205], "arr-green"),
    ("#EA580C", "rgba(255, 247, 237, 0.82)", [255, 248, 239], "rgba(234, 88, 12, 0.24)", [250, 212, 175], "arr-orange"),
    ("#DB2777", "rgba(253, 242, 248, 0.80)", [253, 242, 248], "rgba(219, 39, 119, 0.24)", [251, 207, 232], "arr-pink"),
]

W_PAGE = 320
PAD_LEFT = 104
PAD_RIGHT = 112
SEC_PAD_X = 36
SEC_TOP_INNER = 108
SEC_BOT_PAD = 44
SEC_GAP_Y = 80
ROW_GAP_Y = 96
COL_GAP = 46
COL_GAP_AFTER_OV = 76

def short_path(url, primary_host):
    u = urlparse(url)
    if u.netloc != primary_host:
        return u.netloc
    p = u.path
    return (p[:22] + "…") if len(p) > 25 else (p or "/")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, help="Path to sitemap-data.json")
    ap.add_argument("--out-dir", required=True, help="Target canvas output directory")
    ap.add_argument("--max-per-row", type=int, default=6, help="Max pages per row inside a section")
    ap.add_argument("--copy-template", action="store_true", help="Copy templates/canvas/* into out-dir")
    args = ap.parse_args()

    os.makedirs(args.out_dir, exist_ok=True)
    loaded = json.load(open(args.data, encoding="utf-8"))
    if isinstance(loaded, list):
        site_meta = {}
        raw_pages = loaded
    else:
        site_meta = loaded.get("meta", {})
        raw_pages = loaded.get("pages", [])

    raw_pages = [p for p in raw_pages if p.get("fullFile")]
    if not raw_pages:
        raise SystemExit("No captured pages found in sitemap-data.json")

    primary_host = site_meta.get("siteOrigin") or urlparse(raw_pages[0]["url"]).netloc
    internal_hosts = set(site_meta.get("internalHosts") or [primary_host])
    site_title = site_meta.get("siteTitle") or primary_host
    root_id = raw_pages[0]["id"]

    by_id = {d["id"]: d for d in raw_pages}
    by_url = {}
    for d in raw_pages:
        by_url[d["url"].rstrip("/")] = d["id"]
        if d.get("finalUrl"):
            by_url[d["finalUrl"].rstrip("/")] = d["id"]

    # Compute verified internal links + unlocalized internal & external links
    out_links_map = {}
    unloc_per_page = {}
    all_unloc_int = {}
    all_unloc_ext = {}
    int_prefix_cnt = Counter()
    ext_host_cnt = Counter()

    for d in raw_pages:
        p_targets, p_int, p_ext = [], [], []
        for raw_u in d.get("bodyLinks", []):
            norm = raw_u.rstrip("/")
            if norm in by_url:
                if by_url[norm] != d["id"]:
                    p_targets.append(by_url[norm])
                continue
            pu = urlparse(norm)
            if not pu.scheme.startswith("http"):
                continue
            if pu.netloc in internal_hosts:
                p_int.append(norm)
                all_unloc_int[norm] = pu.path or "/"
                parts = [x for x in pu.path.split("/") if x]
                int_prefix_cnt["/" + parts[0] + "/*" if parts else "/"] += 1
            else:
                p_ext.append(norm)
                all_unloc_ext[norm] = pu.netloc + (pu.path[:28] if pu.path and pu.path != "/" else "")
                ext_host_cnt[pu.netloc] += 1
        out_links_map[d["id"]] = sorted(set(p_targets))
        unloc_per_page[d["id"]] = (sorted(set(p_int)), sorted(set(p_ext)))

    # Group pages preserving section order
    grouped = OrderedDict()
    for d in raw_pages:
        sec_name = d.get("section") or "Pages"
        grouped.setdefault(sec_name, []).append(d["id"])

    sections_out, pages_out, hub_groups, pins_out, unloc_bubbles_out = [], [], [], [], []
    header_y, header_h = 32, 104
    cur_y = header_y + header_h + 44
    max_canvas_x = 0

    for s_idx, (sec_name, pids) in enumerate(grouped.items()):
        color, bg, bg_rgb, border, border_rgb, marker = PALETTE[s_idx % len(PALETTE)]
        sec_id = f"sec-{s_idx:02d}"
        code = f"{s_idx:02d} · {sec_name.upper()[:16]}"
        hub_id = pids[0]
        # Chunk into balanced rows
        rows = [pids[i:i + args.max_per_row] for i in range(0, len(pids), args.max_per_row)]

        sec_x = PAD_LEFT
        sec_y = cur_y
        row_y = sec_y + SEC_TOP_INNER
        max_row_right = sec_x + 1200

        for r_idx, row_ids in enumerate(rows):
            cur_x = sec_x + SEC_PAD_X
            row_max_h = 0
            for pid in row_ids:
                d = by_id[pid]
                ow = d.get("fullOrigW") or 1425
                oh = d.get("fullOrigH") or d.get("scrollH") or 4000
                scale = W_PAGE / float(ow)
                disp_h = max(120, int(round(oh * scale)))

                ov_list, max_ov_w = [], 0
                for o_idx, ov in enumerate(d.get("overflows", [])):
                    ov_w = max(40, int(round(ov["capturedOverflowPx"] * scale)))
                    ov_h = max(36, int(round(ov["h"] * scale)))
                    ov_top = int(round(ov["y"] * scale))
                    max_ov_w = max(max_ov_w, ov_w)
                    ov_title = ov.get("heading") or f"{d['label']} 横向轮播 #{o_idx + 1}"
                    ov_list.append({
                        "id": f"{pid}-c{ov['cid']}",
                        "imgSrc": ov["file"],
                        "topOffset": ov_top,
                        "width": ov_w,
                        "height": ov_h,
                        "slideCount": ov["slideCount"],
                        "overflowPx": ov["overflowR"],
                        "truncated": bool(ov.get("truncated")),
                        "crop": {"top": 0, "bottom": 0, "left": 0, "right": 0},
                        "fade": {"top": 0, "bottom": 0, "left": 0, "right": 48 if ov.get("truncated") else 0},
                        "elevation": "raised",
                        "info": {
                            "title": ov_title,
                            "url": d["url"],
                            "body": f"所在页面：{d['label']}\n纵向位置 y={ov['y']:,}px，共 {ov['slideCount']} 张卡片，向右溢出 {ov['overflowR']:,}px。",
                            "meta": [f"{ov['slideCount']} slides", f"+{ov['overflowR']}px", "横向溢出拼接"]
                        }
                    })

                p_int_u, p_ext_u = unloc_per_page.get(pid, ([], []))
                unloc_obj = None
                if p_int_u or p_ext_u:
                    sample_links = (
                        [{"kind": "internal", "url": u, "label": urlparse(u).path} for u in p_int_u[:10]] +
                        [{"kind": "external", "url": u, "label": urlparse(u).netloc + (urlparse(u).path[:28] if urlparse(u).path != "/" else "")} for u in p_ext_u[:10]]
                    )
                    unloc_obj = {
                        "internalCount": len(p_int_u),
                        "externalCount": len(p_ext_u),
                        "info": {
                            "title": f"{d['label']} · 未本地化链接边界",
                            "body": f"本页正文还包含 {len(p_int_u)} 条站内未采集链接与 {len(p_ext_u)} 条外部域名链接，未在画板中做本地化截图，仅在此保留直达边界。",
                            "links": sample_links,
                            "meta": ["未本地化", f"站内 +{len(p_int_u)}", f"外链 +{len(p_ext_u)}"]
                        }
                    }

                targets = out_links_map.get(pid, [])
                body_lines = [
                    f"定位：{d.get('subtitle') or d.get('title') or ''}",
                    f"原始整页尺寸：{ow} × {oh:,} px（背景：{d.get('bg', '')}）",
                ]
                if ov_list: body_lines.append(f"横向轮播溢出：{len(ov_list)} 组")
                if d.get("h2s"): body_lines.append("主要章节：" + " / ".join(d["h2s"][:5]))
                if targets: body_lines.append("正文直连：" + "、".join(by_id[t]["label"] for t in targets[:8]))

                pages_out.append({
                    "id": pid,
                    "num": pid.split("-")[0],
                    "sectionId": sec_id,
                    "label": d["label"],
                    "shortPath": short_path(d["url"], primary_host),
                    "isHub": pid == hub_id,
                    "hubColor": color,
                    "x": cur_x,
                    "y": row_y,
                    "width": W_PAGE,
                    "displayH": disp_h,
                    "imgSrc": d["fullFile"],
                    "crop": {"top": 0, "bottom": 0, "left": 0, "right": 0},
                    "fade": {"top": 0, "bottom": 0, "left": 0, "right": 0},
                    "elevation": "paper",
                    "overflows": ov_list,
                    "unlocalized": unloc_obj,
                    "info": {
                        "title": f"{pid.split('-')[0]} · {d['label']}",
                        "url": d["url"],
                        "body": "\n".join(body_lines),
                        "meta": [sec_name, f"{oh:,}px", f"{len(ov_list)} 横向溢出" if ov_list else "纯纵向页"]
                    }
                })
                row_max_h = max(row_max_h, disp_h + 76)
                cur_x += W_PAGE + max_ov_w + (COL_GAP_AFTER_OV if max_ov_w > 0 else COL_GAP)

            # In Section 0 (Entry), place Top External Destination Pins + Global Unlocalized Boundary Bubbles
            if s_idx == 0 and r_idx == 0:
                pin_x = cur_x + 28
                pin_y = row_y + 32
                for idx_h, (host, cnt) in enumerate(ext_host_cnt.most_common(6)):
                    col, rw = idx_h % 3, idx_h // 3
                    pins_out.append({
                        "id": f"eco-{idx_h}",
                        "x": pin_x + col * 310,
                        "y": pin_y + rw * 116,
                        "width": 288,
                        "color": PALETTE[(idx_h + 1) % len(PALETTE)][0],
                        "title": host,
                        "host": f"全站外链引用 {cnt} 处",
                        "info": {
                            "title": f"外部域名出口 · {host}",
                            "url": f"https://{host}",
                            "body": f"在已采集页面正文中共有 {cnt} 处指向 {host}（未本地化截图）。",
                            "meta": ["外链域名", f"{cnt} 处引用"]
                        }
                    })
                top_int_str = " · ".join(f"{k} ({v})" for k, v in int_prefix_cnt.most_common(5)) or "无"
                top_ext_str = " · ".join(f"{k} ({v})" for k, v in ext_host_cnt.most_common(5)) or "无"
                bub_y = pin_y + (2 if len(ext_host_cnt) > 3 else 1) * 116 + 24
                if all_unloc_int:
                    unloc_bubbles_out.append({
                        "id": "unloc-internal-all",
                        "x": pin_x,
                        "y": bub_y,
                        "width": 444,
                        "color": "#BE185D",
                        "title": f"↗ 未本地化：站内延伸文章与子页（{len(all_unloc_int)} 条）",
                        "summary": top_int_str,
                        "note": "本画板未将站内全部文章与长尾子页本地化截图，仅在此标识边界并提供直达原链。",
                        "info": {
                            "title": f"未本地化站内链接（共 {len(all_unloc_int)} 条）",
                            "body": f"以下站内路径在正文中出现但未做本地化截图：\n{top_int_str}",
                            "links": [{"kind": "internal", "url": u, "label": pth} for u, pth in list(all_unloc_int.items())[:18]],
                            "meta": ["未本地化边界", primary_host, f"{len(all_unloc_int)} 条"]
                        }
                    })
                if all_unloc_ext:
                    unloc_bubbles_out.append({
                        "id": "unloc-external-all",
                        "x": pin_x + 468,
                        "y": bub_y,
                        "width": 444,
                        "color": "#B45309",
                        "title": f"↗ 未本地化：外部站点与平台外链（{len(all_unloc_ext)} 条）",
                        "summary": top_ext_str,
                        "note": "外部平台、文档站或第三方仓库未在画板内本地化截图，仅标识跳转边界。",
                        "info": {
                            "title": f"未本地化外部外链（共 {len(all_unloc_ext)} 条）",
                            "body": f"以下外部域名在正文中出现但未做本地化截图：\n{top_ext_str}",
                            "links": [{"kind": "external", "url": u, "label": lbl} for u, lbl in list(all_unloc_ext.items())[:18]],
                            "meta": ["未本地化边界", "外部域名", f"{len(all_unloc_ext)} 条"]
                        }
                    })
                cur_x = pin_x + 3 * 310

            max_row_right = max(max_row_right, cur_x - COL_GAP + SEC_PAD_X)
            row_y += row_max_h + (ROW_GAP_Y if r_idx < len(rows) - 1 else 0)

        sec_w = max_row_right - sec_x
        sec_h = (row_y - sec_y) + SEC_BOT_PAD
        max_canvas_x = max(max_canvas_x, sec_x + sec_w)
        sections_out.append({
            "id": sec_id,
            "code": code,
            "navLabel": sec_name,
            "title": sec_name,
            "countLabel": f"{len(pids)} 页",
            "hubId": hub_id,
            "color": color,
            "bg": bg,
            "bgRgb": bg_rgb,
            "border": border,
            "borderRgb": border_rgb,
            "x": sec_x,
            "y": sec_y,
            "width": sec_w,
            "height": sec_h,
            "info": {"title": f"{code} · {sec_name}", "body": f"共采集 {len(pids)} 个完整纵向页面。", "meta": [f"{len(pids)} 页"]}
        })
        if len(pids) > 1:
            hub_groups.append({"hub": hub_id, "children": [i for i in pids if i != hub_id], "color": color, "marker": marker})
        cur_y = sec_y + sec_h + SEC_GAP_Y

    canvas_w = max_canvas_x + PAD_RIGHT
    for s in sections_out:
        s["width"] = max_canvas_x - s["x"]
    canvas_h = cur_y + 40

    # Auto-select up to 6 clean cross-section edges (skip Section 0 which uses left trunk; route non-adjacent via right gutter)
    page_sec = {p["id"]: p["sectionId"] for p in pages_out}
    sec_index = {s["id"]: i for i, s in enumerate(sections_out)}
    sec_by_id = {s["id"]: s for s in sections_out}
    cross_edges = []
    seen_sec_pairs = set()
    right_lane = 0
    for src, targets in out_links_map.items():
        if page_sec.get(src) == "sec-00":
            continue
        for dst in targets:
            if page_sec.get(dst) == "sec-00" or page_sec.get(src) == page_sec.get(dst):
                continue
            ia, ib = sec_index[page_sec[src]], sec_index[page_sec[dst]]
            sp = tuple(sorted((ia, ib)))
            if sp in seen_sec_pairs or len(cross_edges) >= 5:
                continue
            seen_sec_pairs.add(sp)
            if abs(ia - ib) == 1:
                upper = sections_out[min(ia, ib)]
                via_y = upper["y"] + upper["height"] + SEC_GAP_Y / 2
                cross_edges.append({
                    "from": src,
                    "to": dst,
                    "color": "#D97706",
                    "marker": "arr-amber",
                    "viaY": via_y,
                    "shortLabel": f"{by_id[src]['label']} → {by_id[dst]['label']}",
                    "info": {
                        "title": f"跨栏目实测跳转：{by_id[src]['label']} → {by_id[dst]['label']}",
                        "body": f"在 {by_id[src]['url']} 正文中实测包含指向 {by_id[dst]['url']} 的链接。",
                        "meta": ["实测跨栏边"]
                    }
                })
            else:
                cross_edges.append({
                    "from": src,
                    "to": dst,
                    "color": "#DB2777",
                    "marker": "arr-pink",
                    "route": "right-gutter",
                    "lane": right_lane,
                    "shortLabel": f"{by_id[src]['label']} → {by_id[dst]['label']}",
                    "info": {
                        "title": f"跨栏目实测跳转：{by_id[src]['label']} → {by_id[dst]['label']}",
                        "body": f"在 {by_id[src]['url']} 正文中实测包含指向 {by_id[dst]['url']} 的链接。",
                        "meta": ["远距跨栏边"]
                    }
                })
                right_lane += 1

    total_ov = sum(len(p["overflows"]) for p in pages_out)
    scene = {
        "version": 1,
        "brandTitle": f"{site_title} 无限画板",
        "rootId": root_id,
        "canvas": {"width": canvas_w, "height": canvas_h},
        "header": {
            "x": PAD_LEFT,
            "y": header_y,
            "width": max_canvas_x - PAD_LEFT,
            "title": f"{site_title} — 全站信息架构无限画板（纵向全量拼接 + 横向溢出展开）",
            "stats": [
                f"{len(pages_out)} 个完整纵长页面",
                f"{total_ov} 条横向轮播溢出带",
                f"未本地化边界：站内 {len(all_unloc_int)} 条 + 外链 {len(all_unloc_ext)} 条",
                "无圆角纸张 elevation · 悬停或点击 [i] 查看标注"
            ],
            "info": {
                "title": "关于本无限画板",
                "body": "本画板由 scene.json 驱动，支持无圆角纸张阴影呈现、单页完整纵向展开、横向轮播向右溢出、未本地化链接边界泡泡提示以及点击「编辑画板」后的非线性裁剪、淡出与定位编辑。",
                "meta": [primary_host, f"{len(pages_out)} 页"]
            }
        },
        "sections": sections_out,
        "pages": pages_out,
        "pins": pins_out,
        "unlocalizedBubbles": unloc_bubbles_out,
        "hubGroups": hub_groups,
        "crossEdges": cross_edges,
    }

    with open(os.path.join(args.out_dir, "scene.json"), "w", encoding="utf-8") as f:
        json.dump(scene, f, ensure_ascii=False, indent=2)
    with open(os.path.join(args.out_dir, "scene-data.js"), "w", encoding="utf-8") as f:
        f.write("window.__SCENE__ = ")
        json.dump(scene, f, ensure_ascii=False)
        f.write(";\n")

    if args.copy_template:
        tpl_dir = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "templates", "canvas"))
        for fname in os.listdir(tpl_dir):
            src_f = os.path.join(tpl_dir, fname)
            if os.path.isfile(src_f):
                shutil.copy2(src_f, os.path.join(args.out_dir, fname))

    print(f"Compiled scene.json ({len(pages_out)} pages, {total_ov} overflows, {len(all_unloc_int)} unloc internal, {len(all_unloc_ext)} unloc external) -> {args.out_dir}")

if __name__ == "__main__":
    main()
