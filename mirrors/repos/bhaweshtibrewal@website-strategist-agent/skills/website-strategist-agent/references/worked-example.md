# Worked example 1: a site of five pages, planned in an hour

Invented: Gripbook is class booking for climbing gyms, made by one person. The site has a home page, a feature page and two articles. All
four sitemaps are in `examples/sitemaps/`, so you can repeat the run.

```text
$ python3 rival_pages.py classkit.xml gymdesk-pro.xml rosterly.xml --mine mine.xml --date 2026-12-31
rival  classkit.example: 13 pages, 1 translations or doubles left out
rival  gymdeskpro.example: 12 pages
rival  rosterly.example: 9 pages
you  gripbook.example: 6 pages

                            classkit.example  gymdeskpro.examp  rosterly.example               YOU
comparison                                 2                 1                 1                 -
pricing                                    1                 1                 1                 -
integrations                               -                 2                 -                 -
free tools and templates                   1                 -                 3                 -
for whom                                   3                 1                 2                 -
customers                                  1                 -                 -                 -
features                                   -                 3                 -                 1
help and docs                              -                 1                 -                 -
news and articles                          2                 -                 1                 2
safety and trust                           1                 1                 -                 -

With whom they compare themselves:
  classkit.example: gymdesk-pro, spreadsheets
  gymdeskpro.example: classkit
  rosterly.example: classkit-alternative

Where they added or changed pages in 90 days (by their own dates):
  classkit.example: for whom 3, comparison 2, free tools and templates 1
  gymdeskpro.example: integrations 2, features 1, comparison 1
  rosterly.example: free tools and templates 3, for whom 2, comparison 1

Most of them have it and your sitemap does not:
  comparison: 3 of 3, the smallest has 1 page(s)
  pricing: 3 of 3, the smallest has 1 page(s)
  for whom: 3 of 3, the smallest has 1 page(s)
  free tools and templates: 2 of 3, the smallest has 1 page(s)
  safety and trust: 2 of 3, the smallest has 1 page(s)

3 of 3 rivals read. A gap is a question, not an order: a page they have may bring them nothing.
```

**What the agent reads in it.** "No price page, all three have one: people look for it and leave. All three have pages for a kind of gym, and
only Classkit has one for climbing, three weeks old. Everybody compares himself with Classkit, so that is the name your buyers
know. Rosterly added three templates in December. I would not copy that yet."

**SITE-PLAN.md, the middle of it:**

| # | Address | For whom, coming from where | Its one job | The one next step | Why |
|---|---|---|---|---|---|
| 1 | / | owners of climbing gyms, from a search or a friend | say what it is and show a class filling up | try it with a sample gym | |
| 2 | /pricing | the same, second visit | the number, and what counts as a gym | try it with a sample gym | 3 of 3 have it |
| 3 | /climbing-gyms | gyms with courses and open hours | belay checks, waivers, kids' groups | try it with a sample gym | your three customers are all of this kind |
| 4 | /vs/classkit | who already looked at Classkit | an honest table, also where they win | try it with a sample gym | 2 of 3 rivals compare with that name |
| 5 | /security | the owner who asks about children's data | where it is, who sees it, how to delete it | write to me | you store birthdays |

**First screen, finished.** Heading: "Full climbing courses. No list on paper." Line: "Class booking for climbing gyms, with waivers and
belay checks." Button: "Open a sample gym". Beside it: "No sign-up, two minutes."

**Not now:** templates (two have them, wait for the first visitor from a search), integrations (one of three), a second kind of gym.

**Open:** "Proof: none yet. Can I name one of your three gyms? And is the price per gym or per member? I left the number empty."

# Worked example 2: an invented note-taking app, a bigger site

Everything here is invented to show the method. "Notewell" and its rivals do not exist.

## The ask

> "Notewell turns lecture recordings into study sheets. Our homepage talks about AI pipelines and nobody signs up.
> Plan a new site before the designers start."

