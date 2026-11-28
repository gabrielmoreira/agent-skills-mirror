# Threat model record

Record the affected asset, data flows, identities, trust boundaries, deployment scope, and governing decisions. Use the existing project risk method and approval process.

| Boundary and credible failure | Consequence and priority | Proposed control and owner | Requirement or invariant | Verification evidence | Residual risk and decision |
| --- | --- | --- | --- | --- | --- |

For example, a new integration may read only records belonging to its approved account. Record where account-bound authorization is enforced and verify allowed and denied requests through the supported entry point using isolated fixtures. Use the project's applicable security sources to refine the design. [OWASP threat modeling](https://devguide.owasp.org/en/04-design/01-threat-modeling/)
