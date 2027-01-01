# Performance, refresh and repurposing

## The monthly read

Search Console, Performance, Search results. Pick the last 3 months, then Export, CSV. Run `scripts/content_audit.py` on
the zip. It marks each page:

| Mark | When | Do |
|---|---|---|
| Fix | Your log says a fact is wrong | Today, whatever the traffic |
| Title | At least 100 impressions, a click rate under 60% of your own pages at a similar position. Chance alone would explain it less than 1 time in 20 | Title, description, first paragraph |
| Slipping | Lost 30% or more of its clicks against the export of the period before (`--before`) | See what the pages above now answer |
| Push | Position 8 to 20 and your top pages get a better click rate | Fuller answer, links from your most read pages |
| Merge | Same question in your log, or an address much like another | Look, then join and redirect |
| Retire | 180 days old and not one impression | Rewrite or redirect |

The lines are rules of thumb. The comparison is not: it uses your own pages, because click rates differ by site and by
kind of search. A redirect should be permanent (301): Google treats that as a sign that the new page is the one to show
([source](https://developers.google.com/search/docs/crawling-indexing/301-redirects), read 31 December 2026).

- An export holds 1,000 rows at most ([source](https://support.google.com/webmasters/answer/12919797), read 31 December
  2026). On a larger site use `--only /blog/` on a filtered export.
- No Search Console yet: mark by facts and links only and say that the numbers are missing.
- Sign-ups per page beat clicks. If you have them, put a page with sign-ups above a page with only clicks.

## The refresh procedure

1. Keep the URL. Never move a page to refresh it.
2. Re-read the top results for the search phrase. Note what they now cover that you do not.
3. Rewrite the title, description and opening answer first. They move clicks most.
4. Replace stale facts and examples. Add one new example or data point if you have one.
5. Run the edit checklist again.
6. Change the updated date only when the words changed. A date bump with no new words is not a refresh.
7. Log it: date, URL, what changed and the numbers that triggered it.
8. Send the URL for re-indexing. Check the same numbers again in 28 days.

## The repurposing pack

Each live article yields, from its own words and claims only:

- **Newsletter section:** a two-line hook, three short points and the link.
- **Three social posts:** one per main point. Each stands alone and links back.
- **One short video script:** about 45 seconds, the question, the answer and one example.

Send the pack to the social content creator. Nothing in the pack may say more than the article says.
