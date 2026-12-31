# The spec-then-plan gate and release readiness

## The gate

Nothing is built from a document the product's anchor has not absorbed.

1. **Explore.** Brainstorm options. Anything a person will see is shown as rendered options by design, never only
   described. Ask one question per screen.
2. **The spec.** Sections:
   - what it is, in one paragraph;
   - success, written as a test someone could run;
   - the decisions it implements, each with who decided and when;
   - non-goals, each with its reason;
   - data: what is stored, for how long, who can see it;
   - the switch: how it turns on and off;
   - the words users will see;
   - security and privacy;
   - the proof: how you will show it works in production.
3. **Engineering review** for feasibility and security, before the decider sees it.
4. **Approval** by the named owner, recorded with the date.
5. **The plan.** Global constraints, tasks small enough for one implementer and one reviewer, the exact tests and the
   order of any data migration (after the code that needs it is live, and only with the owner's go).
6. **Build, review, prove.** Only production evidence marks the item verified.

### A success line that is a test, not a wish

- Wish: "Users can find information in shared files easily."
- Test: "A user at Company B asks a question. The answer cites the passage in Company A's shared file by name and
  page. Company B never sees Company A's private files."

A second example, from an invoicing tool:

- Wish: "Sending invoices is faster."
- Test: "A user creates and sends an invoice for a saved customer in under 60 seconds, in 9 of 10 timed runs."


### Gate checklist

- [ ] Success is a runnable test.
- [ ] Every decision in it has a decider and a date.
- [ ] Non-goals are listed with reasons.
- [ ] Data, switch, words, security and proof sections exist.
- [ ] Engineering has reviewed it.
- [ ] The owner approved it.
- [ ] The plan names tests and the migration order.

## Release readiness for a switch

Recommend a switch only when each box is ticked or named as a risk the owner accepts.

- [ ] A runbook exists with exact steps, the proof and the rollback.
- [ ] Its dependencies are met (other switches, legal words, pricing, a trial period in a shadow or log-only mode).
- [ ] Every sentence the switch shows users is approved.
- [ ] The analyst has named what to watch in the first 48 hours and where.
- [ ] Support knows what customers will see and ask.
- [ ] Engineering confirms the switch is reversible and how long reversal takes.
- [ ] The recommendation is written as two options with the cost of each if wrong.

### Readiness verdict format

```
Switch: <name>   Verdict: ready | ready with risks | not ready
Missing: <box> ...
Accepted risks: <risk, who accepted, date> ...
(a) switch on <date>: cost if wrong <...>
(b) wait for <condition>: cost if wrong <...>
★ <a or b>, because <evidence>
```
