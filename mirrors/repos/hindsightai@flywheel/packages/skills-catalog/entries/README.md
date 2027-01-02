# Author a catalog package

The catalog indexes two directory levels, publisher and release directory. A team release contains `catalog-entry.yaml`. A shared resource release contains `catalog-library.yaml`. The manifest supplies its namespaced ID and version. Adding a team directory also makes its entry discoverable in the installed catalog.

Start with [the support team](./hindsight/answer-support-tickets/catalog-entry.yaml). Its team definition declares roles, work, stages and metrics. Its documents are editable starting templates. Its skills teach the agents how to work. Email support and the weekly topic review are separate, default-on components. Disabling weekly review omits its schedule. Disabling email support omits its connection prompt.

## Declare the package

1. Give the release a stable `publisher/name`, a three-part version and `apiVersion: catalog.hindsight/v1`. Use unique solution keys for stable catalog URLs. Change the version whenever shipped contents change.
2. Reference a definition using a path relative to the manifest directory. Map local skill IDs to directories with a matching `SKILL.md` and document keys to template files. A shared resource reference includes its fully qualified ID and the digest of its owning release. Ship the referenced library in the same catalog distribution. See the [shared skills library](./hindsight/shared-skills/catalog-library.yaml).
3. Put selectable features under `components`. Each component references its descriptor. Use `label` and `description` in the descriptor for the installer, `contributes` for team resources, and `dependsOn` for component dependencies. A choice with `select: one` lists alternative implementations, their versioned capability and the author's default. Stages that need that capability name it under `stageRequirements`.
4. For software, declare the execution target and artifact IDs on the consuming component. Put the immutable sources in `package.lock`. Each variant specifies platform, architecture, SHA-256, bytes and a bundled file or external source. Images also require a digest-pinned reference. List connection slots and required scopes. Credentials and spending authorization belong to the installation.
5. Verify the complete release, each alternative, and a configuration with optional components disabled. Test missing accounts and incompatible workers. The integration suite compares default built-in releases with their existing catalog behavior.

The [independent renderer fixture](../../../apps/server/test/fixtures/catalog-packages/frameforge/scene-workshop/catalog-entry.yaml) shows a stage consuming a versioned capability with a defined input and output. The component names its worker constraints separately from its account slot.

## Preview and install

Use the catalog entry's **Installation options**, or inspect the same plan from the CLI. The preview below chooses a support team without email support. Use the organization ID for the intended instance.

```sh
flywheel catalog preview hindsight/answer-support-tickets \
  --organization "$ORG_ID" --component email-support=false
```

Apply the returned digest with the same choices and a request key. Reuse that key when retrying the same installation. Choose a new key for a second team.

```sh
flywheel catalog apply hindsight/answer-support-tickets \
  --organization "$ORG_ID" --component email-support=false \
  --digest "$PREVIEW_DIGEST" --request-key "$INSTALL_REQUEST_ID" \
  --name "Customer support"
```

For an existing team, pass `--team` to both commands. A team that asks what it should do accepts `--want`. Use `--choice renderer=implementation` for a declared alternative and `--target component=environment-id` for placement. Review and change an installed function's choices under **Team settings → Functions → Package settings**.

Run `pnpm catalog:project` after changing the default definition of a shipped entry. This refreshes the browser-compatible TypeScript projections. The parity suite compares them with the compiled packages.

## Configuring a worker

For an external renderer, create an organization execution environment and declare its platform, architecture and GPU availability. Select that environment for the component in the install preview. The worker's operator provides a REST connection with an HTTPS URL and `packageProtocol` set to `jobs/v1`. Bind its token through the organization vault. In the function's package settings, grant the required scopes and a maximum charge per job in cents. An installation does not convey another team's permission to use an account.

The worker implements these paths relative to the connection URL:

| Request | Contract |
|---|---|
| GET `capabilities?target={target}` | Return the target ID, platform, architecture, GPU availability, `idempotent: true`, `enforcesMaximum: true` and `artifactSetupCostCents: 0`. Candidate probes can prepare software before any job is submitted. |
| GET `artifacts/{sha256}` | Readiness for the requested target and operation. Return the digest, target ID and ready flag, or 404. |
| POST `artifacts` or PUT `artifacts/{sha256}` | Prepare a locked image or environment, fetch a locked external input, or receive the bytes of a bundled input. |
| POST `quotes` | Return a maximum charge in cents and attest that the worker enforces the maximum and supports idempotent submission. |
| POST `jobs` | Accept the target, component, release digest, artifact digests and spending limit. Return a job ID. Reusing the idempotency key must return the original job. |
| GET `jobs/by-key/{key}` | Recover the job ID after an interrupted submission. Return 404 only when no such job was accepted. |
| GET `jobs/{id}` and GET `jobs/{id}/output` | Return job status, then the completed output's filename, media type, byte count, SHA-256 and bytes. |

For additional local download hosts, set `FLYWHEEL_PACKAGE_DOWNLOAD_ORIGINS` to the approved comma-separated HTTPS origins on the instance. Redirect destinations must also be approved. A package can instead include locked files under its own directory.


A job component may declare `jobInputs.fields` for work-product field names and `jobInputs.attachments` for standalone attachment filenames on the stage task. The provider receives these selected values and content-addressed file references. Each admitted run keeps its input snapshot across retries. Editing the scene and starting a new run gives the provider a new operation key.

Run the offline-provider tests with `pnpm --dir apps/server exec vitest run test/services/package-provisioning.test.ts`. To repeat the stock video comparison, pass a scratch directory, the packed CLI binary in its installation's `node_modules/.bin` directory, and a disposable instance prepared by the previous CLI's explicit media install to `apps/server/test/smoke/portable-video.ts` using tsx. Set `FLYWHEEL_DATABASE_URL` to a disposable PostgreSQL test server. The verifier installs both package environments, renders the same local Kokoro scene, retrieves both outputs and saves its measurements in the scratch directory.
