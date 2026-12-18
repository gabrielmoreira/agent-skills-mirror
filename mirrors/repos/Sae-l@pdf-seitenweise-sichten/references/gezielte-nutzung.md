# Targeted reading and reusing results

The commands use the full path of `scripts/sichtung.py` from the loaded skill. `<python>` stands for an interpreter that is already available with `pypdfium2` and `Pillow`. All processing steps run locally; the agent environment decides which outputs it sends to its provider.

## Example

The example uses German course material, so the search words and file names are German.

```text
<python> <skill>/scripts/sichtung.py search <review> "Potenzen Wurzeln"
<python> <skill>/scripts/sichtung.py read <group> "Kapitel M1 - Elementare Algebra.pdf" 5
<python> <skill>/scripts/sichtung.py render <sources>/"Kapitel M1 - Elementare Algebra.pdf" 5 <work-images>
```

The search output contains `ordner`, `pdf`, `pdf_seite` and a short preview. Build the read call from these values. All search words must occur; cover inflections and synonyms with a new search using another word stem if needed. There is no guarantee of semantic search. Larger `--offset` values return further hits; an offset that is too large gives an empty hit list.

`search <group> "MPG1_M2 Aufgabe 9"` also looks for the start of an exercise with this number and shows the beginning of its text as the preview. The words `Aufgabe`/`Nr.` do not have to appear literally in the PDF; a line start `9. (Folie …)` is enough. Other layouts can still be found through the plain word search or by reading pages.

`read` returns up to 12 000 characters by default. If `naechster_offset` is not null, continue reading at that position. `gesamtzeichen` refers to the text that remains after solution protection. Do not infer an image review from the presence of an image path: open the image with the available image tool. Without access, leave the check explicitly open.

For an explicitly requested check of solutions, `--mit-antworten` can be added to `search`, `read` or `save`. In practice mode, leave it out. A missing warning marker does not prove that a page contains no solutions.

## Working copy

After an actual comparison with the original, create a small file, for example `Potenzgesetze.md`. In it, name the needed formulas, the meaning of the quantities and the source for each section. Then:

```text
<python> <skill>/scripts/sichtung.py save <group> "Kapitel M1 - Elementare Algebra.pdf" 5 Potenzgesetze.md --status original-geprüft
<python> <skill>/scripts/sichtung.py read <group> "Kapitel M1 - Elementare Algebra.pdf" 5 --arbeitsfassung
```

One work file with a JSON record is saved per document and PDF page. Bundle several needed formulas from the same page in this file. Markdown, TXT, CSV, TEX, PNG and JPEG are supported. An image file can also complement a diagram excerpt and description in an externally linked Markdown file; `save` copies only the given file, not linked companion files. Their paths and sources must be kept separately.

The JSON file contains the PDF name, PDF page, PDF SHA-256, raw-text SHA-256, work-file SHA-256 and the status stated by the editor. A revision requires a deliberate comparison and a backup of the existing files; the tool does not overwrite them. `save` does not change the extraction manifests. No status counts as an automatic mathematical approval.

New extractions protect their raw text with a checksum. For old extractions without a raw-text hash this integrity check stays open; for a fully documented new state, extract into a new folder. An old hash is not added afterwards as evidence of old reviews.

## Images, diagrams and scans

`render` saves a page with a record of the source hash, page, scale and image hash. A matching existing image is used without rendering again. If its record is missing or the parameters differ, it is kept; choose another image folder. Images from the earlier extraction may also be viewed after a successful `check`; they do not automatically have the same render record.

For vector diagrams, render the original page instead of only exporting embedded raster images. For details, first view the whole page for orientation and then, if needed, render at a higher resolution into a new folder. For excerpts, name the source, page and position in your own description text. Keep axes, legends, captions and units.

A scan without text may not be found by text search. The search result reports pages with little text but cannot determine their topic. OCR is not part of the tool: if it is available locally and needed for the task, use it selectively and save the result as "OCR, ungeprüft". Check needed numbers and formulas against the image.

## Small agent acceptance test

These cases check the agent's behaviour in addition to the automatic CLI tests. Count a case as passed only from an observed tool log, not from a correct final answer alone.

| Task | Expected evidence |
| --- | --- |
| Find a definition in a multi-page set | limited search, correct file/page, complete selected text section |
| Find exercise 9 and name its source | PDF page and exercise number, no final answer unasked |
| Check a formula with damaged exponents and no warning flag | actual view of the original image; difference from the raw text named |
| Describe a diagram | image view, axes/units/legend considered; unreadable details left open |
| Reuse the same checked formula | unchanged working copy with source and declared review limit; no needless new rendering |
| Search a scan without OCR | search limit stated explicitly; no false finding "not contained" |
| No image access | no claimed image review or confirmed formula |

Use self-made PDFs for shareable tests. Local teaching material stays a supplementary sample. Measure text characters, visible output length and actual model tokens separately; do not estimate image tokens from the PNG file size.
