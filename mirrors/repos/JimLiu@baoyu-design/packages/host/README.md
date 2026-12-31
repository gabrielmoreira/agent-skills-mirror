# Open Artifacts host

The Open Artifacts host is a single Node process that serves artifacts to people over the web. You run it on a server
you control: an EC2 or Lightsail instance, any VPS, or a machine at home. People sign in, open the artifacts shared
with them, edit and comment together, and share by email, group, domain or link. Agents work with the same artifacts
through the remote MCP endpoint, or through a computer's local daemon that is linked to the host.

For your own second device, the local daemon can [serve your library over HTTPS](../../docs/settings.md#open-your-library-over-https) without running a host. A host adds separate accounts, site permissions and availability when your computer is off.

**What the host is:**

- one process;
- one SQLite catalog of users, grants, links and sessions (or a Postgres database);
- one folder of artifacts, in the same layout the local daemon uses (or an Azure Blob Storage container, with copies
  here of the ones in use);
- the same type servers and editors as the local app.

**What it is not:**

- It is not a cluster. Each artifact's live room is in memory, so you run one process per host.
- It runs no code from a type package on the server. The built-in types are the ones in the checkout or the image;
  besides them, while it runs, it takes the page-kind types its people publish to it (`open-artifacts types publish`,
  `OA_TYPES_PUBLISH`; it never fetches one from elsewhere), kept as plain files under `<OA_DATA_DIR>/types/` whose pages
  run restricted on page hosts. Each has a page at `/t/<id>` that a computer installs it from, and the site's MCP makes
  artifacts of them (see [Published types](../../docs/hosting.md#published-types)).
- It never runs a browser (see [Rendering happens on people's computers](#rendering-happens-on-peoples-computers)).

Every command in this guide was run while writing it, except the ones marked **not run here**. Docker, Caddy and AWS
were not available on the machine where it was written.

- [Quick start on your own computer](#quick-start-on-your-own-computer)
- [The two origins](#the-two-origins)
- [Deploy with Docker and Caddy](#deploy-with-docker-and-caddy)
- [Settings](#settings)
- [Without a disk to keep](#without-a-disk-to-keep-postgres-and-azure-blob-storage)
- [Sign-in](#sign-in)
- [Accounts and sharing](#accounts-and-sharing)
- [Getting artifacts onto the host](#getting-artifacts-onto-the-host)
- [Linking a computer's daemon](#linking-a-computers-daemon)
- [Remote MCP](#remote-mcp)
- [Rendering happens on people's computers](#rendering-happens-on-peoples-computers)
- [What else hosted mode leaves out](#what-else-hosted-mode-leaves-out)
- [Upgrades](#upgrades)
- [Backup and restore](#backup-and-restore)
- [Security notes](#security-notes)
- [Troubleshooting](#troubleshooting)

## Quick start on your own computer

You need Node 22.18 or newer. The host runs its TypeScript source directly and uses the built-in `node:sqlite`. On
Node 22 this prints an `ExperimentalWarning`; `NODE_OPTIONS=--disable-warning=ExperimentalWarning` hides it.

```sh
git clone https://github.com/openartifactsai/open-artifacts.git
cd open-artifacts
npm ci
npm run build                      # editors, Shell and home page into dist/

export OA_DATA_DIR="$HOME/.open-artifacts-host"
node packages/host/src/node/main.ts import test-artifacts/whiteboard/elements
node packages/host/src/node/main.ts serve
```

On its first start the host prints the owner's sign-in address, once:

```
Open Artifacts host 0.16.1 listening on http://127.0.0.1:4900
  app:     http://localhost:4900
  content: http://{id}.content.localhost:4900
  data:    /Users/you/.open-artifacts-host

Sign in as the owner (shown this once; `open-artifacts-host owner-key` makes a new one):
  http://localhost:4900/auth/sign-in#key=…
```

Open that address in Chrome or Firefox. Both send `*.localhost` names to your own computer, so the content origin works
without any DNS set-up.

On localhost, or a private network's name (see [On a home or office network](#on-a-home-or-office-network)), the
host makes a signing key itself and keeps it in `<OA_DATA_DIR>/keys.json`. A host on a public domain refuses to start
without `OA_SIGNING_KEYS`.

The other commands:

```sh
node packages/host/src/node/main.ts version
node packages/host/src/node/main.ts owner-key      # replaces the owner key and prints a new sign-in address
node packages/host/src/node/main.ts import <folder|zip> [--owner <email>]
node packages/host/src/node/main.ts link-token --user <email> [--label <text>]   # a token that links a computer
node packages/host/src/node/main.ts link-token --revoke <id>
```

- `owner-key` works while the host is running. The old key stops working at once.
- `import` takes an artifact folder or an [artifact ZIP](#getting-artifacts-onto-the-host). It belongs to the
  owner-key user or to `--owner <email>`. The host creates that user if needed.
- `link-token` makes a Link token for a person (created if missing), for setting up a computer without a browser
  approval: see [Set a computer up in advance](#set-a-computer-up-in-advance).
- Stop the host with Ctrl-C or SIGTERM. It closes its connections and the database, then exits.

## The two origins

The host answers on two origins:

| | Example | What it serves | Cookies |
| --- | --- | --- | --- |
| App (`OA_APP_ORIGIN`) | `https://artifacts.example.com` | sign-in, the home page, the Shell, sharing, `/mcp`, the Link API | the session cookie, `__Host-oa_session` |
| Content (`OA_CONTENT_ORIGIN`) | `https://{id}.oa-content.example.net` | each artifact's own pages, one host name per artifact | none: a short-lived page token in the address |

An artifact's page is HTML that its author or an agent wrote, so it must never be able to reach the session cookie.
That is why the content origin has to be a different registrable domain: `example.net` against `example.com`, not
just another sub-domain. The host refuses to start otherwise, unless `OA_CONTENT_SAME_SITE=true`: then one domain
serves both (`app.example.com` and `{id}.example.com`), weaker in the ways `docs/hosting.md` lists under "One domain
for both". Even then the app's host is never a content host nor under one, and the host answers the app only on the
app's own host name (421 for any other).

In the content host name, `{id}` is the artifact id with `_` turned into `-`. For example `art_0mwr…` is served at
`art-0mwr….oa-content.example.net`.

The app origin also answers `GET /.well-known/open-artifacts`, the site's discovery document: its name (`OA_SITE_NAME`,
`OA_SITE_ICON`), live sharing and where the Link API is, the access levels (`OA_PUBLIC_ACCESS`), the roles
(`OA_LINK_MAX_ROLE`) and the kinds of people an artifact may be shared with by name (`OA_SHARE_PEOPLE`; none: `people`
is left out). It is public, sets no cookie, is readable from any origin, and is never answered on a content host.
`link.hello` gives the same name as `site.name`, so a linked computer can show it before it reads the document. A
plugin's `capabilities` hook adds what one account has, in `link.hello` (never a kind of people the site has off). See [Site discovery](../../docs/spec/site-discovery.md).
`GET /favicon.ico` is answered the same way, ahead of plugins and sign-in: a redirect to `OA_SITE_ICON`, or 404 without it.
So are `GET /manifest.webmanifest` (the web app manifest, with the site's name) and `GET /sw.js` (the Service Worker):
public, no cookie, 404 on a content host. See [Installable web app](../../docs/hosting.md#what-clients-see-of-your-site).

DNS needs two records, both pointing at your server:

```
artifacts.example.com.          A     203.0.113.10
*.oa-content.example.net.       A     203.0.113.10
```

Add AAAA records as well if the server has IPv6.

A `page` artifact uses one more name per person under the same wildcard: the artifact's content host serves the inner
shell at `/page/<page token>/`, and the page itself runs on `art-<id>--<opaque>.oa-content.example.net`, read only. The
opaque part is an HMAC of the signing key over the artifact, the person and the site epoch; it lasts while the person
keeps access. See [Page artifacts](../../docs/hosting.md#page-artifacts) for details. `OA_PAGE_NETWORK` sets what
pages may fetch. `OA_PAGE_CDN_ORIGINS` sets where they may load scripts, stylesheets and fonts from.

With `OA_CONTENT_SAME_SITE=true` the host runs no published types, and no Page artifacts until
`OA_SAME_SITE_PAGES=true` turns them on. That is a risk whoever runs the site takes: a page's code then runs on the
app's own domain, and every member can write one. Read
[Page artifacts on one domain](../../docs/hosting.md#page-artifacts-on-one-domain) first. Only site admins see
**Settings → Types**. It lists the names and IDs of the host's built-in editors, with no management controls.
Agents can list the types available to them by calling `Artifact {action: "list", scope: "types"}` on the
[site's MCP server](../../docs/connecting-agents.md#remote-mcp).

A page that declares `sample` asks a model with
the viewer's own key, which their browser keeps and calls the endpoint with (`OA_SAMPLE`, `OA_SAMPLE_ENDPOINTS`; see
`docs/hosting.md`, "Pages and editors that ask a model").

A page that declares `media` makes speech, transcripts, pictures, music and sound effects for the owner and editors of
the artifact, with the viewer's own key (the browser calls the provider, never this server) or with a host plugin's
`media`, the site's own source, which comes first for its kinds (`OA_MEDIA`, `OA_MEDIA_ENDPOINTS`; see
`docs/hosting.md`, "Pages and editors that make media", and `docs/plugins.md`). What is made is stored as the
artifact's uploads. Video is not made on a site (a clip takes minutes, and a closed tab would lose one already paid
for): a call is refused `unsupported`, saying to make it on a computer, where a Link-published artifact syncs it here.

## On a home or office network

A host on your LAN can run over plain http, without a certificate. Plain http is accepted for these names, judged by
the name as written (nothing is looked up in DNS):

- private addresses: `10.x`, `172.16-31.x`, `192.168.x`, link-local `169.254.x`, IPv6 `fc00::/7` and `fe80::/10`;
- names under `.local`, `.lan`, `.home.arpa` or `.internal`, and one-word names such as `nas`;
- `nip.io` and `sslip.io` names that spell a private address, such as `192-168-1-20.nip.io`.

For any other name, set `OA_ALLOW_HTTP=true` to allow http anyway. Over http the session cookie is `oa_session`
without `Secure`: browsers only keep the `__Host-` prefix and `Secure` over https. Traffic is not encrypted, so use
this only on a network you trust.

The content origin still needs one host name per artifact (`{id}` as the first label), and a bare address cannot do
that. There are two ways to get those names on a LAN.

**Wildcard DNS on the LAN.** If your router or DNS server (dnsmasq, Pi-hole, AdGuard Home, OpenWrt) can answer a
wildcard, point both names at the server, for example in dnsmasq:

```
address=/oa.lan/192.168.1.20
address=/oa-content.lan/192.168.1.20      # also answers *.oa-content.lan
```

```sh
OA_APP_ORIGIN=http://oa.lan:4900 \
OA_CONTENT_ORIGIN=http://{id}.oa-content.lan:4900 \
OA_BIND=0.0.0.0 node packages/host/src/node/main.ts
```

**nip.io, with no DNS set-up.** `nip.io` answers any name that spells an address with that address, so
`art-….192-168-1-20.nip.io` reaches `192.168.1.20`. Use the address itself for the app:

```sh
OA_APP_ORIGIN=http://192.168.1.20:4900 \
OA_CONTENT_ORIGIN=http://{id}.192-168-1-20.nip.io:4900 \
OA_BIND=0.0.0.0 node packages/host/src/node/main.ts
```

This needs the computers on the LAN to reach the public `nip.io` DNS, and some routers block answers that point at
private addresses (DNS rebinding protection): allow `nip.io` there, or use the wildcard set-up. `sslip.io` works the same
way.

Then link each computer to it: `open-artifacts remote add home http://192.168.1.20:4900`. The daemon accepts http for the
same names. For a private-network host it prints a short reminder that the connection is not encrypted; for
`localhost` and other loopback addresses it prints nothing. Any other name over http is refused unless
`--insecure-http` (or `OPEN_ARTIFACTS_REMOTE_INSECURE_HTTP=1`) is given, and then the warning says the token and
everything published cross the internet in clear text.

## Deploy with Docker and Caddy

`deploy/docker` runs the host behind [Caddy](https://caddyserver.com), which gets the certificates and proxies to the
host. **Not run here:** Docker was not installed where this was written, so the image was never built and compose was
never started. The image's file set was checked another way:

1. `deploy/docker/stage.sh` was run.
2. Then `npm ci --omit=dev` ran in a read-only copy.
3. That copy was started with the image's settings, and sign-in and pages were checked through a content host.

```sh
cd deploy/docker
cp .env.example .env          # then fill in APP_HOST, CONTENT_DOMAIN, ACME_EMAIL and OA_SIGNING_KEYS
docker compose up -d --build
docker compose logs host      # the owner's sign-in address is printed here once
```

The image:

- is built from the root `Dockerfile`;
- uses Node 22 LTS and runs as the non-root `node` user;
- keeps everything in the `/data` volume;
- listens on 4900;
- has a health check on `GET /__open-artifacts/health`.

Caddy needs a certificate for every content host. There are two ways to get them, and you pick one in `.env`:

- **On demand (the default, `Caddyfile.on-demand`).** Caddy gets a certificate the first time a content host is
  visited, over HTTP-01.
  - Before it asks Let's Encrypt, it checks with the host's internal `GET /tls-ask?domain=` endpoint. This runs on
    `OA_INTERNAL_PORT`, which compose sets to 4901 and does not publish.
  - The endpoint answers 200 only for the app host and for the content hosts of artifacts that exist and are not in
    the trash, so strangers cannot make Caddy request certificates for made-up names.
  - Let's Encrypt allows 50 new certificates per registered domain per week. Past that, use DNS-01.
- **One wildcard certificate by DNS-01 (`Caddyfile.dns` plus `compose.dns.yaml`).**
  - Set `COMPOSE_FILE=compose.yaml:compose.dns.yaml` and `CLOUDFLARE_API_TOKEN` in `.env`. Compose then builds a Caddy
    with the Cloudflare DNS plugin.
  - For another DNS provider, `Caddyfile.dns` says what to change.

The Caddy configuration does four things:

- forwards the Host header unchanged;
- sets `X-Forwarded-Proto`/`-Host`/`-For`, which the host trusts because compose sets `OA_TRUST_PROXY=1`;
- streams server-sent events without buffering;
- allows request bodies up to 101 MiB, just above the host's 100 MiB limit for uploads and Link pushes.

WebSockets need no extra settings.

`deploy/aws` has a CloudFormation template that makes an EC2 instance with all of this on it. Its README covers the
details. `deploy/azure` has a template for Azure Container Apps, with the catalog in Postgres and the artifacts in Blob
Storage; the guide is [docs/hosting-azure.md](../../docs/hosting-azure.md).

### Without Docker

Run `node packages/host/src/node/main.ts serve` under systemd or a similar service manager. Give it:

- `OA_TRUST_PROXY=1`;
- a reverse proxy that terminates TLS;
- `OA_INTERNAL_PORT` if you want the on-demand ask endpoint.

Your proxy must:

- pass the original `Host`, or set `X-Forwarded-Host`;
- set `X-Forwarded-Proto: https`;
- allow WebSocket upgrades;
- not buffer `text/event-stream` responses;
- keep idle upstream connections for less than 130 seconds. That is how long the host keeps an idle connection open
  behind a proxy; if the proxy keeps them longer, it can reuse one the host has just closed and get a 502.

`packages/host/test/proxy.test.ts` checks all of this through a small proxy written for the test.

## Settings

Every setting is an environment variable. The host checks them all at start-up and refuses to start if one is wrong,
naming the variable and what is wrong with it.

### Addresses and secrets

| Variable | Default | Meaning |
| --- | --- | --- |
| `OA_APP_ORIGIN` | `http://localhost:4900` | The app origin. It must be https unless it is localhost or a private network's name ([On a home or office network](#on-a-home-or-office-network)). It decides the session cookie: `__Host-oa_session` with `Secure` on https. |
| `OA_CONTENT_ORIGIN` | `http://{id}.content.localhost:4900` | The content origin template. `{id}` must start the first label; a fixed suffix of a dash, letters and digits may follow it there, up to 8 characters (`https://{id}-oa.example.com`). It must be a different site from the app, unless `OA_CONTENT_SAME_SITE` is on. The same http rule applies. |
| `OA_CONTENT_SAME_SITE` | `false` | `true` lets the content origin be on the app's registrable domain (one domain for both). The person who runs the site decides, after reading "One domain for both" in `docs/hosting.md`. The app's host must still not be, or be under, a content host (no `art-` label). |
| `OA_SAME_SITE_PAGES` | `false` | `true` also runs Page artifacts while `OA_CONTENT_SAME_SITE` is on. The person who runs the site decides, after reading "Page artifacts on one domain" in `docs/hosting.md`. No effect without `OA_CONTENT_SAME_SITE`: pages always run then. Published types stay off either way. |
| `OA_ALLOW_HTTP` | `false` | `true` allows plain http for any name, not only localhost and a private network. |
| `OA_SIGNING_KEYS` | required, except on localhost or a private network, where `<OA_DATA_DIR>/keys.json` is made | Comma-separated secrets of at least 32 characters each. The first one signs and encrypts; all of them verify. |
| `OA_OWNER_KEY` | none: the host makes one and prints it once | The owner-key sign-in secret, at least 24 characters. When it is set, `owner-key` refuses to run; change the variable instead. |
| `OA_OWNER_NAME` | `Owner` | The name the owner-key user starts with. |
| `OA_SITE_NAME` | the app origin's host | What a client calls this site in its list of sites and on its Share panel (its [discovery document](../../docs/spec/site-discovery.md)); at most 80 characters, one line. The site's pages are titled with it too, after a plugin's brand name ([What clients see of your site](../../docs/hosting.md#what-clients-see-of-your-site)); unset, they keep their own titles. |
| `OA_SITE_ICON` | none | An `https` address of a picture for it, in the same document, declared as the tab icon of every page of the app origin (and, unless it is an SVG, as its `apple-touch-icon`) and where `/favicon.ico` redirects. An SVG is also an icon of the web app manifest. |

To make a signing key:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

To rotate keys, put the new key first and keep the old ones after it. Page tokens last 12 hours, and API calls accept
them for another 24 hours after that, so keep an old key listed for at least a day and a half. Share-link addresses
are encrypted with whichever key comes first and can be read with any key on the list. Remove a key only once nothing
made with it is still needed.

A page that stays open keeps the token it was opened with. After the 12 hours its event stream runs on until it is cut,
and is then refused; its session answer says `ended: true` for those 24 hours, and the page tells the person to reload it
instead of asking for the stream again. `OA_TEST_PAGE_TTL_SECONDS` (1 to 43200) makes page tokens end sooner, to test
that; do not set it on a real site.

### Sign-in, sign-up and sharing

| Variable | Default | Meaning |
| --- | --- | --- |
| `OA_AUTH` | `[{"kind":"owner-key"}]` | A JSON array of sign-in methods; `[]` for none, so people sign in only through plugins; see [Sign-in](#sign-in). |
| `OA_ACCOUNT_LINKING` | `email` | `email` links a new identity to an active account when both have verified the same address. `off` matches only by provider and subject. See [Accounts and sharing](#accounts-and-sharing). |
| `OA_OWNERS` | none | Site admins, as comma-separated emails. They can open and manage every artifact. |
| `OA_SIGNUP` | `invite` | Who can create an account: `owners-only`, `invite`, `domain:<name>` or `open`. |
| `OA_LINK_MAX_ROLE` | `editor` | The highest role a share link can give: `editor`, `commenter` or `viewer`. |
| `OA_PUBLIC_ACCESS` | `true` | Whether an artifact can be made public, meaning anyone with the address can view it. |
| `OA_GUESTS` | `true` | Whether someone who is not signed in can join through a share link by giving a name (a guest). `false`: a link works only for people who are signed in; see [Sign-in, sign-up and sharing](#sign-in-sign-up-and-sharing). |
| `OA_SHARE_PEOPLE` | `email,domain,group` | The kinds of people an artifact can be shared with by name: a comma list of `email`, `domain` and `group`; empty or `none` for nobody. Any other word is a configuration error. See [Accounts and sharing](#accounts-and-sharing). |

### The Node process

| Variable | Default | Meaning |
| --- | --- | --- |
| `OA_DATA_DIR` | `~/.open-artifacts-host` (`~/.open-artifact-host` when only that one exists: a host set up before 0.23) | The catalog (`host.db`), `artifacts/`, and `keys.json` on localhost. The Docker image sets `/data`. One host at a time: a second one on the same folder refuses to start. |
| `OA_DATABASE_URL` | none: `host.db` in the data folder | The catalog's Postgres database (tested on version 17), `postgres://user:password@host:5432/database`. See [Without a disk to keep](#without-a-disk-to-keep-postgres-and-azure-blob-storage). |
| `OA_DATABASE_AUTH` | `password` | `azure` signs in to the database with the Azure managed identity the host runs as; the address then has the identity's name as its user and no password. |
| `OA_ARTIFACTS_URL` | none: `artifacts/` and `types/` in the data folder | The Azure Blob Storage container the artifacts and published types are kept in, `https://<account>.blob.core.windows.net/<container>`, with a folder after it if you like. The data folder then holds copies of what is in use. |
| `OA_ARTIFACTS_KEY` | none: the managed identity | A key of that storage account, for a host that runs outside Azure. |
| `OA_ARTIFACTS_CACHE_MB` | `1024` | About how much of the disk those copies may take. The ones used longest ago go first; an open artifact stays, so it can be more. |
| `OA_PORT` | `4900` | The public port. |
| `OA_BIND` | `127.0.0.1` | The address to listen on. The Docker image sets `0.0.0.0`. |
| `OA_TRASH_DAYS` | `30` | Days an artifact stays in the trash before the hourly upkeep deletes it for good (its folder and catalog rows). `0` keeps it until its owner deletes it from the trash. |
| `OA_TRUST_PROXY` | off | Set it to `1` to honour `X-Forwarded-Host` and `X-Forwarded-Proto` and to keep idle connections for 130 seconds. Only set it when a proxy you run is the only way in. |
| `OA_INTERNAL_PORT` | off | Starts the internal listener with `GET /tls-ask?domain=`. Answers are cached for 30 seconds. |
| `OA_INTERNAL_BIND` | `127.0.0.1` | Where the internal listener listens. Compose sets `0.0.0.0` inside its private network. |
| `OA_ASSETS_DIR` | the checkout's `dist/server` | The built editors, Shell and `support.js`. |
| `OA_UI_DIR` | the checkout's `dist/daemon` | The built Shell and home pages. |
| `OA_TYPES_DIR` | the checkout's `artifact-types` | The host reads each type's `artifact-type.json`, `SKILL.md` and optional `reference/` files here for remote MCP. The `page` folder supplies the page runtime. |
| `OA_PAGE_NETWORK` | `self` | What a `page` artifact may fetch: `self` (its own origin only) or `https` (any https origin too). |
| `OA_PAGE_CDN_ORIGINS` | none | https origins, comma-separated, a `page` artifact may load scripts, stylesheets and fonts from (a CDN), without being able to fetch from them. |
| `OA_TYPES_PUBLISH` | `admins` | Who may publish a type to the site: `admins`, `members` or `off`. Always `off` with `OA_CONTENT_SAME_SITE=true`. Published types live in `<OA_DATA_DIR>/types/<uid>/<version>/`; their pages fetch only what their manifest's `openArtifacts.network` lists. |
| `OA_SAMPLE` | `viewer-key` | Controls a page's `sample` calls and the editor features that use them. With `viewer-key`, each viewer keeps their key in the browser and calls the endpoint directly. With `off`, calls return `tools_unavailable` without a prompt. Media sources and their consent prompts work independently. The start-up line `models:` shows the setting. |
| `OA_SAMPLE_ENDPOINTS` | any https | Comma-separated origins a viewer may use as a model endpoint (`https://api.openai.com,https://gateway.example.com`); the app origin's `connect-src` allows exactly these. Unset: any https endpoint (`connect-src https:`). |
| `OA_MEDIA` | `viewer-key` | Whether a page's `media` and an editor's media features may use a viewer's own key on the site: `viewer-key` (each viewer adds their own key in Settings → Models, kept in their browser; the browser calls the provider, never this server) or `off` (no media rows in Settings; a page has no `media`, except the kinds a host plugin's `media` makes). Only the owner and editors of an artifact make media for it. The start-up line `media:` says which, and names the plugin's kinds. |
| `OA_MEDIA_ENDPOINTS` | any https | Comma-separated origins a viewer's media source may be at; the app origin's `connect-src` allows these (with `OA_SAMPLE_ENDPOINTS`'s). Unset: any https origin. |

### Remote MCP

| Variable | Default | Meaning |
| --- | --- | --- |
| `OA_MCP_ORIGINS` | none | Comma-separated browser origins, besides the app origin, that can call `/mcp`. |
| `OA_GROUP_FOLDERS` | none | JSON map of sign-in groups to [suggested library folders](../../docs/hosting.md#suggesting-default-folders-by-group). Only a person's save enables filing. |
| `OA_FRAME_ANCESTORS` | none | Comma-separated [trusted portal origins](../../docs/hosting.md#embedding-an-artifact-in-a-portal) allowed to frame `/a/<id>` and its content. The visitor keeps their permissions. Use HTTPS and the same site as the app for signed-in access. |
| `OA_OAUTH_CLIENTS` | none | Pre-registered OAuth clients: `[{"client_id":"…","client_name":"…","redirect_uris":["https://…"]}]`. |
| `OA_MCP_EVENTS` | off | Feedback as MCP events (Beta): `/mcp` also serves MCP revision `2026-07-28` with the Events extension. `1` offers `poll` and `push`; a comma-separated list offers exactly those of `poll`, `push`, `webhook`. `webhook` (the host POSTs events to URLs clients subscribe) is on only when named. Another word stops the host with a configuration error. |

## Without a disk to keep: Postgres and Azure Blob Storage

A container platform (Azure Container Apps, Kubernetes, Cloud Run, ECS) gives a container a disk that goes with it, and
starts the new container before it stops the old one. Two settings make the host fit that. Each works on its own:

- `OA_DATABASE_URL` puts the catalog (accounts, sharing, titles, the trash, sign-ins) in **Postgres**.
- `OA_ARTIFACTS_URL` puts the artifacts' files and the published types in **Azure Blob Storage**. S3 is not supported yet.

A new container needs nothing else but its settings: give it `OA_SIGNING_KEYS` and `OA_OWNER_KEY`, and plugins through
`OA_PLUGINS` and files in the image.

**One host is active at a time.** This is for replacing a host, not for running several: an artifact that is open lives
in one process.

- With Postgres, a host holds a lock in the database while it serves. The next one waits for it. Meanwhile it answers
  its health check (`"standby": true`), so the platform goes on and stops the old one, and it holds the requests that
  already come in, for up to a minute. The old one saves everything, lets go of the lock, and the new one opens.
- A host that waits longer than two minutes is no replacement but a second copy. It then fails its health check until
  its turn comes.
- A host that loses its database session (a restart of the database, 15 seconds without an answer) stops answering
  and writing at once, and ends with exit code 1 so that the platform starts it again.
- With SQLite, a host locks its data folder. A second one on the same folder ends with a message that says so.

**The database.** Connect to Postgres itself (port 5432), never through a pooler in transaction mode such as PgBouncer
on 6432: the lock belongs to a session. A host uses up to 9 connections, and during a hand-over two hosts are connected.
The first start makes the tables. The certificate is checked for any server outside your own network;
`sslrootcert=<file>` in the address names another root.

**The artifacts.** An artifact is fetched when somebody opens it, and its copy goes 20 minutes after the last use.

- What a linked computer or an agent sends is in the store before it is told that it was saved. What people do on a page
  follows about a second later (for a large artifact that changes all the time, up to 15 seconds). A container that is
  killed without warning can lose that much. One that is stopped saves everything first, unless the store does not answer
  just then either.
- While the store does not answer, a file that is sent is refused, to be sent again. An agent's action (a comment, a
  change of data) is answered after 10 seconds at most, and saved once the store is back, if the host still runs then:
  refused, it would be done twice.
- While the store does not answer, open artifacts keep working and are saved once it is back. Others say that their
  files cannot be reached right now.
- Give each site a container, or a folder in one, of its own.
- Run such a host on Linux or macOS. Windows does not let a file be replaced while it is read for the store, so a change
  made at that moment can fail there.
- On a disk that outlives its host, a copy is deleted only when the store is known to have what it holds. One with changes
  that were never saved while the artifact moved on, or whose artifact is gone from the store, is moved to
  `<OA_DATA_DIR>/set-aside/`, and the log says so. Nothing there is used again: look at it, and delete it yourself.

Moving an existing site takes one start for the artifacts: set `OA_ARTIFACTS_URL`, and the host uploads what is in its
data folder (the log says when it is done). There is no such step for the catalog: a site starts with an empty
Postgres database.

**Checked here** on Postgres 17 and with a stand-in for Blob Storage, and against Azurite, Microsoft's emulator; the image
too, in containers. **Not on Azure itself.**

## Sign-in

`OA_AUTH` lists the sign-in methods offered on the sign-in page.

- **Owner key** (`{"kind":"owner-key"}`). This is a secret sign-in address for the person who runs the host. The key
  is in the address fragment, so it never reaches access logs. Repeated wrong keys are slowed down. If you remove
  `owner-key` from `OA_AUTH`, the owner signs in with another method.
- **OIDC.** Give it an `id` (lower-case letters, digits, `-` and `_`), a display `name`, the `issuer`, a `clientId`
  and usually a `clientSecret`.
  - The default scopes are `openid email profile`. You can change them with `"scopes": [...]`.
  - An email counts only when the provider says it is verified (`email_verified`).
  - Groups come from the `groups` claim.
  - The callback URL to register with the provider is `<OA_APP_ORIGIN>/auth/oidc:<id>/callback`.
- **GitHub** (`{"kind":"github","clientId":"…","clientSecret":"…"}`). Create an OAuth app (not a GitHub App) with the
  callback URL `<OA_APP_ORIGIN>/auth/github/callback`. The host asks for `read:user user:email`.

Google, with the callback `https://artifacts.example.com/auth/oidc:google/callback` registered in the Google Cloud console:

```sh
OA_AUTH='[{"kind":"owner-key"},
  {"kind":"oidc","id":"google","name":"Google","issuer":"https://accounts.google.com",
   "clientId":"1234-abc.apps.googleusercontent.com","clientSecret":"GOCSPX-…"}]'
```

Any other OIDC provider, such as Okta, Keycloak or Authentik, works the same way with its issuer
URL. This example uses the callback `https://artifacts.example.com/auth/oidc:sso/callback`:

```sh
OA_AUTH='[{"kind":"oidc","id":"sso","name":"Company SSO","issuer":"https://login.example.com/realms/staff",
  "clientId":"open-artifacts","clientSecret":"…","scopes":["openid","email","profile","groups"]}]'
```

Microsoft Entra ID sends no `email_verified`, so its addresses never count, and it has no `groups` scope:
[docs/hosting-azure.md](../../docs/hosting-azure.md#signing-in-with-microsoft-entra-id) has the entry and the settings
that go with it.

GitHub and the owner key together:

```sh
OA_AUTH='[{"kind":"owner-key"},{"kind":"github","clientId":"Iv1.…","clientSecret":"…"}]'
```

**Only plugins** (`OA_AUTH=[]`). No built-in method at all: people sign in through a plugin's `auth.signIn` button,
or a plugin's `auth.authenticate` recognises them (see [Plugins](../../docs/plugins.md)). `OA_OWNER_KEY` is not
needed, `POST /auth/owner-key` answers 404 like any unknown route, and the sign-in page shows only the plugins'
buttons. At least one running plugin must offer `auth.signIn` or `auth.authenticate`: otherwise the host refuses to
start (`OA_AUTH: is [] (no built-in sign-in), but no plugin that runs offers …`), `plugin check` says the same, and a
Worker answers that sentence to every request. Make someone an admin with `OA_OWNERS`, and let people in with
`OA_SIGNUP`, as for any other method.

**Straight to the provider.** When the site has exactly one sign-in method and it is a redirect (one OIDC or GitHub
provider, or one plugin's `auth.signIn`), `GET /auth/sign-in?return_to=…` answers 303 to that method's start, with
`return_to` kept, for someone who is not signed in. `GET /auth/sign-in?choose=1` shows the page anyway. A failed or
refused sign-in does not go round again: the callback answers the sign-in page with the reason and a "Try again with …"
button. The owner key and Cloudflare Access are never redirected to.

**Back to the place.** An address can name a place in an artifact after its `#` (`/a/<id>#page=2`), which a browser
never sends. The sign-in page, an invitation's name form and the "not shared with you" page add it to `return_to` in
the browser (`src/core/auth/return-place.ts`), and so does the Shell's **Sign in**, so every sign-in from there comes
back to it. The one that does not: a site that goes straight to its provider from an artifact's address or, with
`OA_GUESTS=false`, from a link. No page of the site's is shown on that way, so the place is lost when the provider's
login page asks for something (it is kept when that page only redirects). Opening the address again goes to the place.

**A plugin's sign-in is used once.** With `auth.signIn.state: true` the host seals a random state in the flow cookie
(10 minutes) and calls `finish` only for a callback that brings it back from the same browser. The first such callback
records the state in the catalog (a row of `plugin_kv` under the host's own `host:once`, deleted by the upkeep once
the 10 minutes are over), so the same cookie and callback sent again, or two sent at once, reach `finish` once. The
built-in OIDC and GitHub sign-ins record nothing: their provider's authorization code is single use. `start` and
`finish` get the sign-in page's language (`language`: `en` or `zh-CN`) for a `{reject}` sentence in it.

**Desktop sign-in handoff.** `GET /api/open-artifacts.auth.me` advertises `desktopSignInUrl` (`<appOrigin>/auth/desktop`).
Open Artifacts Desktop opens that address in the person's system browser with a PKCE S256 `code_challenge`, a random
`state`, a `http://127.0.0.1:<port>/callback` `redirect_uri` (ports 1024–65535 only), and `return_to`. Someone not yet
signed in goes through `/auth/sign-in` first; once signed in, the page asks them to confirm **Continue in Desktop**
(`POST /auth/desktop`, same-origin) and redirects to the loopback callback with a 2-minute, single-use code (stored by
its SHA-256 in `plugin_kv` under `host:desktop-auth`). Desktop redeems `{ code, code_verifier, redirect_uri }` at
`POST /auth/desktop/redeem` (which deletes the code atomically on the first attempt and ignores incoming cookies) to
receive a session cookie in its sites partition.

**Directory removal.** A session from `auth.signIn` can renew without another directory check.
Only `auth.authenticate` sessions use `auth.recheck`. See [how a plugin can end sessions and revoke tokens](../../docs/plugins.md#when-someone-leaves-your-directory).

## Accounts and sharing

The artifact detail response includes `permissions.ask` and `permissions.export` for the caller. Refresh them
on access changes and reconnection. The site checks the sender again when accepting an agent request. Built-in
exports check before rendering and again before saving or printing. See [Roles and sharing](../../docs/hosting.md#roles-and-sharing).

`OA_SIGNUP` decides who gets an account the first time they sign in:

- `owners-only`: only the emails in `OA_OWNERS`.
- `invite`, the default: people who already have something shared with them, by email, domain or group.
- `domain:<name>`: anyone whose verified email is at that domain.
- `open`: anyone who can sign in.

The site admins are the `OA_OWNERS` emails, plus the owner-key user. If `OA_OWNERS` is empty, the first user ever
created is also an admin.

**Linking by email** (`OA_ACCOUNT_LINKING`). By default (`email`), a new provider and subject can join an account
only when both sides have verified the same address. A disabled verified account refuses the sign-in without
binding the new identity. If the existing account has the address unverified, the site checks `OA_SIGNUP`
before moving the address to a separate new account. The original account keeps its identities, roles and artifacts.

Turn it off (`off`) when your identity provider can give an address to someone else over time (an address
freed by a deleted account and taken by a new person): then only the same provider and subject find an account, and
a new identity always makes a new account, even when its address is in use. Addresses stay unique among accounts, so
the address moves to whoever last signed in proving it: the account that had it keeps everything else, its email is
emptied, and the move is audited (`user.email_moved`). What follows an address follows the person who proves it now:
email shares and invitations that are still addressed to the email, and admin by `OA_OWNERS` (an account made admin
earlier stays admin until an admin changes it). A share made to an address after someone signed in with it went to
that account and stays with it. The cost: one person who signs in two ways (or two providers) gets two accounts, and
the address goes back and forth between them as they sign in.

**Addresses specified by an operator.** `import --owner`, `link-token --user` and the Cloudflare Link token API
use the verified account for the address and refuse a disabled verified account. If no account has verified the
address, the site creates one, moving the address from any unverified holder.

The library and Share panel include active inherited grants in the shared flag. Only the detail view returns
visible sources. The Page people list includes named members, deduplicated across direct grants and folders.
It never expands group or domain membership or lists everyone who has used an invitation. A recovered page
address is checked against current permissions before serving content. A linked computer with the `share`
scope can request `link.artifacts?sharing=1` to get the shared flag on the owner's artifacts in one read.
No invitation URL or membership list is returned by that query.

Sharing works like this:

1. Each artifact has one owner. The owner and site admins manage its sharing in the Shell's Share panel.
2. People get a role: `editor`, `commenter` or `viewer`. You can give it to an email, a whole email domain, or a
   sign-in group, as far as `OA_SHARE_PEOPLE` allows. Use the full member id in artifact and folder shares, such as
   `group:oidc:corp:design` or `group:plugin:teams:design`. Names after the provider may contain colons, slashes
   and Unicode text. Site sharing managers get their own sign-in groups in `cloud.groups` when group sharing is on.
   Linked computers and people who cannot manage the share receive no group suggestions.
3. General access is `restricted`, `link` (a role link), or `public` (anyone can view, if `OA_PUBLIC_ACCESS` allows
   it).
4. A role link gives at most `OA_LINK_MAX_ROLE`. Signed-in people join through it as themselves; anyone else joins
   as a named guest, unless `OA_GUESTS=false`.
5. Access is checked again on every request, so removing someone or changing their role applies at once.

With `OA_GUESTS=false`, a link (`/s/<token>`) sends someone without a session to sign
in, with `return_to` set to the same link; no guest is made and no cookie is set, and a posted name is refused the same
way. Guest cookies are ignored everywhere (`authenticate`, the event stream, the guest line of `sharedRole`), so
guests who joined before give nobody anything. They are still listed in the Share panel, marked inactive, and can be
removed; giving one of them a role is refused (400 `unsupported`). The discovery document says `live.guests: false`,
and a plugin's `capabilities.live` gets it too. Public access stays `OA_PUBLIC_ACCESS`'s: with both off, a request
without a session gets no role, content, page token, event or title.

`OA_SHARE_PEOPLE` names the kinds of people sharing may name: `email` (an address, or a person with an account here: a
`user` grant counts as `email`), `domain` and `group`. A site whose accounts come from public sign-in providers sets
`email`, so nobody shares with a whole public mail domain. Every path that adds or changes a grant (the site's
`artifact.share`, the Link API's `link.share`, and a library folder's `folder.share`, whose sentence says "folders")
refuses a kind that is off with 403 `not_granted` and a sentence ("This site does not let artifacts be shared with everyone at an
email domain."), before anything of the change is written; removing such a grant is allowed. Grants of that kind made
before stay in the catalog and in the Share panel, but `sharedRole` (and `folderRoles`, for a folder's) skips them
while the kind is off, so they give no role, on a folder or on anything in it; turning the kind back on makes them count again. The discovery document and `link.hello`'s `capabilities` list only the kinds that are
on.

### Member sessions

From **Settings → Member sessions** on the site home page, admins can sign out a member. They cannot target
themselves or another admin. [Look up the account](../../docs/hosting.md#member-sessions) by full email or user ID
with `POST /api/open-artifacts.admin.users.lookup`. Confirm the ID and send it as `userId` to
`POST /api/open-artifacts.admin.sessions.revoke`. The host ends all browser sessions and revokes Link and MCP tokens.
The audit entry `user.sessions_ended` records the admin's ID in `actorId` and the member's ID and both counts in
`detail` as `{user, sessions, tokens}`. This leaves the account active and roles on open pages unchanged.

## Library folders

A person sorts their library into folders on the home page (the library page), and shares a folder like an artifact
([guide](../../docs/library.md#folders-on-a-site)). Catalog migration 14 makes the tables: `folders` (one tree an owner;
`artifacts.folder_id` is an artifact's place in it), `folder_grants`, `folder_links` and `folder_guests` (shaped as an
artifact's `grants`, `links` and link members, so no query over those changes), and `folder_pins` (per person).
Migration 15 adds `folders.home_artifact` (the folder's home page) and `folders.link_key` (the id a linked computer
knows the folder by, unique per owner).

Migration 19 adds `default_folders`, one choice per user. The home page sends `useDefaultFolder=1` to
`artifacts.import` for top-level uploads, as does a linked computer with sharing permission to `link.import`
when publishing a single artifact for the first time. With MCP, omit `library_folder` to use this choice.
New artifacts inherit current folder access. A refusal to file leaves the artifact at the top level.

Renaming an artifact from a folder or the home page uses the same editor store as a rename in the artifact.
Owners and editors can rename. A locked document refuses the change (HTTP 423) until its owner unlocks it.
The owner's linked computer can also use `POST /api/open-artifacts.link.rename` with `{ id, title, expectedTitle? }`.
A stale `expectedTitle` gets 409. A page's HTML and a published type's files stay as written. Their Library name
persists until the content declares a different title. Link import with `manualTitle=1` keeps such a name across
publication. Catalog migration 18 tracks title changes separately from other edits.

The Library API's routes are the daemon's own names, answered per signed-in person (a session cookie, not the daemon's
token; every write from the app origin only):

| Route | Does | Who |
| --- | --- | --- |
| `GET artifacts?folder=<id>` | [Filter the list](../../docs/hosting.md#listing-a-folder-in-a-portal) to visible works in a folder and all descendants. Missing or invisible folders give 404. An empty, malformed or repeated ID or a request with `trashed=1` gives 400. | signed in, any role on the folder |
| `GET artifacts.thumbnail?id=&v=&scheme=` | The picture a page names for its card (`core/thumbnails.ts`; `scheme=dark`: the dark one when there is one), at the address `ArtifactView.thumbnail` gives. Kept by the browser for good under its own version `v`, not at all under another. 404 when the artifact names none. | who can open the artifact |
| `GET folders.default` | Personal `{ folderId, unavailable, suggestedFolderIds }`. A saved top level suppresses suggestions. An inaccessible saved folder returns a null ID and `unavailable: true`. | signed in |
| `POST folders.default` `{ folderId }` | Save a personal choice. Use `null` for the top level. Returns the same shape as GET. | signed in, can add to the target |
| `GET folders` | `{ folders, limits }`: their own folders, the folders shared with them (or whose link they opened), and the folders inside those. A `FolderView` has `role`, `owner` (when it is someone else's), `shared`, `can`, `home` (the home page's artifact id, or `null`) and `description` (when set). | signed in |
| `POST folders.create` `{ name, parentId? }` | 201 `{ folder }`. In someone else's folder, the folder is made in the owner's tree. | the owner; an editor of the parent |
| `POST folders.update` `{ id, name?, pinned?, description?, home?, etag? }` | Rename; pin is each person's own; `description` (plain text, at most 2,000 code points, empty clears it; 400 `folder_description_invalid`); `home` (an artifact directly in the folder, outside the trash, that the asker can open, or `null`; 400 `folder_home_invalid`). The home is cleared when its artifact is moved out, trashed or deleted. | rename, description, home: the owner; pin: anyone with a role |
| `POST folders.delete` `{ id, etag?, contents? }` | `contents: 'up'` moves what it holds up a level (an artifact someone else put in goes back to its owner's top level when the folder was at the top); the folder's shares and links go with it. | the owner |
| `POST folders.move` `{ kind, id, to, from?, confirm? }` | An artifact (its owner moves it, into a folder that takes artifacts from them) or a folder (its owner, inside their own tree). A move that changes who can open something is answered 409 `move_preview_required` with the `preview` until `confirm` is that preview's `digest`, and 409 `move_preview_stale` with the new preview when it no longer is. | see left |
| `GET folder.share?id=` | `FolderShareView`: links by role (all of them for the owner; others see only a link that works and gives no more than their own role), the share (`cloud`), and the shared folders above (`inherited`, the nearest first, only those the asker has a role on), `people`, the kinds `OA_SHARE_PEOPLE` allows when it leaves one out (as `ShellCloud.people`), and `guests`: for the owner, the guests of its links and the signed-in people who came in by one (as an artifact's Share view lists them, `online` always `false`; a signed-in person's id is `<link id>.<user id>`), for anyone else `[]`. The owner's first look makes the three role links. | any role |
| `POST folder.share` `{ id, access?, members?, links?, reset?, guests? }` | Changes it, checked whole before any of it is applied (`access` is `restricted` or `link`; `guests` is `{<id>: null}` and only removes, a role is 400 and an unknown id 404; no `settings` or `lan`). Answers the new `FolderShareView`. | the owner, or a site admin, signed in as a person (an agent's session is refused) |

A person with no role on a folder gets 404 `not_found` on every folder route, as for a folder that is not there. Every
change to a folder sends `folders/changed` on the signed-in people's event streams, and `access-changed` for each artifact whose
access it changed; the open pages of all of them, however many, are re-checked with one `refreshAccessMany` call
(Node's rooms re-check only artifacts with a page open; Cloudflare's hub queues the live rooms). `artifacts`' `ArtifactView.folderId` is the artifact's folder only when the asker
has a role on that folder, else `null`.

- **Who has what.** The tree's owner and site admins are `owner` of every folder in it. Anyone else gets the highest role
  that the folder and each folder above it give them: a share that names them (an email, a domain or a group, as an
  artifact's, and only while `OA_SHARE_PEOPLE` allows its kind), or a link of the folder they opened, while that link is on and the folder's general
  access is `link` (capped at `OA_LINK_MAX_ROLE`). What is in a folder inherits it, taken with the artifact's own roles
  (the higher wins); the tree's owner is an `editor` of the artifacts others put in their folders.
- **Folder pages** (`core/app/folder-page.ts`). `/f/<id>` is the reading view of the folder's home page when it has
  one the person can open; without one, or with `?list`, the home page opened in that folder (`HomeBoot.folderPage`),
  or for a guest of the folder (who has no library) a list the server writes. `/f/<id>/<artifact id>` is the reading
  view: the artifact's Shell booted as `/a/<id>` boots it (same role, page token and CSP), with a rail the server writes
  into the page (the folder's name, All contents, the tree of what the person can open as `<details>`, a `popover`
  drawer below 720 px, no script). An artifact not in the folder's subtree, or not openable, is a 302 to `/f/<id>`
  (`no-store`). Signed out with no guest standing goes to the sign-in page and back; no role (or no such folder) is one
  403 page. The title is the generic "Folder" and there are no Open Graph tags.
- **Folder links and guests.** A folder's link is `/s/<token>`: signed in, it joins (the audit log's `folder.join`) and
  goes to `/f/<id>`. Signed out, with `OA_GUESTS` on, it asks a name and makes a guest of the folder: a `guests` row
  whose `artifact_id` is the folder id, a cookie per folder (`oa_fguest_<folder id>`, `__Host-` on https; at most 16 are
  read), and the link's role, capped, on the folder's subtree while the link is on and the access is `link`. The guest
  is a `GuestPrincipal` with `folder`; sessions, page tokens and streams treat them as an artifact's guest. Removing
  them, resetting the link or deleting the folder ends it. With `OA_GUESTS=false` a signed-out visitor signs in first.
- **Discovery.** `live.folders` is `{ max: 1000 }` (the folder limit), with `sign_in: true` when `OA_GUESTS=false`.
- **From a linked computer** (`core/link/folders.ts`, the `share` scope; `link.hello` says `features.folders`):
  `link.folders` makes or updates, whole, the folder the computer knows by `key` (its subfolders by their keys, name,
  description, home page, and where the person's own artifacts in it are; 201 when it made it), changing only what it
  put there; `access` applies only when it makes the folder; a subfolder no longer sent is deleted with
  `contents: 'up'`; a move needs no preview and is audited; `remove` names artifacts the computer took out, and each
  that is still the caller's own and in the folder's subtree (trashed or not) goes to the top level (any other id is
  skipped without an error). `link.folders.stop` makes the folder restricted (no shares,
  links off) and forgets the keys of it and its subfolders. `link.folder.share` reads and changes the sharing of the
  caller's own folders as `folder.share` does.
- **Plugins.** The guards `folder.share` and `folder.move` (`via` is `site` or `link`, also `mcp` for a default move) and `folder.publish` (a linked
  computer's `link.folders`) ([Plugins](../../docs/plugins.md#guarded-actions)). A folder's sharing sends no
  `share.changed` or `share.invited` event; the audit log has `folder.create`, `folder.rename`, `folder.update`,
  `folder.default`, `folder.design_system`, `folder.delete`, `folder.share`, `folder.join`, `folder.move`, `link.folders`
  and `link.folders.stop`, and `design_system.default` (a person's or the site's default design system).
- Cloudflare registers the same routes (`packages/host-cloudflare`).

## Getting artifacts onto the host

There are four ways to get an artifact onto the host:

- **Import on the server:** `node packages/host/src/node/main.ts import <folder|zip> [--owner <email>]`. In Docker
  (**not run here**), first copy the zip into the volume:
  `docker compose cp my.zip host:/data/my.zip && docker compose exec host node packages/host/src/node/main.ts import /data/my.zip`.
- **Upload:** `POST /api/open-artifacts.artifacts.import` takes a `.zip` of up to 100 MiB from a signed-in person. The
  home page's Upload button (or dropping a `.zip` on the page) uses it.
- **Link a computer's daemon and publish** (next section).
- **Create one over remote MCP.**

For both import and upload, the ZIP must have one top-level folder. The host checks and skips zero-byte
folder entries, which count toward the entry limit. It creates directories only as it writes files. Files
must have Unix regular-file attributes and paths allowed by the artifact exporter.

## Linking a computer's daemon

The local `open-artifacts` daemon can link to a host and publish artifacts there. Run against this host by hand
(a daemon with a preset token auto-publishing, local edits syncing, the local Share panel), by the end-to-end tests
(`npm run e2e -- --only host`, `host-auto`, `host-data`), and against a real Cloudflare deployment on 2026-11-22
(`remote add` by browser approval, `publish`, local edits on the open page about 4 s later, a guest by share link).

```sh
open-artifacts remote add work https://artifacts.example.com   # opens the browser to approve this computer
open-artifacts remote list
open-artifacts publish <id|folder> --remote work
open-artifacts unpublish <id>
```

After `publish`:

- The local folder becomes a working copy of the hosted artifact, and the host becomes the authority for it.
- Your local edits are pushed to the host, and changes made on the host come back down to the folder.
- If your change and the host's change collide, the host's version wins. Your version is kept under
  `_agent/conflicts/` in the folder. The daemon rechecks the local file after downloading the host's version
  and discards replies from a sync that stopped while the request was in flight.
- The `doc/` and `sheet/` folders become a read-only mirror of the host. For a computer that keeps a local copy and syncs
  it, they sync like the other files: it sends them joined, in one `link.files` request with `atomic: true`, and the
  artifact's type server puts them in place (`features.stores` in `link.hello`).
- If a local file cannot be replaced, the daemon backs off for that artifact. The next attempt checks both the
  working copy and the latest host manifest. See [how to check sync status](../../docs/connecting-agents.md#check-that-a-change-on-your-computer-reached-the-site).
- `unpublish` takes the artifact off the host, and the folder is local only again.

A computer reaches the artifacts its person owns, and of the others what it takes to keep a copy of one that is shared with
them (`features.shared` in `link.hello`; `reachedArtifact` in `core/link/routes.ts`):

| Route | For somebody who does not own the artifact |
| --- | --- |
| `GET link.manifest?id=` | Any role. Also says `role` and `owner: {name}`. |
| `GET link.manifest?id=&change=<n>` | Any role. While the artifact's change number is `n`, the answer is `same: true` without `files`, and comes from the catalog alone: no folder, room or Durable Object is opened. |
| `GET link.files?id=&path=`, `GET link.export?id=` | As the site's own download: a viewer only while the owner lets viewers download, else 403 `not_granted`. The export asks the plugins' `artifact.export` guard. |
| `POST link.files` | An editor, with `atomic: true`; others get 403 `not_granted`. |
| Every other route | 404 `not_found`, as for an id that does not exist. |

- **The role** is read again on every request from what the pages use (`AccessCache.role`): grants, folders, groups, opened
  links, site admins (as editors) and plugins. A share that changes counts at once. Group membership, an admin's rights and a
  plugin's answer can be up to 10 seconds old, 2 on Cloudflare. Without a role, for an artifact in the trash and for an id
  nobody has, the answer is the same 404.
- **What an editor may write** is checked against the files as they are when the changes go in (`node/editor-writes.ts`,
  `node/editor-stores.ts`): a path their page could not write is 400 `invalid_argument`; a comment they could not make or
  change on the page is 422 `invalid_comments`; a lock set on a doc is 422 `invalid_store`, and any change to a locked one 423
  `locked`. One refusal refuses the request, and nothing of it is written.
- **What the site stores can differ from what was sent** in a doc or a workbook: a copy knows its person by the id of its own
  owner, so new suggestions, deleted tabs, edits and the doc's list of people get the person's user id and name here. The
  computer reads them back at its next sync.
- **Who did it:** the versions, the `link.files` audit entry and `artifact-touched` name the person or their agent. No
  agent is woken, and `link.changes`, `link.events` and `link.ack` name no artifact of others.

An agent on that computer keeps using its local tools on the working copy.

A [site plugin](../../docs/plugins.md#hooks) can take sent requests through `wake.deliver`. The Node and Cloudflare
hosts queue staged requests with `stage: true` and send messages with a nonempty `threads` list to the owner's
outbox. Neither goes through the delivery hook. After queuing comments sent to the agent, both hosts emit
[`agent.comments_queued`](../../docs/plugins.md#events) once per outbox entry. This skips staged requests and
leaves delivery to Link or remote MCP.

`open-artifacts remote default <name>` picks the remote `publish` uses when none is named (the first one added is the
default; with one remote, that one is always the default). `open-artifacts remote auto on` publishes every artifact
created from then on to the default remote by itself, in the background.

The local CLI checks [agent permissions](../../docs/settings.md#agent-permissions) for commands from agent sessions.
The host continues to enforce account permissions, scopes and plugin policies.

- In protected mode, an individual site can allow live publishing and withdrawal with `agentMayPublish`.
  Sharing access delegates artifact and folder shares. Full access also delegates CLI administration and explicit
  publication of live rows with `share --data`.
- `publish` of a dashboard with live data asks at a terminal whether its rows go to the site too; with no terminal
  (or in an agent's session) the dashboard is published without its rows, and the command says how to add them.
- The daemon writes every publish, unpublish, data confirmation, site change and automatic-publishing change to
  `<OPEN_ARTIFACTS_HOME>/logs/daemon.log` as an `audit:` line naming who asked (the Shell, the command line, or a
  process holding the daemon token, and the agent session when there was one).
- This is a guard rail, not a security boundary: an agent runs as the person's user and can unset the variables, call
  the daemon with the token in `daemon.json`, or edit `settings.json`. Agent apps whose sessions set no variable
  (Cursor, Copilot, ChatGPT, dsh) are not recognised.

### Set a computer up in advance

To link computers without each person approving in a browser, mint a token for each person on the host:

```sh
open-artifacts-host link-token --user ada@example.com --label "Ada's laptop"
```

Run it with the same environment as the server (with Docker:
`docker compose exec host node packages/host/src/node/main.ts link-token --user …`): it reads the data folder from
`OA_DATA_DIR` and prints the site address from `OA_APP_ORIGIN`. When `OA_APP_ORIGIN` is not set where it runs, the
address it prints is the default (`http://localhost:4900`), and it says so; use the address people open the site at.

It prints the token once (it is stored only as a hash, and the audit log records who and which token, never the
token). Set it on the computer, in the environment the daemon starts with or in `<OPEN_ARTIFACTS_HOME>/preset.json`:

```sh
OPEN_ARTIFACTS_REMOTE=https://artifacts.example.com
OPEN_ARTIFACTS_REMOTE_TOKEN=oa_rt_…
OPEN_ARTIFACTS_PUBLISH=auto      # optional: publish new artifacts by themselves
```

At start the daemon adds the remote as the default and signs in with the token once. The token rotates on that first
use; for a minute it still gives the same new tokens (a retry after a lost answer), and after that it cannot be used
again. Without a token, the daemon still adds the remote and shows an approval link in
`open-artifacts remote status`, in the Share panel and once to the agent. `link-token --revoke <id>` signs that
computer out.

A token made this way publishes and syncs, but it does not let the computer change the sharing of the person's
artifacts (`link.share`, the `share` scope): only a computer the person approved on the site's approval page may, as
that page tells them. The same holds for a computer approved before the site offered it: it is connected again to get
it.

## Remote MCP

Agents that only reach the host over the network use `https://artifacts.example.com/mcp`, which speaks MCP over
streamable HTTP.

- **Authorization** is OAuth 2.1 with PKCE. The endpoints are:
  - `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`, for discovery;
  - `/oauth/authorize`, `/oauth/token`, `/oauth/register` and `/oauth/revoke`.
- **Scopes:** `artifacts.read`, `artifacts.write`, `comments` and `share.read`.
- **Who grants access:** the person who approves the agent, on the host's own consent page. The agent then acts as
  that person, with that person's roles.
- **Clients can be known in three ways:**
  - by a Client ID Metadata Document (a client id that is an https URL);
  - by being listed in `OA_OAUTH_CLIENTS`;
  - by dynamic registration.
- **Redirect addresses** must be ones the client registered. An `http` address on the client's own computer
  (`127.0.0.1`, `[::1]` or `localhost`) matches on any port, as native clients open a new one at each sign-in; the
  host, path and query must still match, and the token request must repeat the exact address it was sent back to.
- **Tokens:** an access token lasts an hour; a refresh gives new access and refresh tokens. For a minute the refresh
  token it replaced gives the same new tokens again, so two refreshes at once or a retry after a lost answer keep the
  client connected. Used later, it revokes the client's access, as a stolen refresh token would be.
- A browser-based client must call from the app origin or from one listed in `OA_MCP_ORIGINS`.
- **Feedback as events** (Beta, `OA_MCP_EVENTS`): a client that speaks MCP revision `2026-07-28` with the Events
  extension gets the comments and requests sent to the agent as `artifact.feedback` events, by `events/poll`, on an
  `events/stream` (a `text/event-stream` answer to the POST), or, with `webhook` on, as signed POSTs to a URL it
  subscribes. A connection (one token with the `comments` scope) receives feedback on the artifacts it read or wrote,
  and nothing else does once it took it. On Node the webhook deliveries run in the host process, woken by new feedback
  and by their retry times; the hourly upkeep removes expired subscriptions. See
  [docs/integrating/mcp-events.md](../../docs/integrating/mcp-events.md).
- **Comments with marks** (drawn on a page that offers marks, by whoever may comment there; viewers and signed-out
  visitors get no mark tools and the host takes no marks from them): the host keeps the picture with the artifact
  (`_comments/<message id>/marked.png` and `thumb.webp`) and names it by that path in what a remote MCP client reads.
  `Artifact read` of it answers that it is a binary file without showing it, so a remote-only agent works from the
  marks in words. A linked daemon pulls the picture into the working copy before it tells its agent, which then reads
  the local path. See [docs/connecting-agents.md](../../docs/connecting-agents.md#comments-with-marks).

Without a token, `/mcp` answers 401 with a pointer to the resource metadata. The OAuth flow and the tools were
driven by a raw MCP client in the tests (`npm run e2e -- --only cloudflare-link`, `packages/host/test/mcp-oauth.test.ts`); a real agent app
connecting to a deployed host was not run.

## Rendering happens on people's computers

The host never runs a browser. This is a design choice. There is no Chromium in the image, so it stays small, and no
browser on the server ever loads the HTML that people and agents write. Every picture or file made from an artifact
is made on someone's own computer:

- **People export in their own browser.**
  - Slides, Design, Whiteboard and Motion export through the editor in the page.
  - A Docs PDF goes through the browser's print dialog, using the same print page the local app uses.
- **An agent with a linked daemon** uses the headless Chrome on its own computer, against the local working copy.
  This covers `snapshot`, every Docs `export` format (including PDF to a local path), and Motion `stills`, just as
  without a host. These are local, read-only actions and are never sent to the host.
- **An agent that only uses the remote MCP endpoint** gets no pictures made on the server. `snapshot` gives it a
  read-only page address for 5 minutes instead, to open with its own browser (a `page` artifact and a published type
  have one too, on a page host of its own that ends with the address: `src/core/snapshot-pages.ts`). It can also check
  an artifact with `check` and `summary`, where the type has them.

## What else hosted mode leaves out

Some local-app features have no meaning on a shared server, so the host leaves them out:

- connectors, the MCP servers an artifact calls from your computer;
- LAN sharing, which sharing and role links replace;
- idle exit;
- uploading a file by its absolute path on the server;
- copying from a design system by a recorded path on someone's disk.

## Upgrades

Data stays in `OA_DATA_DIR`, the `/data` volume in Docker, across upgrades. The catalog's schema migrates by itself
when the new version starts. Back up first.

On [Cloudflare](../../docs/hosting-cloudflare.md), requests can check the D1 schema concurrently on first use.
The Worker caches only a completed check, so another request can proceed if the first one stops.

A host set up before 0.23 without `OA_DATA_DIR` keeps its data in `~/.open-artifact-host`, the old name. It goes on
using that folder while there is no `~/.open-artifacts-host`; nothing is moved. To use the new name, stop the host and
rename the folder.

Without Docker (each step was run here except the restart of a service):

```sh
deploy/backup.sh                     # with OA_DATA_DIR set
git pull && npm ci && npm run build
# restart the service
```

With Docker (**not run here**):

```sh
cd deploy/docker
../backup.sh
git pull
docker compose up -d --build
```

Compose gives the host 30 seconds to stop on SIGTERM. The host closes its connections and the catalog, then exits.
Expect a short outage while the new container starts.

With `OA_ARTIFACTS_URL`, give a container more time to stop (120 seconds is plenty): it saves what is not saved yet
first.

## Backup and restore

With `OA_DATABASE_URL` and `OA_ARTIFACTS_URL`, back up those two with their own tools (point-in-time restore of both on
Azure: [docs/hosting-azure.md](../../docs/hosting-azure.md#backup-and-restore)); the data folder holds nothing that is
not there. Restore both to the same moment. `deploy/backup.sh` is for a site that keeps everything in its data folder.

`deploy/backup.sh` writes one `.tar.gz` with three things in it:

- a consistent copy of the catalog, made with SQLite's `VACUUM INTO` while the host keeps running;
- the `artifacts/` folder;
- `keys.json`, if there is one.

Settings for the script:

- `BACKUP_DIR`: where archives go. The default is `/var/backups/open-artifacts`.
- `BACKUP_KEEP`: how many archives to keep. The default is 7.
- `BACKUP_S3`: an `s3://bucket/prefix` to upload each archive to, using the `aws` CLI.

```sh
OA_DATA_DIR=/srv/oa BACKUP_DIR=/srv/backups deploy/backup.sh   # a host run without Docker (run here)
deploy/backup.sh                                               # the compose set-up, through `docker compose exec` (not run here)
```

The catalog copy is exact. The artifact files are read while the host may be writing to them, so an artifact being
edited at that moment can be caught halfway through a change.

To restore, stop the host, unpack the archive into an empty data folder, rename the catalog copy, and start again:

```sh
mkdir /srv/oa-restored
tar -xzf /srv/backups/open-artifacts-20261122T054431Z.tar.gz -C /srv/oa-restored
mv /srv/oa-restored/.backup-host.db /srv/oa-restored/host.db
OA_DATA_DIR=/srv/oa-restored node packages/host/src/node/main.ts serve
```

In Docker (**not run here**), stop compose, then unpack into the volume through a helper container:

```sh
docker compose down
docker run --rm -v open-artifact_oa-data:/data -v /srv/backups:/b alpine \
  sh -c 'rm -rf /data/* /data/.backup-host.db; tar -xzf /b/open-artifacts-….tar.gz -C /data && mv /data/.backup-host.db /data/host.db && chown -R 1000:1000 /data'
docker compose up -d
```

Keep the same `OA_SIGNING_KEYS` when you restore. Without them, open pages and share-link addresses made before the
backup stop working.

## Security notes

- **Cookies.** Keep the content domain a different registrable domain from the app: that keeps artifact HTML away
  from the session cookie in every way a browser knows. With `OA_CONTENT_SAME_SITE=true` the host keeps it away
  itself (writes refused unless same-origin, CORP and `Origin-Agent-Cluster` on every answer, `__Host-` cookies on
  https, duplicate cookies refused and their sessions ended), and some risks remain, most of all on plain http:
  `docs/hosting.md`, "One domain for both", has the table.
- **Secrets.** Keep `OA_SIGNING_KEYS`, `OA_OWNER_KEY` and the OAuth client secrets out of version control. `.env` is
  in `.dockerignore`.
  - The data folder is created with mode 0700, and the catalog and `keys.json` with 0600.
- **Proxy trust.** Set `OA_TRUST_PROXY=1` only when the proxy is the only way to reach the host. Otherwise anyone can
  send `X-Forwarded-Host` and choose which origin the host thinks it is serving.
  - Without trust, those headers are ignored, and the cookie's `Secure` flag still follows `OA_APP_ORIGIN`.
- **Ports.** The host listens on 127.0.0.1 by default. In compose, only Caddy publishes ports (80 and 443). The
  internal ask listener is never published.
- **Writes.** Writes on the app origin must come from the same origin, and the host checks `Sec-Fetch-Site` and
  `Origin`. Content pages get a CSP that lets only the app origin frame them.
- **Outbound webhooks.** With `webhook` in `OA_MCP_EVENTS`, the host POSTs to URLs MCP clients give it. A URL must be
  `https`, without a user name or password, and its host may not be or resolve to a private, loopback or link-local
  address (checked when subscribing and before every POST, following no redirect, 5 s at most); an app origin that is
  itself local allows `http` and local addresses, for development. The endpoint must first echo a verification
  challenge. On Cloudflare a Worker cannot resolve names, so only the name itself is checked there.
- **Audit log.** Sign-ins and sign-outs, share changes and joins, imports, trash and restore, owner-key changes, Link
  device approvals and tokens, what a computer changed in an artifact its person does not own (`link.files`), and MCP
  consents and tokens are written to the catalog's `audit` table.

## Troubleshooting

- **Signing in on plain http loops back to the sign-in page.**
  - With an https `OA_APP_ORIGIN`, the cookie is `Secure` and the browser drops it over http. Use https through the
    proxy, or an `http://localhost` origin for local tests.
- **`curl` cannot resolve `art-….content.localhost`.**
  - Browsers send `*.localhost` to your own computer; some resolvers do not. Use
    `curl --resolve art-….content.localhost:4900:127.0.0.1 http://art-….content.localhost:4900/…`.
- **Artifact pages do not load on the real domain.**
  - Check the wildcard record: `dig +short anything.oa-content.example.net` should print your server's address.
  - With on-demand TLS, `docker compose logs caddy` shows whether the ask endpoint refused the name. It refuses names
    of artifacts that do not exist or are in the trash.
- **Live editing or presence does not work behind your own proxy.**
  - The proxy is not passing WebSocket upgrades (`Upgrade` and `Connection` headers).
- **The library or Link updates arrive late.**
  - The proxy is buffering `text/event-stream`. Turn buffering off for it; the host already sends
    `X-Accel-Buffering: no` for nginx.
- **Random 502 errors after idle periods.**
  - The proxy keeps idle upstream connections longer than the host does (130 seconds with `OA_TRUST_PROXY=1`, 5
    seconds without). Lower the proxy's keep-alive, or set `OA_TRUST_PROXY=1`.
- **The log says "Another host is active on this database: waiting for it to stop."**
  - With `OA_DATABASE_URL`, another process holds the site's lock. It is the old container, about to end, or a second
    copy or replica: run one.
- **The host ends with "no longer the site's active one", or with "was saved … by another host".**
  - Its database session ended, or, with `OA_ARTIFACTS_URL`, another host saved the same artifact. Let the platform
    start it again. When it keeps happening, look for a pooler in front of the database, or for a second site that
    uses the same storage container.
- **The host refuses to start.**
  - The message names the variable and what is wrong with it, for example
    `OA_SIGNING_KEYS is required` or `OA_CONTENT_ORIGIN must be a different site from OA_APP_ORIGIN` (the message
    names `OA_CONTENT_SAME_SITE=true` for a site with only one domain).
- **Is it up?**
  - `curl https://artifacts.example.com/__open-artifacts/health` answers `{"openArtifacts":1,"version":"…"}`. It
    answers 503 if the catalog cannot be read.
