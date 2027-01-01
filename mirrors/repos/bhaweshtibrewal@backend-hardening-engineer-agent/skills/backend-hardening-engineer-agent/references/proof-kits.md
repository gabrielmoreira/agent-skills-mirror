# Proof kits (copy, paste, adapt)

Run these against a staging copy, never production. Replace the invented host, paths and tokens. Each kit states what
must be true for a pass.

## BH-06 ownership: two-session pair

```bash
# Session A creates a record; session B must not read, change or delete it.
curl -s -o note.json -X POST https://staging.example.test/api/notes -H "Authorization: Bearer $TOKEN_A" \
  -H 'Content-Type: application/json' -d '{"text":"a"}'
ID=$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["id"])' note.json)
curl -s -o /dev/null -w '%{http_code}\n' https://staging.example.test/api/notes/$ID -H "Authorization: Bearer $TOKEN_B"
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE https://staging.example.test/api/notes/$ID -H "Authorization: Bearer $TOKEN_B"
```

Pass: both B calls return 403 or 404, and A can still read the note.

## BH-07, BH-08 and BH-04: `scripts/prove.py`

| Question | Command | Repair when it says FAIL |
|---|---|---|
| Does a retry pay twice? | `prove.py twice URL --data '{...}' --count-url LIST` | Unique index on (user, key). Save the key in the same transaction as the record. On a clash give back the first record |
| Does a plain double click make two? | the same with `--no-key` | The page makes the key once, when the form opens, not on each click |
| Does the last seat sell twice? | `prove.py race URL --data '{...}' --allowed 1 --n 10` | One statement: `UPDATE ... SET remaining = remaining - 1 WHERE id = $1 AND remaining > 0 RETURNING remaining`. No row back means sold out |
| Can one free voucher be used ten times? | `prove.py race URL --allowed 1 --n 10 --count-url LIST` | Unique index on (voucher, user) or the same one statement |
| Can one user run up the bill? | `prove.py limit URL --data '{...}' --n 30` | A counter per user, not per address, before the paid call |

- Set the scene first: one seat left, one voucher, an account with credit for one.
- Run `race` three times, with the scene set again each time. NOT SEEN three times is good news, not proof.
- Payment service: test keys only. Look in its own test dashboard too, because your count shows your rows and not its charges.
- `limit` on a door that calls a paid model costs money. Start with `--n` a little above your own limit.

## BH-09 uploads: renamed script and oversize file

```bash
printf '<?php echo 1; ?>' > avatar.png
curl -s -o /dev/null -w '%{http_code}\n' -F file=@avatar.png https://staging.example.test/api/upload -H "Authorization: Bearer $TOKEN_A"
head -c 30000000 /dev/zero > big.png
curl -s -o /dev/null -w '%{http_code}\n' -F file=@big.png https://staging.example.test/api/upload -H "Authorization: Bearer $TOKEN_A"
```

Pass: the renamed script is refused by content type sniffing, the oversize file is refused before it is stored and
the stored name is never the original file name.

Keep the tests that prove a fix: hand them to QA Engineer Agent (`qa-engineer-agent`) as regression tests.