## Inputs gathered

- One line: a note app for students that turns a lecture recording into a study sheet.
- Live: recording import, study sheet, flashcards. Coming: exam mode, group notes.
- Rival leads: Jotbox, Lecturely, Cramdeck (all invented). A large general note app was dropped: it competes for a
  different job.
- Owner's steering words: "No robots, no brain pictures. It should feel like a calm desk."

## Step 1: research synthesis (excerpt)

- Table stakes: every rival shows a real sheet in the hero and offers a free first lecture.
- Honest loss: Jotbox works offline; Notewell does not yet.
- White space: nobody shows the sheet appearing from the recording. Every rival shows only the result.
- Words to avoid in this market: "second brain", "supercharge", "AI-powered".
- Flag: one rival claims a study-score gain with no method. Do not answer with a number we have not measured.

## Step 2: complexity audit (excerpt)

| Measure | Value |
|---|---|
| Homepage words | 1,140 |
| Concepts before the first benefit | 6 ("pipeline", "transcription model", "embeddings", ...) |
| Clicks to start (student, tutor, parent) | 3, 4, not found |

After 5 seconds a visitor thinks "some AI tool". After 60 seconds they still cannot say who it is for.

## Step 3: decide

- Who it is for: students who record lectures. Tutors are "also".
- A crowded category: lead with the difference, not with an explanation of note apps.
- Prices stay on the price page. That is the owner's decision.

## Step 4: positioning and plan

- Who for: students who record lectures. Problem: hours of rewatching before an exam.
- What it does: turns a lecture into a study sheet in minutes. Proof: a real sample sheet from a public lecture.
- Hero: "Lecture notes that write themselves." Sub-line: "A note app for students that turns a recording into a study
  sheet." Button: "Try it on a sample lecture".
- Creative device: the sample lecture plays and the sheet builds beside it.

Plan excerpt (`plan.json`):

```json
{
  "site": "Notewell",
  "menu": ["Product", "How it works", "Compare", "Pricing", "Docs"],
  "rivals": ["Jotbox", "Lecturely", "Cramdeck"],
  "avoid_words": ["second brain", "supercharge"],
  "pages": [
    {"slug": "/", "type": "home", "job": "Say what it is and start a trial",
     "audience": "Students who record lectures",
     "hero": {"headline": "Lecture notes that write themselves",
              "subline": "A note app for students that turns a recording into a study sheet.",
              "button": "Try it on a sample lecture"},
     "sections": ["hero", "problem", "how it works", "three wins", "proof", "faq"],
     "first_screen_concepts": ["recording", "study sheet"],
     "creative_device": "a sample lecture that becomes a sheet",
     "next_step": "Try it on a sample lecture"},
    {"slug": "/vs/jotbox", "type": "compare", "job": "Help a buyer choose", "audience": "Students comparing",
     "title": "Notewell vs Jotbox - Which note app fits your lecture notes? | An in-depth comparison",
     "next_step": "Try it on a sample lecture",
     "cells": [
       {"row": "Offline mode", "us": "No", "them": "Yes",
        "source": "https://example.com/jotbox/features", "read": "2026-03-02"},
       {"row": "Study sheets from audio", "us": "Yes", "them": "Not stated"}
     ]}
  ]
}
```

## Step 5: the check

A first draft had the headline "The smartest AI study companion for every student on campus", the sub-line
"Supercharge your study with exam mode, coming soon." and the button "Learn more". The check said:

```text
/: avoid-word: uses 'supercharge'
/: status-word: 'coming soon' belongs on pricing or roadmap pages only
/: hero-headline: headline has 10 words; keep it under 10
/: hero-button: button 'Learn more' is vague; make the action the product
4 finding(s)
```

After the rewrite above it returned `0 finding(s)`.

## Step 6: hand-offs

- The owner read every claim about a rival before it went live.
- The spec and cards went to Website Frontend Engineer Agent (`website-frontend-engineer-agent`).
