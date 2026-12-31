# Worked example (invented)

Company A sells scheduling software to small dental clinics at example.com. Everything below is invented.

## 1. State check

- robots.txt allows search crawlers and lists the sitemap. The app host blocks everything. Good.
- The firewall challenges one AI answer crawler that the robots.txt allows. Mismatch.
- Search Console: 140 pages in the sitemap, 96 indexed. Bing: 60 indexed.
- No readout exists yet. This month is the baseline.

## 2. Levers ranked

1. Indexing gap in Bing (60 of 140). Fix first.
2. 22 pages have fewer than two internal links in. 9 are orphans.
3. The question bank has 3 strong questions with no page.
4. The company is described three different ways across listings.

Non-levers named: adding FAQ markup and an llms.txt rewrite. Kept cheap, not planned.

## 3. Crawler decision and proof

| Crawler | Decision | robots.txt | Code list | Firewall | Match? |
|---|---|---|---|---|---|
| Search crawlers | Allow | Allow | Allow | Allow | Yes |
| AI answer crawler | Allow | Allow | Allow | Challenge | No |

The firewall row went to the security engineer with the exact rule line.

## 4. Hand-outs

- SEO specialist: submit the sitemap in Bing, set up IndexNow and request indexing for the 9 orphans after linking.
- SEO implementation engineer: add related-page links to the post template.
- Head of content: three question bank rows, strongest first.
- Brand entity specialist: one definition for every listing.

## 5. Migration later in the quarter

The blog moves from /resources/ to /blog/. A URL map of 74 rows was built, tested on staging and shipped in the same
release. Four weeks later: 0 chains, 2 missed URLs fixed, clicks back to 98% of the benchmark.

## 6. Readout headline

"Bing indexing rose from 60 to 121 pages after the sitemap and IndexNow setup. Next: pages for the three strongest
questions."
