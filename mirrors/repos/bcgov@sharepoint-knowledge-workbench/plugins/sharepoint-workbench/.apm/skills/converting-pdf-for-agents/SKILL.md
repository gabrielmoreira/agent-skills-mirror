---
name: converting-pdf-for-agents
plugin: sharepoint-workbench
description: Supports conversion of PDF or Word (.docx) documents into either agent-optimized Markdown (front matter, stable headings, one topic per page, linked index, tables and images kept, chunks.jsonl) or a static HTML5 site styled to the B.C. Design System (navigation, styled tables, figures, BC Sans typography, WCAG 2.1 AA), with opt-in OCR for scanned/curve-only PDFs and dry-run-first PnP PowerShell publication to SharePoint Online (SitePages + SiteAssets) using workbench .psd1 connection configs. Asks which output format is wanted unless the user already said (e.g. "convert to html"). Topics come from PDF bookmarks, heading font sizes, or Word heading styles (.docx), or are proposed by the agent and confirmed by the user. Use when the user wants to convert, split, restructure or prepare a PDF or Word (.docx) document for agents, knowledge bases or reading as static HTML or Markdown, or publish a converted document site to SharePoint Online.
---

# Converting PDF & Word Documents for Agents

Turns a text-layer PDF (with opt-in OCR) or Word (`.docx`) document into topic pages plus an index, in **agent-optimized Markdown** (`--format agent-md`) or **B.C. Design System static HTML5** (`--format html`), with dry-run-first **PnP PowerShell** publication to SharePoint Online (`SitePages` + `SiteAssets`) using `.psd1` connection configs.

## Contents

