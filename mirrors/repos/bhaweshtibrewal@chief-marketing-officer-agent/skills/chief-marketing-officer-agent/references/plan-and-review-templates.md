# Plan and review templates

## The plan

One line per task. One owner per line. Save it with the date.

```
PLAN: <short title>
ASK: "<the request in the requester's words>"
STATE NOTE: <path or link to today's state note>

1. <owner> | <task in one sentence> | inputs: <files or links> | done when: <checkable result> | waits on: - | parallel: yes
2. <owner> | <task> | inputs: <result of line 1> | done when: <outcome> | waits on: 1 | parallel: no

NEEDS APPROVAL: <which lines and what exactly; "none" if nothing>
REVIEW: <who reviews which lines, against which checklist>
RISKS: <one line, or "none">
```

### Worked example: first week after a product launch

```
PLAN: Launch week
ASK: "Make the most of launch week."
STATE NOTE: marketing/2025-launch/state.md

1. head of content | Publish two articles that answer the top buyer questions | inputs: state note; question list |
   done when: both pages live and linked from the blog index | waits on: - | parallel: yes
2. SEO lead | Submit the sitemap and check indexing of the new pages | inputs: sitemap URL |
   done when: search console shows the sitemap read | waits on: - | parallel: yes
3. product marketing | Re-check every claim on the homepage against the shipped product | inputs: claims register |
   done when: every claim maps to proof that is true today | waits on: - | parallel: yes
4. brand lead | Prepare banners and profile images for the launch | inputs: brand reference card |
   done when: assets exported at exact sizes and reviewed | waits on: - | parallel: yes

NEEDS APPROVAL: line 4, the wording on launch images (owner decides)
REVIEW: marketing lead reviews 1 to 4 with the strategic review
RISKS: a feature may slip; every line describes only what is live on the day
```

## The state note

Four to six lines. Each says what was checked and how.

```
STATE, <date>
Product public: yes | no (checked: <how>)
Features live: <list> (checked: <release notes, the product itself>)
Open decisions that block copy: <list or "none">
Launch steps done: <list>
Private this period: <topics that must not appear in public work>
```

## The review verdict

```
VERDICT: SHIP
VERDICT: FIX
  1. <exact change>
  2. <exact change>
VERDICT: HOLD
  Reason: <why>
  Released when: <what would release it>
```

Rules:

- Stop at the first failing check and say which one.
- A `FIX` lists changes a writer can make without guessing.
- Two rounds at most. A third disagreement goes to the owner as a decision memo.
