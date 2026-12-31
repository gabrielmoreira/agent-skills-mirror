# Worked example: no plan given for a new invite form

Invented product, ids and times.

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

The requester said "go". The plan went to QA Lead Agent after the run for judgement.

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

`test_repeat_invite_is_refused` fails on commit 8d21f0a, as expected. Handed to the owning engineer with the record.

## 8. Cleanup proof

Query shows 0 invites and 0 members for qa-guest-07. Fixture Team unchanged (member count 4 before and after).
