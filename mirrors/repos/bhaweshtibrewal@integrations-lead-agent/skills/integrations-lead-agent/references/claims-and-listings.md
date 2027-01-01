# Claims, compatibility and listings

## Labels

| Label | Meaning | Evidence needed |
|-------|---------|-----------------|
| Proven | We connected and called tools end to end | A proof transcript, server commit, date |
| Documented | The vendor's current docs say it works | Link to the vendor page, date read |
| Untested | We think it works but have not checked | Nothing. Must say "untested" wherever used |

Public pages use only proven claims, or say "should work" for documented ones. Never upgrade a label without new evidence.
Re-check documented claims when the vendor changes its docs.

## Compatibility table

| Client | Plan needed | Transport | Auth | Label | Evidence | Last checked |
|--------|-------------|-----------|------|-------|----------|--------------|
| Example: Client A (desktop app) | free | streamable HTTP | OAuth | Proven | proof transcript, server commit, 2026-03-02 | 2026-03-02 |
| Example: Client B (IDE plugin) | paid | streamable HTTP | key | Documented | vendor setup page, read 2026-02-20 | 2026-02-20 |
| Example: Client C (CLI agent) | free | stdio bridge | key | Untested | none | n/a |

Public wording for these rows: "Works with Client A." "Should work with Client B (per its docs)." Client C is not
named in public until it has evidence.

## Preparing a registry entry or directory listing

- [ ] Name, short description and long description match the code's real tools.
- [ ] Every tool has a title and correct annotations. Run `scripts/mcp_probe.py`: the lines marked [Claude] and [OpenAI] are their rules.
- [ ] Server URL, auth method and discovery endpoint tested from outside your network.
- [ ] Privacy policy and terms links exist and are current (the owner and legal review the words).
- [ ] Screenshots or demo show the real product.
- [ ] A paid plan, a vendor account step or a domain verification token is listed for the owner. You do not do it.

## After a tool change

- Deploy the server. Tools are served live, so no package release is needed unless package text changed.
- Ask each directory to rescan or re-sync tools.
- Update the compatibility table and any guide that lists tools.
