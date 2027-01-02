# Worked examples (invented)

## A. "It is done", says the coding agent

Pebble is an invented booking app for piano teachers. The founder approved `approved.html`. The coding agent built
`built.html` and reported that it matches. Both are in `scripts/sample/`.

```text
$ node scripts/parity.mjs scripts/sample/approved.html scripts/sample/built.html
390 px, light: the built page scrolls sideways by 170 px
390 px, light | One price | 39.0% differ
    words missing in the build: "Cancel by reply to any email"
    height: 511 px approved, 317 px built (-38%)
1440 px, light | Lessons booked while you teach | 36.8% differ
    words missing in the build: "Try it with one pupil"
    words only in the build: "Get started"
    drawings: 1 approved, 0 built
    height: 322 px approved, 208 px built (-35%)
390 px, light | Lessons booked while you teach | 34.0% differ
    ...
1440 px, light | One price | 1.8% differ
    words missing in the build: "Cancel by reply to any email"

8 sections compared, 5 to look at, limit 2%
```

Shortened, from a run on a Mac. Percentages move a little with the fonts of a machine, the words do not.

Look at the last line. At 1440 px the price section differs by only 1.8%, and what is missing is the promise that a customer
can cancel by email. A picture comparison alone would have let it pass.

| # | Finding | Card for the coding agent |
|---|---|---|
| 1 | The price cards do not fit a phone | `built.html`, `.plans`: columns as in the approved file. Done when nothing scrolls sideways at 390 px and the cards stand under each other |
| 2 | "Cancel by reply to any email" is gone | Put the sentence back in the card "Alone", word for word |
| 3 | The piano drawing is gone | Copy the `svg` from the approved file under the button. Done when it shows at 1440 and 390 px |
| 4 | "Get started" replaced "Try it with one pupil" | Put the approved words back. New words need the founder's yes |

After the four cards the same command said "8 sections compared, 0 to look at" and ended with exit 0.

## B. A larger piece of work, with other people

A 30-person software company adds a billing page to its app and a pricing section to its marketing site. Every name
and number below is invented.

### 1. Intake

Goal: "Customers can see their plan and download invoices." Design source: the approved billing mock. Touches: app
screens, one new table primitive, the marketing pricing section. Open question for the owner: show yearly prices or
not (not guessed).

### 2. Cards

| Card | Owner | Write list | Done when |
|---|---|---|---|
| FE-11 | UI Engineer Agent | table primitive and its tokens | primitive passes keyboard and contrast checks |
| FE-12 | App Frontend Engineer Agent | billing route files | plan and invoices render from the real API at both widths |
| FE-13 | Website Frontend Engineer Agent | pricing section | matches the mock, waits on the owner's yearly price answer |

FE-11 lands first. All three cards pass `card_lint.py` with 0 findings.

### 3. Review of FE-12

The filled verdict in `review-checklist.md` is this review: two findings, bundle grew past the 200 KB budget because of
a date library. Verdict: approve with fixes.

### 4. Parity review of FE-13

Side-by-side page at both widths. The Design QA Reviewer Agent flags one stock gradient behind the price cards that is
not in the mock. Finding added. The builder fixes it and the page matches.

### 5. Hand back

Three cards planned, two reviewed, one waits on the owner's yearly price answer.
