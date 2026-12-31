# Carousel export: one PDF for some platforms, single images for others

Some platforms take a carousel as one PDF document. Others only take images, one slide at a time. Export both from the
same source so the slides never differ.

## Source and sizes

- Keep the master slides at twice the display size (for a 4:5 slide, 2160 by 2700 pixels) so they stay sharp.
- Check each platform's current carousel size in `platform-sizes.md` before export. Note the date you checked.

## Export steps

1. **Render the master slides** as PNG files from the design source, one per slide, at the master size.
2. **Build the PDF** for document-style platforms from the same PNGs, in order. One slide per page.
3. **Make the image set** for image-only platforms:
   - Convert each PNG to a JPEG at high quality. A JPEG version usually lands far below the photo size limits that
     heavy PNG slides often break.
   - Resize only if the platform's own size is smaller than the master. Never stretch up.
   - Name each file `<asset-id> 01 of 08.jpg`, `<asset-id> 02 of 08.jpg` and so on, so the order is obvious on a
     phone and sorts correctly.
4. **Check every file.** Run `python3 scripts/asset_check.py check <file> --platform <key> --max-kb <limit>` on each
   image. Open the PDF and page through it.
5. **Map slides to posts.** When a platform splits the carousel across several posts (a thread, for example), write
   which slides go with which post. Each post gets the slides that illustrate its own text. A post that carries a
   link usually takes no image, because an image can replace the link preview.

Any common image tool can do the conversion, for example a PDF-to-image command or an image library in your stack.
This skill does not ship a converter.

## Hand-back

```
CAROUSEL: <asset-id>     SLIDES: <n>
PDF: <path>              IMAGES: <folder>, <n> JPEGs, largest <kb> KB
SIZES CHECKED: <platform keys, date>
SLIDE MAP: post 1 = slides 1 to 3, post 2 = slides 4 to 6, link post = none
ALT: <one line per slide>
```
