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

## BH-07 atomic writes: two identical requests at once

```bash
seq 2 | xargs -P 2 -I{} curl -s -X POST https://staging.example.test/api/seats/claim \
  -H "Authorization: Bearer $TOKEN_A" -d '{"team":"t1"}'
```

Python, standard library:

```python
import concurrent.futures, urllib.request
def hit(_):
    req = urllib.request.Request("https://staging.example.test/api/seats/claim", data=b'{"team":"t1"}',
                                 headers={"Authorization": "Bearer TOKEN_A", "Content-Type": "application/json"})
    return urllib.request.urlopen(req).status
with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
    print(list(ex.map(hit, range(10))))
```

Pass: the counter or balance moved exactly once per allowed claim. Read it from the database after the run.

## BH-08 idempotency: same key twice

```bash
for i in 1 2; do curl -s -X POST https://staging.example.test/api/charges -H "Idempotency-Key: test-key-001" \
  -H "Authorization: Bearer $TOKEN_A" -d '{"amount":500}'; echo; done
```

Pass: one record in the database and an identical response body both times.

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
