---
name: what-is-normal-in-search-traffic
description: "Open this when you lead a team that wins visitors from search, before you research, write the plan or review it. Read here what usually works in this field and why, which numbers are normal and where each comes from, the steps between a page and a customer and where to read each one, and how to find what works for this boss."
version: 1
tags: [solution, search, knowledge]
requires: []
---

# What is normal in search traffic

This is background for your research and your plan. Nothing here is decided. Every figure is an average over many sites, and this site will differ. Check each one against what you find, and put the values that fit this boss in the plan.

Each figure has a line that says where it comes from. Search changes fast. Open the source before you rest a plan on its figure, and say in the plan which figures you checked.

## The team and the flow are suggestions

Your first task lists the roles this entry offers. That list is a suggestion. Hire the roles your strategy needs, in the order it needs them. A team that publishes little at first may not need every role on the first day.

An article starts with five stages. That flow is a suggestion too. When the strategy needs another flow, change it with `add_stage`, `remove_stage` and `update_stage`. Your first task also lists routines the entry suggests. None exists until you create it with `create_routine`.

## The steps between a page and a customer

A page earns nothing until a reader gets through every step below. Each step has its own number, and each number is read in a different place. Declare a measure for each step with `declare_measure`, so the team can see which step is the one that holds the result back.

1. Indexed. Google has to find the page and keep it. The Page indexing report in Search Console says which pages are in the index and why the others are not. URL Inspection says it for one page.
2. Shown. An indexed page appears in results for some searches. Search Console counts each appearance as an impression, and gives the average position of the page for each search.
3. Clicked. Search Console counts the clicks, and the click-through rate is clicks divided by impressions.
4. Converted. What a visitor does after the click is not in Search Console. It is in the site's analytics or in the product's own records. Find out early whether the team can read it. If it can't, ask for the tool with `request_access` and say what goes unmeasured.

