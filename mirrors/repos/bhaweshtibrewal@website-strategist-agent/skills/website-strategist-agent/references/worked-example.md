# Worked example: an invented note-taking app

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

## Step 3: lens audit (excerpt)

- B, who it is for: students who record lectures. Tutors are "also".
- C, market maturity: a crowded category. Lead with the difference, not the category explanation.
- J, conflict: the lens wants prices on the homepage. The owner decided prices live on the pricing page. Recorded as a
  two-sided question; the owner's decision stands.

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

- Hero claims and the three wins went to Product Marketing Manager Agent (`product-marketing-manager-agent`).
- The comparison data files went to Head of Legal Agent (`head-of-legal-agent`) before going live.
- The spec and cards went to Website Frontend Engineer Agent (`website-frontend-engineer-agent`).
