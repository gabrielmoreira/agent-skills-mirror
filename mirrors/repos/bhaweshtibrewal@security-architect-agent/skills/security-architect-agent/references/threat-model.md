# Lightweight threat model

Use it for any design review. Typical cases: a new app, a new integration and any feature that touches auth, data
or money. One to two hours for a small feature. The output is a list of security requirements written as testable
lines.

## 1. Sketch the data flow

Boxes for actors and components, arrows for data. Label each arrow with what moves (credentials, files, payment
events, personal data).

```mermaid
flowchart LR
  U[User browser] -->|session cookie, form data| API[App server]
  API -->|SQL with row security| DB[(Database)]
  API -->|signed upload URL| ST[(File storage)]
  PAY[Payment provider] -->|signed webhook| API
  API -->|prompt, API key| AI[Paid model provider]
```

## 2. Mark trust boundaries

A trust boundary is where data crosses from something you control less to something you control more. Typical ones:
browser to server, third party to webhook, server to database, server to any paid provider, one tenant to another.

## 3. List the assets

What an attacker wants: other users' data, money (credits, payouts, your provider bill), admin access, secrets, the
ability to send email as you.

## 4. STRIDE pass per boundary

For each boundary, ask the six questions. Write a row only where the answer is "yes, possible".

| Boundary | Spoofing | Tampering | Repudiation | Information disclosure | Denial of service | Elevation of privilege |
|---|---|---|---|---|---|---|
| Browser to server | stolen session | edited price in the request | no audit of admin acts | other tenant's object by id | sign-up flood | user calls admin route |

## 5. Abuse cases

Write three to eight short stories from the attacker's side. "As a signed-in user, I change the project id in the
URL to read another company's files." Rank them by impact times ease.

## 6. Security requirements as testable lines

Each abuse case becomes one or more requirements a test can prove.

```
REQ-01: A request for an object the caller does not own returns 404. Test: two accounts, every id route.
REQ-02: The price of an order comes from the plan id on the server. Test: send a tampered amount; the charge uses
        the plan price.
REQ-03: A webhook with a bad signature or a timestamp older than 5 minutes is rejected. Test: replay both.
```

Map each requirement to a checklist id (SBD-xx or LAYER-xx) so the report and the model stay linked. Hand the list to
`security-engineer-agent` for probe tests.
