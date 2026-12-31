# Research and sources

## Where to look, in order

1. **Primary sources.** The law or standard itself, the original study, the official documentation, the company's own
   announcement.
2. **Reputable secondary sources.** Established publications that cite their own sources.
3. **Practitioner sources.** Engineering blogs, conference talks, public post-mortems. Useful for examples. Check them
   against primary sources.

Avoid citing content farms, unsourced listicles and AI-generated summaries.

## Save every source

- Keep a `sources/` folder next to the draft, or a sources list with archived links.
- For each source, save: the URL, the title, the date you read it and a copy of the text you rely on.
- For a PDF, extract the text so quotations can be checked by search.
- For product facts, save the screen, doc page or release note that proves them.

Pages change. A saved copy lets the editor check a quotation months later.

## Cite

- Every claim about another company, product, law or study carries a source.
- Close the piece with a Sources section: title, publisher, date and link.
- Link to the most specific page, not a home page.
- Quote sparingly. Paraphrase with a citation when the exact words do not matter.

## Quotation check

1. Copy the quotation from the draft.
2. Search for it in the saved source text.
3. It must match character for character, including punctuation inside the quote.
4. If it does not match, fix it from the source or remove the quote marks and paraphrase.

The shipped script does this: `python3 scripts/quote_check.py draft.md --sources sources/`. It lists every quoted span
of three or more words and every block quote, and marks any that do not appear in a saved source. Add `--normalise`
when curly and straight quotes should count as the same. It exits 1 when any quotation is missing.

## Laws and standards

- Describe what a law or standard asks, in plain words, with a link to the text.
- Never say a product makes anyone compliant.
- Add a line that what applies to a company is for that company and its advisers to decide.

## Writing in batches from a shared digest

- Treat the digest as a pointer to sources, not as a source. Open the primary source for every date, count,
  quote and claim about what a product can do.
- Mark each specific you could not trace (for example with `[UNTRACED]`) and list them at the end of the draft for
  the verifier.
- Never repair a flagged claim by pasting the digest's wording back in. If the source does not support it, cut it.
- Expect your own first draft to invent details that sound right (dates, reasons, scenes). Check them like anyone
  else's.
