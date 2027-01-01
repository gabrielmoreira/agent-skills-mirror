# Worked example: a dock booking tool for small cold stores

Everything here is invented to show the method. The product, the sites and the numbers are made up.

**Bookdock** lets truck drivers book a slot at a cold-storage dock from a text link. It is sold to small cold stores
with 2 to 6 dock doors.

## The first ten minutes

Before the win file there was a homepage that said "saves cold stores time and makes dock scheduling simple" and five
sentences from buyers. Three lines from three triggers, two rivals' pages pasted into files (all invented, in
`scripts/sample-swap/`):

```text
$ python3 swap_test.py sample-swap/lines.txt sample-swap/rival-north.txt sample-swap/rival-harbour.txt --buyers sample-swap/buyers.txt
3 lines against 2 rival pages and 5 buyer sentences

1. Bookdock saves cold stores time and makes dock scheduling simple.
   SWAPS: 0 of 7 words are on no rival's page
   only you:   nothing
   they too:   saves, cold, stores, time, dock, scheduling, simple (nearest page: rival-harbour.txt, 7 of 7)
   buyers say: none of these words

2. Bookdock lets drivers book their own slot by text link, so no retailer fines you for a late truck.
   YOURS: 6 of 9 words are on no rival's page
   only you:   slot, text, link, retailer, fines, late
   they too:   drivers, book, truck (nearest page: rival-north.txt, 2 of 9)
   buyers say: drivers, book, slot, retailer, fines, late, truck

3. Bookdock shows an owner every dock at both sites on one screen.
   SWAPS: 0 of 6 words are on no rival's page
   only you:   nothing
   they too:   shows, owner, dock, both, sites, screen (nearest page: rival-north.txt, 6 of 6)
   buyers say: none of these words

OPEN GROUND, said by two buyers or more and on no rival's page: fine (2), phone (2)
Words, not meaning. Read the nearest page aloud with your name in it before you choose.
```

- **The homepage line** has no word of its own. Both rivals could print it tomorrow.
- **The third line** sounded special to the founder. The larger rival has all six words.
- **The pick is line 2.** Fines and the phone are what buyers talk about, and no rival does. The old way: a whiteboard cannot
  give a driver a slot by text link, so the line holds there too.
- **Turned away:** stores with their own yard team. They have no late trucks at a shared phone.
- **The missing proof:** nobody has counted fines before and after. One store writes down late trucks and fines for four weeks. Until
  then the line says "so no retailer fines you" only inside the company; in public it says "drivers book their own slot by
  text link".

The twelve deals below tested that pick.

## Step 1. Win file

The last 12 deals, newest first.

| Id | Outcome | Trigger | First question | Old routine | Signer | Days | Loss reason |
|---|---|---|---|---|---|---|---|
| D1 | win | A retailer started fining late deliveries | Can drivers book their own slot? | Shared phone line and a whiteboard | Site lead | 19 | |
| D2 | win | A retailer started fining late deliveries | Can drivers book their own slot? | Shared phone line and a whiteboard | Site lead | 21 | |
| D3 | loss | A retailer started fining late deliveries | Can drivers book their own slot? | Booking sheet run by a yard team | Site lead | 30 | Has its own yard team |
| D4 | win | Opened a second site | Can one person see both sites? | Two whiteboards and a group chat | Owner | 35 | |
| D5 | win | A retailer started fining late deliveries | Can drivers book their own slot? | Shared phone line and a whiteboard | Site lead | 23 | |
| D6 | loss | A load spoiled while a truck waited | Will it warn us before a reefer idles too long? | Driver calls the office | Owner | 15 | Wanted temperature sensors |
| D7 | win | Opened a second site | Can one person see both sites? | Two whiteboards and a group chat | Owner | 38 | |
| D8 | win | A retailer started fining late deliveries | Can drivers book their own slot? | Shared phone line and a whiteboard | Site lead | 18 | |
| D9 | loss | Opened a second site | Can one person see both sites? | Spreadsheet per site | Owner | 44 | Has 14 doors and wanted yard cameras |
| D10 | win | A load spoiled while a truck waited | Will it warn us before a reefer idles too long? | Driver calls the office | Owner | 15 | |
| D11 | win | Opened a second site | Can one person see both sites? | Two whiteboards and a group chat | Owner | 41 | |
| D12 | win | A retailer started fining late deliveries | Can drivers book their own slot? | Shared phone line and a whiteboard | Site lead | 24 | |

