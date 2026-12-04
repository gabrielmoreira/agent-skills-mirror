"""Speaker portraits for the speakers slide: adds photo_<key> entries to media/media.json.

Reads speakers.json. For each person with a "photo" (a file in media/raw/), crops a circle (head and shoulders),
resizes to 520x520 and sharpens lightly. Without a photo, draws an initials avatar in the deck colours.
Rules: use only photos supplied by the speaker (or with their consent); never search the web for someone's face and
never regenerate or "improve" a real face with an image model. If a photo is small or blurry, ask for a better one.
Run after media.py (media.py rewrites media.json):  python media.py && python people.py
"""
import base64, io, json, pathlib, sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "media" / "raw"
MEDIA = HERE / "media" / "media.json"
OUT = 520  # px, square, shown as a circle
SPK = json.loads((HERE / "speakers.json").read_text(encoding="utf-8"))


def circle(im, cx, cy, r):
    sq = im.crop((round(cx - r), round(cy - r), round(cx + r), round(cy + r))).resize((OUT, OUT), Image.LANCZOS)
    return sq.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))


def initials(name):
    im = Image.new("RGB", (OUT, OUT))
    d = ImageDraw.Draw(im)
    for y in range(OUT):  # vertical gradient, deck blue to violet
        t = y / OUT
        d.line([(0, y), (OUT, y)], fill=(round(61 + 64 * t), round(99 - 7 * t), 255))
    try:
        font = ImageFont.truetype("segoeuib.ttf", 200)
    except OSError:
        font = ImageFont.load_default()
    txt = "".join(w[0] for w in name.split()[:2]).upper()
    d.text((OUT / 2, OUT / 2), txt, fill="white", font=font, anchor="mm")
    return im


media = json.loads(MEDIA.read_text(encoding="utf-8")) if MEDIA.exists() else {}
(HERE / "shots").mkdir(exist_ok=True)
for p in SPK["people"]:
    if p.get("photo"):
        src = RAW / p["photo"]
        if not src.exists():
            sys.exit(f"photo not found: {src} (put the speaker's photo in media/raw/)")
        im = Image.open(src).convert("RGB")
        w, h = im.size
        c = p.get("crop") or {"cx": w / 2, "cy": 0.45 * h, "r": 0.42 * min(w, h)}
        if min(w, h) < 400:
            print(f"warn: {p['name']}: photo is only {w}x{h}, it will look soft; ask for a larger one")
        im = circle(im, c["cx"], c["cy"], c["r"])
    else:
        im = initials(p["name"])
    b = io.BytesIO()
    im.save(b, "JPEG", quality=88, optimize=True)
    media["photo_" + p["key"]] = "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
    im.save(HERE / "shots" / f"photo_{p['key']}.jpg", quality=90)  # check the framing by eye
    print("photo_" + p["key"], "from", p.get("photo") or "initials", len(b.getvalue()) // 1024, "KB")
MEDIA.parent.mkdir(parents=True, exist_ok=True)
MEDIA.write_text(json.dumps(media), encoding="utf-8")