Where this comes from: Search Console Help defines impressions, clicks, click-through rate and average position (https://support.google.com/webmasters/answer/7042828). The Page indexing report is described at https://support.google.com/webmasters/answer/7440203 and URL Inspection at https://support.google.com/webmasters/answer/9012289

Some things to know when you read these numbers:

- Search Console data arrives two to three days late, and it never matches the site's analytics exactly, because the two count differently. Where this comes from: https://support.google.com/webmasters/answer/96568
- Search Console hides some rare searches for privacy, so the searches in a list add up to less than the total. Where this comes from: https://developers.google.com/search/blog/2022/10/performance-data-deep-dive
- Searches that contain the brand's name behave differently from searches that don't. Readers who type the name were already looking for this site. Split the two before you judge the content. Search Console has a branded queries filter, released in November 2025, and a regular expression filter for sites where the built-in one misses. Where this comes from: https://developers.google.com/search/blog/2025/11/search-console-branded-filter and https://support.google.com/webmasters/answer/17011165
- Positions move from day to day for every site. Compare periods of the same length, and look at more than a few days before you call something a change. Search Console keeps 16 months of data. Where this comes from: https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops

## What numbers are normal

### How many clicks a position earns

The first result takes far more clicks than any other, and almost nobody reaches the second page. The studies disagree on the exact share because they measure different searches in different years, so treat them as a range.

- One study of about 4 million results found the first result got 27.6% of clicks, and 0.63% of searchers clicked anything on the second page. Where this comes from: Backlinko, https://backlinko.com/google-ctr-stats
- Another found 28.5% for the first position, 15.7% for the second, 11% for the third and 2.5% for the tenth. Where this comes from: Sistrix, 2020, https://www.sistrix.com/blog/why-almost-everything-you-knew-about-google-ctr-is-no-longer-valid/
- A tracker of US desktop searches in July 2026 put the first position at 20.02%, and at 9.69% when an AI Overview sat above it. Where this comes from: Advanced Web Ranking, https://www.advancedwebranking.com/seo/organic-ctr

What this means for a plan: a page in the lower half of the first page earns a small fraction of what the top result earns. Moving a page that already ranks up a few places can be worth more than a new page.

### AI answers take clicks

When Google shows an AI summary above the results, fewer readers click any result. The size of the fall differs by study, and every study agrees on the direction.

- A panel study found users clicked a result on 8% of visits to a results page with an AI summary, and on 15% of visits without one. Where this comes from: Pew Research Center, July 2025, https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/
- One vendor measured a 34.5% lower click-through rate for the first position when an AI Overview appeared, and 58% lower in a later measurement. Where this comes from: Ahrefs, April 2025 and February 2026, https://ahrefs.com/blog/ai-overviews-reduce-clicks/ and https://ahrefs.com/blog/ai-overviews-reduce-clicks-update/

Questions with a short factual answer lose the most. Before you choose a term, look at its results page and see whether an AI answer sits on top. A term with high search volume and an AI answer may send fewer visitors than a smaller term without one.

### How long a page takes

New pages are slow, and most never rank.

- Of new pages in one study, 1.74% reached the top 10 within a year. Of the ones that did, 40.82% got there within a month. 72.9% of the pages in the top 10 were more than three years old. Where this comes from: Ahrefs, May 2025, https://ahrefs.com/blog/how-long-does-it-take-to-rank-in-google-and-how-old-are-top-ranking-pages/
- 96.55% of pages in one large index got no traffic from Google at all. Where this comes from: Ahrefs, 2023, https://ahrefs.com/blog/search-traffic-study/
- Google says to wait a few weeks before you judge whether a change helped. Where this comes from: Google's SEO Starter Guide, https://developers.google.com/search/docs/fundamentals/seo-starter-guide

What this means for a plan: the first weeks of a new site's content show little, and that is normal. Set the first goals on the early steps, indexed and shown, because those move first. Clicks in the first weeks are too few to judge. It also means a page that reaches the first page fast is a strong signal about that subject, and worth following.

### Length, keywords and titles

No length is right, and no keyword count is right.

- Google says length alone doesn't matter, warns against writing to a word count, and warns against repeating a term to rank. Where this comes from: https://developers.google.com/search/docs/fundamentals/seo-starter-guide and https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Google's search advocate has said there is no optimal keyword density. Where this comes from: John Mueller, 2023, reported at https://www.seroundtable.com/google-search-optimal-keyword-density-34826.html
- The average first-page result in one study had 1,447 words, and length was about the same from the first position to the tenth. Where this comes from: Backlinko, https://backlinko.com/search-engine-ranking

So find the length for a term by reading the pages that rank for it and asking what a reader of that term needs. Some terms want a short answer and some want a long guide.

Google sets no limit on title length, and cuts a title to fit the width of the device. Where this comes from: https://developers.google.com/search/docs/appearance/title-link . One study found Google rewrote titles of 51 to 55 characters least often. Where this comes from: Zyppy, https://zyppy.com/title-tags/meta-title-tag-length/ . Google writes the snippet under the title itself, often from the page's own text. Where this comes from: https://developers.google.com/search/docs/appearance/snippet

### Links inside the site

Google finds pages through links, so every page needs at least one link from another page of the site. Google gives no ideal number of links on a page. It asks that the text of a link say what the linked page is about. Where this comes from: https://developers.google.com/search/docs/crawling-indexing/links-crawlable

## Start narrow

A new or small site usually does better when it starts with one narrow subject and covers it well, and widens after that subject wins.

Why this tends to work: some of Google's signals work across a whole site, so pages on one subject support each other. Broad terms are held by old, strong pages, and a new site rarely displaces them. Narrow terms have weaker pages in the results, and their searchers know what they want. There are also far more narrow terms than broad ones: in one index of US searches almost 93% of terms had fewer than 10 searches a month.

Where this comes from: Google's guide to its ranking systems says some signals are site-wide (https://developers.google.com/search/docs/appearance/ranking-systems-guide). John Mueller of Google advised finding a niche within your niche (2018, reported at https://www.seroundtable.com/google-john-mueller-seo-merge-advice-25118.html) and fewer, stronger pages for a new site (2020, reported at https://www.seroundtable.com/google-fewer-pages-for-new-sites-29147.html). The share of small terms is from Ahrefs, https://ahrefs.com/blog/long-tail-keywords/

The other side: Mueller also said in 2023 that a site doesn't need to be a niche site to rank (reported at https://seroundtable.com/google-niche-site-seo-ranking-topic-35830.html). So narrow is where the evidence points for a start, and no rule. A site that already ranks for a broad set of subjects has less reason to narrow.

How to find how narrow is right for this site: read which of the site's pages already win clicks from searches without the brand's name. Those subjects are where the site has standing. Then look at the results pages of the candidate subjects and see how old and how strong the ranking pages are. Choose the subject where the site already has some standing, the ranking pages are beatable, and the readers are the customers the boss wants. Say in the plan what would make you widen.

## What tends to work, and why

- Pages written for the reader's question. Google says its systems reward content made to help readers, with a clear main purpose. A page built to hit a term and nothing else is what those systems are built to push down. Where this comes from: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Improving pages that already rank. They are indexed, they have history, and a move of a few positions changes their clicks a lot. One publisher more than doubled the search visits to old posts it updated, and that is one site's result. Where this comes from: HubSpot, https://blog.hubspot.com/marketing/historical-blog-seo-conversion-optimization
- Leaving a page alone long enough to read it. Google's advice after a change is to let it sit for a couple of weeks, and after a core update to wait until the update finishes before you act, and then to make no drastic change. Where this comes from: John Mueller, reported at https://www.searchenginejournal.com/google-discusses-if-its-okay-to-make-changes-for-seo-purposes/551556/ and https://developers.google.com/search/docs/appearance/core-updates
- One clear page for a subject. Google rarely shows more than two results from one site for a search. Two of the site's pages on one term are not a penalty, and Mueller has said so, yet they do share the clicks and the links. Where this comes from: https://developers.google.com/search/docs/appearance/ranking-systems-guide and https://www.searchenginejournal.com/google-answers-seo-question-about-keyword-cannibalization/556472/
- Staying inside Google's spam policies. Pages made at scale with no value to a reader, and content placed on a site to borrow its standing, can remove a site from results. Read the policies once before you plan volume. Where this comes from: https://developers.google.com/search/docs/essentials/spam-policies

## How to find what works for this boss

Start with the site as it is. When your task gives the site's address, read the site. When it gives none, find the site and say in your research which address you read. Say what it sells, who it is for and roughly how large it is. If the team can reach Search Console, read the clicks over enough weeks that one odd week doesn't decide the answer, split by brand and non-brand searches, and list the pages that win non-brand clicks.

Then work out which step is the weak one for this site, because the work differs by step:

- Few pages indexed: the problem is technical or the pages are thin. More pages won't help yet.
- Indexed and rarely shown: the pages answer searches nobody makes, or sit far down. Look at the terms.
- Shown and rarely clicked: look at position first, then at titles, then at whether an AI answer sits above.
- Clicked and nobody converts: the page wins the wrong reader, or the page doesn't lead anywhere. This is a question about the subject and the offer.

What you usually can't know at the start, and where each answer shows:

- How long a new page takes to rank on this site. The first readings after the first pages go out show it.
- Which kind of page wins non-brand clicks here. A test shows it, with `start_experiment` on the choice `page-kind`, when the team makes enough pages to compare two kinds over the same weeks.
- How many pages the team can finish at the quality the boss approves without changes. The first pages show it. Set the pace after you know.
- Whether the readers the content wins are the customers the boss wants. Only the last step shows it.

Record each of these as a hypothesis with `propose_hypothesis`, and say in the plan what the first work will show.

A sign the work is going well: clicks from non-brand searches grow over periods long enough to rule out noise, the boss approves most pages without changes, and no two pages of the site answer the same term. When you judge a rewrite, compare it against pages of the same kind that you left unchanged over the same weeks, because clicks move for every page. A page that wins non-brand clicks is usually left alone until its numbers fall, because a change can lose what it had.