## Step 2. Trigger clusters

| Cluster | Wins | Losses | Median days to close (wins) | Accounts we can list | Old routine cost a month |
|---|---|---|---|---|---|
| Late fines | 5 | 1 | 21 | 140 | 4200 |
| Second site | 3 | 1 | 38 | 60 | 2500 |
| Spoiled load | 1 | 1 | 15 | 30 | 9000 |

The pick rules, in order:

1. Most wins: Late fines (5).
2. Shortest close is only needed on a tie. Not needed.
3. Late fines has 140 accounts we can list, above the 50 needed.
4. Loss rate and old routine cost are only needed on a tie. Not needed.

Lead cluster: **Late fines**. Spoiled load has the costliest old routine, but too few wins and too few accounts to
lead. It waits.

## Step 3. Proof ledger

| Claim | Grade | Source |
|---|---|---|
| Median truck wait fell from 74 to 18 minutes across 9 sites | Measured | Booking logs, 9 sites, 8 weeks |
| Drivers book a slot from a text link with no app | Seen | Pilot site visits |
| Our fines stopped | Said | One site lead on a call |

Only the first two may appear in public.

## Step 4. Promise

- Buyer's unit: minutes of truck wait at the door.
- Promise: cuts truck wait at the door to under 20 minutes within eight weeks.
- Where the time comes from: the logs cover 8 weeks, so the promise says eight weeks. "Within the first week" would need
  a log of first weeks, and there is none.
- Swap test with the old routine: "A whiteboard and a shared phone line cuts truck wait to under 20 minutes within
  eight weeks." False. Keep.
- Swap test with a rival: a large yard system needs a yard team to run it, and a 4-door site has none. False for it
  there. Keep.

## Step 5. Search shelf

"Dock scheduling software" appears in site search logs, on the budget line of 3 buyer purchase orders and as the section
name on two listing sites buyers use. Three sources. It becomes the shelf phrase.

## Step 6. Explain depth

| Question | Answer | Evidence |
|---|---|---|
| Noticed the trigger? | Yes | Every Late fines buyer named the fine letters in the first call |
| Believes a tool can handle it? | No | Their first question asked whether drivers could book at all, not how |
| Heard of us? | No | None arrived by name |

Depth: **Show**.

## Step 7. Turn-away line

D3 and D9 were lost. Both had their own yard team or a large yard. Turn-away: sites with their own yard team or more
than 10 doors.

## The Proof Card

