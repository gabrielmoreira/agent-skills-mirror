"""Generate placeholder media so the example deck builds offline (no Microsoft assets are shipped with the kit).
Creates media/raw/* (images, a GIF, an MP4, YouTube-like thumbnails), icons/*.svg and demo/demo.mp4 + chapters.
Replace them with real captures (harvest.py), official icons (see icons/README.md) and your recorded demo.
    python make_sample_media.py && python media.py && python build.py
"""
import json, pathlib, subprocess

from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "media" / "raw"
RAW.mkdir(parents=True, exist_ok=True)
(HERE / "icons").mkdir(exist_ok=True)
(HERE / "demo").mkdir(exist_ok=True)
try:
    FONT = ImageFont.truetype("segoeui.ttf", 40)
except OSError:
    FONT = ImageFont.load_default()


def card(w, h, text, bg=(245, 246, 250), fg=(27, 42, 74)):
    im = Image.new("RGB", (w, h), bg)
    d = ImageDraw.Draw(im)
    d.rectangle([20, 20, w - 20, 70], fill=(220, 224, 236))
    d.text((40, 100), text, fill=fg, font=FONT)
    for i in range(6):
        d.rectangle([40, 180 + i * 50, 40 + (w - 120) * (0.4 + 0.1 * i % 0.6), 200 + i * 50], fill=(200, 206, 224))
    return im


card(1600, 900, "Sample screenshot: budget form").save(RAW / "sample-budget.png")
frames = []
for i in range(12):
    im = card(1120, 630, f"Sample product clip · frame {i + 1}")
    ImageDraw.Draw(im).rectangle([40, 560, 40 + 80 * i, 590], fill=(43, 181, 165))
    frames.append(im.convert("P"))
frames[0].save(RAW / "sample-optimizer.gif", save_all=True, append_images=frames[1:], duration=250, loop=0)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=0xf5f6fa:size=1132x636:rate=15:duration=4",
                "-pix_fmt", "yuv420p", str(RAW / "sample-policy.mp4")], check=True)
for vid in ("ZR4v1c4CClc", "7XIe7PRR4fc", "jiOBXBAruCM"):
    card(480, 270, "replay", bg=(16, 18, 90), fg=(255, 255, 255)).save(RAW / f"yt_{vid}.jpg")

COLORS = {"foundry": "#7b3fbf", "agent-service": "#2f8fff", "app-insights": "#8a7dff", "policy": "#0e8f8a", "foundry-iq": "#5b5fef"}
for name, c in COLORS.items():
    (HERE / "icons" / f"{name}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect x="6" y="6" width="52" height="52" rx="12" fill="{c}"/>'
        f'<text x="32" y="41" font-family="Segoe UI,Arial" font-size="22" font-weight="700" fill="#fff" text-anchor="middle">{name[:2].upper()}</text></svg>',
        encoding="utf-8")

# a 40 s "recorded demo" with 3 stops (the real one comes from demo/record.cjs + demo/edit.py)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=0x10125a:size=1600x900:rate=30:duration=40",
                "-vf", "drawtext=text='sample demo %{pts\\:hms}':fontsize=60:fontcolor=white:x=60:y=60:box=1:boxcolor=black@0.5",
                "-pix_fmt", "yuv420p", "-crf", "30", "-movflags", "+faststart", str(HERE / "demo" / "demo.mp4")], check=True)
(HERE / "demo" / "demo.chapters.json").write_text(json.dumps([
    {"t": 8.0, "title": "Ground", "text": "What the agent retrieved, and from where"},
    {"t": 20.0, "title": "Measure", "text": "The trace and the evaluation score"},
    {"t": 32.0, "title": "Govern", "text": "A non-approved model is denied"}], indent=2), encoding="utf-8")
print("sample media ready")
