# Page plan format and the simple-but-deep standard

For more than ten pages, several builders or many comparisons. Below that `small-site.md` is enough.

## Positioning first

Before any page, write and agree six lines. The hero words come from them.

| Line | Example shape |
|---|---|
| Who it is for | Named in the third person: "for small clinics that book by phone" |
| Category | The shelf a buyer would put it on |
| Problem | What goes wrong today, in the buyer's words |
| What it does | One plain sentence |
| Proof | A real number with a date, a real screen or real open code |
| Why it is different | The sharpest true stand the brand can take |

## Plan file (`plan.json`)

`scripts/site_plan_check.py` reads this shape:

```json
{
  "site": "Product name",
  "menu": ["Product", "How it works", "Compare", "Pricing", "Docs"],
  "rivals": ["Rival A", "Rival B"],
  "avoid_words": ["words this market overuses"],
  "pages": [
    {
      "slug": "/",
      "type": "home",
      "job": "What this page must achieve",
      "audience": "Who lands here",
      "hero": {"headline": "Under ten words", "subline": "One line naming the product type", "button": "The action"},
      "sections": ["hero", "problem", "how it works", "three wins", "proof", "faq"],
      "first_screen_concepts": ["concept one", "concept two"],
      "creative_device": "The one memorable idea on the page",
      "next_step": "Exactly one next step",
      "words": "Optional draft copy to scan"
    }
  ]
}
```

Page `type` is one of: `home`, `feature`, `audience`, `compare`, `pricing`, `roadmap`, `docs`, `trust`, `faq`, `page`.
Comparison pages add `title` and `cells` (see `comparison-pages.md`).

## Site map defaults

- Home, feature pages (or one product page), how it works, trust or security, compare hub plus one page per rival,
  pricing, audience pages where buyers differ, docs, FAQ, legal.
- Between 2 and 7 menu items, plus a single main button.
- Depth works like a ladder, each rung a click: home, then the product, then the mechanics, then the docs.
- When one site carries several products, each gets an identical card: equal size, matching parts, matching order.
- Build every page as the finished product. A small status file marks each capability Live or Rolling out and pages
  read a tag from that file. Shipping flips one value. Plans charge only for what is live.

## The simple-but-deep standard

Score every page 1 to 5 on each line. A page goes to build only at 4 or more on all seven.

1. **Five-second test.** Someone new can name the product type and its audience at a glance. Nine words or fewer in
   the headline, a single plain sub-line and a single button.
2. **The button runs the product.** Clicking it gives the visitor a real result: a command to paste, a sample to
   try or a live demo. Not "Learn more".
3. **Real output up top.** A genuine screen or result, labelled "sample" if it is one. No abstract art.
4. **Depth within a click.** Docs, security notes, proof and pricing sit behind links with plain names.
5. **At most three concepts** before the reader learns what the product does for them.
6. **A way in for AI agents.** llms.txt plus a Markdown version of each page. List only the doors that already work.
7. **A single memorable device.** The rest of the page stays calm.

Simple is only half. A short plain page that lacks a memorable device, never shows the product working and takes
no stand in its words looks like a template. Check each of the three before anyone sees it.

## Words

- Name who it serves in the third person. Do not guess the reader's situation.
- Outcome first, mechanism later or never. Describe the result a customer gets. Keep the inner workings private.
- Short but complete sentences.
- Open on what the reader gains and why to try it today. Push education lower down the page.
- Status words ("beta", "coming soon", "early access") only on pricing and roadmap pages. Deleting one must not leave a
  sentence that now claims too much: rewrite it so it matches what works now.
- No invented numbers, customers, logos, testimonials or certifications.

## Build spec card (per builder)

```text
Page: <slug>       Job: <job>       Audience: <who>
Owner's words: <quoted>
True facts: <list with sources>
Never: <list, including the rejected looks>
Negative references: <rejected screenshots> (a section that looks like these fails)
The bar: <the approved page>
Sections: <ordered list with what each must show>
Next step: <one>
Read only: <named files>     Write only: <folder>
Done when: the page builds, the standard scores 4+ on all seven, the plan check returns 0
```
