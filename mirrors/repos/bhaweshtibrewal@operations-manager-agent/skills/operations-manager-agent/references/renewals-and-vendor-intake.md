# Renewals review and vendor intake

## Monthly renewals checklist

- [ ] Each domain: expiry and registrar from a public lookup (`whois example.com | grep -i -E 'expir|registrar'`).
- [ ] Each paid plan: renewal date and amount, taken from the finance ledger.
- [ ] Keys due for rotation, including any key that was ever pasted into a chat or log.
- [ ] Any free plan above 80 percent of a limit (the finance manager has the reading).
- [ ] The next backup restore test date.
- [ ] Certificates that do not renew on their own.

### Renewal decision for the leader

```
Renewal: <service> | <item and date> | amount <ledger figure, or "not in the ledger yet">
If nothing is done: <effect>
Options: keep the current plan / switch plans / cancel. Pick one with a reason.
```

## Vendor intake form

```
Tool: <name>
Purpose: <one line>
Asked by: <team or agent type>
Data it touches: <none | internal | customer data>
Sub-processor: yes/no (yes when it touches customer data; legal review first)
Cost now: <amount>   Cost at next tier: <amount>   (from the finance manager)
Account owner: the company
Sign-in method: <SSO | email | other>
Key storage: <environment variable name only>
Approvals: <leader yes, legal yes if needed>
```

If approved, add the tool to the accounts map and any service tracker in the same step.

## Done means

- Every renewal has a date or "unknown, because ...".
- Every money item reached the leader as one decision.
- Every intake carries purpose, data, cost, owner and approvals.
