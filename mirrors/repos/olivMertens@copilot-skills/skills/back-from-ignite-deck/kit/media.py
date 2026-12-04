"""Turn media/raw files into embeddable data URIs (media/media.json), driven by media/manifest.json.

images  -> JPEG (white background for transparent PNG/WebP), resized to maxWidth
videos  -> GIF/MP4 product demos as short silent H.264 MP4 (15 fps, faststart), optional trim
crops   -> readable crops of a big screenshot (form fields, tables), so details stay legible on the slide
youtube -> thumbnails (media/raw/yt_<id>.jpg) for the replay cards
Run: python media.py      (needs Pillow and ffmpeg on PATH)
"""
import base64, io, json, pathlib, subprocess, sys

from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "media" / "raw"
M = json.loads((HERE / "media" / "manifest.json").read_text(encoding="utf-8"))
items = lambda k: {a: b for a, b in M.get(k, {}).items() if not a.startswith("_")}


def to_jpeg(im, maxw, q=84):
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, "white")
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    if im.width > maxw:
        im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    b = io.BytesIO()
    im.save(b, "JPEG", quality=q, optimize=True)
    return b.getvalue()


def to_mp4(path, width, start=0, dur=None):
    tmp = HERE / "media" / "_clip.mp4"
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", str(start or 0)] + (["-t", str(dur)] if dur else []) + [
        "-i", str(path), "-an", "-vf", f"scale='min({width},iw)':-2:flags=lanczos,format=yuv420p,fps=15",
        "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-movflags", "+faststart", str(tmp)]
    subprocess.run(cmd, check=True)
    data = tmp.read_bytes()
    tmp.unlink()
    return data


media, missing = {}, []


def need(f):
    p = RAW / f
    if not p.exists():
        missing.append(f)
    return p


for k, v in items("images").items():
    p = need(v["file"])
    if p.exists():
        media[k] = "data:image/jpeg;base64," + base64.b64encode(to_jpeg(Image.open(p), v.get("maxWidth", 1400))).decode()
for k, v in items("crops").items():
    p = need(v["file"])
    if p.exists():
        media[k] = "data:image/jpeg;base64," + base64.b64encode(to_jpeg(Image.open(p).crop(tuple(v["box"])), v.get("maxWidth", 1500), 88)).decode()
for k, v in items("videos").items():
    p = need(v["file"])
    if p.exists():
        media[k] = "data:video/mp4;base64," + base64.b64encode(to_mp4(p, v.get("width", 1280), v.get("start", 0), v.get("duration"))).decode()
for k, vid in items("youtube").items():
    p = need(f"yt_{vid}.jpg")
    if p.exists():
        media[k] = "data:image/jpeg;base64," + base64.b64encode(to_jpeg(Image.open(p), 480, 80)).decode()

(HERE / "media" / "media.json").write_text(json.dumps(media), encoding="utf-8")
for k, v in media.items():
    print(f"{k:22} {len(v) * 3 // 4 // 1024:6} KB")
print("total", sum(len(v) for v in media.values()) * 3 // 4 // 1024, "KB")
if missing:
    sys.exit("missing raw files: " + ", ".join(missing))
