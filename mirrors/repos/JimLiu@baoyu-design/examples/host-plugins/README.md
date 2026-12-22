# Example host plugins

Nine plugins for an Open Artifacts host (Node or Cloudflare), each one file. The guide that walks through them, with
real output, is [docs/plugins.md](../../docs/plugins.md). A plugin is listed in the operator's plugin list
(`OA_PLUGINS`, or `plugins.json` in the data directory on Node):

```json
[{ "use": "/path/to/examples/host-plugins/header-auth.mjs", "config": { "secret": { "env": "PROXY_SECRET" } } }]
```

`{"env": "NAME"}` reads a setting from an environment variable (a Worker secret on Cloudflare).

Copy any of them anywhere (the data directory too). `header-auth`, `http-authz`, `company-jwt` and `hosted-login` import
`@openartifactsai/host-plugin`, which is not on npm and need not be installed: the host hands every plugin its own copy
(on Node when the plugin loads, on Cloudflare when the Worker is built).

Tests: `company-jwt.test.mjs` and `hosted-login.test.mjs` here (`node --test examples/host-plugins/company-jwt.test.mjs`); the other seven in
`packages/host-plugin/test/examples.test.ts`. Both use the test kit (`@openartifactsai/host-plugin/testing`). Five of them
also run together in a real Node host in `packages/host/test/plugins-node.test.ts`.

**On Node**, from the Open Artifacts folder (`open-artifacts-host` in the messages is
`node packages/host/src/node/main.ts`), add one to the data directory's list (a relative path starts where you are, and is
stored so it keeps pointing there), and check it before restarting:

```sh
node packages/host/src/node/main.ts plugin add "$PWD/examples/host-plugins/static-groups.mjs" \
  --config '{"groups":{"staff":"@example.com"},"roles":{"staff":"viewer"}}'
node packages/host/src/node/main.ts plugin check
```

or start the host with the list in `OA_PLUGINS` (relative paths start at the working folder):

```sh
PROXY_SECRET=… OA_PLUGINS='[{"use":"./examples/host-plugins/header-auth.mjs","config":{"secret":{"env":"PROXY_SECRET"}}}]' node packages/host/src/node/main.ts serve
```

**On Cloudflare**, bundle them in `deploy/cloudflare/plugins.mjs` under a name, build, and name them in `OA_PLUGINS`:

```js
// deploy/cloudflare/plugins.mjs
import headerAuth from '../../examples/host-plugins/header-auth.mjs';
import staticGroups from '../../examples/host-plugins/static-groups.mjs';
export default { 'header-auth': headerAuth, 'static-groups': staticGroups };
```

```
# .dev.vars (locally), or wrangler secret put for each
OA_PLUGINS=[{"use":"header-auth","config":{"secret":{"env":"PROXY_SECRET"}}}]
PROXY_SECRET=…
```

`e2e/host-plugins.test.mjs` (Node, behind a test proxy) and `e2e/cloudflare-plugins.test.mjs` (`wrangler dev`) run
`header-auth` and `static-groups` with a ten-line guard (`e2e/fixtures/host-plugins/no-export.mjs`) end to end.

## company-jwt.mjs

A complete example with several hooks: signs people in from your company's JWT cookie (`auth.authenticate`, with
`verifyJwt`, a key or a JWKS URL), refuses departments not in `departments` (`auth.identity`), gives each department
its role on every artifact without lowering the site's own (`authz.role`), refuses public links (`guard`), and adds
"My department" to the account menu (`ui`, `routes`). The session, once made, outlives the cookie: see the guide.

## hosted-login.mjs

A "Sign in with your company account" button (`auth.signIn`) that sends people to your own login page (`loginUrl`)
and back. It sets `state: true`, so the site binds the round trip to the browser: `start` passes the site's `state` to
the login page, which sends it back on the callback with an HS256 JWT (`key`, `issuer`) that carries the same `state`;
the site calls `finish` only when the callback's `state` is this browser's. A token with `status: "closed"` is refused
with the plugin's own sentence (`{reject}`), shown on the sign-in page. With `OA_AUTH=[]` it is the only way in, and
the sign-in page goes straight to it.

## header-auth.mjs

Signs people in from headers an authenticating proxy sets (`x-forwarded-email`, `x-forwarded-user`, optional groups).

**Precondition: a header proves nothing by itself.** Anyone who can reach Open Artifacts without going through the
proxy can send `x-forwarded-email: ceo@example.com`. So the plugin also requires either a shared secret the proxy adds
(`secretHeader` + `secret`), or a JWT the proxy signs (`jwtHeader` + `jwksUrl`, with `issuer` and `audience`). With
neither, its `validate` refuses the settings and the host does not start. Even then, keep the host reachable only through the proxy where you can.

## http-authz.mjs

Asks your permission service for each person's role on an artifact: a signed POST to `url`, the answer reused for 60
seconds, no access when the service fails. The service calls `POST /plugins/http-authz/invalidate` (signed with the same
secret) when permissions change.

## static-groups.mjs

Roles from the configuration, no network. Both settings are maps:

```json
{
  "use": "./static-groups.mjs",
  "config": {
    "groups": { "design": "ann@example.com, bo@example.com", "staff": "@example.com" },
    "roles": { "staff": "viewer", "design": "editor:lead@example.com" }
  }
}
```

`staff` may view everything; `design` may edit what `lead@example.com` owns. Only verified addresses count. `validate`
refuses a role other than viewer, commenter or editor, or a role for a group that is not in `groups`. Imports nothing.

## webhook-events.mjs

Posts chosen events to a URL, as Slack text or JSON, optionally signed; a failed post is retried with later events.
Imports nothing.

## invite-email.mjs

E-mails people an artifact is shared with, through any HTTP mail API (`apiUrl`, `apiKey`), from a template with the
title, role and link. Imports nothing.

## plan-limits.mjs

Live sharing for the accounts in `paid` (e-mail addresses and `@domains`), and what everyone else's Share panel says: the
`capabilities` hook tells a linked computer "no live sharing on this account; upgrade at `/upgrade`" (`upgradePath`,
a page on your site that you serve), and `guard` refuses the publish (`link.publish`) with the same sentence, so a
script that ignores the panel is stopped too. `freeArtifacts` (default 0, no limit) caps the artifacts such an account
keeps outside the trash: `guard` refuses `artifact.create` and `artifact.import` beyond it, counted with
`ctx.host.usage`. Only verified addresses count. Imports nothing.

## media-service.mjs

The site's own speech, pictures and sound effects (`media`), made at the site's cost. A page or an editor asking for a
kind it makes (`speech`, `image` and `sfx`) gets it from the plugin instead of the viewer's own key: for speech and
pictures the plugin posts the call to `url` with `token` as a bearer token and answers the files the service sends
back; a sound effect it makes itself, a short chime as a WAV (one a take, up to two, 0.2 to 3 seconds), with no
service at all, as a start for a kind of your own. The site stores
them as the artifact's uploads, counts each artifact's calls against `perHour`, and keeps an audit line per call
(`media.site.made`, `media.site.failed`, `media.site.refused`). Viewers' keys are never given to it. A kind it does not
make, or a request beyond what it declares (a wav, a picture from references), goes to the viewer's own key, where the
site allows one (`OA_MEDIA`). Imports nothing.
