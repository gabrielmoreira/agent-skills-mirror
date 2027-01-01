# Worked example 1: three colours and one sentence

Invented app. The input is `assets/sample-brand.json`, so you can run it.

Tidecount shows tide times. Its maker works alone and says: "I need a link preview and something for LinkedIn. No logo yet." The
colours come from his CSS: #F7F4EC, #14213D and #E4572E.

```text
$ python3 scripts/make_assets.py assets/sample-brand.json --out kit/ --render --only og,linkedin-banner
ok    og                      light   1200 x 630   headline 26 px on a phone, contrast 14.5:1
ok    og                      dark    1200 x 630   headline 26 px on a phone, contrast 14.5:1
ok    og                      accent  1200 x 630   headline 26 px on a phone, contrast 5.7:1
ok    og                      figure  1200 x 630   headline 22 px on a phone, contrast 14.5:1
ok    linkedin-banner         light   1584 x 396   headline 15 px on a phone, contrast 14.5:1
ok    linkedin-banner         dark    1584 x 396   headline 15 px on a phone, contrast 14.5:1
ok    linkedin-banner         accent  1584 x 396   headline 15 px on a phone, contrast 5.7:1
7 images, 0 failed. Look at kit/index.html before you use one.
```

Before that he had tried a longer sentence: "Our comprehensive platform for coordinating every single tide, berth and crew across all of the
harbours in your region". The banner answered: `FAIL ... the headline is 8 px on a phone, it needs 15. Use fewer words`.

He gets the dark link preview and the light banner, two files with their sizes and this alt text: "The words Know the tide before you
leave beside a pattern of circles and quarter circles in orange, navy and cream." Open: the "4 min" version needs a source for the
number, so it stays out until he has one.

# Worked example 2: launch covers at Company A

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
