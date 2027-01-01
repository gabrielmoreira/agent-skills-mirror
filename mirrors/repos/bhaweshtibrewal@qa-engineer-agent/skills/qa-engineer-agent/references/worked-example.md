# Worked example: a plant shop before its launch, then a new invite form

Invented products, ids and times.

## A page a founder calls finished

One founder sells plants by the month. "Looks good on my laptop, I launch at noon." The page is
`scripts/sample-page/index.html`. This is the real output, shortened, of
`node scripts/page_check.mjs http://127.0.0.1:8797/ --shots shots-today`:

```text
  FAIL  phone     page scrolls sideways: div "Large, 36 a month" (490 px on a 390 px screen)
  FAIL  phone     text is cut off: p.badge "Free delivery on Tuesdays"
  FAIL  phone     field without a label: input "Your email"
  FAIL  phone     picture does not load: img (fern.jpg)
  FAIL  phone     dead links: /a (404); /b (404)
  FAIL  laptop    covered, cannot be pressed: [...] button.buy "Start my box" (under div.cookie "We use cookies.")
  FAIL  no script 158 of 342 characters of text can be read (46%). Hidden: "How it works"
  LOOK  data fails the page reads the same (100%): does it tell the visitor that something is missing?
1 page, 12 FAIL, 2 LOOK.
```

What the founder fixes before noon: on a small laptop the cookie bar lies on top of "Start my box", so nobody can order. Then the
prices, because the large box is off the screen on a phone. Then the prices again: they fade in by script, and
without it they are not there. Label, picture and links take ten minutes. The rest waits.

## No plan given for a new invite form

## 1. Request

"We shipped the team invite form to staging. Check it." No proof plan came with it.

## 2. Minimal plan written and shown first

```text
Environment: staging, commit 8d21f0a
Steps:
1. Sign in as test admin qa-admin-01.
2. Invite test guest qa-guest-07 at the test inbox domain.
3. Open the invite email in the test inbox and accept.
4. Confirm qa-guest-07 appears in the member list.
5. Invite the same address again. Expect "already invited".
Expected evidence: invite id, member id, two screenshots.
Data created: one invite, one member. Kept data: team "Fixture Team".
Cleanup: remove member qa-guest-07, delete invite.
```

The requester said "go".

## 3. Record (shortened)

```text
Step 2 invite sent        10:02:11 to 10:02:13 UTC  invite inv_5521 created     pass
Step 3 accepted           10:03:40 to 10:03:52 UTC  member mem_9902 created     pass
Step 5 repeat invite      10:04:30 to 10:04:31 UTC  second invite inv_5522 created, expected "already invited"   fail
```

## 4. Real-browser checks

- Cold load at 390 px: the "Send invite" button text is clipped. Shot `invite-390-button-clip.png` (boxed).
- Forced script error: the "Pending invites" section stays blank. Shot `invite-412-blank-pending.png` (boxed).

## 5. Exploratory pass (20 minutes)

Charter: "Explore the invite form with long and unusual addresses to find input bugs." Found: an address with a plus
sign is refused. Logged as bug 4 (1 is the repeat invite, 2 and 3 the two shots).

## 6. Accessibility pass

Keyboard only: all controls reachable. Focus ring missing on "Send invite". Logged as bug 5.

## 7. Regression test

`test_repeat_invite_is_refused` fails on commit 8d21f0a, as expected. It goes into the suite together with the fix.

## 8. Cleanup proof

Query shows 0 invites and 0 members for qa-guest-07. Fixture Team unchanged (member count 4 before and after).
