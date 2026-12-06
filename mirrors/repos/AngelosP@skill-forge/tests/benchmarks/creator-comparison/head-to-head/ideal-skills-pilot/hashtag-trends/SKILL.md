---
name: hashtag-trends
description: Finds the trending hashtags in a batch of posts (input.json with posts of {id, text}) and writes trending-tags.csv with each tag and how many posts use it. Use when asked which hashtags are trending, popular or most used across a set of social media posts.
---

# Hashtag trends

Find the trending tags in `input.json`. Write exactly one file beside it, `trending-tags.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Hashtags:** split each post's text on spaces; a word starting with `#` is a hashtag. The tag is the word without the `#`.
2. **Letter case doesn't matter:** `#Harbour`, `#harbour` and `#HARBOUR` are the same tag. Always write it in lower case, without `#`.
3. **Count posts, not mentions:** a tag counts **once per post**, however many times that post repeats it, in any spelling.
4. **Trending = used in at least 2 posts.** Tags used in only 1 post are left out.
5. **Order:** most posts first; tags with the same count in alphabetical order. Do not use the order you first met them.

## Output

`trending-tags.csv` has the header `tag,posts` and one row per trending tag.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each post, write its set of tags in lower case, with duplicates removed.
2. For each tag, count how many posts' sets contain it.
3. Drop tags with a count of 1, then sort and write the file.
