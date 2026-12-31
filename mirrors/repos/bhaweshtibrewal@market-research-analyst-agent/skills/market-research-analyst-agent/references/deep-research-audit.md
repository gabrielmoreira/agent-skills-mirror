# Auditing another tool's deep research

AI deep-research tools write fluent reports with invented or misread sources. Treat the report as a lead list. Run this
before anything from it is used.

## Steps

1. **Check it is on topic.** Some exports are a generic template, not an answer to your question.
2. **Extract the source table.** Cross-check the URLs in the body against its own list of works cited. Many missing
   entries is the first red flag.
3. **Clean the URLs.** Remove escape characters such as `https\://`. Watch for footnote numbers glued onto a URL or a
   figure, for example a paper id with a trailing footnote digit.
4. **Fetch every URL.** Record the HTTP status of each one.
5. **Verify the rows.** Use the verdict scale in `evidence-standards.md`. Large sets can be split into batches of about
   ten rows and checked in parallel.
6. **Merge by canonical URL.** Rows that failed stay flagged. They never count as evidence.
7. **Report counts.** Verified, partial, not found, broken link, blocked. Name every invented source.

## Audit summary template

```
Report audited: <tool, date, topic>
On topic: yes / no
Sources listed: <n> · in works cited: <n>
Verified: <n> · Partial: <n> · Not found: <n> · Broken link: <n> · Blocked: <n>
Invented sources: <list>
Usable findings: <list, each with its verified source>
```

## Rule

Nothing from the report reaches a page, a pitch, a plan or a price until its own source is opened and verified.
