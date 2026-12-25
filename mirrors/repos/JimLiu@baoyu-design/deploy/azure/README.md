# Open Artifacts host on Azure Container Apps

`open-artifacts-host.bicep` sets up an Open Artifacts site with no disk to look after: the host in one container, its
catalog in Azure Database for PostgreSQL, its artifacts in Azure Blob Storage. The steps, from the image to the first
sign-in, backups and upgrades, are in [docs/hosting-azure.md](../../docs/hosting-azure.md). For the host itself and its
settings, see [packages/host/README.md](../../packages/host/README.md).

**Nothing on this page was run on Azure.** The template was never compiled; see [What was checked](#what-was-checked).

## What the template creates

| Resource | Details |
| --- | --- |
| Managed identity | What the host signs in with, to the registry (AcrPull), the container below (Storage Blob Data Contributor) and the database. There are no passwords or keys. |
| Storage account | One private container, `artifacts`. Shared keys and public access are off. Versioning, the change feed, soft delete and point-in-time restore are on; old versions are cleaned up. Locally redundant by default (`storageSku`). |
| PostgreSQL flexible server | `Standard_B1ms`, 32 GB, version 17, with the database `open_artifacts`. Only Microsoft Entra sign-in; the identity is its one administrator. |
| Firewall rule on it | Lets in every address inside Azure, other customers' too. What keeps them out is the sign-in. For a private network, use a virtual network instead: the template does not. |
| Log Analytics workspace | The host's log, kept for 30 days. |
| Container Apps environment and app | One replica with 1 vCPU and 2 GiB. `/data` is an `EmptyDir`: copies of the artifacts in use. |
| With `tunnelToken` | A second container, `cloudflared` (0.25 vCPU, 0.5 GiB), and no ingress. |
| Without it | An ingress that lets in `proxyAddresses` only. With none given, it lets in nobody. |

The registry with the image is yours, in the same resource group. The template only gives the identity the right to pull
(AcrPull), which is what a registry in the **RBAC Registry Permissions** mode goes by. One in the mode with **ABAC
Repository Permissions** ignores that role: create it with `--role-assignment-mode rbac`, or give the identity Container
Registry Repository Reader yourself.

The template is two files, `open-artifacts-host.bicep` and `catalog-user.bicep`, which it uses. Keep them together.

## Parameters

| Parameter | Default | Meaning |
| --- | --- | --- |
| `registry`, `image` | required | The registry's name, and the image in it with its tag. |
| `appHost` | required | The app's host name. |
| `contentHost` | required | The artifacts' host names: `{id}.example.net`, on another registrable domain. |
| `signingKeys`, `ownerKey` | required, secret | `OA_SIGNING_KEYS` and `OA_OWNER_KEY`. |
| `auth` | none, secret | `OA_AUTH`: the sign-in methods, as JSON. It replaces the owner key alone, so keep `{"kind":"owner-key"}` in it. For [Microsoft Entra ID](../../docs/hosting-azure.md#signing-in-with-microsoft-entra-id). |
| `settings` | `[]` | Any other setting of the host that is no secret: `[{ name: 'OA_SIGNUP', value: 'open' }]`. |
| `tunnelToken` | none, secret | The Cloudflare Tunnel's token. |
| `tunnelImage` | `docker.io/cloudflare/cloudflared:latest` | Pin a version for a site you depend on. |
| `proxyAddresses` | `[]` | Without a tunnel: the reverse proxy's addresses, as CIDR. It also turns on `OA_TRUST_PROXY`. |
| `cpu`, `memory` | `1`, `2Gi` | The host's share, 2 GiB for each vCPU: 4 vCPU at most, or 3.75 with a tunnel. |
| `cacheMb` | `1024` | `OA_ARTIFACTS_CACHE_MB`. The container's disk has 4 GiB with 1 vCPU. |
| `postgresVersion`, `postgresSku`, `storageSku` | `17`, `Standard_B1ms`, `Standard_LRS` | The sizes of the database and the storage. |
| `databaseHost` | the server it creates | Another server to use, such as a restored one. |
| `backupDays` | `14` | How far back the database and the artifacts can be restored, 7 to 35 days. |
| `name`, `location` | `open-artifacts`, the group's | What the resources are called (4 to 24 lower-case letters, digits and dashes, from a letter to a letter or digit), and where they are. |

## Choices worth knowing

- **The readiness probe is the host's health check; the liveness probe is not.** A new host answers the health check while
  it waits for the old one, which is what makes Azure stop the old one. A liveness probe on it would restart a host
  because its database is away for a moment. The host ends by itself when it can no longer be the active one.
- **120 seconds to stop.** The host saves what is not in the storage yet before it lets the next one take over.
- **`/data` outlives a restart of the container**, not the replica. What a crashed host had not saved is saved by the
  next one when it finds it there.
- **The tunnel's container has a readiness probe too**, so that a new revision whose tunnel does not connect does not
  replace a working one.

## When a deployment fails

- **The image cannot be pulled, or the host's log says that the storage refuses it, the first time.** A new role can take
  up to ten minutes to work. The host is started again by itself; for the image, deploy once more.
- **The image still cannot be pulled.** See the registry's mode above, and
  `az acr config authentication-as-arm show -r <registry>`: it has to be enabled for a managed identity to pull.
- **`RoleAssignmentUpdateNotPermitted`.** The identity was deleted and made again under the same name. Delete its old role
  assignments on the registry and the container, and its old administrator on the database server.
- **The host says it cannot write to `/data`.** It runs as the image's user `node`. An `EmptyDir` that is root's and that
  anybody may write to works (tried in a container here); Azure does not say who owns its own.

## What was checked

- **Run here, without Azure:** the host on Postgres 17 and with its artifacts in Azurite and in a stand-in for Blob
  Storage; a new host taking over from a running one; a host killed, its disk deleted, and another going on
  (`packages/host/test`, `e2e/host-azure.test.mjs`).
- **Run here in containers:** the image from the `Dockerfile` (arm64) with 1 CPU and 2 GiB, Postgres over TLS and Azurite
  over https, both with tokens from a stand-in for the managed identity. It served about 2 seconds after its start and
  used 223 MB at most. With about 20 writes a second, two changes of revision lost and refused nothing.
- **Read, not run:** the template's resource types, versions, properties, values and syntax, compared with Microsoft's
  Bicep reference on 2026-12-24.
- **Not checked:** `bicep build`, `az deployment group validate` and a deployment; the image on Container Apps, and built
  for amd64; the managed identity's tokens from Azure itself; turning on versioning and point-in-time restore in one
  step; Cloudflare Tunnel and Application Gateway in front; signing in with Microsoft Entra ID; a restore.

If you run it, please say how it went in [issue 214](https://github.com/openartifactsai/open-artifacts/issues/214).
