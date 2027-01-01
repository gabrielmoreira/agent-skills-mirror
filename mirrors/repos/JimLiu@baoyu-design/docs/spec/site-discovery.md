# Site discovery: what a site tells the computers that link to it

[中文](site-discovery.zh-CN.md)

A person adds a site to Open Artifacts by its address. Before anyone signs in, the computer asks the site what it
offers (snapshots or live artifacts, which people can be given access, which roles) and draws the Share panel from the
answer: it shows what the site says and nothing else, so a site that starts offering something needs no new client.
This page is the reference for that answer, for people who run a site with their own domain, sign-in and permissions.
The Open Artifacts host (Node and Cloudflare) answers it from its settings ([Hosting](../hosting.md#what-clients-see-of-your-site));
read this page to write the same document from other software. The types and the checks are in
`packages/protocol/src/sites.ts` (`SiteDiscovery`, `readSiteDiscovery`, `buildSiteDiscovery`); where this page and that
file differ, the file is right.

## The request

```
GET https://artifacts.example.com/.well-known/open-artifacts
```

- **Public.** No sign-in, no cookie sent by the client, none to set. Answer the same way to everyone.
- **Readable from any origin:** `access-control-allow-origin: *`, so a page in a browser can read it too.
- **`application/json`, at most 64 KiB** (`SITE_DISCOVERY_MAX_BYTES`).
- **No redirect is followed.** The document is at that address on the site's own origin, or nowhere: a client does not
  follow a redirect from it.
- **On the site's own origin** (the one people open in a browser), not on a host that serves people's artifacts.
- The Open Artifacts host answers `GET` and `HEAD` (`405` for another method) and marks the answer
  `cache-control: public, max-age=300`. Clients keep the document for a while and read it again from time to time, so a
  change of settings can take a while to show.

## The document

```json
{
  "open_artifacts": 1,
  "site": {
    "name": "Acme Artifacts",
    "icon": "https://artifacts.example.com/icon.png",
    "account_url": "https://artifacts.example.com/"
  },
  "live": {
    "protocol": 1,
    "api": "https://artifacts.example.com/api/open-artifacts.link.",
    "access": ["restricted", "link", "public"],
    "roles": ["viewer", "commenter", "editor"],
    "people": ["email", "domain", "group"],
    "folders": { "max": 1000 }
  }
}
```

| Field | Meaning |
| --- | --- |
| `open_artifacts` | Required: the version of this document, `1`. Another number is refused. |
| `site.name` | What the person sees in the list of sites and on the Share panel's card. At most 80 characters; control characters become spaces. Missing: the site's host name. |
| `site.icon` | A picture for it. An `https` address, on any host. |
| `site.account_url` | Where the person manages what they shared there: an address on the site's own origin. The Open Artifacts host gives its home page. |
| `site.terms_url`, `site.privacy_url` | Optional `https` addresses, on any host. |
| `snapshot` | Snapshots over the share service's protocol: [Sharing to the web](share-service.md). Absent or `null`: the site has none. A self-hosted Open Artifacts site has none. |
| `live` | Live artifacts over the Link protocol: the site's copy is the original, people comment on it and edit it together, and the folder on a person's computer is a working copy. Absent or `null`: none. |
| `upcoming` | Options the site says it will offer, named as under `upgrade` below. The panel shows them as "coming soon" instead of "this site does not offer it". |
| `auth.device` | One device approval that signs a computer in for both protocols, for a site that offers both: an address on the site's own origin. |

A document that offers neither `snapshot` nor `live` is refused. Unknown values are dropped, not refused: a client
that does not know a role or an access level leaves it out.

### What `snapshot` and `live` say

Each is an object with the same fields:

| Field | Meaning |
| --- | --- |
| `protocol` | The version of the protocol, a whole number from 1. For `live`, the Link protocol's (`openArtifacts: 1` in `link.hello`). Required. |
| `api` | The protocol's address: for `live`, the Link API's prefix, the site's origin followed by `/api/open-artifacts.link.` (a route name follows it); for `snapshot`, the share service's API base. On the site's own origin or a subdomain of its host (see Addresses). Required. |
| `access` | The general-access levels an artifact can have: `restricted` (only the people named), `link` (anyone with the link, at the role the link gives), `public` (anyone with the address can view). At least one. |
| `roles` | The roles a link can give: `viewer`, `commenter`, `editor`. At least one. The Open Artifacts host lists the roles up to `OA_LINK_MAX_ROLE`; people named one by one can still hold any role there. |
| `people` | The kinds of people an artifact can be shared with by name: `email`, `domain`, `group`. Absent or empty: none. The Open Artifacts host lists the kinds `OA_SHARE_PEOPLE` allows (all three by default) and leaves `people` out when it allows none. |
| `copy` | `snapshot` only: the owner can let people make a copy. |
| `expires` | `snapshot` only: a link can end by itself after a time the owner chooses ([When a share ends by itself](share-service.md#when-a-share-ends-by-itself)). `max`: the longest, in seconds, at least 3600 (absent: 3650 days). `true` alone is read as `{}`. Absent: the site ends no link by itself, and nothing offers it. |
| `guests` | `live` only: `false` when a link works only for people signed in to the site, so nobody joins by giving a name. Absent: a link also lets a guest in. The panel then says "anyone signed in with the link". |
| `folders` | Library folders can be shared there. `max`: the most folders one account may have there (absent: no limit named). `sign_in: true`: a folder's link opens only for people signed in to the site; absent, `snapshot` lets anyone with the link in and `live` goes by its `guests`. `true` alone is read as `{}`. Absent: folders are not shared there. For `live`, the site also says `features.folders` in `link.hello` and takes the folder calls of the Link API. The Open Artifacts host gives `{"max": 1000}`, with `sign_in: true` when `OA_GUESTS=false`. |

The document says which options exist and how far they go. Sizes, types and other details are still answered by each
protocol's own calls (`GET /api/v1/meta`, `link.hello`), not repeated here.

### Addresses

Every address in the document must be:

- `https` (plain `http` only for this computer, `localhost` and the like, when a site is run here while developing),
  with no user name or password in it;
- for `live.api`, `snapshot.api`, `site.account_url`, `auth.device` and `upgrade.url`: **the site's own**: on the origin
  the document was read from, or, for an `https` site, on an `https` subdomain of that origin's host (a site at
  `example.com` may keep its live artifacts on `app.example.com`; not the other way round, and not a sibling host). A
  document that names an API or an account page anywhere else is not used. For a site run on this computer while
  developing (`http://localhost:4900`), another port of it or a subdomain of it (`http://app.localhost:4901`) is its
  own too;
- for `site.icon`, `site.terms_url` and `site.privacy_url`: any origin.

A site run on a private network over plain `http` (`http://nas.lan:4900`) cannot give a document a client accepts. The
Open Artifacts host answers `404` there, which is the same as no document (next section).

## A site with no document

A client still works with a site that has none, so servers from before this page need nothing. It asks, in turn:

- `GET <site>/api/v1/meta`: an answer means the share service: snapshots, link access, the viewer role, copies allowed;
- `GET <site>/__open-artifacts/health`: `openArtifacts: 1` means an Open Artifacts host: live artifacts, every access
  level, every role and every kind of person.

Either is a guess, so a site that offers less should publish the document. A document that does not pass the checks
above is not used.

## What it says for the signed-in account

A site may offer different things to different accounts (a plan without live sharing, an account waiting for approval).
After sign-in the site says so with `capabilities`: in `GET /api/v1/me` for snapshots, and in `link.hello` for live
artifacts (`LinkHello.capabilities`). It has the shape of `SiteAccountCaps`:

```json
{
  "live": null,
  "upgrade": {
    "live": true,
    "roles": ["commenter", "editor"],
    "people": true,
    "url": "https://artifacts.example.com/upgrade"
  }
}
```

- `snapshot` and `live`: what this account has. A key that is there **replaces** the document's `snapshot` or `live`
  (in the shape above, without `protocol` and `api`); `null` means this account does not have it; a key that is left
  out leaves the document's. A value a client cannot read is the same as leaving it out.
- `live` in `GET /api/v1/me` may also carry `protocol` and `api`, as the document's `live` does and checked by the same
  rule (the site's own origin or a subdomain of its host, see Addresses). A site that offers live artifacts to some
  accounts only keeps `live` out of its public document and says here where they are: while that account is signed in
  for snapshots on a computer, the computer signs in to Link at that address and treats it as the site's. That sign-in is
  Link's own, with its own approval, as for a document's `live.api`: the snapshot token is never sent there. It belongs
  to the account: after the account signs out it is no longer used, and another account signing in on the same computer
  does not get it. A document's own `live.api` wins over it. An address that fails the rule is ignored; the rest of
  `capabilities` still counts. `accountLiveApi(capabilities, siteUrl)` in `@openartifactsai/protocol` is the check.
- A client that reads that address says so: it sends `X-Open-Artifacts-Features: account-live` with `GET /api/v1/me`
  (`CLIENT_FEATURES_HEADER` and `ACCOUNT_LIVE_FEATURE` in `@openartifactsai/protocol`). The value is a comma-separated
  list of tokens; a server ignores the ones it does not know. A client that does not send it takes `live` from the
  account's capabilities but looks for Link at the site's own address (or the document's), where nothing answers. So a
  site that offers live artifacts to some accounts only, and keeps `live` out of its document, should put `live` (with
  `protocol` and `api`) in an account's capabilities only when the request names `account-live`; to a request without
  it, it answers as for an account without live artifacts, and that client offers snapshots only. The header says what
  the client can read and nothing more: it authorizes nothing, and the site still decides from the signed-in account
  who gets `live`.
- `upgrade`: what the account would have after an upgrade, and the page to do it on. It names `live: true` (live
  sharing as a whole), `roles`, `access`, `people: true` (naming people), and `url`: an `https` address on the site's
  own origin. The panel marks those options "paid feature" and offers an Upgrade link, opened in the person's browser.
  The client shows no price, takes no payment and does not know the plan.

`capabilities` only informs the panel. **The site still enforces what an account may do**, at the call that does it
(`link.publish`, `share.change` and the rest are refused with a sentence the person sees), because a client can be old,
or a script. A site that says less than it allows makes the panel offer fewer options; a site that says more than it
allows has its own refusal shown.

On the Open Artifacts host a [plugin](../plugins.md#what-a-linked-computers-share-panel-shows-capabilities)'s
`capabilities` hook gives `link.hello` the answer. The host keeps it within its own settings: a plugin's `live` cannot
offer guests where `OA_GUESTS=false`, nor a kind of people `OA_SHARE_PEOPLE` leaves out (those kinds are dropped from
its `people`).

## The site's name in `link.hello`

`link.hello` may also carry `site: {name}` (`LinkHello.site`): the same name as the document's `site.name`, so a
computer that is connected through Link can name a site that gives no document (one on a private network over plain
`http`, above); where there is a document, its name is used. A client cuts it to one line of at most 80 characters and, without it, names the site by its address. The Open
Artifacts host sends `OA_SITE_NAME`, or the app origin's host name when that is not set.

## Checking a site

`readSiteDiscovery(document, siteUrl)` in `@openartifactsai/protocol` is the check a client runs: it returns the document
as the client keeps it, or the reason it was refused. A server written in JavaScript can build its own document with
`buildSiteDiscovery(origin, {...})`, which applies the same checks and throws instead of publishing what a client
would refuse. To see what a site answers:

```sh
curl -i https://artifacts.example.com/.well-known/open-artifacts
```
