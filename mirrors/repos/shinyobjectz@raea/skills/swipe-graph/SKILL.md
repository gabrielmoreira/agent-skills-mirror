---
name: swipe-graph
description: "Build a swipe graph: map what a set of TikTok, Instagram Reels, YouTube Shorts or Meta ad accounts post, measure each post against its own account, label every post by format and style, and say which formats and styles work more often than luck explains, with the posts to watch; our own concepts and posts found in the wild are placed beside them by meaning. Ends in a React artifact of the map. Use when someone asks what competitors or a niche post, what works for them, for a swipe file, references for a brief, competitor ad research, or where an idea of ours sits among the competition. Runs headless on raea's content intelligence (a raea Pro or Studio sign-in)."
metadata:
  raea-tested-against: 0.1.16
  raea-verbs: ""
---

# Swipe graph

A **swipe graph** is a swipe file with arithmetic under it. Every post from a set of accounts is measured against
**its own account** (never against a bigger account), labelled on two axes (**format**: what the video does for its
viewer; **style**: how it's shot), and seen two ways that answer different questions:

- **What works** (the grid: formats down, styles across). A format, a style or a pairing is called **working** only
  when its posts beat their own account's middle post more often than luck explains, from two or more accounts that
  each back it. The same test downward says what **falls short**. Everything else is no evidence either way.
- **By meaning** (the map). Every read post on a plane by what it is in words: the two widest directions of its
  labels, hook and summary (TF-IDF, flattened by PCA; no paid embedder). Near means alike in what it is, whoever made
  it and however it did. It says nothing about results.

Posts can be **added by hand**: someone else's **found** in the wild, or **ours** (a render, a storyboard, a link to
our own ad). They're attributed to their maker (ours to the graph's own account), labelled, and placed on the map
beside the competition, and they're **never counted** in a call: they were picked, not sampled, and have no account's
usual to be measured against.

Commands are `node SKILL_FOLDER/tools/swipe.mjs ...` (Node 18 or newer, nothing to install). Below, `swipe` means
that. A graph is one plain JSON file. An old fingerprint file (fingerprints were deleted 12-13) is still read for its
graphs: `--graph NAME` picks one, and the graph is kept from then on in a file of its own beside it.

## What you need

- **A raea sign-in on a plan with content intelligence** (Pro or Studio). The posts, numbers and transcripts come
  from raea (api.raea.io), charged to the plan's monthly allowance: about $0.002 a call, and the same query within a
  day is free. A graph of 10 accounts is roughly 30 to 60 calls to pull, plus one a post for transcripts.
- Sign in once with `swipe login`. It prints a link: open it on any device, sign in to raea, press **Link**. The token
  is kept in `~/.config/raea/swipe-graph.json`. Where nobody can press a link (CI), set `RAEA_TOKEN` instead.

## Steps

