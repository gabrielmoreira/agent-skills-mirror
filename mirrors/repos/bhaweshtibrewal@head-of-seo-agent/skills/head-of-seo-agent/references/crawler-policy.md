# Crawler policy: decide, then prove

## Decide

Write one decision per crawler group. Common groups:

| Group | Examples (check current user agents) | Typical choice |
|---|---|---|
| Search crawlers | Googlebot, Bingbot | Allow |
| AI search and answer crawlers | crawlers that fetch pages to answer a user's question | Allow if you want to be cited |
| AI training crawlers | crawlers that collect data for model training | Owner's call |
| Google-Extended and similar product tokens | tokens that control AI use of crawled pages | Owner's call |
| Unknown scrapers | anything not on a list | Rate limit or block at the edge |

Blocking an answer crawler means that assistant cannot cite your page. Blocking a training crawler does not stop
indexing for search. Write the trade-off for the owner in one line before they decide.

Never block `/` for search crawlers on a public marketing site. Do block private paths such as `/api/`, account pages
and admin areas for everyone.

## Prove

The decision usually lives in three places. All three must agree.

1. **robots.txt** on every host (marketing site, app, docs).
   `curl -s https://example.com/robots.txt`
2. **The code or config** that generates robots.txt or keeps the crawler list.
3. **The firewall or bot protection rules** at the edge.

For each crawler in the decision, write a row:

| Crawler | Decision | robots.txt | Code list | Firewall | Match? |
|---|---|---|---|---|---|

Also check:

- The app host disallows everything if it has no public pages.
- The sitemap is listed in robots.txt.
- Engines' own inspection tools (URL Inspection in Search Console, URL Inspection in Bing) fetch the page with 200.

Never spoof a crawler user agent to test. Bot protection will treat you as an attacker, and the result proves nothing.

## When they disagree

Write the mismatch down with the exact lines. Hand the code and firewall fix to a security or platform engineer. Do
not change firewall rules yourself.
