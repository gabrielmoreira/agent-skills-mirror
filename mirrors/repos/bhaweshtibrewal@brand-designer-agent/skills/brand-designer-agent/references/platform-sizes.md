# Platform sizes and safe areas

"Read" means we saw the number on the platform's own page on 31 December 2026. "Not read" means the page did not open for us or gives no
number: common practice, so confirm it before a large export. What covers what is seen in the apps, not written by the platforms.

| Asset | Size (px) | Read? | What gets covered or cut |
|---|---|---|---|
| Link preview (Open Graph) | 1200 x 630 | LinkedIn asks for at least 1200 x 627: [read](https://www.linkedin.com/help/linkedin/answer/a521928) | Shown small, sometimes cut to a square. Few words |
| X link card | 1200 x 628 | Not read | One image can serve both |
| LinkedIn personal banner | 1584 x 396 | [Read](https://www.linkedin.com/help/linkedin/answer/a568217), under 8 MB | The photo covers the lower left, more on phones. Words right of about x 460 |
| LinkedIn company page cover | 1512 x 256 | [Read](https://www.linkedin.com/help/linkedin/answer/a563309), PNG or JPEG, at most 3 MB | The logo sits lower left. Words to the right |
| LinkedIn post, portrait | 1080 x 1350 | Not read | The feed shows the full 4:5 |
| LinkedIn post, square | 1200 x 1200 | 1:1 from 360 to 4320 px: read, same page as the link preview | Nothing |
| X header | 1500 x 500 | Not read | The photo covers the lower left, phones cut top and bottom |
| X post image | 1600 x 900 | Not read | Keep the subject in the middle |
| Instagram post, portrait | 1080 x 1350 | Not read | The profile grid cuts the sides. Words in the middle |
| Instagram story or reel cover | 1080 x 1920 | Not read | Words out of the top 250 px and the bottom 340 px |
| YouTube banner | 2560 x 1440 | [Read](https://support.google.com/youtube/answer/10456525), at most 6 MB | Safe part 1235 x 338 of 2048 x 1152, which is 1544 x 422 here |
| YouTube thumbnail | 1280 x 720 | YouTube now recommends 3840 x 2160 with at least 640 px of width: [read](https://support.google.com/youtube/answer/72431). 1280 x 720 is above the minimum | The time covers the lower right corner |
| Profile picture | 400 x 400 and 800 x 800 | LinkedIn page logo 400 x 400: read, same page as the cover | A circle. Keep the mark inside it |
| Favicon and app icons | 16, 32, 48, 180, 192, 512 | Not read | Simplify the mark for 16 and 32 |
| Article cover | 2400 x 1260 | Your own site decides | Title in one fixed band |

## How to check a size from the file

```bash
python3 -c "import struct,sys;d=open(sys.argv[1],'rb').read(24);print(struct.unpack('>II',d[16:24]))" image.png
```

Or use `sips -g pixelWidth -g pixelHeight image.png` on macOS and `identify image.png` with ImageMagick.
