# AI control record

Use the existing ADR, threat model, policy inventory, or contract. Add the fields that clarify where a control applies and how it will be tested.

| Concern | Record |
| --- | --- |
| Boundary | Principal, source or destination, affected data or action, and the evidence for its classification. |
| Rule and authority | Requirement or invariant ID, policy source and version when applicable, approved scope, and owner. |
| Enforcement | Where the control runs, allowed behavior, denial or escalation behavior, and the response to missing inputs or failed checks. |
| Evidence | Passing and blocked cases, decision or approval reference, expected records, and limits of verification. |
| Change | Proposed or approved state, pending reviews, and policy or boundary changes that require revalidation. |

For example, link a retrieval rule to the data owner's approved access policy. Use synthetic records to verify that an authorized source is retrieved and a source outside the principal's scope is excluded. Exercise any policy that limits which providers, recipients, or telemetry stores may receive the retrieved data. Record source IDs and outcomes at a level suitable for the authorized reviewer.