1. **Choose the accounts (PERSON or the brief).** 5 to 12 accounts, all short video (TikTok, Instagram, YouTube) or
   all Meta ad pages: one graph holds posts or ads, never both, since the two are measured differently. Give each a
   role: `own`, `competitor`, `leader` (the category's biggest), `adjacent` (another category, same audience) or
   `creator`. A graph of competitors alone says what the niche does, not what travels; a mix of roles and sizes says
   more. Meta ads take the Ad Library page id (the digits after `view_all_page_id=` in the brand's Ad Library link).

2. **Pull (HEADLESS).**
   `swipe pull petfood.json --name "Pet food on TikTok" tiktok:@kibblecrest=competitor tiktok:@pawlarder=competitor tiktok:@biscuitbarrow=leader tiktok:@corgicouchdiary=creator`
   Each account's recent posts are pulled (paged until 20 are a week old) and each post a week old or more is
   measured: views against the account's usual views, and engagement per view against its usual rate. Ads are
   measured by how long they ran against the brand's other ended ads. Accounts that can't be trusted are left out
   with the reason (under 500 followers, silent for 90 days, private, not found). It prints what it did and the calls
   it took.
   *Done when it prints `posts` above zero and you've read any `left_out` reasons.*

3. **Fetch what's said (HEADLESS, optional, one call a post).** `swipe words petfood.json`. Labels read from the cover
   and caption alone are right about 85% of the time; the words help with talking videos. Skip it for ads.

4. **Label every post (you, the agent).** `swipe todo petfood.json --n 20 --covers covers/` gives the next posts with
   their caption, words and a local cover image, and the two axes with each label's meaning. Look at each cover,
   read its caption and words, and write one reading a post:
   ```json
   { "tiktok:7301": { "format": "list", "style": "talking-head", "hook": "3 foods vets won't feed their dogs", "summary": "A vet ranks three foods" } }
   ```
   Then `swipe label petfood.json readings.json`. Repeat until `unread` is 0.
   Label what the post **is**, never how well it did: the result is already measured and a reading that leans on it
   makes the test circular. A post that fits no label may take a new short label name; past 16 labels it's "other".
   For game ads the axes become Idea and Play shown on their own (chosen when most advertisers are games).

5. **Map (HEADLESS).** `swipe map petfood.json` prints the answer: `rests_on`, `try_first` (at most three, each with
   posts to watch), `works`, `falls_short`, `most_made`, `left_out`, `read_it_as`, and `health` (seeding, usable or
   proven, and what's missing). Every line carries its count ("14 of 18 beat their account's middle post").
   `swipe posts petfood.json --format list --style talking-head` lists the posts behind any line, strongest first.

6. **Add what you find, and ours (HEADLESS).** A post that isn't from the graph's accounts goes on the map by hand:
   - someone else's, seen in the wild: `swipe add petfood.json LINK --found [--maker "Brand"]`;
   - ours: `swipe add petfood.json LINK_OR_FILE_URL --ours --note "storyboard v2"`.
   With `--format F --style S --hook H --summary S` it's labelled and placed at once and prints the posts most like
   it; without, it's unread: `swipe todo` and `swipe label` read it like any post. `swipe remove petfood.json ID` takes
   one out. Ask the map with `swipe near petfood.json --text "a vet reacting to a pet food ad"` (or `--post ID`): the
   read posts nearest it, each marked pulled, found or ours.

7. **Make the artifact (HEADLESS).** `swipe artifact petfood.json --keep-covers` writes:
   - `petfood.jsx`: one React component with the graph inside. Open it as a Claude artifact, or drop it into any React
     app (`<SwipeGraph />`, or pass another graph as `graph`).
   - `petfood.html`: the same map as a page that opens in a browser, with `petfood_covers/` beside it.

8. **Hand it over (HEADLESS).** The graph file is the hand-over: another agent, or raea cloud (where graphs are kept per
   client), reads the same object. `swipe map` is what a brief quotes: the calls with their counts and posts to watch.

9. **Keep it current.** Run `swipe pull petfood.json` with no accounts to pull every account again: new posts are added,
   readings kept, posts over six months old dropped. Label the new ones and map again. Each map records its calls, so
   the graph turns **proven** once a call has held through two refreshes with new posts in them.

## What to say from it

- Quote calls with their counts, and their posts to watch. "Lists over a screen: 14 of 18 posts from 3 accounts beat
  their account's middle post."
- When `try_first` is empty, say so: nothing beat luck, and the posts are examples, not evidence. Most graphs honestly
  recommend nothing until they're usable (8 makers, 15 posts each, 240 read); that's an answer, not a failure.
- Posts added by hand are never in a call. Say "ours sits nearest the competitors' vet lists", never "ours works".
- A result compares a post with its own account, so it says what travelled for them, not that it will for someone
  else. An ad's result is how long it ran (its brand kept paying for it), not what it earned.

## Choices to leave open

- **Which accounts, and how many of each role.** The person knows the competitors; the leaders and adjacent
  categories are where new formats come from. Ask, or take them from the brief.
- **Posts or ads.** Organic posts say what an audience shares; ads say what a brand keeps paying for. Different
  questions; make two graphs if both matter.
- **How deep.** More makers and refreshes cost calls and give calls more weight. A first graph can be small, and
  `health` says what it needs.

## How to check the result

- `swipe map` prints `health.next`: the fixes in order (refresh, add makers, add the missing role, deepen thin ones).
- Spot-check readings: open five random posts with `swipe posts` and watch them. If a label is wrong more than once
  in five, relabel with clearer reasons before trusting a call.
- Open the artifact and click a green cell: its posts should look like one thing. On By meaning, click a dot: its
  nearest posts should read as the same kind of thing. If they don't, its reading is thin: add a hook and a summary.

## Gotchas

- A brand-new account's posts can't be measured until a week old, and an account needs five settled posts to have a
  usual. Fast-posting accounts are paged further back for that reason.
- Cover links from the platforms expire in days. `--keep-covers` saves them beside the page; the `.jsx` keeps the
  links (re-run `swipe artifact` to refresh them).
- `402` means the plan has no content intelligence or this month's allowance is used up; `401` means sign in again.
- One maker on two platforms counts as one account in every call, so cross-posting can't fake a pattern.
- The map by meaning is words only, so it's as good as the readings: a post read as "list, talking head" with no hook
  or summary sits on its labels alone. A found post the next pull brings in becomes measured, its reading kept.
