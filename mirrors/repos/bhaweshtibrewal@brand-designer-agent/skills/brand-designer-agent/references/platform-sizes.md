# Platform sizes and safe areas

Platforms change their sizes. Treat this table as a starting point and confirm against the platform's own help page
before a large export. Record the date you checked in your hand-back.

| Asset | Size (px) | Safe area and crop notes |
|---|---|---|
| Link preview (Open Graph) | 1200 x 630 | Shown small and sometimes cropped to a square. Keep words big and central |
| X / Twitter link card | 1200 x 628 | Same as Open Graph; one image can serve both |
| LinkedIn personal banner | 1584 x 396 | The profile photo covers the lower left on desktop and more on phones. Keep words right of about x 460 |
| LinkedIn company page cover | 1128 x 191 | The logo box sits lower left. Keep words right and centred vertically |
| LinkedIn post, portrait | 1080 x 1350 | Feed shows the full 4:5 frame |
| LinkedIn post, square | 1200 x 1200 | Safe everywhere |
| X header | 1500 x 500 | The avatar covers the lower left; phones crop top and bottom |
| X post image | 1600 x 900 | The feed may crop to 16:9; keep the subject central |
| Instagram post, portrait | 1080 x 1350 | The profile grid crops to the centre 3:4. Keep words inside it |
| Instagram story or reel cover | 1080 x 1920 | Keep words out of the top 250 px and bottom 340 px |
| YouTube channel banner | 2560 x 1440 | Only the centre 1546 x 423 shows on every device. Put all words and marks there |
| YouTube thumbnail | 1280 x 720 | The time stamp covers the lower right corner |
| Profile picture | 400 x 400 (export 800 x 800 too) | Shown as a circle. Keep the mark inside the inscribed circle with a margin |
| Favicon and app icons | 16, 32, 48, 180, 192, 512 | Simplify the mark for 16 and 32; test it on light and dark tabs |
| Article cover (wide) | 2400 x 1260 | Retina-ready 1.9:1. Title box in a fixed band, art clear of it |

## How to check a size from the file

```bash
python3 -c "import struct,sys;d=open(sys.argv[1],'rb').read(24);print(struct.unpack('>II',d[16:24]))" image.png
```

Or use `sips -g pixelWidth -g pixelHeight image.png` on macOS and `identify image.png` with ImageMagick.
