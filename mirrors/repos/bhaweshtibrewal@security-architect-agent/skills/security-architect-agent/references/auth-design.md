# Authentication design

Decisions to make before building sign-in. Each line is a default; record why if you choose otherwise.

## Password reset

- Reset links are single use, expire within an hour and are bound to the account they were issued for.
- The reset request answers the same way whether or not the email exists.
- A completed reset signs out every other session and tells the user by email.
- Rate limit reset requests per account and per IP.

## Multi-factor and passkeys

- Offer passkeys first where the platform supports them. They resist phishing.
- Offer an authenticator app code as a second factor. Treat SMS as the weakest option.
- Require a second factor for admins and for anyone who can move money or export data.
- Asking for a fresh factor before a sensitive act (changing email, adding a payout account) is cheap and stops
  session theft from becoming account takeover.

## Account recovery

- Recovery codes shown once at multi-factor setup, stored hashed.
- Recovery without any factor goes through a slow, logged path with a waiting period and an email to the old
  address.
- Support staff cannot bypass a factor without a second person approving.

## Sessions

- Revoke every session on password change, factor change or email change.
- Users can see their active sessions and end any of them.
- Session lifetimes are short with refresh. Idle sessions expire.

## Admin impersonation

- Only named roles may impersonate. Each start and end is logged with who, whom, when and why.
- The user can see that an impersonation happened.
- Impersonation cannot change the password, factors or payout details and cannot read secrets.
- An impersonated session is clearly marked in the interface for the admin.

## Tri-state checks

- A re-check has three outcomes: pass, fail and inconclusive. An inconclusive result (timeout, provider error) must
  never be recorded as a failure, because that revokes every live grant at once.
- Only a definite result changes state. A new grant needs a fresh passing re-check, and a definite failed re-check
  revokes it.

## Domain authorisation

- Accept a subdomain only under a DNS TXT ownership proof, and guard by exact host, not by suffix.
- A CI or app gate reads its config file at the default branch's commit, never from the pull request's own copy.
  Otherwise the pull request can approve itself.
- Removing a domain keeps its consent history.

## Owner and admin lists

- List only the primary address of an account the team controls. Never an alias or a shared mailbox: whoever reads
  that mailbox could claim ownership.
