# Kubernetes deployment

This Helm chart runs the web app, API replicas, one elected scheduler, workers, a migration Job, and an internal HTTP/WebSocket gateway. Connect existing PostgreSQL and Hindsight services, or install either service with the companion Helm chart below. All server roles mount one instance volume at the same path. A one-node disposable proof can use ReadWriteOnce. Multiple nodes need ReadWriteMany or an equivalent shared storage backend. The web pods receive only the web access token. Never give an untrusted agent access to this volume or the control-plane Secret.

### Schedule on a tainted node pool

Both charts accept `nodeSelector` and `tolerations`. For a GKE Arm pool with the standard architecture taint, pass this values file to both Helm installs with `-f arm.yaml`. The selector targets Arm nodes and the toleration allows scheduling on them, including the pre-install migration Job.

```yaml
nodeSelector:
  kubernetes.io/arch: arm64
tolerations:
  - key: kubernetes.io/arch
    operator: Equal
    value: arm64
    effect: NoSchedule
```

### Trust a private Kubernetes API or HTTPS endpoint

To trust the current cluster's API certificate, pass `--set extraCA.configMapName=kube-root-ca.crt` when installing the control plane. For a different cluster or private endpoint, put its PEM CA bundle in a ConfigMap or Secret in the Flywheel namespace and set `extraCA.configMapName` or `extraCA.secretName`. The default key is `ca.crt`; set `extraCA.key` if yours differs. The chart mounts only that key read-only and sets `NODE_EXTRA_CA_CERTS` for the API, scheduler, worker and migration Job. Configure Kubernetes API credentials separately. Restart the affected pods after rotating the CA so Node reads the new bundle.

### Install dependencies before the control plane

The application release runs its migration Job as a Helm pre-install and pre-upgrade hook. Its database, instance PVC and runtime Secret must already exist. Use two releases in the same namespace and wait for the dependency release to become Ready before installing the application. Skip the companion release when using existing services.

1. Create the namespace and provision the instance PVC. Use ReadWriteMany for deployments across nodes. Set `instanceClaim` on the application release if the claim has a different name.
2. For bundled PostgreSQL, create a Secret named `flywheel-postgres` containing `POSTGRES_PASSWORD` (database administrator) and `FLYWHEEL_DB_PASSWORD` (application role). Generate independent random passwords. On a fresh volume the initialization script creates the `flywheel` database owned by the unprivileged `flywheel` login. Subsequent password changes require rotating the database role and updating the Secrets.
3. For bundled Hindsight, create a Secret named `flywheel-memory` with the Hindsight image's model settings and credentials, such as `HINDSIGHT_API_LLM_PROVIDER`, `HINDSIGHT_API_LLM_MODEL` and `HINDSIGHT_API_LLM_API_KEY`. Each dependency has its own persistent volume. The Hindsight image runs its own embedded memory database. Provide a default StorageClass or set `postgres.storageClassName` and `hindsight.storageClassName`. Override `postgres.image` and `hindsight.image` to pin verified image digests.
4. Install the dependencies. Set `postgres.enabled=false` or `hindsight.enabled=false` to use an existing service for that component. If the application release has a name other than `flywheel`, set `controlPlaneRelease` to that name so its pods match the dependency ingress policies.

```sh
helm upgrade --install flywheel-data deploy/kubernetes/dependencies -n "$NAMESPACE" \
  --wait --timeout 25m
```

With this release name, use `postgresql://flywheel:<URL-encoded FLYWHEEL_DB_PASSWORD>@flywheel-data-postgres:5432/flywheel` for the runtime Secret's `FLYWHEEL_DATABASE_URL`, and `http://flywheel-data-hindsight:8888` for `memoryUrl`. Use the corresponding external URL for each service you supply yourself.

### Install the application

