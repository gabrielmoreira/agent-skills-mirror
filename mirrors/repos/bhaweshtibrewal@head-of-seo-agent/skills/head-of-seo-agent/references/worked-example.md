# Worked example 1: ChatGPT never names us

Invented site. The files are in `scripts/sample-site/`, so you can run it.

Potplan is a watering calendar for plant shops, made by one person. He says: "Perplexity links to us. ChatGPT never does. Do I need an
llms.txt?" He pastes his robots.txt, the source of the home page and one day of his server log.

```text
$ python3 scripts/ai_doors.py --robots scripts/sample-site/robots.txt --page scripts/sample-site/home.html \
    --log scripts/sample-site/access.log
ASSISTANT                     DOOR      WHY
ChatGPT search                REFUSED   OAI-SearchBot: the server turned away 5 of 6 requests (403 x5)
Gemini app                    SHUT      Google-Extended: robots.txt line 5: Disallow: / (group 'google-extended')
Copilot and Bing              SHUT      noarchive in a meta tag for 'robots'
10 assistants checked for /: 3 not open. Not looked at: --headers.
```

Shortened: seven doors are open. It also says that `anthropic-ai` is not a name Anthropic publishes and that PerplexityBot has its
own group, so `/admin/` and `/api/` are open to it.

The answer he gets:

1. **ChatGPT.** robots.txt invites its bot. The firewall answered 5 of 6 requests with 403. Allow verified search bots in the CDN's
   bot settings. This is the whole reason we can see. An llms.txt would change nothing.
2. **Copilot.** The theme writes `noarchive` on every page. Take the word out.
3. **Gemini.** Line 5 came with a "block AI training" setting. It also shuts Gemini's answers. Take `Google-Extended` out of the
   list and keep GPTBot and CCBot shut if that was a choice.
4. **PerplexityBot.** Delete its group. `*` already lets it in and keeps the private paths shut.
5. Not looked at: the Search Console switch. He checks it under Settings.

Then the log again after a week. An open door is not a ranking: next comes one page for each of the five questions his buyers type.

# Worked example 2: a quarter at a larger company (invented)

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
