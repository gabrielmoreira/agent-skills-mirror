# Print production

Print is less forgiving than a screen. A mistake costs a reprint. Ask the printer for their spec first and follow it
over anything here.

## Trim, bleed and safe margin

- The trim size is the finished size (for example A5 or 5.5 x 8.5 in).
- The bleed file is bigger. Add the bleed the printer asks for on every side, often 3 mm or 0.125 in. Extend
  backgrounds and edge art into it.
- Keep all words and marks inside a safe margin, often 5 mm or 0.25 in in from the trim.
- Export with crop marks only if the printer asks for them.

## One layer per part

Keep the editable file in layers: background, art, words and logo. A translator then swaps only the words layer. A
printer can knock out one part without touching the rest.

## Print spec sheet

Send this with every print file.

```text
JOB: <name>
TRIM SIZE: <mm or in>          BLEED: <mm or in>     SAFE MARGIN: <mm or in>
COLOUR MODE: CMYK or the printer's profile (<name>)
RESOLUTION: 300 dpi at final size for photos and art
PAPER: <weight and type>       FINISH: <matte, gloss, uncoated>
QUANTITY: <number>             PROOF DATE: <date>    DELIVERY DATE: <date>
FILE: <name>.pdf (PDF/X if the printer asks)
```

## QR codes

- Point the code at a short URL you control and can redirect. Never at a long tracking link you cannot change.
- Make it at least about 2 cm wide, with a quiet margin round it.
- Print one test at final size and scan it with two phones before the full run.

## Translated layouts

- Keep the same type system and grid in every language.
- Leave room for longer text. Plan for about 30 percent growth from English.
- Check line breaks with a native reader. Never let a tool break words at random.
