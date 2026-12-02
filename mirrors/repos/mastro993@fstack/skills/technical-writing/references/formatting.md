# Formatting

The format the repo or a calling skill sets decides the shape; these rules hold inside it. Readers copy code samples, and translation tools skip images, so keep every sample runnable as shown and every fact in text.

## Text

Hard rules:

- Code font for anything code: commands, file names, paths, flags, API names, and values.
- Bold for UI elements, with their exact labels.
- Link text that makes sense alone and names the target: "see the retry settings reference". Replace "click here", "this page", and bare URLs.
- Numbered lists for sequences, bulleted lists for other lists, and description lists for term and definition pairs. Items in one list share grammar, capitalization, and punctuation.
- A sentence introduces every list, table, and code block.
- Dates no reader can misread: "January 15, 2026" or `2026-01-15`.
- A serial comma before the last item: "red, green, and blue".
- "and" spelled out, and emphasis carried by wording or bold, with capitals kept for names and abbreviations.

Defaults:

- A qualifying noun after a code term: "the `example.yaml` file", "the `--force` flag".
- A table to compare three or more attributes, with every cell its own.
- Absolute dates in place of seasons and local holidays, which differ by region: "this summer" → "from July 2026".

## Code samples

Hard rules:

- Put code, commands, and terminal output in code blocks as real text that readers can copy and search.
- Name each placeholder in `UPPER_SNAKE_CASE` after the value it holds, starting with that value: `PROJECT_ID`, `REGION`.
- After the block, explain each placeholder in a list:

  ```text
  Replace the following:
  - PLACEHOLDER_NAME: the <description>
  ```

- Mark omitted code with a comment in the sample's language: `# Other routes stay as they are.`
- Wrap code lines at about 80 characters.

Defaults:

- Use varied, fictional example names, and reserved example domains such as `example.com` and `*.example`.

This sample follows every rule above:

````md
To create the bucket, run the following command:

```bash
storectl buckets create BUCKET_NAME \
  --project=PROJECT_ID \
  --region=REGION
```

Replace the following:

- `BUCKET_NAME`: the name of the new bucket
- `PROJECT_ID`: the ID of the project that owns the bucket
- `REGION`: the region that stores the data, such as `eu-west-1`
````

## Images and accessibility

Hard rules:

- Every image that carries information has alt text that states that information. A decorative image has empty alt text.
- Every fact that an image, a color, or a position shows also appears in the text.
- Refer to other content by its order and to UI elements by their labels: "the following command", "the **Deploy** button". "Above" and "below" become "preceding" and "following".

Defaults:

- Use screenshots sparingly, and SVG for diagrams. Put each new piece of information in the text, since translation leaves images as they are.
