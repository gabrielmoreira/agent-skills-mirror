# No customers yet

Use this when there are fewer than about five deals. You cannot read wins you do not have. Five talks and honest guesses
are enough to start. Nothing on this card is proof, and the card says so on every line.

## 1. Write your guesses first

One line each: what happens that makes somebody look for this, who they are, what they do today, what gets better. Write
"Guess:" in front of each one.

## 2. Have five talks

Talk to five people who could buy. Not friends who want to be kind. Do not pitch. Ask:

1. When did this last happen to you? What set it off?
2. What did you do about it?
3. What did that cost you, in time or money?
4. What have you tried already? Why did you stop?
5. If you looked for help, what would you type into a search box?

Write down their words. A field nobody could answer says "Unknown".

## 3. Read the talks

- The trigger most of the five share leads. No two alike? You have no lead yet. Talk to five more, of one kind.
- A guess nobody confirmed goes, however much you like it.
- Keep numbers out of the promise until one is measured.
- Praise ("great idea") counts for nothing. A next step counts: they try it, pay for it or bring a colleague.

## 4. Fill the card and check it

`python3 scripts/proof_card_check.py guess.json --no-customers`

An invented example with 0 findings:

```json
{
  "mode": "talks",
  "product": "Bookdock",
  "talks": [
    {"id": "T1", "who": "Site lead, 4 doors", "trigger": "A retailer started fining late deliveries", "first_question": "Can drivers book their own slot?", "old_routine": "Shared phone line"},
    {"id": "T2", "who": "Site lead, 3 doors", "trigger": "A retailer started fining late deliveries", "first_question": "Do drivers need an app?", "old_routine": "Whiteboard"},
    {"id": "T3", "who": "Owner, 2 sites", "trigger": "Opened a second site", "first_question": "Can one person see both sites?", "old_routine": "Group chat"},
    {"id": "T4", "who": "Site lead, 5 doors", "trigger": "A retailer started fining late deliveries", "first_question": "Who sees the bookings?", "old_routine": "Shared phone line"},
    {"id": "T5", "who": "Yard manager, 14 doors", "trigger": "Unknown", "first_question": "Does it work with yard cameras?", "old_routine": "Own yard team"}
  ],
  "lead_trigger": "A retailer started fining late deliveries",
  "card": {
    "trigger": "Guess: a retailer starts fining late deliveries (3 of 5 talks)",
    "people": "Guess: site leads at cold stores with a handful of doors (3 of 5 talks)",
    "old_routine": "Guess: a shared phone line or a whiteboard (3 of 5 talks)",
    "promise": "Guess: trucks wait fewer minutes at the door",
    "proof_grade": "guess",
    "shelf_phrase": "Guess: dock scheduling software",
    "depth": "Guess: show",
    "turn_away": "Guess: sites with their own yard team (1 of 5 talks)"
  },
  "swap_test": {"rival": false, "old_routine": false},
  "next_proof": "One site books by text link for two weeks, with the wait time written down before and after",
  "statement": "Guess: Bookdock is dock scheduling software that cuts the minutes trucks wait at the door, for site leads at small cold stores right after a retailer starts fining late deliveries. Proof: none yet. Not for sites with their own yard team."
}
```

## 5. What to do with it

Use the statement in the next five talks and on a plain page. Do not print it as a claim. The first paying customer or
the first measured number starts the real win file: go to step 1 of the workflow.
