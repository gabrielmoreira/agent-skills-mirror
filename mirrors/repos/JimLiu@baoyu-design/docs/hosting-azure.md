# A site on Azure Container Apps

[中文](hosting-azure.zh-CN.md)

**At the end** you will have an Open Artifacts site on [Azure Container Apps](https://learn.microsoft.com/azure/container-apps/),
with nothing to look after but its settings: no virtual machine, and no disk that matters. Accounts, sharing and titles are
in Azure Database for PostgreSQL, the artifacts in Azure Blob Storage, and both can be taken back to an earlier moment.
It signs in to both with a managed identity, so no password or key for them exists.

**What was run for this guide.** The image from the `Dockerfile`, in containers with the template's 1 vCPU and 2 GiB, on
Postgres 17 and on Azurite, Microsoft's emulator of Blob Storage, both over TLS and with tokens from a stand-in for the
managed identity; replacing a running container by a new one; and killing one and deleting its disk while boards were
edited. **Nothing here was run on Azure or through Cloudflare:** the template was checked against Microsoft's reference
and never compiled or deployed. Steps that need either are marked **Not run here**.

**Before you start** you need:

- an Azure subscription where you may create resources and assign roles (Owner, or Contributor with User Access
  Administrator), and the [`az` command](https://learn.microsoft.com/cli/azure/install-azure-cli), signed in;
- **two names on two different registrable domains**, for example `artifacts.example.com` for the app and `example.net`
  for the artifacts ([why](hosting.md#two-web-origins));
- something in front that sends every name under the second domain to the host: see the next section;
- a clone of this repository. There is no ready-made image; the registry builds one.

> **If you are an agent doing this for someone**
>
> - Ask, never guess: the subscription, resource group and region; the two names; what stands in front; who may sign up
>   and who is an admin; the sign-in methods.
> - Only the person can: accept costs, create the tunnel and its token, add DNS records, sign in with the owner key.
> - Never print a secret. Read `signingKeys`, `ownerKey` and `tunnelToken` from a file or a vault, not from the chat.
> - Ask before creating or deleting anything on Azure. After two failures of the same step, stop and report.

## What stands in front

Every artifact has a host name of its own (`art-….example.net`), so the site needs a **wildcard name**. Container Apps
binds custom domains one by one: its documentation has no wildcard among them, and it answers 404 for a name it does not
know. So something else takes the requests:

| | How | Good to know |
| --- | --- | --- |
| **Cloudflare Tunnel** | A second container (`cloudflared`) opens a connection to Cloudflare, and requests come in through it. The app has no public address on Azure. The template sets it up. | Both domains are on Cloudflare. On its Free and Pro plans an upload may have 100 MB at most. |
| **Your own reverse proxy** | [Azure Application Gateway v2](https://learn.microsoft.com/azure/container-apps/waf-app-gateway) with a wildcard listener and certificate, or any proxy you run. It sends requests to the app's Azure address. | The gateway is billed by the hour. Container Apps ends a request after 240 seconds, event streams too; pages and computers connect again. The settings the proxy needs are [below](#with-your-own-reverse-proxy). |

Azure Front Door was left out: the library page and linked computers keep event streams open, and Microsoft's documents
do not say that it passes them on.

## Steps

### 1. Build the image

```bash
az group create --name open-artifacts --location westeurope
```

```bash
az acr create --resource-group open-artifacts --name <registry> --sku Basic --role-assignment-mode rbac
```

From the clone's root, with the version in the tag:

```bash
az acr build --registry <registry> --image open-artifacts-host:0.37.1 --file Dockerfile .
```

**Not run here.** The registry's name is unique across Azure: letters and digits only. A subscription on free credits
cannot build in the registry; build with Docker and push instead.

### 2. Make the tunnel

With your own proxy, skip this step.

In the Cloudflare dashboard, **Networking → Tunnels**, make a tunnel and copy its token. Give it two **published
application** routes, both to the service `http://localhost:4900`:

| Subdomain | Domain |
| --- | --- |
| `artifacts` | `example.com` |
| `*` | `example.net` |

Then look at the DNS records of `example.net`. If there is none for `*`, add one: a proxied `CNAME` from `*` to
`<tunnel id>.cfargotunnel.com`.

In the settings of both routes, make the idle connection expiration (`keepAliveTimeout`) 4 seconds: the host closes idle
connections after 5, and a request sent on one just then would fail. Leave the HTTP Host header empty: the host goes by
the name that was asked for. Cloudflare's free certificate covers one level of names (`*.example.net`), not two
(`*.oa.example.net`). **Not run here.**

### 3. Create the site

Make the two secrets, the signing key and the owner key, by running this twice, and keep them where you keep passwords.
A site you restore one day needs the same signing key.

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Write `site.bicepparam` beside the clone, not in it, with your values:

```bicep
using 'open-artifacts/deploy/azure/open-artifacts-host.bicep'

param registry = '<registry>'
param image = 'open-artifacts-host:0.37.1'
param appHost = 'artifacts.example.com'
param contentHost = '{id}.example.net'
// Secrets come from the shell, never from this file.
param signingKeys = readEnvironmentVariable('SITE_SIGNING_KEY')
param ownerKey = readEnvironmentVariable('SITE_OWNER_KEY')
param tunnelToken = readEnvironmentVariable('SITE_TUNNEL_TOKEN')
param settings = [
  { name: 'OA_OWNERS', value: 'you@example.com' }
  { name: 'OA_SIGNUP', value: 'domain:example.com' }
]
```

Set the three variables in your shell and deploy:

```bash
az deployment group create --resource-group open-artifacts --parameters site.bicepparam
```

**Not run here.** The database takes the longest. If the image cannot be pulled the first time, deploy once more: a new
role can take minutes to work ([more on failures](../deploy/azure/README.md#when-a-deployment-fails)). `settings` takes
any setting of the host that is no secret ([all of them](../packages/host/README.md#settings)); sign-in providers go in
`auth`, which is stored as a secret ([how to write it](hosting-server.md#sign-in-providers), and
[for Microsoft Entra ID](#signing-in-with-microsoft-entra-id)).
[`deploy/azure/README.md`](../deploy/azure/README.md) lists what is created and every parameter.

### 4. Sign in

```bash
curl https://artifacts.example.com/__open-artifacts/health
```

**Expect:** `{"openArtifacts":1,"version":"…"}`. While it says `"standby":true` as well, the host still waits for another
one to end. Then open `https://artifacts.example.com/auth/sign-in` and sign in with the owner key.

If it does not answer, read the log:

```bash
az containerapp logs show --resource-group open-artifacts --name open-artifacts --container host --tail 50
```

A line `Active on postgres://…` says that the database let it in. A host that cannot reach its storage says why and
ends; Azure can take a few minutes to apply a new role, and the container is started again until then.

Publish an artifact and open it: that shows that the wildcard name works. Then
[connect your computers](connecting-agents.md).

## Signing in with Microsoft Entra ID

Your team can sign in with their Microsoft work accounts. Know this first: **Entra ID does not tell the site that an email
address is verified**, and the site goes by verified addresses only. So with Entra ID as the sign-in:

| | |
| --- | --- |
| Who gets an account | `OA_SIGNUP` has to be `open`. That lets in the accounts of **your directory** and nobody else, guests in it included, because the app below is registered for that one directory. `domain:…` and `owners-only` refuse everybody, and `invite` lets in only members of a group that something was shared with. |
| Admins | `OA_OWNERS` has no effect on them. The person with the owner key is the admin. |
| Sharing | With links and with groups. In the Share panel people choose from the groups they are in themselves. Something shared with an address or a domain does not reach anybody. |

If your team needs sharing by address, use Google or GitHub, which say that an address is verified.

1. Register the app. The command prints its id, `<appId>`:

   ```bash
   az ad app create --display-name "Open Artifacts" --sign-in-audience AzureADMyOrg --web-redirect-uris https://artifacts.example.com/auth/oidc:entra/callback --query appId --output tsv
   ```

2. To share with groups, let the sign-in name them:

   ```bash
   az ad app update --id <appId> --set groupMembershipClaims=SecurityGroup
   ```

   They arrive as object ids, not as names, and the Share panel shows them that way; in the sharing API a group is
   `group:oidc:entra:<object id>`. Somebody in more than 200 groups arrives with none.
3. Make a secret. It is valid for a year, and making one removes the ones before it. This keeps it off the screen:

   ```bash
   SITE_ENTRA_SECRET=$(az ad app credential reset --id <appId> --query password --output tsv)
   ```

4. Put the sign-in methods into a variable of the same shell. The tenant id is what
   `az account show --query tenantId --output tsv` prints:

   ```bash
   export SITE_AUTH='[{"kind":"owner-key"},{"kind":"oidc","id":"entra","name":"Microsoft","issuer":"https://login.microsoftonline.com/<tenant id>/v2.0","clientId":"<appId>","clientSecret":"'"$SITE_ENTRA_SECRET"'"}]'
   ```

5. In `site.bicepparam`, add `param auth = readEnvironmentVariable('SITE_AUTH')`, and in `settings` make `OA_SIGNUP`
   `open` and add `{ name: 'OA_SHARE_PEOPLE', value: 'group' }`, so that nobody is offered sharing by address. Deploy
   again, with the variables of [step 3](#3-create-the-site) set too.

Keep the tenant id in the issuer. `common` and `organizations` stand for accounts of any directory, which together with
`open` is not what you want. **Not run here** with Entra ID itself: what the site does with such a sign-in was tried with
a stand-in for it.

## With your own reverse proxy

Leave `tunnelToken` out and give the proxy's addresses, as Azure sees them, in `proxyAddresses`
(`param proxyAddresses = ['203.0.113.10/32']`). Only they are let in, because the host then believes what the proxy says
about the name that was asked for. The proxy has to:

- take `artifacts.example.com` and `*.example.net`, with their certificates;
- send every request to the deployment's `proxyTarget`, **with that name as the Host**, and the name the browser asked for
  in `X-Forwarded-Host`, replacing whatever the client sent there;
- set `X-Forwarded-Proto: https`, pass WebSockets on, and not buffer `text/event-stream`.

On Application Gateway, that is a wildcard listener, a backend setting that overrides the host name with the backend's, a
rewrite rule for `X-Forwarded-Host`, response buffering off, and a request timeout of some minutes. **Not run here.**

## Deploying a new version

Build an image with a new tag, change `image` in `site.bicepparam`, and deploy again.

Azure starts the new container before it stops the old one, and only one host may be active. So the new one waits, and
says that it is healthy; Azure stops the old one; the old one saves what is not saved yet and lets go; the new one takes
over. Requests that reach the new one meanwhile wait for up to a minute. Open pages connect again by themselves.

**Keep it at one replica.** A second one would not share the load: it would wait for the first to end.

## Backup and restore

The template turns on point-in-time restore for the database and the artifacts, 14 days back (`backupDays`).

To take the whole site back to a moment, stop it first, and use **the same moment** for both. **Not run here.**

1. Stop the host. The first command shows the name of the revision that runs:

   ```bash
   az containerapp revision list --resource-group open-artifacts --name open-artifacts --output table
   ```

   ```bash
   az containerapp revision deactivate --resource-group open-artifacts --revision <revision>
   ```

2. Restore the artifacts, in place:

   ```bash
   az storage blob restore --resource-group open-artifacts --account-name <storageAccount> --time-to-restore 2026-12-24T08:00:00Z --blob-range artifacts artifacts-0
   ```

3. Restore the database. Azure makes a new server from it:

   ```bash
   az postgres flexible-server restore --resource-group open-artifacts --name <newServer> --source-server <server> --restore-time 2026-12-24T08:00:00Z
   ```

   The new server has no firewall rules. Add the one that lets Azure in:

   ```bash
   az postgres flexible-server firewall-rule create --resource-group open-artifacts --server-name <newServer> --name azure --start-ip-address 0.0.0.0 --end-ip-address 0.0.0.0
   ```

   See in the portal, under **Authentication**, that Microsoft Entra sign-in is on and the identity `open-artifacts` is an
   administrator: Microsoft does not say whether a restore keeps that.
4. Add `param databaseHost = '<newServer>.postgres.database.azure.com'` to `site.bicepparam` and deploy again. That starts
   a new host.

An artifact somebody deleted for good comes back in the same way, its files from the storage and its row from the
database. Try a restore before you need one: Microsoft does not say how one treats versions that the clean-up rule has
already removed, although they are kept as deleted data for as long as a restore can go back.

`deploy/backup.sh` is for sites that keep everything in a data folder. It does nothing useful here.

## Moving a site that has a data folder

The artifacts move by themselves: start the host once with its old data folder and `OA_ARTIFACTS_URL` (outside Azure also
`OA_ARTIFACTS_KEY`), and wait for the line `The artifact folders on this disk are in the store.` There is no tool that
moves a SQLite catalog to Postgres, so accounts, sharing and links do not move: a site with a new database starts empty,
and its people publish again from their computers.

## Taking the site down

This deletes everything in the resource group: the site, the database, the artifacts, their backups, and the registry
with the image. **It cannot be undone**, so have a copy of what you want to keep; people can export their artifacts from
the page. Look first at what is in the group:

```bash
az resource list --resource-group open-artifacts --output table
```

```bash
az group delete --name open-artifacts
```

Then delete what is not in Azure's group: the tunnel and the two DNS records at Cloudflare, and the app registration, if
you made one (`az ad app delete --id <appId>`). **Not run here.**

## Good to know

- **What a crash can lose.** What a linked computer or an agent sends is stored before it is told so (while the
  storage does not answer, an agent's action is answered after 10 seconds all the same). What people do on a
  page follows about a second later. A container that is killed without warning can lose that second; for a large
  artifact in constant change it can be 15 seconds.
- **The database's port** is 5432. PgBouncer (6432) hands connections around, and the host's lock with them: do not use it.
- **When the database restarts** for maintenance, the host ends and Azure starts it again. The site is away for about as
  long as the database, and what people did on a page in the last second or so before it can be lost.
- **Costs** go on around the clock: the container (it never scales to zero), the database, the registry, the logs, and a
  little storage.
- **Several hosts at once** are not supported, and neither is S3.
