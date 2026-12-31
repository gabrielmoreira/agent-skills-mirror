# Site migration checklist

Use for a domain move, a change of URL structure, a platform switch or a merge of two sites.

## Before

1. **Crawl the old site.** List every indexable URL. Add URLs from the sitemap, Search Console and analytics top pages.
2. **Build the URL map.** One row per old URL: old URL, new URL, status (301, kept, retired) and owner.
3. **Map one to one.** Each old page goes to its closest new page. Only a truly retired page goes to a parent page.
4. **Keep what ranks.** Keep titles, main text and structured data of top pages unless the change is the point.
5. **Prepare canonicals.** New pages carry self-referencing canonicals on the new URLs.
6. **Prepare the new sitemap** with new URLs only.
7. **Benchmark.** Save indexed pages, clicks, impressions and top queries for the last 28 days.
8. **Test on staging.** Run every row of the URL map and check each returns one 301 hop to a 200 page.

## On the day

1. Ship the redirects with the new site, in the same release.
2. Swap the sitemap. Submit it in Search Console and Bing Webmaster Tools.
3. For a domain move, verify the new domain and use the change of address tool in Search Console and the site move
   tool in Bing.
4. Update internal links to point to new URLs directly, not through redirects.
5. Update the robots.txt on the new host. Make sure staging blocks are gone.

## After (watch for four weeks)

- Check 404s and redirect chains in the consoles every day for the first week, then weekly.
- Compare clicks and impressions with the benchmark each week. A dip in the first two weeks is common.
- Keep the redirects for at least a year. Keep the old domain registered.
- Update listings and profiles that link to old URLs.
- Write a short note at four weeks: what moved, what is still broken and what is next.