1. Create a dedicated namespace if needed. Provision a PVC called `flywheel-instance` and a Secret called `flywheel-runtime` there. The Secret must contain `FLYWHEEL_DATABASE_URL`, `FLYWHEEL_SECRETS_KEY` (32 random bytes hex encoded), and `FLYWHEEL_ACCESS_TOKEN` (at least 32 characters). Add `FLYWHEEL_HINDSIGHT_API_KEY` when the memory endpoint requires it. Reuse the same encryption key on upgrades. Back up the databases and the volume together.
2. Set `FLYWHEEL_IMAGE` to `ghcr.io/hindsightai/flywheel:<version>-runtime` or its manifest digest. The chart defaults to the development channel, `ghcr.io/hindsightai/flywheel:next-runtime`. Pin a digest for reproducible rollouts.
3. Install from the repository root using the example below. Set `memoryUrl` to the reachable Hindsight API. The pre-install/pre-upgrade hook completes bootstrap before new pods start. Drain any existing single-host runtime before its first distributed upgrade. Configure an external operator-managed backup before migrations. An image rollback does not undo a database migration.

```sh
helm upgrade --install flywheel deploy/kubernetes/control-plane -n "$NAMESPACE" \
  --set-string image="$FLYWHEEL_IMAGE" --set-string memoryUrl="$MEMORY_URL" \
  --set-string publicUrl=http://localhost:3200 --wait --timeout 12m
kubectl -n "$NAMESPACE" port-forward svc/flywheel-gateway 3200:8080
```

The gateway is a ClusterIP service. Access it over port-forward with the instance token. To publish the gateway, install an ingress controller, configure DNS and provision a TLS Secret for the external hostname. Add the following values to the application install. The Ingress takes its host from `publicUrl` and routes all paths to the gateway. Configure the controller to support WebSocket upgrades, long-lived streams and your required upload size via `ingress.annotations`.

```yaml
publicUrl: https://flywheel.example.org
ingress:
  enabled: true
  className: nginx
  tlsSecret: flywheel-tls
```

### Production operations

Both bundled dependencies run one replica. Their PVCs retain data across pod restarts. For required failover, replication or point-in-time recovery, provision managed services or database operators with those capabilities. Verify a coordinated restore of the control-plane database, Hindsight data, instance volume, browser profile volume when enabled, and original encryption key. Restrict namespace workload creation and Secret access. Enforce NetworkPolicy with the cluster CNI. The companion chart restricts ingress to the database and memory services to labelled application pods in the namespace. Size requests, limits and volumes for your workload and monitor storage growth.

The default OSS identity is a single trusted boss. A shared-tenant deployment additionally needs tenant-aware identity, isolation of agent and plugin execution, scoped credentials and restrictive network policies; the existing policies in the parent directory cover labelled agent/browser pods. Evaluate them against the actual DNS and callback endpoints.

For a disposable Kubernetes smoke test, supply `--set smokeMode=true --set replicas.worker=1` at install. This enables the fake memory client and fake harness. Use a dedicated namespace explicitly labelled `flywheel/disposable=true`. With a dedicated KUBECONFIG and FLYWHEEL_ACCESS_TOKEN, run:

```sh
node scripts/verify-kubernetes.mjs "$NAMESPACE" flywheel
```

This writes a synthetic organization, uploads a range fixture via API A, reads it through API B, starts two long tasks, scales the worker pool from one to two, verifies both tasks run concurrently, deletes one API pod, cancels the surviving run through B, and verifies a subsequent task finishes. The smoke does not exercise a real model or prove external publication idempotency.

For a multi-node test, supply a ReadWriteMany PVC for `instanceClaim` and set `spreadWorkersAcrossNodes=true`. Start with one worker and two eligible nodes, then run the smoke with `FLYWHEEL_VERIFY_MULTINODE=1`. It checks that workers land on different hosts after scaling and again after a rolling restart. Spread is evaluated independently for each Deployment revision on nodes whose taints the workers tolerate. This option requires Kubernetes 1.27 or later with support for topology spread matchLabelKeys enabled. On GKE, a Filestore CSI `standard-rwx` claim provides the shared filesystem. The relay keeps its separate ReadWriteOnce volume.

