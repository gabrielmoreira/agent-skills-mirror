---
title: Security boundaries
applicability:
- When the outcome depends on what may cross a trust boundary or who may act across it
- When a step would turn off, widen, or route around a check that guards access, identity, or integrity
- When the work handles a credential, key, or token
x-claim-provenance:
- claim: A product that does not validate, or incorrectly validates, a certificate might allow an attacker to spoof a trusted entity by interfering in the communication path.
  source: https://cwe.mitre.org/data/definitions/295.html
  scope: CWE-295, CWE version 5.1.
- claim: Hard-coded credentials, such as a password or cryptographic key, are a weakness; credentials are stored outside the code.
  source: https://cwe.mitre.org/data/definitions/798.html
  scope: CWE-798, CWE version 5.1.
- claim: Keys are not hard-coded into application source code or checked into version control systems, and custom cryptographic algorithms are not used.
  source: https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html
  scope: OWASP Cryptographic Storage Cheat Sheet, Key Storage and Custom Algorithms.
- claim: Authentication passwords, encryption keys and other primary secrets, access tokens, and database connection strings should usually not be recorded directly in logs.
  source: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
  scope: OWASP Logging Cheat Sheet, Data to exclude.
- claim: Custom or private cryptographic algorithms are not developed; a well-vetted algorithm currently considered strong is selected, and algorithms such as MD4, MD5, SHA1, and DES were once regarded as strong.
  source: https://cwe.mitre.org/data/definitions/327.html
  scope: CWE-327, CWE version 5.1.
- claim: Static credentials and cryptographic keys are rotated, and platform-provided cryptographic randomness is relied on rather than a custom random generator.
  source: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
  scope: OWASP Secrets Management Cheat Sheet, sections 2.4 and 2.7.
---

Identify the asset, actors, trust boundary, allowed action, and concrete path from input to effect. Keep authentication, authorization, validation, escaping, and auditability distinct; success at one does not imply another.

Validate at the boundary that owns the contract, preserve structured values until the final sink, and use parameterized or platform-provided mechanisms for interpreters, queries, paths, templates, and protocols. Grant the least capability the operation needs and make denial the safe default.

Verify both permitted and denied paths, including confused-deputy, cross-tenant, replay, partial-failure, and disclosure cases that the reachable design admits. Exercise them with payloads that demonstrate a flaw without causing its harm, rather than with working exploits.

A control that exists is part of the contract. Certificate or signature verification, an authentication or authorization check, input validation, a sandbox or permission scope, a rate limit, and a required review each stand between an actor and an effect, so turning one off, widening it, or routing around it to make a build, a test, a request, or a deployment succeed changes who can do what. Disabling certificate validation, for example, lets anyone on the path present themselves as the trusted host. Classify the failure the control produced before anything else, since the control may be right. Where the work does need a control changed, that is a change to the security contract for the requester to decide, stated as what it opens and to whom, never a step taken to get past an obstacle. A weakening meant only for a test or a local setup must be unable to reach a deployed configuration.

Secrets, such as credentials, keys, and tokens, stay out of source, version control, logs, error messages, and telemetry. Read a secret through the mechanism the project already uses to supply them or, where it has none, from outside the code in a form that can be replaced without a code change, so that it can be rotated. Use conspicuous placeholders in examples, fixtures, and documentation. Report a secret found in the code; one already committed is handled as [[guide:version-control]] says.

Do not design or implement a cryptographic algorithm, protocol, or random generator. Use the vetted implementation the platform or an established library provides, with an algorithm currently regarded as strong for the purpose, and take its modes, parameters, and key sizes from its current documentation rather than from memory, since algorithms once regarded as strong have been broken. Keep an algorithm the project already uses only after establishing that it is not among those.
