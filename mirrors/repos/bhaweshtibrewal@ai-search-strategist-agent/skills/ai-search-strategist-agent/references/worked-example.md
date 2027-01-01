# Worked example: seven answers, five moves

Everything is invented: Company A sells booking software to dental practices with one chair. The answers are in `examples/answers/`
of the repo, so you can run it again.

## 1. The count

```text
$ python3 ../skills/ai-search-strategist-agent/scripts/answer_sources.py answers --brand "Company A" --domain company-a.example --rival rival-desk.example
7 answer(s) to 5 question(s) from 2 engine(s)
  best booking tool for a small dental practice: named in 1 of 2, linked in 0, 4 page(s) used
  how do I stop patients from missing appointments: named in 0 of 2, linked in 0, 3 page(s) used
  is Company A any good: named in 1 of 1, linked in 0, 1 page(s) used
  Rival Desk or Tool C for one chair: named in 0 of 1, linked in 0, 1 page(s) used
  what does a dental booking tool cost: named in 0 of 1, linked in 0, 0 page(s) used
PAGES THE ANSWERS REST ON
  3 question(s), 2 engine(s)  article       practice-weekly.example/best-booking-tools
  2 question(s), 1 engine(s)  forum         reddit.com/r/Dentistry/comments/abc123/booking
  1 question(s), 2 engine(s)  rival         rival-desk.example/blog/no-shows
  1 question(s), 1 engine(s)  reviews       g2.com/categories/dental-scheduling
  1 question(s), 1 engine(s)  article       practice-weekly.example/deposits
  1 question(s), 1 engine(s)  article       practice-weekly.example/new-tools-2026
YOUR NEXT FIVE
  1. practice-weekly.example/best-booking-tools
     Open it. Are you missing or wrongly described? Send the author the short note with one fact they can check
  2. reddit.com/r/Dentistry/comments/abc123/booking
     Read the thread. Answer the question in full, say that you make the product, once. No links dropped elsewhere
  3. rival-desk.example/blog/no-shows
     A rival's own page answers this. Write yours for the same question, with a number only you have
  4. g2.com/categories/dental-scheduling
     Claim the free profile. Ask every customer of the last 90 days for a review, not only the happy ones
  5. practice-weekly.example/deposits
     Open it. Are you missing or wrongly described? Send the author the short note with one fact they can check
Named without a link, so not counted: g2.com
NO LINK in 1 answer(s): 07-chatgpt.txt. Written from memory, or saved without its sources
```

## 2. What the founder did with it

| Order | Move | Why here |
|---|---|---|
| 1 | The comparison says that Company A has no text message reminders. It has had them since May. The short note goes to the author, with the help page as proof | A wrong fact, on the page behind three of the five questions |
| 2 | An answer in the thread: what a reminder two days before did in the own practice data, "I make one of these tools" | Two questions rest on it |
| 3 | An own page: "How do I stop patients from missing appointments?" | Both engines take the rival's page |
| 4 | The free profile on the review site and a mail to all customers of the last 90 days | One question, and it helps the "is it any good" question later |
| later | "What does it cost": the answer had no source at all. A page with the full price list can become one | Nobody holds that place |

The comparison was one page of six. Without the count the founder would have started with ten blog posts.

## 3. The brief for the one own page

```
Page: /guides/missed-appointments           Page type: guide
Title: How to stop patients from missing appointments | Company A
H1: How to stop patients from missing appointments
First question (H2): How do I stop patients from missing appointments?
Answer: Send a reminder two days before and ask for a yes. Free the slot when no answer comes by noon the day before. In
  our data that cut missed visits from 11 to 6 of 100.
Facts with sources:
  - 11 to 6 of 100 | first-party: 40 practices, March to May, method on the page
  - deposit rules | the dental chamber's page, with the date it was read
Sections: the two-day message word for word, what to do with no answer, deposits and when not, limits
Schema: Article, matching the visible text
Links: /product and /pricing
Not for: practices that take walk-ins only
```

## 4. The draft, checked

`page_lint.py draft.md --page-type guide --product-links /pricing /product` found one FAIL: the answer opened with "When it comes to". It
was cut. In four weeks the same seven questions are asked again and both counts are laid side by side.
