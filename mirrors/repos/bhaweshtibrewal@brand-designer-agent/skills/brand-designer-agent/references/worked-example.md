# Worked example: launch covers at Company A

Invented company, invented numbers. It shows one brief from intake to hand-back.

## Brief

```text
ASSET: link preview plus LinkedIn post, series of 3
PLATFORM: Open Graph and LinkedIn portrait
SIZE: from the table
WORDS: "Invoices in one click" / "Paid 3x faster" / "Start free"
THEME: light
REVIEWER: brand lead
```

## Intake

The table gives `og` 1200 x 630 and `linkedin-post-portrait` 1080 x 1350. Brand reference: background #FAFAF7,
ink #1B1B1F, accent #2F5BEA.

## Checks

```text
$ python3 scripts/asset_check.py contrast "#1B1B1F" "#FAFAF7"
contrast 16.42:1, need 4.5:1 -> PASS
$ python3 scripts/asset_check.py contrast "#2F5BEA" "#FAFAF7"
contrast 5.28:1, need 4.5:1 -> PASS
$ python3 scripts/asset_check.py check og-launch-1.png --platform og --max-kb 500
og-launch-1.png: 1200x630; og wants 1200x630 -> PASS; 212 KB, limit 500 KB -> PASS
$ python3 scripts/asset_check.py check li-launch-2.png --platform linkedin-post-portrait
li-launch-2.png: 1080x1080; linkedin-post-portrait wants 1080x1350 -> FAIL
```

The second file was exported square by mistake. It was re-rendered at 1080 x 1350 and passed.

The contact sheet showed covers 1 and 3 with the same left-aligned layout. Cover 3 was moved to a centred layout.

## Hand-back

```text
ASSET: launch series        FILES: og-launch-1..3.png, li-launch-1..3.png        SIZES: all checked by script
CHECKS: size PASS, file size PASS, contrast PASS, checklist PASS
ALT: "A laptop showing an invoice with a single Send button."
THEME: light
MODEL: none
OPEN: the brief did not say if "3x" needs a source line. Asked the brand lead.
NEXT: design QA reviewer, then brand lead sign-off
```