```json
{
  "product": "Bookdock",
  "deals": [
    {"id": "D1", "outcome": "win", "trigger": "A retailer started fining late deliveries", "first_question": "Can drivers book their own slot?", "old_routine": "Shared phone line and a whiteboard", "signer": "Site lead", "days_to_close": 19},
    {"id": "D2", "outcome": "win", "trigger": "A retailer started fining late deliveries", "first_question": "Can drivers book their own slot?", "old_routine": "Shared phone line and a whiteboard", "signer": "Site lead", "days_to_close": 21},
    {"id": "D3", "outcome": "loss", "trigger": "A retailer started fining late deliveries", "first_question": "Can drivers book their own slot?", "old_routine": "Booking sheet run by a yard team", "signer": "Site lead", "days_to_close": 30, "loss_reason": "Has its own yard team"},
    {"id": "D4", "outcome": "win", "trigger": "Opened a second site", "first_question": "Can one person see both sites?", "old_routine": "Two whiteboards and a group chat", "signer": "Owner", "days_to_close": 35},
    {"id": "D5", "outcome": "win", "trigger": "A retailer started fining late deliveries", "first_question": "Can drivers book their own slot?", "old_routine": "Shared phone line and a whiteboard", "signer": "Site lead", "days_to_close": 23},
    {"id": "D6", "outcome": "loss", "trigger": "A load spoiled while a truck waited", "first_question": "Will it warn us before a reefer idles too long?", "old_routine": "Driver calls the office", "signer": "Owner", "days_to_close": 15, "loss_reason": "Wanted temperature sensors"},
    {"id": "D7", "outcome": "win", "trigger": "Opened a second site", "first_question": "Can one person see both sites?", "old_routine": "Two whiteboards and a group chat", "signer": "Owner", "days_to_close": 38},
    {"id": "D8", "outcome": "win", "trigger": "A retailer started fining late deliveries", "first_question": "Can drivers book their own slot?", "old_routine": "Shared phone line and a whiteboard", "signer": "Site lead", "days_to_close": 18},
    {"id": "D9", "outcome": "loss", "trigger": "Opened a second site", "first_question": "Can one person see both sites?", "old_routine": "Spreadsheet per site", "signer": "Owner", "days_to_close": 44, "loss_reason": "Has 14 doors and wanted yard cameras"},
    {"id": "D10", "outcome": "win", "trigger": "A load spoiled while a truck waited", "first_question": "Will it warn us before a reefer idles too long?", "old_routine": "Driver calls the office", "signer": "Owner", "days_to_close": 15},
    {"id": "D11", "outcome": "win", "trigger": "Opened a second site", "first_question": "Can one person see both sites?", "old_routine": "Two whiteboards and a group chat", "signer": "Owner", "days_to_close": 41},
    {"id": "D12", "outcome": "win", "trigger": "A retailer started fining late deliveries", "first_question": "Can drivers book their own slot?", "old_routine": "Shared phone line and a whiteboard", "signer": "Site lead", "days_to_close": 24}
  ],
  "clusters": [
    {"name": "Late fines", "trigger": "a retailer starts fining late deliveries", "first_question": "Can drivers book their own slot?", "wins": 5, "losses": 1, "median_days": 21, "reachable_accounts": 140, "old_routine_cost": 4200},
    {"name": "Second site", "trigger": "a cold store opens a second site", "first_question": "Can one person see both sites?", "wins": 3, "losses": 1, "median_days": 38, "reachable_accounts": 60, "old_routine_cost": 2500},
    {"name": "Spoiled load", "trigger": "a load spoils while a truck waits", "first_question": "Will it warn us before a reefer idles too long?", "wins": 1, "losses": 1, "median_days": 15, "reachable_accounts": 30, "old_routine_cost": 9000}
  ],
  "lead_cluster": "Late fines",
  "claims": [
    {"text": "median truck wait fell from 74 to 18 minutes across 9 sites", "grade": "measured", "source": "Booking logs, 9 sites, 8 weeks"},
    {"text": "drivers book a slot from a text link with no app", "grade": "seen", "source": "Pilot site visits"},
    {"text": "our fines stopped", "grade": "said", "source": "One site lead on a call"}
  ],
  "card": {
    "trigger": "a retailer starts fining late deliveries",
    "people": "site leads at cold stores with 2 to 6 doors",
    "old_routine": "a shared phone line and a whiteboard by the door",
    "promise": "cuts truck wait at the door to under 20 minutes within eight weeks",
    "proof_grade": "measured",
    "shelf_phrase": "dock scheduling software",
    "depth": "show",
    "turn_away": "sites with their own yard team or more than 10 doors"
  },
  "promise_unit": "minutes",
  "swap_test": {"rival": false, "old_routine": false},
  "proof": "median truck wait fell from 74 to 18 minutes across 9 sites",
  "shelf": {"sources": ["site search logs", "budget line on 3 buyer purchase orders", "section name on two listing sites"], "plain_noun_phrase": false},
  "depth_answers": {"noticed_trigger": true, "believes_tool": false, "heard_of_us": false},
  "turn_away_from": ["D3", "D9"],
  "statement": "Bookdock is the dock scheduling software that cuts truck wait at the door to under 20 minutes within eight weeks for site leads at cold stores with 2 to 6 doors right after a retailer starts fining late deliveries. Proof: median truck wait fell from 74 to 18 minutes across 9 sites. Not for sites with their own yard team or more than 10 doors."
}
```

## The statement

Bookdock is the dock scheduling software that cuts truck wait at the door to under 20 minutes within eight weeks
for site leads at cold stores with 2 to 6 doors right after a retailer starts fining late deliveries. Proof: median
truck wait fell from 74 to 18 minutes across 9 sites. Not for sites with their own yard team or more than 10 doors.

## Reader Path (Show)

1. **Is this about me?** Two lines: "A retailer just started fining late deliveries. Your drivers still ring one
   phone and wait by the door."
2. **Will it work here?** The longest part. Show a driver booking from a text link, the slot board a site lead sees
   and the wait time falling at one of the 9 sites. Proof: median wait from 74 to 18 minutes across 9 sites.
3. **What happens next?** "Send us your door count and your busiest day. We show you the first booking link on a call." Say
   plainly that sites with their own yard team or more than 10 doors are better served elsewhere.

## Checker run

`python3 scripts/proof_card_check.py card.json` on the JSON above returns 0 findings.