- [Constraints](#constraints) • [Quick start](#quick-start) • [Workflow](#workflow) • [Scripts](#scripts) • [Verification](#verification) • [References](#references)

## Constraints

- Text-layer PDFs and `.docx` files by default; install Python dependencies from `requirements.txt` (`uv pip compile requirements.in -o requirements.txt`). Pages without PDF text are reported, never guessed; for scanned/curve-only PDFs, use opt-in `convert_pdf.py ocr` or `--ocr`. For `.docx`, section links omit `#page=N`.
- Know the output format first: ask `(a) agent-md` vs `(b) html` unless already specified.
- Page text is copied unchanged; review the proposed topic titles and page numbers with the user before every build, including strong-structure requests. Inspect the printed contents when present and report suspicious or duplicated extracted text rather than silently correcting it.
- `check_links.py` passing (`PASS`) verifies links and headings, not table/callout geometry or reading order—always run the hybrid review and local browser spot-check before publishing.
- Write job artifacts only under the caller's working folder (`temp/<job>/` or `working/<job>/`), never inside the skill folder.
- Tenant writes are dry-run by default: `scripts/Publish-PdfHtmlSite.ps1` performs zero tenant I/O without `-Execute -ConfirmToken PUBLISH-PDF-HTML-SITE`.

## Quick start

```bash
python scripts/convert_pdf.py check
python scripts/convert_pdf.py plan  <in>/Doc.pdf --work <job>/work      # or Doc.docx
python scripts/convert_pdf.py ocr   <in>/Scanned.pdf --out <job>/work/Scanned-ocr.pdf   # opt-in PDF OCR only
python scripts/convert_pdf.py build <in>/Doc.pdf --topics <job>/work/topics.xlsx --out <job>/out --title "Doc" --format html   # or Doc.docx / agent-md
python scripts/convert_pdf.py publish <job>/out/<doc> --site-root <job>/sp --folder Manuals/CEIS --pdf-path Manuals/ceis-manual.pdf --no-design-system
```

```powershell
# Dry-run SharePoint publication (resolves SiteUrl/ClientId/TenantId from .psd1):
pwsh -File scripts/Publish-PdfHtmlSite.ps1 -SiteRoot <job>/sp -ConfigPath <path-to-config.psd1>
# Live upload + major check-in + online.json capture (human-confirmed):
pwsh -File scripts/Publish-PdfHtmlSite.ps1 -SiteRoot <job>/sp -ConfigPath <path-to-config.psd1> -Overwrite -Execute -ConfirmToken PUBLISH-PDF-HTML-SITE
# Verify live files & published levels:
python scripts/convert_pdf.py verify <job>/sp --online <job>/sp/online.json
```

## Workflow

1. **Choose format & inputs**: confirm `agent-md` or `html`, source PDF(s), and destination. For SharePoint, confirm the resolved target site URL, existing PDF path, destination folder and branding as a single focused interview; see [sharepoint-publishing.md](references/sharepoint-publishing.md). Reuse supplied answers and consult any caller-provided destination map.
2. **Check & Plan**: run `convert_pdf.py check`, then `plan`. If `pages_without_text` covers 100% of pages (scanned or curve-only PDF), run opt-in `convert_pdf.py ocr` (or `plan --ocr`); OCR text has uniform invisible font sizes, so `plan` relies on preserved bookmarks or AI-proposed topics from `pages-digest.md` (running headers like Chrome Print-to-PDF dates/titles are stripped by the edge-furniture filter). Inspect `quality_flags`, topics and `pages-digest.md`; compare with the printed contents when present. Flags are review signals, not proof a bookmark is wrong. For weak structure, revise or propose topics per [conversion-rules.md](references/conversion-rules.md).
3. **Confirm & Deterministic Build**: show topic titles and PDF page numbers, explain concerns and get confirmation of `topics.xlsx` or `topics.csv`, then run `build --format <chosen>`. Every build runs `scripts/check_links.py` and writes `validation.json`.
4. **Agent Source-vs-Output Review (Hybrid Pass 2)**: do not stop at `check_links.py: PASS`. Inspect `validation.html` and scan the built HTML/MD files (since `validation.json` only stores aggregate counts like `tables` and `topics`) to list all pages with `<table>`, `<figure>`, `image_only_pages`, warnings, raw Markdown (`](`, `` ` ``), Private Use Area glyphs (`U+F000–U+F0FF` / `\uf000–\uf0ff`), or inline `o` sub-bullets (fan out read-only subagents in parallel for large manuals). Compare flagged pages against the source PDF, edit the built HTML/MD files directly in place (keeping prose unchanged) to fix remaining layout/table/callout/glyph/list issues, and re-run `scripts/check_links.py`. See [output-formats-and-design.md](references/output-formats-and-design.md).
5. **Local Browser Visual Spot-Check (`--format html`, before publishing)**: serve `<job>/out/<doc>` over a local HTTP server (e.g. `python3 -m http.server`) and inspect key pages (`index.html`, dense/multi-page table pages, single-image/figure pages, callout pages) using your available browser tool/subagent (`/browser`, Chrome DevTools, or Playwright) to verify sticky sidebar, table headers, callouts, images, and links locally before uploading.
6. **Publish HTML to SharePoint (optional)**: run `convert_pdf.py publish` to split `SitePages/<folder>/*.html` and `SiteAssets/<folder>/*` into a local mirror + `publish-plan.json`, run `Publish-PdfHtmlSite.ps1` dry-run first, execute with `-Execute -ConfirmToken PUBLISH-PDF-HTML-SITE`, and verify with `convert_pdf.py verify <sp> --online <sp>/online.json`. Keep the default script-free navigation for native HTML editing. [Test an edit and reopen the draft](references/sharepoint-publishing.md#verify-native-html-editing) before rollout.

For cursor or section insertion problems, run the [native HTML editing trial](references/sharepoint-publishing.md#compare-html-editing-behaviour) on the trial site before changing production markup.

## Scripts

| Script | Purpose |
|---|---|
| `scripts/convert_pdf.py` | `check`, `ocr` (opt-in PDF OCR), `plan`, `build`, `publish`, `verify` CLI (`.pdf` & `.docx`) |
| `scripts/docx_extract.py` | Pure-Python `.docx` heading, list, `colspan`/`rowspan` table, link & image extractor |
| `scripts/render_outputs.py` | Deterministic `agent-md` (`chunks.jsonl`) and B.C. Design System `html` writers |
| `scripts/check_links.py` | Mandatory link, `#anchor`, `<pdf>#page=N`, and heading-level validator |
| `scripts/Publish-PdfHtmlSite.ps1` | PnP.PowerShell publisher for `publish-plan.json` using `.psd1` config (`-ConfigPath` / `-SiteUrl`) |
| `scripts/Get-WorkbenchConnectionConfig.ps1` | Shared `.psd1` connection config resolver |
| `scripts/build_html_fallback.py` | Standalone HTML-only fallback (`pdfplumber` + `pdftoppm`) |
| `scripts/selftest.py` | End-to-end deterministic self-test |

## Verification

- Run `python scripts/selftest.py` (all checks must PASS).
- Run `python scripts/check_links.py <output_folder>` on any built or moved output.
- After SharePoint upload, run `convert_pdf.py verify <sp> --online <sp>/online.json` (`status: PASS`) and ask the user to open `<SiteUrl>/SitePages/<folder>/index.html`.

## References

- [conversion-rules.md](references/conversion-rules.md): `topics.xlsx` schema, weak-PDF topic rules, image extraction, limits.
- [docx-conversion.md](references/docx-conversion.md): `.docx` heading mapping, numbered/bulleted lists, tables, images, and `requirements.txt` dependencies.
- [output-formats-and-design.md](references/output-formats-and-design.md): `agent-md` / `html` layouts, B.C. Design System v5.1.0 tokens, WCAG 2.1 AA, link check rules.
- [sharepoint-publishing.md](references/sharepoint-publishing.md): `SitePages` / `SiteAssets` split, shared `--design-system` CSS, `Publish-PdfHtmlSite.ps1`, fallback mode.
- [copilot-studio-html-agents.md](references/copilot-studio-html-agents.md): Copilot Studio `SharePointSearchSource` setup, HTML chrome exclusion, Teams B.C. Design System Markdown template, and `OnError.mcs.yml`.
