"""PPTX from the export.cjs captures (run it first): one full-bleed image per slide, with
  - clickable links (transparent hotspots): external URLs, "+N in References" -> References slide;
  - real videos laid over each video area (click to play in PowerPoint), poster = the captured frame;
  - zoomable thumbnails -> enlarged slide (hidden, click it to go back), except the screenshots slide whose
    enlarged views follow it in sequence, like → in the HTML deck;
  - the recorded demo: the slide with its chapters, then a full-screen version of the video;
  - speaker notes.
    node export.cjs && python export.py
"""
import json, pathlib, tempfile

from lxml import etree
from PIL import Image
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from pptx.util import Emu

HERE = pathlib.Path(__file__).resolve().parent
D = json.loads((HERE / "deck.json").read_text(encoding="utf-8"))
TMP = pathlib.Path(tempfile.gettempdir()) / (D["slug"] + "_export")
E = json.loads((TMP / "export.json").read_text(encoding="utf-8"))
VW, VH = E["viewport"]["w"], E["viewport"]["h"]
pages = E["pages"]
SEQUENTIAL_ZOOMS = set(D.get("pptx", {}).get("sequentialZooms", ["s-screens"]))  # their enlarged views follow in sequence

prs = Presentation()
prs.slide_width, prs.slide_height = Emu(12192000), Emu(6858000)  # 16:9
W, H = prs.slide_width, prs.slide_height
fx, fy = W / VW, H / VH
blank = prs.slide_layouts[6]


def box(r):
    return Emu(round(r["x"] * fx)), Emu(round(r["y"] * fy)), Emu(round(r["w"] * fx)), Emu(round(r["h"] * fy))


def hotspot(slide, r, name):
    """Invisible but clickable rectangle (solid fill at 0% opacity, so the whole area takes the click)."""
    sp = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, *box(r))
    sp.name = name
    sp.line.fill.background()
    sp.shadow.inherit = False
    spPr = sp._element.spPr
    for tag in ("a:solidFill", "a:noFill", "a:gradFill"):
        for el in spPr.findall(qn(tag)):
            spPr.remove(el)
    fill = etree.SubElement(spPr, qn("a:solidFill"))
    clr = etree.SubElement(fill, qn("a:srgbClr"), val="FFFFFF")
    etree.SubElement(clr, qn("a:alpha"), val="0")
    # a:solidFill must come right after the geometry element
    geom = spPr.find(qn("a:prstGeom"))
    spPr.remove(fill)
    geom.addnext(fill)
    return sp


poster_n = [0]


def movie(slide, img, r, file):
    with Image.open(TMP / img) as im:
        sx, sy = im.width / VW, im.height / VH
        crop = im.crop((round(r["x"] * sx), round(r["y"] * sy), round((r["x"] + r["w"]) * sx), round((r["y"] + r["h"]) * sy)))
        poster_n[0] += 1
        pf = TMP / f"poster{poster_n[0]}.jpg"
        crop.convert("RGB").save(pf, quality=88)
    return slide.shapes.add_movie(str(file), *box(r), poster_frame_image=str(pf), mime_type="video/mp4")


def hide(slide):
    slide._element.set("show", "0")


# 1) create slides in order (zoom slides right after their parent)
made = {}
order = []
for pg in pages:
    s = prs.slides.add_slide(blank)
    s.shapes.add_picture(str(TMP / pg["img"]), 0, 0, W, H)
    made[pg["id"]] = s
    order.append(pg)
    if pg["id"] == "s-demovideo" and E.get("demo"):  # full-screen version of the recorded demo, right after its slide
        fs_ = prs.slides.add_slide(blank)
        bg = fs_.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, W, H)
        bg.fill.solid(); bg.fill.fore_color.rgb = __import__("pptx.dml.color", fromlist=["RGBColor"]).RGBColor(3, 4, 42); bg.line.fill.background()
        stop = TMP / "stop2.jpg"
        fs_.shapes.add_movie(E["demo"], 0, 0, W, H, poster_frame_image=str(stop if stop.exists() else TMP / pg["img"]), mime_type="video/mp4")
        fs_.notes_slide.notes_text_frame.text = ("Full-screen version of the recorded demo. Click the video to play; the stops are built into the video "
                                                 "(a hold with the explanation at the bottom). Click to pause if you need more time. Same talking points as the previous slide.")
        made["s-demovideo-full"] = fs_

# 2) content: videos, links, notes
for pg in pages:
    s = made[pg["id"]]
    for k, v in enumerate(pg["videos"]):
        movie(s, pg["img"], v, v["file"])
    for k, l in enumerate(pg["links"]):
        hs = hotspot(s, l, f"link {k + 1}")
        hs.click_action.hyperlink.address = l["href"]
    for r in pg["refs"]:
        hotspot(s, r, "to References").click_action.target_slide = made["s-refs"]
    for zid in pg.get("zooms", []):
        z = next(q for q in pages if q["id"] == zid)
        if pg["id"] in SEQUENTIAL_ZOOMS:
            continue  # they follow in sequence; the thumbnails stay plain so a click still advances
        t = z["thumb"]
        inside = [v for v in pg["videos"] if v["x"] >= t["x"] - 2 and v["y"] >= t["y"] - 2 and v["x"] + v["w"] <= t["x"] + t["w"] + 2 and v["y"] + v["h"] <= t["y"] + t["h"] + 2]
        if inside:  # the video plays on click: only the caption below it opens the enlarged view
            vb = max(v["y"] + v["h"] for v in inside)
            vr = max(v["x"] + v["w"] for v in inside)
            below = {"x": t["x"], "y": vb, "w": t["w"], "h": t["y"] + t["h"] - vb}
            right = {"x": vr, "y": t["y"], "w": t["x"] + t["w"] - vr, "h": t["h"]}  # caption beside a small clip
            t = below if below["h"] >= 12 else right
            if t["w"] < 12 or t["h"] < 12:
                continue
        hotspot(s, t, "open enlarged view").click_action.target_slide = made[zid]
    if pg["kind"] == "zoom":
        parent = pg["parent"]
        if parent not in SEQUENTIAL_ZOOMS:
            hide(s)
            # click anywhere outside a video to go back to the slide
            back = hotspot(s, {"x": 0, "y": 0, "w": VW, "h": VH}, "back to slide")
            back.click_action.target_slide = made[parent]
            # keep videos above the back hotspot
            tree = s.shapes._spTree
            tree.remove(back._element); tree.insert(3, back._element)  # just above the background picture
    if pg.get("notes"):
        s.notes_slide.notes_text_frame.text = pg["notes"]
    elif pg["kind"] == "zoom":
        s.notes_slide.notes_text_frame.text = "Enlarged view of " + pg["parent"] + (". Click to go back." if pg["parent"] not in SEQUENTIAL_ZOOMS else ".")

out = (HERE / D["out"]).resolve().with_suffix(".pptx")
prs.save(out)
n_hidden = sum(1 for s in prs.slides if s._element.get("show") == "0")
n_mov = sum(1 for s in prs.slides for sh in s.shapes if sh.shape_type is not None and int(sh.shape_type) == 16)
print("wrote", out.name, len(prs.slides), "slides,", n_hidden, "hidden zoom slides,", n_mov, "videos,", out.stat().st_size // 1024, "KB")
