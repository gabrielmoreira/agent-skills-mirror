# Designing gates you can trust

A gate is any automatic check that can stop a merge, a release or a "done" mark. A gate you have never seen fail
tells you nothing when it passes.

## Hard and advisory gates

| Type | What it does | Use it for |
|---|---|---|
| Hard | Blocks until fixed. No override without the owner's written yes. | Type check, tests on changed code, secret scan, build, migrations approved |
| Advisory | Reports and lets the work through. Findings go to a named owner. | Style, bundle size trends, slow tests, flaky tests outside changed code |

Rule: start a new gate as advisory for one week. Promote it to hard only after it has caught a real problem and has
had no false alarms.

## Seven rules

1. **Prove it red once.** Before trusting a green, feed the gate a known bad input and watch it fail. Record that run.
   `scripts/gate_check.py` does this for tests (`--break`) and for checks of one file (`--good`, `--bad`).
2. **Test what it allows, not only what it blocks.** A gate that blocks everything also "works". Feed it a known good
   input and check it passes.
3. **Check it checks the right thing.** Read what the gate actually looks at. A test of the wrong file, the wrong
   branch or a mocked call passes for the wrong reason.
4. **Verify the deployed product, not localhost.** Point checks at the public address and confirm the version
   endpoint shows the expected commit.
5. **A 200 status is not a working page.** Check the content: the expected heading, the form, the right price text
   from the source of truth. Error pages often answer 200.
6. **A link that answers is not a working link.** Follow it to the end. Redirect chains can land on a login page or a
   placeholder.
7. **Try to break the verifier.** Ask: what would make this gate pass while the feature is broken? Write that case as
   a test of the gate itself.

## Gate record

```text
Gate: <name>   Type: hard | advisory   Owner: <role>
Checks: <exactly what it reads>
Red proof: <date, bad input used, failure seen>
Green proof: <date, good input used, pass seen>
Known blind spots: <what it cannot see>
Review date: <yyyy-mm-dd>
```