### Browser profiles and resumed work

To enable the optional relay, provision its own ReadWriteOnce PVC (default `flywheel-browser-profiles`), add a random `FLYWHEEL_BROWSER_RELAY_TOKEN` to the runtime Secret and install with `--set browser.enabled=true`. The default relay follows the development channel. When pinning the application version, set `browser.image` to `ghcr.io/hindsightai/flywheel-browser:<version>-full` from the same release. Once the relay is Ready, choose **Browsers → Open a browser**. The first session connects **Flywheel Browser** for the organization automatically. You can also connect Flywheel Browser from the organization’s Connectors page. The relay receives only its own credential. The StatefulSet provides a stable hostname and one writer for its profile volume. A network policy limits relay access to the server roles. Confirm network policy enforcement, cluster DNS and support for the Chromium sandbox on the chosen node runtime. The live viewer connects through the authenticated API.

An API rollout drops that replica's control sockets. Refreshing the viewer reconnects to the running browser through another API. Replacing the relay ends its live sessions. Opening a new session for the same team reuses the profile on disk. The relay stages approved review media for upload on its own filesystem. A workflow that passes arbitrary workspace paths to a remote Chromium still needs matching mounts.

For a disposable release with the relay enabled, `node scripts/verify-kubernetes-browser-profile.mjs "$NAMESPACE" flywheel` signs in to a synthetic site, confirms that a second profile is signed out, replaces the relay pod and checks the first profile still has its cookie and local storage.

Distributed workers use `/instance/workspaces` for task files and `/instance/harness-state/<company>/<agent>/<task>` for Codex and Claude session data. The published worker image includes Codex and Claude Code. For API billing in one organization, save `OPENAI_API_KEY` for Codex or `ANTHROPIC_API_KEY` for Claude Code in that organization’s secrets. For an instance-wide harness key, set `CODEX_API_KEY` or `FLYWHEEL_CLAUDE_API_KEY`, respectively, in the runtime Secret. For subscription access, sign in to the harness and leave its API key unset. The local Codex/Claude adapters run inside a trusted worker. Isolating mutually untrusted harness processes requires a separate sandboxing design. With two Ready workers in the disposable release, run `node scripts/verify-kubernetes-harness.mjs "$NAMESPACE" flywheel` to start Codex on one pod and resume its conversation on the other using a loopback model fixture.

#### Chromium's Linux sandbox on Kubernetes

On GKE Standard, install a containerd seccomp profile on each node eligible to run the browser. Render it for the node architecture on a Linux 4.8 or newer cluster:

```sh
node scripts/kubernetes-browser-seccomp.mjs arm64 > chromium.json
```

Use your node provisioning mechanism to install that file as `/var/lib/kubelet/seccomp/flywheel/chromium.json` (relative to the kubelet seccomp root). Set `browser.seccompProfile=flywheel/chromium.json` in the Helm release. Configure new or replacement browser nodes before scheduling pods there. For amd64 nodes render the profile with `amd64`. Use separate architecture-specific node pools for different profiles. The relay runs as an unprivileged user with all container capabilities dropped. Chromium uses Linux namespaces and a chroot inside its own sandbox.

### Worker recovery and database sizing

Each worker runs one agent at a time. Add workers for additional concurrent runs. The scheduler holds a PostgreSQL advisory lock on a reserved connection. Use a direct Postgres connection or session-mode pooling for the scheduler and the LISTEN clients. When a worker loses its lease before starting a queued run, another worker can claim it. Once execution has started, the scheduler records an uncertain outcome and puts a blocker on the task. Check the external destination before retrying a publish or other side effect. A provider may have accepted the action even when the worker received no acknowledgement.

Include the API's three additional database connections for in-flight agent mutations when sizing the Postgres connection limit, alongside the ordinary ten-connection application pools and listeners. During an upgrade, allow capacity for both the old and new pods.
