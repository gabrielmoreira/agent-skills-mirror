# Operations checklist

## After every deploy

- [ ] The worker deployment carries the same commit as the web release.
- [ ] Every required environment name exists in the worker and is non-empty (print name and length only).
- [ ] Shared switches (feature flags, billing mode) hold the same value in the web app and the worker.
- [ ] One test event runs to `completed` in a test space.

## Before changing a provider list or retry policy

- [ ] There is one provider list, in one module. Everything else imports it.
- [ ] New providers map their errors into the shared error kinds.
- [ ] Timeouts and retry caps are set per kind.

## Before changing protected code (gate, approvals, charging)

- [ ] The task exists to change it and names the reviewer.
- [ ] The protected-region test is updated in the same change, with the review marker.
- [ ] Tests cover each outcome the change touches.

## Hand-back block

```markdown
## Result: <task>
Symptom or goal: <line>
Run map or first failing step: <step and evidence>
What changed: <files>
Tests: <names and output summary>
Deploy checks: <done | needs the user's go: list>
Protected code touched: yes | no. Reviewer: <type>
Open risks: <list>
```
