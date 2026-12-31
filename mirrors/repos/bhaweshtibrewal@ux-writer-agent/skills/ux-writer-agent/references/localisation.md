# Localisation readiness

Write strings so they can be translated without code changes. Most of these are cheap now and expensive later.

## No string concatenation

- Never build a sentence from pieces: `"You have " + n + " files"`. Word order changes between languages.
- Use one message with placeholders: `"You have {count} files"`. Name placeholders so translators know what they are.

## Plurals

- Use ICU message format for anything with a count:
  `{count, plural, =0 {No files} one {# file} other {# files}}`.
- Some languages have more plural forms than two (few, many). The `other` branch is required; never hard-code
  "one or many".

## Room to grow

- Leave room for about 30 percent expansion on average. Short labels can grow much more (a three-letter word can
  become ten).
- Buttons and tabs that cannot grow need a short-label key and a translator note with the limit.

## Dates, numbers and currency

- Format with the locale's rules (the platform's internationalisation API), never by hand.
- No "MM/DD" in strings. Pass the date as a placeholder and let the formatter decide.
- Currency: the amount and the currency code come from data. The symbol and its position come from the locale.

## Context for translators

- Every key has a short note: where it shows, what each placeholder holds, any length limit.
- Do not reuse one key in two places just because the English matches. "Save" as a verb and "Save" as a noun on a
  sale page are two keys.

## No text in images

Text in an image cannot be translated, searched or read by a screen reader. Use live text over the image.

## Check at scale

`python3 scripts/string_lint.py en.json --compare fr.json de.json` flags keys missing from a locale, extra keys and
placeholders that differ between the base and each locale.
