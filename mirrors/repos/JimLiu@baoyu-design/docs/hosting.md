# Putting artifacts on a site

[中文](hosting.zh-CN.md)

For your own browser on another device, you can [enable HTTPS in the local daemon](settings.md#open-your-library-over-https) without deploying a site. A signed-in browser has owner access to the entire library while the computer is running.

Open Artifacts makes artifacts (slides, docs, sheets, dashboards, whiteboards, designs, motion) on your own computer.
A **site** is a server that gives those artifacts a **web address** that works when your computer is off. People
sign in there, open what is shared with them, edit and comment together. Your agent **publishes** an artifact to the
site, and keeps working on it from your computer.

This page explains how a site works and helps you pick where to run one. The step-by-step guides are linked at the end.

> **If you are an agent doing this for someone**
>
> - Ask, never guess: the domain names; which cloud account to use; who may sign up; whether artifacts may be made
>   public; whether a dashboard's data may be published.
> - **One domain for both** (`OA_CONTENT_SAME_SITE=true`) is the person's decision, never yours. Offer a second name
>   first (a second domain, `nip.io` on a LAN, `workers.dev` on Cloudflare). If there is none, show them
>   [what it weakens](#one-domain-for-both) and turn it on only after they say yes to that. Running Page artifacts there
>   (`OA_SAME_SITE_PAGES=true`) is a second decision of theirs: show them
>   [what they accept](#page-artifacts-on-one-domain) first.
> - Only the person can: add DNS records, sign in with the owner key, approve a computer, pay or accept a plan.
> - Never print a secret (signing keys, the owner key, Link tokens, OAuth secrets). Say where it is stored instead.
> - Ask before you create or delete a cloud resource, or anything that costs money.
> - Check each step with its **Check:** command before the next one. After two failures of the same step, stop and
>   report what you ran and what you saw.

## The words

The product and the code use different words for the same things. The guides use the product's words.

| In these guides | In the code and the logs | What it is |
| --- | --- | --- |
| site | host | The server: Node (`packages/host`) or Cloudflare (`packages/host-cloudflare`). |
| web address | view URL, `/a/<id>` | Where an artifact opens on the site. |
| connect a site | `remote add` | Link your computer's Open Artifacts to a site. |
| publish / unpublish | Link `import` / `unpublish` | Put an artifact on the site, or take it off. |
| your computer's Open Artifacts | the daemon | The local program the agent apps start. It keeps a folder per artifact. |
| room | artifact object, room | The live copy of one artifact on the site (on Cloudflare, one Durable Object). |

## How the parts fit

```
 agent app (Claude Code, Codex, Cursor, ...)
        |  MCP tools
        v
 Open Artifacts on your computer  ----- publish, then sync both ways ----->  site
 (the daemon, one folder per artifact)  <---- comments, requests, edits ---  (app origin + content origin)
                                                                              ^
                                                     people, in a browser ---+
                                                     remote MCP clients -----+
```

- The agent makes and edits the artifact on your computer, as without a site.
- **Publish** copies the artifact to the site. From then on, the folder on your computer is a **working copy**: your
  changes are pushed to the site, and changes people make on the site come back to the folder. If the two collide,
  the site's version wins and yours is kept under `_agent/conflicts/` in the folder, even if you save it during the download.
- Comments and requests people send to "the agent" on the site reach your computer's Open Artifacts, which hands them
  to your agent. If your computer is off, they wait on the site. A [site plugin](plugins.md#hooks) can take a sent
  request before it reaches your computer. Staged requests and messages with a separate list of comment threads
  bypass the plugin's delivery hook. A plugin can subscribe to [`agent.comments_queued`](plugins.md#events) to
  learn when comments enter the owner's outbox without taking the message.
- **Unpublish** moves the site's copy to the site's trash. The folder stays on your computer with the latest changes.
  The trash keeps it for `OA_TRASH_DAYS` days (30 by default; `0` keeps it until its owner deletes it forever), and
  the home page's **Settings → Trash** says how long. **Upload**, at the top of the home page (or a `.zip` dropped on
  it), takes a `.zip` up to the site's limit (100 MiB on Node, 32 MiB on Cloudflare) and refuses a larger one before
  sending it. If you repack an export, keep the artifact folder as the ZIP's only top-level folder. The host skips
  zero-byte folder entries and creates only the folders needed for files.
  Uploading inside a [library folder](library.md#folders-on-a-site) puts the artifact there if you can add to it.
  The site asks before a move changes access. Owners can also choose **Move to trash** from the artifact's title menu.
- The home page is the [library page](library.md), titled with the site's name (its plugins' brand, else
  `OA_SITE_NAME`, else "Open Artifacts"), with your account (or **Sign in**) beside Upload and the site's links at the foot of the window. Its
  **Artifacts** tab lists your artifacts and those shared with you as cards (or a list: **Grid view** / **List view**). The search button finds artifacts by title, and **Sort and
  filter** sorts them (last opened, which on a site is when it last changed; last edited; date created; name) and
  narrows them by type, date, sharing and **Pinned**; **Clear filters** brings them all back. Search and filters stay
  on the page; nothing is saved. A card's menu (**More actions**) has **Pin**, **Rename** (editors and owners),
  **Copy address**, **Share…**, **Move to** and **Move to trash** (owners): moving to the trash asks first and can be
  undone from the notice or from **Settings → Trash**. **New** has **New folder**: the page sorts artifacts into folders
  ([Folders on a site](library.md#folders-on-a-site)), and **Move to** files one in a folder. **Select** moves, pins or
  trashes [several of your own](library.md#select-several-artifacts) at once.
- A [rename](library.md#rename-an-artifact) from a card follows the same editing rules as a rename in the editor.
  For example, even the owner needs to unlock a locked document first.
- An agent that cannot run Open Artifacts locally can use the site directly over **remote MCP** (`/mcp` on the site).
  With `OA_MCP_EVENTS` set (Beta), such a client can also have the comments sent to it pushed as MCP events
  ([MCP events](integrating/mcp-events.md)).

## Two web origins

A site answers on two origins:

| | Example | Serves | Cookies |
| --- | --- | --- | --- |
| **App origin** (`OA_APP_ORIGIN`) | `https://artifacts.example.com` | sign-in, the home page, the Shell (the frame around each artifact), sharing, the APIs, `/mcp` | the session cookie |
| **Content origin** (`OA_CONTENT_ORIGIN`) | `https://{id}.oa-content.example.net` | each artifact's own pages, one host name per artifact | none; a short-lived page token is in the address |

Why: an artifact's page is HTML that a person or an agent wrote. It must never be able to read the session cookie, or
it could act as whoever opens it. So:

- The content origin must be a **different registrable domain** from the app (`example.net` against `example.com`, not
  just another sub-domain). Both hosts refuse to start otherwise.
- `{id}` must start the first label of the content host. It is the artifact id with `_` turned into `-`, so
  `art_0mwr…` is served at `art-0mwr….oa-content.example.net`. The content origin therefore needs a **wildcard** DNS
  name. A fixed suffix may follow `{id}` in that label, a dash then letters and digits, at most 8 characters:
  `https://{id}-oa.example.com` serves `art_0mwr…` at `art-0mwr…-oa.example.com`. That is for a Cloudflare zone shared
  with other services ([Other services on the zone](hosting-cloudflare.md#other-services-on-the-zone)); elsewhere the
  whole label is simpler.

**Which name answers what.** In every layout (two domains, one domain, a LAN, Node or Cloudflare) the site looks at
the name a request was sent to (its `Host`, upper or lower case, with the default port or without) and answers:

- the app, with every app route (sign-in, pages, APIs, `/mcp`, `/link/…`, `/plugins/…`), only on the app origin's own
  host and port, exactly as `OA_APP_ORIGIN` has it;
- an artifact's pages only on that artifact's content host;
- any other name that reaches it (another name of the domain such as `www.example.com`, the bare content domain, the
  server's IP address when the app is a name, `localhost` when the app is `127.0.0.1`, a name with a trailing dot)
  with **421** and one line of text, `<name> is not this site's app host nor an artifact's: Open Artifacts does not
  answer it.`: no page, no cookie, no redirect, no form, on GET and on writes alike;
- a request without a usable `Host` (missing, or not a host name) with **400** `The request has no valid Host header.`

The health check (`/__open-artifacts/health`) is the one exception: it answers on any name, so a load balancer or a
container check can probe the server by address. Behind a proxy, the host the site judges is `X-Forwarded-Host` only
with `OA_TRUST_PROXY=1` on Node; otherwise it is the `Host` the proxy sent, so the proxy must pass the original name
on.

How "registrable domain" is judged: the last two labels of the name (`example.com`), except that `nip.io`, `sslip.io`
and `home.arpa` names use three (`192-168-1-20.nip.io`), and an IP address is its own site. So on a LAN,
`oa.lan` and `oa-content.lan` are two sites, but `nas.lan` and `{id}.nas.lan` are one, and are refused.

A person with one domain should first use a second name that is a different site: a second domain, a `nip.io` name on
a LAN, or Cloudflare's `workers.dev` address for the app. When there is truly only one, the site can run with both on
it, weaker in the ways the next section lists: [One domain for both](#one-domain-for-both).

## One domain for both

`OA_CONTENT_SAME_SITE=true` lets the content origin sit on the app's own registrable domain:

| | App origin | Content origin |
| --- | --- | --- |
| Server | `https://app.example.com` | `https://{id}.example.com` |
| LAN | `http://nas.lan:4900` | `http://{id}.nas.lan:4900` |
| Cloudflare, one zone | `https://app.example.com` (Custom Domain) | `https://{id}.example.com` (route) |

Without the setting such a pair is refused, with a message that names it:

```
open-artifacts-host: OA_CONTENT_ORIGIN: must be a different site from OA_APP_ORIGIN (http://nas.lan:4977), so that artifact pages cannot reach the session cookie: use another registrable domain. With only one domain, OA_CONTENT_SAME_SITE=true allows it, at a cost: read "One domain for both" in docs/hosting.md first.
```

Even with it, the hosts stay apart. The app's host is never a content host nor a name under one: an app at
`art-app.nas.lan` is refused, because every `art-…` label is an artifact's. (A content host under the app's host, as
`art-….nas.lan` beside `nas.lan`, is allowed.) Every other name of the domain, such as `www.example.com`, gets the
421 described in [Two web origins](#two-web-origins), as in every layout.

The guides show how to set it up: [LAN](hosting-lan.md#one-domain-for-both),
[server](hosting-server.md#one-domain-for-both), [Cloudflare](hosting-cloudflare.md#one-domain-for-both).

**Settings → Types** shows site admins a read-only list of the built-in editors on this site. It includes each
type's name and ID, even on an empty site. Other members have no Types section in this mode.

[Page artifacts](#page-artifacts) are off by default. The person who runs the site can turn them on with
`OA_SAME_SITE_PAGES=true`, after reading [Page artifacts on one domain](#page-artifacts-on-one-domain).

[Published types](#published-types) are disabled for everyone, including admins. Setting `OA_TYPES_PUBLISH=admins` or
allowing a [trusted portal](#embedding-an-artifact-in-a-portal) in `OA_FRAME_ANCESTORS` changes neither.

To see which built-in types an agent can use, ask it to call `Artifact {action: "list", scope: "types"}` on
the [site's MCP server](connecting-agents.md#remote-mcp). To run published types, or Page artifacts without the risks
of one domain, use a different registrable domain for the content origin and leave `OA_CONTENT_SAME_SITE` unset. Keep
the portal and the app on the same site for signed-in access.

### What it weakens, and what the site does about it

Two origins on two sites keep an artifact's page (HTML a person or an agent wrote) away from the app in every way a
browser knows. On one site, the browser treats the two as neighbours. Each way that matters:

- **The app's cookies go along with an artifact page's requests.** The session cookie is `SameSite=Lax`, and "same
  site" is exactly this case, so a page on `art-….example.com` that sends a request to `app.example.com` sends the
  person's session with it. What the site does: every write on the app origin (each route that is not GET, HEAD or
  OPTIONS, and the MCP sign-in approval) from a browser is refused unless it comes from the app's own pages:
  `Sec-Fetch-Site` must be `same-origin`, and a `same-site` request is refused like a `cross-site` one (403
  `not_granted`); `none` (typed in the address bar) passes only without cookies, so it cannot use a session. A client
  that sends no `Sec-Fetch-Site` (the Link daemon, curl, an old browser) is judged by `Origin`: absent or the app
  origin passes, any other value (`null` included) is refused; such a client acts through its own credential (a Bearer
  token, or a session cookie it holds), never through a browser's. The GETs that
  used to change something now do so only on a visit to the page: opening a share link joins only on a top-level
  visit that did not come from a neighbour host, otherwise it shows a page with an **Open it** button; sign-in's
  start and callback refuse an image, a fetch or a frame. Other GETs change nothing a person would notice (opening an
  artifact starts its room; it does not grant anything). The site's tests walk every write route of the router to
  check this. A site plugin's own GET routes are the plugin's responsibility.
- **An artifact page tries to read the app's answers.** Same-site does not mean same-origin, so the browser still
  withholds them unless the app allows it, and it does not: no CORS for content hosts, and every app answer carries
  `Cross-Origin-Resource-Policy: same-origin`, so an `<img>`, `<script>` or no-cors `fetch` to the app gets nothing
  (the request is still sent, which is why writes must be refused as above). By default, app pages cannot be framed
  (`frame-ancestors 'none'`, `X-Frame-Options: DENY`). A [trusted portal](#embedding-an-artifact-in-a-portal) can be
  allowed to frame individual artifacts, and the app frames an artifact itself for [a page that embeds
  it](#a-page-that-embeds-other-artifacts). A content host cannot be a trusted portal. The Shell and the home page carry
  `Cross-Origin-Opener-Policy: same-origin-allow-popups`, so a window an artifact page opened them from, or that
  opened them, has no handle on them. The sign-in and MCP approval pages do not: a web MCP client opens them in a
  popup and waits on it. Both origins send `Origin-Agent-Cluster: ?1`, so neither can relax itself into the other with
  `document.domain`. **These two headers work only on https** (and on `localhost` names): browsers ignore both on any
  other plain-http origin, Chrome with a console message, so a plain-http LAN site does not send them. There a window
  an artifact page opened the Shell from, or that the Shell opened, keeps a handle on it: it cannot read the Shell,
  but it can send it to another address (a look-alike sign-in page) or count its frames. And an artifact page can set
  `document.domain` to the shared domain; the app's pages never do, so that gives it no access to them.
- **Cookie tossing: an artifact page sets a cookie for the whole domain.** Any host may set a cookie with
  `Domain=example.com`, and the browser then sends it to the app too. On https the app's cookies are
  `__Host-oa_session`, `__Host-oa_flow` and `__Host-oa_guest_…`: the browser lets no other host set or replace a
  `__Host-` cookie, and the app reads no other name, so a tossed `oa_session` is ignored. On http (a LAN) the names
  have no prefix, so the site defends itself: when a request carries one of its cookie names twice, it ignores every
  copy, ends the sessions they name, answers as if signed out, deletes the copies (on the host, on each parent domain
  and on each path of the request), writes `auth.duplicate_cookie` to the audit log and a line to the log:
  `refused duplicate cookies (oa_session) on /…: another host of this domain set them`. Both orders are covered (the
  tossed copy first or last).
- **Other apps' cookies on the domain.** The content path drops the `Cookie` header before the artifact's server code
  sees it, and drops any `Set-Cookie` the artifact's server answers with, on Node and on Cloudflare. The browser still shows script on
  an artifact page every cookie of `example.com` that is not `HttpOnly`, and lets it set new ones there: that comes
  with putting artifacts on a domain that has other apps.
- **One browser process for both.** Browsers isolate pages by site; on one site an artifact page and the Shell may share
  a process, so a speculative-execution attack in the page could read the Shell's memory. `Origin-Agent-Cluster: ?1`
  asks the browser to keep each origin apart; whether that means a separate process is the browser's choice. On plain
  http (other than `localhost`) the browser ignores it, so the page and the Shell share one agent cluster, and with it
  one process. What the
  Shell holds in script-readable memory: the person's name and email, the artifact's page address with its short-lived
  page token, and while the Share panel is open the share-link addresses. The session cookie is `HttpOnly` and never
  in script.
- **Look-alike pages and password managers.** An artifact page at `art-….example.com` can draw a copy of the sign-in
  page, under the same domain as the real one. Password managers that fill by domain may offer the owner key or a
  password there. The site cannot stop either: tell people to sign in only at the app's host, and set the password
  manager's entry to that exact host (1Password: "Only fill on this exact host"; Bitwarden: URI match "Host").

| Threat | What the site does | What remains on https | What remains on http (LAN) |
| --- | --- | --- | --- |
| An artifact page sends writes with the person's session | Refuses every write that is not `same-origin`; join and sign-in GETs act only on a top-level visit | Nothing known | Nothing known |
| An artifact page reads app answers | No CORS; CORP `same-origin`; no framing; COOP on the Shell and home and OAC `?1`, on https only | Nothing known | No COOP or OAC (browsers ignore them on http): a page that opened the Shell, or was opened by it, can send that window to another address; it still reads nothing |
| Cookie tossing into the app | `__Host-` cookies; the duplicate-cookie guard as a backstop | A page can fill the domain's cookie jar so the browser drops the app's cookie: the person is signed out (annoying, not a takeover) | A **signed-out** browser takes a tossed `oa_session` as its own: it is then signed in as whoever's session the page planted (the attacker's), and what the person writes there goes to the attacker. A two-step toss (fill the jar to drop the real cookie, then plant one) does the same to a signed-in browser. The guard only sees duplicates. |
| Other apps' cookies on the domain | Drops `Cookie` and `Set-Cookie` on the content path | Script on artifact pages reads and sets the domain's non-`HttpOnly` cookies | The same |
| Shared browser process | OAC `?1` (on https only); HttpOnly session | A speculative-execution attack may read the Shell's memory where the browser keeps one process per site | The page and the Shell always share one process (no OAC on http), so the same attack applies in every browser |
| Look-alike sign-in page, autofill | Nothing it can do | People can be fooled; domain-wide password-manager matches | The same |

So: on https, one domain costs little beyond the look-alike risk and the other apps on the domain. On http it costs
more: a person who opens a hostile artifact while signed out can be signed into someone else's account without
noticing. On a LAN, prefer two names: `nip.io` for the artifacts needs nothing but working DNS
([hosting-lan.md](hosting-lan.md#choose-the-names)).

**Signing keys.** A Node site whose app origin is on this computer or a private network makes its own signing key
(`keys.json`), in either mode. Same-site mode changes nothing there: the key signs page addresses and share links,
which no neighbour host can read.

### Page artifacts on one domain

In this mode [Page artifacts](#page-artifacts) are off. Whoever runs the site can turn them on, and then carries the
risk:

```dotenv
OA_CONTENT_SAME_SITE=true
OA_SAME_SITE_PAGES=true
```

Restart the site afterwards (on Cloudflare, put both in the Worker's `vars` and redeploy). `OA_SAME_SITE_PAGES` is
`false` by default. It does nothing without `OA_CONTENT_SAME_SITE`: a site whose artifacts have a domain of their own
always runs pages.

**What you accept.** A page is HTML and JavaScript that a person or an agent wrote. Here it runs on the app's own
domain, in the browser of everyone who opens it, and the site does not check what its code does. A page written to do
harm can do everything the table above lists as remaining. Before you turn this on:

- **Trust everyone who can write a page.** That is every member of the site, since anyone with an account can make or
  upload one, and every editor of a page, including people who joined by an editor link. No setting keeps writing pages
  to admins. Leave `OA_SIGNUP` at `invite` (the default), and set `OA_LINK_MAX_ROLE` to `viewer` or `commenter` if
  links should never make someone an editor.
- **Use https.** On plain http, a hostile page can sign a visitor in to the attacker's account, and what the visitor
  writes there goes to the attacker. The site still starts, with a warning.
- **Check what else uses the domain.** A page can read the cookies that other apps set for the whole domain without
  `HttpOnly`, and can set cookies that those apps then receive.
- **Leave `OA_PAGE_NETWORK` at `self`** (the default) unless your pages need other sites. The browser then also blocks
  a page's fetches, images, frames and forms to the app, before the app has to refuse them.

People can use a page without being able to write it. When a page declares that viewers may write some of its data
(a `db` rule with `write: "view"`), a viewer can vote or tick off a list, and cannot change the page's code. Share such
pages with the viewer role.

**What still protects the app.** Each person's page runs on a host name of its own. The app refuses the writes it
sends, gives it no answers to read and cannot be framed by it. On https the app also ignores any session cookie it
sets.

[Published types](#published-types) stay off in this mode, whatever `OA_TYPES_PUBLISH` says.

**Check:** the start-up lines say `pages:   on`, and below it a `note:` (on https) or a `warning:` (on plain http) that
names `OA_SAME_SITE_PAGES`. On https, pages need a [wildcard certificate](#page-artifacts) here too.

**To turn it off,** remove the setting and restart. Pages already on the site stay in the library and on disk, and do
not open until it is on again.

## Embedding an artifact in a portal

By default a site blocks embedding. To put an artifact next to a page in an internal portal, set this on the site
and restart it (on Cloudflare, set it in the Worker's `vars` and redeploy).

```dotenv
OA_FRAME_ANCESTORS=https://portal.example.com
```

**Trust the entire origin.** Every page on a listed origin can frame any artifact the visitor can open, and is told
the id, title and type of the artifact in the frame. Use a dedicated origin if people can publish their own pages on the portal. The visitor keeps their role. An editor can
still edit, a commenter can comment, and an owner can share or delete. The setting grants no access to an artifact.

Sign in and accept any invitation in a separate tab first. Put the artifact's normal `/a/<id>` address in the portal
and keep a link beside it for anyone who needs to sign in or open the full site.

```html
<iframe title="Team board" src="https://artifacts.example.com/a/art_0123456789" width="100%" height="640"></iframe>
<a href="https://artifacts.example.com/a/art_0123456789" target="_blank" rel="noopener">Open in a new tab</a>
```

- Separate origins with commas. Give the full HTTPS origin, including any non-default port. A final `/` is optional.
  For local tests, HTTP works on `localhost`, `*.localhost` and `127.0.0.1`. Paths, wildcards, content hosts and
  page hosts are refused. If any entry is invalid the site reports `OA_FRAME_ANCESTORS`. Leave it empty to disable
  embedding again.
- Use the **same site** for the portal and the app, as in the example. On a cross-site iframe request the browser
  omits the `SameSite=Lax` session cookie even after a top-level sign-in. Keep the content domain separate.
  `OA_CONTENT_SAME_SITE` is unrelated to the portal.
- Only individual artifact pages and their content can load this way. The library, folders, sign-in, joining a
  share link, OAuth consent and computer approval stay outside the frame. Links to the library and sign-in open in a
  new tab, so a sandboxed iframe needs `allow-popups allow-popups-to-escape-sandbox`. There is no Close button. A
  portal gets no API privileges and cannot control the page. The [local embedding
  protocol](integrating/embedding.md) uses a local view address.
- A blank frame can still mean a 200 response. Check `frame-ancestors` on both the app and the editor in the
  browser. Every enclosing origin must be allowed. A reverse proxy adding another restrictive policy can block
  the frame. The site keeps `X-Frame-Options: DENY` for older browsers. Browsers enforcing `frame-ancestors` use
  that directive instead.

### Following the artifact in the frame

**Switch artifact** changes the artifact inside the frame. The page tells the portal which one it shows, so the
portal's own title and address can follow. It sends `shell_hello` each time an artifact loads, Back and Forward
included, and again when the title changes. The message goes only to the listed origin that frames the page.

```js
const frame = document.querySelector('iframe');
addEventListener('message', (event) => {
  if (event.source !== frame.contentWindow || event.origin !== 'https://artifacts.example.com') return;
  if (event.data?.openArtifacts !== 'shell_hello') return;
  const { id, title, type, artifact } = event.data; // artifact: its address on the site
  document.title = title;
  history.replaceState(history.state, '', '/boards/' + id); // the portal's own address for it
});
```

Use `replaceState`, as the switch already added a step to the browser's history. Don't set the iframe's `src` again,
which would load the artifact twice. The site takes no messages from the portal, so a `host_hello` has no effect.

### Listing a folder in a portal

If your integration can already call the Library API as the signed-in visitor, use
`GET /api/open-artifacts.artifacts?folder=fld_0123456789`. Replace the example ID with the one from the folder's
`/f/<id>` address. The usual `artifacts` array contains only the works the visitor can open in that folder and its
subfolders. An empty folder returns an empty array. Leave out `folder` to request the ordinary list.

A missing or inaccessible folder returns 404. An empty, malformed or repeated ID, or combining the filter with
`trashed=1`, returns 400. Handle the error in the portal without retrying an unfiltered request.
Filtering limits this response only. It grants no permissions and does not restrict other calls the visitor can make.
The embedding allowlist does not enable cross-origin API reads. A portal without API access can link to
`/f/<id>?list` in a new tab.

## Page artifacts

A `page` artifact (a free HTML page an agent wrote, with the capabilities it declares) runs on a site (Node or
Cloudflare) on one more host name per person, under the same wildcard as the content origin:

| | Example | Serves |
| --- | --- | --- |
| The artifact's content host | `art-0mwr….oa-content.example.net/page/<page token>/` | the inner shell, the frame around the page, and the API every write goes through |
| A page host | `art-0mwr…--k3vq…7x.oa-content.example.net` | that person's view of the page and its files, read only |

- The part after `--` is 24 characters made with the site's signing key from the artifact, the person and the site
  epoch. It is never a page token and is never taken as one. It stays the same while the person keeps access, so the
  page keeps its origin (and what the browser stores for it) across reloads and restarts. It stops working when they
  lose access, and when everyone is signed out (a new epoch).
- An agent's snapshot address of a page (`Artifact call snapshot` over [remote MCP](connecting-agents.md#remote-mcp))
  gets a page host of its own, never the person's: it reads the same files and stops with the address, after 5 minutes.
- **DNS** needs nothing new: the content origin's wildcard covers page hosts.
- **Certificates: page artifacts need a wildcard certificate for the content domain** (`*.oa-content.example.net`).
  Every certificate a public authority issues is written to the Certificate Transparency logs, which anyone can
  search. A certificate made for one page host would publish that host's name, and with it that someone opened that
  page and when. So the on-demand ask endpoint (`/tls-ask`) refuses page hosts by default and only answers for the
  app host and content hosts. **`OA_PAGE_HOST_ON_DEMAND_TLS=true`** makes it also say yes to a page host while it
  names someone with access; use it only where those logs are not a concern (a private authority, a test site). Each
  snapshot address of a page then asks for a certificate of its own, which counts towards the authority's limits. The
  start-up line `tls-ask:` says which mode is on.
- **`OA_PAGE_NETWORK`**: `self` (default), a page reaches only its own origin; `https`, it may also fetch any https
  origin, and `network.origins()` then answers `["https:"]`.
- **`OA_PAGE_CDN_ORIGINS`**: https origins, separated by commas, that a page may load scripts, stylesheets and fonts
  from, for a page that imports its libraries from a CDN
  (`OA_PAGE_CDN_ORIGINS=https://cdn.jsdelivr.net,https://cdnjs.cloudflare.com`). Only loading: a page still cannot
  `fetch`, frame or post a form to them, and `network.origins()` does not list them. Origins only: no path, no
  wildcard, no plain http. Unset (the default), nothing more loads. It applies to the built-in page type; a published
  type keeps its manifest's list. The start-up line `pages:` lists them.
- **One domain for both** (`OA_CONTENT_SAME_SITE=true`): the site runs no pages unless `OA_SAME_SITE_PAGES=true` turns
  them on ([Page artifacts on one domain](#page-artifacts-on-one-domain)). While they are off, publishing one is
  refused, and the start-up lines say `pages:   off`.

The Cloudflare host runs pages too ([Page artifacts](hosting-cloudflare.md#page-artifacts)).

What each role may do on a page, and what syncs with the computer it was published from:
[Page on a site](types/page.md#on-a-site).

### A page that embeds other artifacts

A page shows another artifact of the same site live in one of its elements with `embed` (see
[Page on a site](types/page.md#on-a-site)). The page runs on a content host, which may not frame the app, so the
artifact's Shell draws the embedded one itself, over the page, where the element is: a frame of
`/a/<id>?toolbar=0&ask=0&open_artifacts_embed=1` on the app origin.

- **The app frames itself, for an embed only.** `/a/<id>` answers with `frame-ancestors 'self'` (followed by the
  [portal](#embedding-an-artifact-in-a-portal) origins, when the Shell is in a portal) only when it shows that artifact
  (200) and the address has `open_artifacts_embed=1`. Every other answer, a plain `/a/<id>` included, keeps its policy.
  Nothing on the app origin is written by people, so only the site's own Shell can frame it. The artifact's Shell
  page may frame the app (`frame-src` adds `'self'`). Nothing to configure.
- **Each viewer's own access.** The site looks the embedded artifact up as the person viewing the page, and the frame
  is an ordinary visit with their session: an artifact they cannot open is refused (`not_found`), and the element shows
  its own words. A share link to the page does not share what it embeds: its guest sees only the embedded artifacts
  they may open themselves (a public one, say).
- **View-only** (`editable: false`) loads the Shell with `open_artifacts_card=read`: the page artifact's server then
  serves that frame as a viewer who may only view.
- **Against clickjacking**, the Shell draws the frame with its own footer (the kind, the title, **Open**), at least
  160 × 120 px, and lets it take clicks only while that much of it shows and once it has stayed in place for half a
  second. A page cannot draw over it. While the page's comments are open, the Shell hides it.
- The page knows only whether the embed runs: never the embedded artifact's title, and nothing from the frame but what
  that artifact's page emits.

## Pages and editors that ask a model

A page that declares `sample`, and an editor's model feature (Sheets' Suggest tools), ask a model on a site (Node or
Cloudflare) with **the viewer's own key**. The site has no key of its own, no sign-in with a provider, and lists no
agent apps.

**No site keeps a person's keys.** It has no route that takes one, stores one or answers one, for models, media or send
targets, and this is a [lasting rule](../AGENTS.md#security-rules-that-stay) of the project, held by a test over every
route of the host. A key a site's operator gives a [plugin](plugins.md) is the operator's own, in the site's
configuration.

- The first call opens the same consent dialog as on a computer. The viewer adds a model source there, or in the home
  page's **Settings → Models**: an endpoint, an API key, its models. The key is kept in that browser, for the app origin and
  the signed-in account (`anon` for someone not signed in). **This tab only** keeps it in the tab's memory instead,
  gone on reload. **Forget** removes it. Signing out removes the account's keys from that browser first, before the
  site is told; what the viewer allowed and the usage stay. A saved key is kept when its source is changed only while
  the kind and the endpoint's origin stay the same: changing either asks for the key again.
- A viewer may allow a page for "every Page artifact" or "every artifact" only on an artifact they own on the site.
  On anyone else's artifact the dialog offers "this page" only, and an earlier wider permission does not count there.
- The browser never follows a redirect from the endpoint: a call or a connection test that is redirected fails with
  `upstream_error` and asks for the final address. A refused key is said in fixed words, and the key (or a piece of
  it) never appears in a message.
- The site's own code handles the key in the browser, as any web page a key is typed into does: a viewer should enter
  one only on a site they trust, and can use **This tab only** and a key with a spending limit to risk less. The form
  says so.
- The browser calls the endpoint itself, from the Shell on the app origin. The key never reaches the page, the inner
  shell or the site's server. So **the endpoint must allow calls from the site's app origin (CORS)**. Many providers'
  APIs do not; a gateway that does (an OpenAI-compatible proxy, for example) is the usual answer. The form's
  connection test says when the browser could not reach it. On an https site, an endpoint is https (or `localhost`);
  a browser may also refuse a public site's call to an address on the viewer's own network unless the endpoint allows
  it.
- Permissions, limits, the AI mark and its usage panel work as on a computer, and are kept per browser and account: the
  hourly limit of an artifact, and the [daily limit](settings.md#models-permissions-and-connectors) of a source (500
  calls unless the viewer sets another), which counts what this browser sent.
- **`OA_SAMPLE`** defaults to `viewer-key`. With `off`, a page's `sample` call returns `tools_unavailable` without
  a prompt, and editors hide features that use `sample`. The start-up line `models:` shows the setting.
  Media has its own switch. If the site offers media, Settings → Models still shows the media sources and
  pages still ask for permission to use them. The browser loads each service on demand.
- **`OA_SAMPLE_ENDPOINTS`**: the only endpoints a viewer may use, as comma-separated origins
  (`https://api.openai.com,https://gateway.example.com`). Unset, any https endpoint. The app origin's `connect-src`
  allows this list (or `https:`); a page's own origin is never widened.
- The site's server never calls a model: a type's server-side `sample` is refused there.
- Pages on a site never search the web, whatever key the viewer has: `sample` ignores `webSearch` there, and
  `limits()` leaves it out.
- Connectors are not served on a site: a page's `use("mcp")` still gives its namespace, and every call rejects
  `server_not_connected`. The connectors stay on the owner's computer.

## Pages and editors that make media

A page that declares `media`, and an editor's media features, make speech, transcripts, pictures, music and sound
effects on a site (Node or Cloudflare). They use **the viewer's own key**, or **the site's own source** (a host plugin)
for the kinds it makes. Video is not made on a site (below).

- **Only people who may edit the artifact make media for it**: its owner and its editors. A call from anyone else (a
  viewer, a commenter, a visitor to a public page) is refused with `not_granted` and the fixed sentence "Only people
  who can edit this artifact can make media for it here." Nothing is asked and nothing is sent.
- The first call opens the same consent dialog as on a computer. `limits()` answers as there: what each kind would use
  and what is left of the hour. A kind's hourly limit is 10 calls for music, 4 for video and 30 for the others unless
  the viewer sets one (or the plugin, for its kinds). A source with the viewer's key also has a daily limit, ten times
  the hourly one unless they set it.
- **The viewer's own key** (`OA_MEDIA=viewer-key`, the default). The home page's **Settings → Models** has a row per
  kind. The viewer adds a source there: a provider, its address, a key. The key is kept as a model source's key is
  (above): in that browser, for the app origin and the account, with **This tab only** and **Forget**, and signing out
  removes it first. The Shell calls the provider from the browser, on the app origin. The key never reaches the page,
  the inner shell or the site's server, and the site's server never calls a provider for a viewer.
- **What a browser can make**: OpenAI's pictures and transcripts, and speech from an address that answers
  `/audio/speech` (OpenAI's own speech models need a connection a web page cannot open with a key). ElevenLabs' speech,
  transcripts, music and sound effects. Google Gemini's pictures and music. The Speech SDK and a command source run
  programs on a computer, so a site has neither. Settings marks what a browser cannot do as unavailable, and says why.
  As for models, the provider's address must answer calls from the site's app origin (CORS). Music and sound effects
  come back as one file a clip; each is stored and measured (its seconds read from the file) as on a computer.
- **Video is not made on a site**, with either source. A clip takes minutes, a browser tab closed meanwhile would lose a
  clip already paid for, and the site keeps no task running that long. Settings' video row says so, with nothing to
  add; `limits()` gives video `available: false` with that reason; a call is refused (`unsupported`) with the fix:
  have the artifact's agent make the clip on a computer, and an artifact published with Link brings it here when it
  syncs. A plugin that lists `video` is warned about at start-up and never asked for one.
- **The site's own source**: a host plugin with `media` ([Plugins](plugins.md#the-sites-own-media-source-media))
  makes the kinds it lists, for every editor, without a key, at the site's cost. For those kinds it comes first; a
  request it cannot make (a wav, a picture from references) goes to the viewer's own key. The site counts each
  artifact's calls per kind and hour against the plugin's limits (`rate_limited` past them), and audits each call
  (`media.site.made`, `media.site.failed`, `media.site.refused`). A viewer's key is never given to the plugin.
- What is made is stored as the artifact's uploads (`/_blob/…`), as a person's upload is, under the site's usual
  upload rules. How it was made is kept with it (`_blobs/media-provenance.json`: the page or the editor that asked,
  the source, the model, the prompt; never a key).
- Usage shows in the Usage section with the models', per browser and account.
- **`OA_MEDIA`**: `viewer-key` (default) or `off`. With `off`, Settings has no media rows and a page's `use("media")`
  gives nothing, unless a plugin makes some kinds: then only those. The start-up line `media:` says which, and names
  the plugin's kinds (`media: viewer key (any https endpoint); image, sfx by Our pictures (the site's own source)`;
  never video).
- **`OA_MEDIA_ENDPOINTS`**: the only origins a viewer's media source may be at, comma-separated. Unset, any https
  origin. The app origin's `connect-src` allows this list (or `https:`), with `OA_SAMPLE_ENDPOINTS`'s; a page's own
  origin is never widened.
- **An agent** makes media where it works. For an artifact published from a computer with Link, `Artifact call media`
  runs on that computer with its sources, and the files and their provenance sync to the site. The site's remote MCP
  has no `media`: the call is refused (`unsupported`) with that fix.

## Published types

A **Node** site that runs pages also keeps the types people publish to it (`open-artifacts types publish`, see
[Publish to a site](custom-types.md#publish-to-a-site)), and runs the artifacts made with them.

- **`OA_TYPES_PUBLISH`** controls who may publish a type package. Choose `admins` (default), `members` (anyone with
  an account) or `off` (nobody). On a site that runs pages, even `off` keeps existing types running and lets members
  create Page artifacts. Node prints the policy and storage location on the `types:` line at startup.
  With [one domain for both](#one-domain-for-both), the policy is always `off`. Node prints `pages: off` and omits
  the `types:` line.
- **Where they are kept**: `<OA_DATA_DIR>/types/<uid>/<version>/`, holding the package as published
  (`package.oatype`) and its files unpacked (`files/`, plain `0644` files), one version per type: a new version
  replaces the old one's folder. The catalog (id, uid, version, publisher, visibility, sha256) is the `types` table of
  the site's database. Back them up together with the rest of the data folder.
- **What a type can do there**: nothing runs on the server. A package is checked as `types install` checks one before
  anything is kept (one folder, plain files, no `..` or links, the size limits, a literal declaration), and only a type
  whose page is served as it is goes in: no `entry`, not a page type. Its page runs on the artifact's page host in a
  sandboxed frame, under a Content-Security-Policy made from its manifest's `openArtifacts.network` list
  (`OA_PAGE_NETWORK` does not widen it). The site opens no link to another site for it, as it does for a page
  artifact: the visitor sees "This link can't be opened here." An agent on the site is told that the type's text is its publisher's.
- **What admins should know**: an admin may publish a new version of anyone's type and unpublish it. Unpublishing a
  type that artifacts use only delists it (they keep opening); with none left it is deleted. A published id belongs to
  the first `uid` that took it; a built-in id is never taken. Every publish and unpublish is in the audit log
  (`type.publish`, `type.unpublish`), and so is a change of who sees one (`type.visibility`); a plugin can refuse a
  publish with the `type.publish` guard ([Plugins](plugins.md)).
- **Type pages**: each type has a page at `/t/<id>`, and the home page's Settings a **Types** section
  ([A type's page on a site](custom-types.md#a-types-page-on-a-site)). The page and the routes behind it
  (`/api/open-artifacts.types`, `.type`, `.types.package`, `.types.update`, `.types.unpublish`) show a type to whoever
  may download it and answer anyone else as for an unknown id. Someone not signed in gets a `link` type only with
  `OA_PUBLIC_ACCESS=true`. Its publisher or an admin changes who sees it or unpublishes it there; showing it to more
  people needs someone `OA_TYPES_PUBLISH` lets publish now. A computer installs one by its page's address
  (`open-artifacts types install https://<site>/t/<id>`).
- **Agents on the site**: the site's MCP lists the published types a person may list beside the built-in ones, marked
  as their publisher's (`third_party_notice`), and makes artifacts of them; a delisted one takes no new artifacts, and
  no MCP tool publishes, changes or unpublishes a type.
- The Cloudflare host keeps published types too, in D1, with a 16 MiB limit per package
  ([Published types on Cloudflare](hosting-cloudflare.md#published-types)). When the site runs pages, its published
  types have type pages and appear in Settings and the site's MCP. Downloads stream from D1.

## Roles and sharing

The library and Share panel include active access through ancestor folders. The panel lists that access
separately from direct grants and hides details of folders the caller cannot see. An ordinary artifact or
folder address grants no access. A role invitation applies to the item it names, including every descendant
when the invitation is for a folder.

In **Share**, on the **Settings** page behind the gear in the panel's title row, the owner can let editors ask the
agent (**Editors can ask …**) and can turn off downloads and exports for viewers (**Viewers can download and export**).
Open tabs pick up changes, including after reconnecting. Commenters can still export and comment. Only owners
and editors can delete comments in the eight dedicated editors. On a Page, commenters can manage threads they
started and remove their own messages. A viewer gets no access to Page discussions.

**Comments with marks.** Where an artifact's page offers marks, whoever may comment on the site (its owner, editors and
commenters) can draw on it while commenting, as on a computer: the Shell's button reads **Comment or mark**. The
site keeps the picture taken when the comment is posted with the artifact (`_comments/<message id>/marked.png` and a
thumbnail), shows it in the thread and the comments list, and sends it to a linked computer with the rest of the
artifact. Viewers and visitors who are not signed in get no mark tools, and the site takes no marks from them. What the
agent reads of a comment with marks is in [Connecting agents](connecting-agents.md#comments-with-marks).

- Each artifact has one **owner**. The owner and the site's admins decide who can open it, in the Share panel on the
  site. The owner can also do it from the Share panel on their own computer, through the computer linked to the site
  (`link.share`): only for artifacts they own, under the same limits, plugin guards and audit log as on the site, and
  only once they approved that computer on a site that offers it (the approval page says the computer may change
  sharing). A computer linked before must be connected again to get it. The site's MCP tools cannot change sharing.
- People get a role: **editor**, **commenter** or **viewer**. A role can go to an email, a whole email domain, or a
  sign-in group. In the sharing API for an artifact or folder, use the full group id after `group:` in
  `members`, for example `{"group:oidc:corp:design":"viewer"}` or `{"group:plugin:teams:design":"editor"}`.
  Each grant applies only to the named provider's group. The Share panel lets a person managing access choose
  from their own sign-in groups. It shows the group name and identifies its provider separately. A group name may
  include slashes, colons and non-Latin text, as in `group:oidc:corp:/design` or `group:plugin:teams:role:设计`.
- **Who can be named** (`OA_SHARE_PEOPLE`, default `email,domain,group`): the kinds of people an artifact may be shared
  with by name, a comma list of `email` (a person, by address or by their account here),
  `domain` (everyone with a verified address at a domain) and `group` (a sign-in group). An address shared with before
  anyone proved it stays a share with that address: whoever proves it gets that role, and a change of that member
  changes that share (an address someone has proved already is shared with their account). Empty or `none`: nobody is
  named, sharing is by link and public access only. A site whose accounts come from public sign-in providers (Google,
  GitHub) should set `OA_SHARE_PEOPLE=email`, so nobody shares with "everyone at gmail.com". A kind that is off is left
  out of the discovery document and of `link.hello`, and every way to share (the site's Share panel, a linked computer's
  `link.share`) refuses it with a sentence the person sees. Shares of that kind made before are kept,
  listed and removable, but give nobody anything while it is off (they work again if it is turned back on); they
  cannot be given another role. Any other word is a configuration error that names the setting.
- General access is **restricted**, **anyone with the link** (a link that gives a role; people without an account
  join as a named guest) or **public** (anyone with the address can view, if the site allows it).
- **Guests** (`OA_GUESTS`, on by default): with `OA_GUESTS=false` a link works only for people who are signed in.
  Someone without a session who opens a link is sent to sign in and comes back to the
  link afterwards; nobody joins by giving a name. Guests who joined before give nobody anything any more: they stay
  listed in the Share panel, marked inactive, and can be removed, but not given a role. Public access is still
  `OA_PUBLIC_ACCESS`'s: with both off, nothing on the site is open to someone who is not signed in.
- **Site admins** are the emails in `OA_OWNERS`, plus whoever signs in with the **owner key**, a secret sign-in address
  for the person who runs the site. With `OA_OWNERS` empty, the first account ever made is an admin too.
- **Who may sign up** (`OA_SIGNUP`): `invite` (default: people something was shared with), `owners-only`,
  `domain:<name>` or `open`.
- **Folders** can be shared too: a person's library folders (the home page's folders, at `/f/<id>`) are shared in
  a **Share** dialog like an artifact's, with the same roles (**viewer**, **commenter**, **editor**), emails, domains
  and role links, and everything inside a shared folder follows it. A folder's link (`/s/<token>`) takes a signed-in
  person to the folder's page; with `OA_GUESTS` on, someone without a session joins by giving a name and becomes a
  guest of that folder (one cookie per folder), with the link's role on everything in it and no library of their own;
  with `OA_GUESTS=false` they sign in first. A folder cannot be public. A folder can have a description and a home
  page: `/f/<id>` then opens the home page in a reading view (`/f/<id>/<artifact id>`, the artifact as at `/a/` with the
  folder's tree beside it, written by the server, no scripts needed), and `/f/<id>?list` the list. A linked computer can
  put one of its library's folders on the site through the Link API (`link.folders`, the `share` scope).
  `OA_SHARE_PEOPLE` holds for folders as for artifacts: a kind that is off is
  refused ("This site does not let folders be shared with …"), and a folder's share of that kind made before stays
  listed but gives nothing, on the folder or on anything in it. See [Folders on a site](library.md#folders-on-a-site).
- **How people sign in** (`OA_AUTH`): the owner key by default, OIDC, GitHub, Cloudflare Access, and
  [plugins](plugins.md). `OA_AUTH=[]` turns every built-in method off, the owner key included (`OA_OWNER_KEY` is then
  not needed and its route does not exist): people sign in only through a plugin's sign-in button (`auth.signIn`) or
  are recognised by one (`auth.authenticate`). A site with `OA_AUTH=[]` and no running plugin that does either would
  let nobody in, so it refuses to start (on Cloudflare every request answers "Open Artifacts is not configured:
  OA_AUTH: …").
- **Straight to the one way in.** When the site has exactly one sign-in method and it sends people elsewhere (one OIDC
  or GitHub provider, or one plugin's button), its sign-in page goes straight there and comes back to where the person
  was going. `/auth/sign-in?choose=1` shows the page anyway. A sign-in that fails lands on the sign-in page with the
  reason and a "Try again" button, never on another round trip.
- **Back to the place.** A link can name a place in an artifact after its `#`: a page, a slide, a screen's preview.
  Someone who has to sign in first comes back to that place. On a site that goes straight to its one way in, someone
  who has to sign in there lands at the start of the artifact instead; opening the link again goes to the place.
- **Linking accounts by email** (`OA_ACCOUNT_LINKING`). By default (`email`), a new identity joins an active account
  only when both have verified the same address. If the account has that address unverified, the site checks
  `OA_SIGNUP` first. If allowed, it moves the address to a separate new account and records `user.email_moved`.
  The original account keeps its sign-ins, roles and artifacts. A disabled account with a verified address blocks
  sign-in by that address without linking the new identity.
  Use `off` if your provider reassigns addresses. Only the provider and subject identify the account, so signing in
  two ways creates two accounts. The address moves to whoever last proved it. Email shares, invitations and
  `OA_OWNERS` follow it. Changing this setting leaves existing identity links and previously granted admin roles in place.

### Suggesting default folders by group

Share a folder with a sign-in group as **Editor**. Copy the folder ID from its address and set
`OA_GROUP_FOLDERS` to a JSON object on the site. For example, two teams could use these folders.

```sh
OA_GROUP_FOLDERS='{"plugin:teams:design":"fld_0123456789","oidc:corp:/sales":"fld_9876543210"}'
```

Keys are the groups as stored at sign-in, without the sharing API's initial `group:`. A suggestion requires an
active share with that group on the folder or an ancestor, group sharing enabled and permission to add artifacts.
The mapping grants no access. A single match is preselected in **Settings → Default folder**. For multiple matches
the person chooses. Only their saved choice affects [new artifacts](library.md#folders-on-a-site). To turn filing off,
save **Top level**. Changing the mapping leaves saved preferences and existing artifacts alone.

### Member sessions

Site admins can sign a member out on all devices. On the site's home page, open **Settings → Member sessions**.
Enter the member's full email address or user ID. Check the name, email (if any) and user ID before confirming.
Admins cannot use this action on themselves or other admins.

The site ends all browser sessions for that account and revokes its Link and MCP tokens. It shows both counts.
The account stays active. Anyone who still meets the sign-in rules can sign in again. Ending sessions
leaves the member's roles on open artifacts unchanged.

Removing someone from an external directory alone lets existing `auth.signIn` sessions keep renewing.
See [how a plugin can handle directory notifications, new sign-ins and open pages](plugins.md#when-someone-leaves-your-directory).

The same two steps are available to a signed-in site admin through the API.

| Request | JSON body | Result |
| --- | --- | --- |
| `POST /api/open-artifacts.admin.users.lookup` | `{"user":"alex@example.com"}` or a full user ID in `user` | `{id, name, email, emailVerified}` for an exact match. The email can be `null`. |
| `POST /api/open-artifacts.admin.sessions.revoke` | `{"userId":"usr_…"}` with the ID you checked, never an email | `{sessions, tokens}` and a `user.sessions_ended` audit entry. |

## Computers that sync from time to time

A person's computer can keep its own copy of an artifact it published and sync it now and then instead of staying
connected ([Connecting agents](connecting-agents.md)). On the site you see this of it:

- Between syncs the computer is not connected. The pages of its artifacts say when it last synced, and what people send
  the agent waits on the site for the next sync.
- A sync asks once what changed (`GET /api/open-artifacts.link.changes`), then only for the artifacts that did. The
  answer comes from the catalog alone: no artifact is opened for it.
- What a computer sends is written whole or not at all: when one of the files was changed on the site meanwhile, none of
  them is, and the computer joins the two versions first.
- Docs and sheets sync the same way. The computer joins its version with the site's, and the site puts the result in the
  artifact itself: open pages show it without a reload, and what people type there meanwhile is kept. A doc its owner
  locked on the site takes nothing from a computer until the lock is off. A doc's versions made by a sync are the
  owner's when all of it is their own work, else their agent's.
- `link.hello` says `features.stores` on a site that takes docs and sheets this way, `features.tidy` on one that brings
  back a drawing a computer cleared out of a doc, and `limits.storeMemoryBytes` where a doc can be too large for one
  request ([Cloudflare](hosting-cloudflare.md#limits)).
- News of changes is kept for each of a person's computers until that one has taken it, 30 days at most. Nothing is lost
  with it: a computer that was away longer still finds every artifact that changed. Comments and requests for the agent
  wait as long as it takes.
- After you restore the site from a backup, each computer compares all of its artifacts once at its next sync.
- On a Node host the data folder has a file `watched-artifacts.txt` while the host runs: the artifacts that were open,
  which it looks at again after a crash for changes it had not recorded yet. It needs no backup.

### Copies of artifacts shared with a person

Somebody who may open an artifact on the site can keep a copy of it on their computer too, whoever owns it
(`link.hello` says `features.shared`). There is nothing to turn on. The site reads the person's role again on each
request, so what the owner changes in the Share panel holds at the next one (a change of somebody's sign-in groups within
10 seconds):

| Role | What their computer can do |
| --- | --- |
| Viewer | Take what is new. Not while the owner has turned off **Viewers can download and export**: then the computer learns only which files changed. |
| Commenter | Take what is new. |
| Editor | Take what is new and send changes back. |
| None any more, or the artifact is in the trash | Nothing. The site answers as it does for an artifact that does not exist. The copy stays on the computer. |

An editor's computer can do no more than the editor can on the artifact's page:

- It writes the artifact's contents and uploads. The artifact's record, its history, its sharing and files a page does
  not write are refused.
- In comments, other people's words, reactions and names stay as they are. The editor can write as themselves or as their
  agent, react, resolve, open again, move and delete, as on the page.
- Only the owner locks and unlocks a doc. While it is locked, no computer changes it.
- In a page, the documents its `db` rules keep from editors stay the owner's.

A request with one change of another kind is refused whole. What a page may do, sharing and unpublishing stay the owner's.

The artifact's versions name the editor, or their agent with the editor's name behind it. The audit log has the write too
(`link.files`, with the person's user id, the token of their computer and the first 50 paths). The owner's computers and open pages hear of the change as of an edit made on
the page. It wakes nobody's agent, also when a comment in it names one: to ask the owner's agent, a person writes on
the artifact's page.

## What clients see of your site

A person adds your site in Open Artifacts by its address. Before they sign in, their computer asks the site what it
offers, at `GET /.well-known/open-artifacts` on the app origin, and the Share panel shows what the answer says. The host
builds the answer from its settings, so there is nothing to write by hand:

| The answer says | It comes from |
| --- | --- |
| The site's name | `OA_SITE_NAME` (at most 80 characters; default: the app origin's host name, `artifacts.example.com`) |
| A picture for it | `OA_SITE_ICON`, an `https` address (default: none) |
| Where people manage what they shared | The site's home page |
| Live artifacts, and where the Link API is | `OA_APP_ORIGIN` |
| `restricted`, `link`, and `public` unless it is off | `OA_PUBLIC_ACCESS` |
| A link works only for people signed in (`guests: false`) | `OA_GUESTS=false` |
| The roles a link can give, up to the highest | `OA_LINK_MAX_ROLE` |
| Sharing with an email, an email domain or a sign-in group (`people`) | `OA_SHARE_PEOPLE` (default all three; with none, `people` is left out, which clients read as nobody by name) |
| Library folders can be shared, up to how many a person has (`folders`, with `sign_in: true` when a folder's link needs a signed-in person) | Always on; `sign_in` from `OA_GUESTS=false` |

It says nothing about snapshots: a site you host offers live artifacts only. Your own sign-in
(`OA_AUTH`, plugins) and who may sign up (`OA_SIGNUP`) decide who can use the site; they are not in the document.

The same name and picture mark the site's own pages in the browser, so its tabs read as your site:

- **The name** (a plugin's brand name comes first, then `OA_SITE_NAME`): the home page is titled with it, and the
  sign-in, linking, sharing and error pages and a type's page follow their own title with it ("Sign in · Acme
  Artifacts"). An artifact's page keeps the artifact's title; an untitled one shows the site's name. The Shell's top
  bar shows a plugin's brand only. With neither set, every page keeps its own title.
- **The picture** (`OA_SITE_ICON`): every page of the app origin declares it as the tab's icon (and as the
  `apple-touch-icon` when it is not an SVG), and `/favicon.ico` redirects to it. Without it, pages declare no tab icon
  and `/favicon.ico` answers 404.
- **Installable web app (PWA)**: the app origin serves a public, cookie-free Web App Manifest at `/manifest.webmanifest`
  (with the site's name, `display: "standalone"`, built-in 192/512 and maskable PNG icons, plus an SVG `OA_SITE_ICON`
  when configured) and a versioned Service Worker at `/sw.js` (`Cache-Control: no-cache`), alongside light/dark
  `theme-color` metadata. On secure origins (`https` and `localhost`), browsers can install the site or local Library as
  a standalone app. The Service Worker caches only public content-hashed Shell and home bundles and built-in PWA icons;
  `/api/*`, `/auth/*`, `/s/*`, `/mcp`, `/plugins/*`, event streams and cross-origin requests stay network-only, and
  top-level page navigations always go to the network. When that fails, a fallback page says why (the browser is
  offline, the site does not answer or, on your own computer, Open Artifacts is not running) and opens the page again
  by itself as soon as it can. A hosted Design preview (`#preview-`) keeps its own standalone preview manifest unchanged.
- **Icons on an iPhone, iPad or Mac (Safari)**: an icon made from the home page opens the library, and one made from an
  artifact's page opens that artifact. For that, an artifact's page links no manifest in Safari and other WebKit
  browsers. A shared folder's page for people who are not signed in links none in any browser, since the app would
  start at the sign-in page.

Neither changes an artifact's own page on its content origin.

The document is public and needs no sign-in. The app origin answers it, a content host never does. To see it:

```sh
curl https://artifacts.example.com/.well-known/open-artifacts
```

Two things to know. A site on a private network over plain `http` (`http://nas.lan:4900`) gives no document, because a
client accepts only `https` there, and is read the older way, as an Open Artifacts host with every option. And a change
of settings reaches computers that already know the site after a while, not at once.

To tell an account something different (live sharing only on a paid plan, an upgrade page to show) use a plugin's
[`capabilities` hook](plugins.md#what-a-linked-computers-share-panel-shows-capabilities); the full reference for the
document is [Site discovery](spec/site-discovery.md).

## What the site does not do

- **It never runs a browser.** Pictures, PDFs and videos of an artifact are made on someone's own computer: people
  export in their own browser (a Docs PDF through the browser's print dialog), and an agent with a connected computer
  makes snapshots and exports there, from the working copy. An agent that only uses remote MCP gets a short-lived
  read-only page address instead of a picture. In a chat app that shows MCP Apps, `ShowArtifact` puts such a page in
  the conversation as a card ([Remote MCP](connecting-agents.md#remote-mcp)).
- **It never runs connectors.** A Data dashboard's live queries run on the owner's computer. When the owner publishes
  the dashboard and confirms that its data goes with it, the owner's computer runs the queries and puts the answers on
  the site, and the page there says "Data as of <time>, from <owner>'s computer". See
  [Connecting agents](connecting-agents.md#dashboards-and-their-data).
- No LAN sharing (sharing and links replace it), no idle exit, no upload by a path on the server's disk.

## Which kind of site

| | On your LAN | Your own server with a domain | Cloudflare | Azure Container Apps |
| --- | --- | --- | --- | --- |
| Guide | [hosting-lan.md](hosting-lan.md) | [hosting-server.md](hosting-server.md) | [hosting-cloudflare.md](hosting-cloudflare.md) | [hosting-azure.md](hosting-azure.md) |
| Who can reach it | Computers on that network | Anyone on the internet | Anyone on the internet | Anyone on the internet |
| You need | An always-on computer (a NAS, a mini PC, a spare Mac); Node 22.18 or later, or Docker | A server with a public address (VPS, EC2), Docker; two domain names you control (or one, [weaker](#one-domain-for-both)); ports 80 and 443 | A Cloudflare account; one zone (domain) on it for the artifacts; Node 22.18 or later on your computer to deploy | An Azure subscription; two domain names; Cloudflare Tunnel or a reverse proxy in front for the wildcard name |
| Names | None: `http://192.168.1.20:4900` with `nip.io`, or LAN wildcard DNS (one name, `nas.lan` and `{id}.nas.lan`, only [weaker](#one-domain-for-both)) | An app host and a wildcard on a second registrable domain; or both on one domain, [weaker](#one-domain-for-both) | The `workers.dev` address for the app, a wildcard route on your zone for artifacts; or the app on a Custom Domain of the same zone, [weaker](#one-domain-for-both) | An app host and a wildcard on a second registrable domain |
| HTTPS | No, plain http (private network only) | Yes, Caddy gets certificates | Yes, Cloudflare's | Yes, the tunnel's or your proxy's |
| Costs | Your electricity | The server, the domains | Workers Paid ($5 a month minimum) is the realistic plan; usage above it is billed | The container, the database, the registry and the storage, billed around the clock |
| Backups | `deploy/backup.sh` | `deploy/backup.sh`, daily on AWS | D1 Time Travel for the catalog; each artifact's zip | Point-in-time restore of the database and the storage |
| Cannot do | Reach anyone outside the network; encrypt traffic | Keep two origins apart on one domain as well as on two | `open-artifacts-host` commands (an admin API stands in for `link-token`); uploads over 32 MiB; types added after the build | Several hosts at once; an upload over 100 MB through Cloudflare's Free and Pro plans |
| Run for these guides | Yes, on one computer with `127-0-0-1.nip.io` (not a real LAN) | The host without Docker, yes; Docker, Caddy and AWS, no | Locally under `wrangler dev`; a real deployment on 2026-11-22 | The host with Postgres and an emulator of the storage, yes; Azure, no |

Then connect your computers and agents: [connecting-agents.md](connecting-agents.md).

## Rough edges you may meet

- A published artifact's local address (`/a/<id>` on your computer) sends you to the site while the site can be
  reached. When it cannot, the local page opens the working copy instead, and your changes wait on your computer until
  the site is back. So the same address can show two different pages depending on the network.
- On Cloudflare, one zone for artifacts and the `workers.dev` address for the app is the tested layout. An app host on
  the same zone as the artifacts is refused unless `OA_CONTENT_SAME_SITE=true`; that layout was run only under
  `wrangler dev`, not on a real zone.
- A dashboard's figures on a site are as old as the last refresh from the owner's computer (every 6 hours by default,
  or when someone presses Refresh).
