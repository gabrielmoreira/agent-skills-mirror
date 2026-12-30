# Disposable Desktop signing guest

For normal operation, see [Desktop releases](../../apps/desktop/RELEASING.md#isolated-signing-mac).
This is a release-maintainer setup. Public PRs must stay on GitHub-hosted runners.

1. On a dedicated Apple silicon Mac or in a private user directory, create
   `~/.open-artifacts-release/runner` (mode 0700). Install a verified, signed
   [Lume](https://cua.ai/docs/lume/quickstart) app in `bin/lume.app`. Copy a reviewed `arm.mjs` here.
   The launcher needs Node, GitHub CLI, SSH and permission to manage this repository's runners and variables.
   Keep the GitHub session on the host. Never run the launcher from a job.
2. Under `vms` create `oa-sign-base` from Apple's macOS restore image. The tested configuration uses
   Lume 0.11.20, macOS 27.3.1, 10 vCPUs, 20 GiB RAM, an 80 GiB sparse disk and 1920×1080.
   Use NAT, no shared folders, no audio or clipboard devices, no VNC and no bridged networking.
   Install Apple's Command Line Tools including Git, clang, notarytool and stapler in the guest.
3. Replace all default credentials. Use a separate standard user named `signer` with a local desktop session
   at boot, Finder running, Setup Assistant finished and screen sleep disabled. Keep the maintenance account's
   home private. Allow only public-key SSH without forwarding or root login. Keep the unique private key
   `signer-key` on the host, authorize its public key with `restrict` and put the verified SSH host public key
   in `known_hosts` under the alias `oa-sign-base`. Never store a personal Apple Account or certificates in the template.
4. Unpack the official [GitHub Actions runner](https://github.com/actions/runner/releases) for macOS arm64
   in `/Users/signer/actions-runner` after verifying its SHA-256 against the repository runner downloads API.
   Leave it unregistered. Install `oa-sign-listen`, `oa-sign-preflight`, `oa-sign-network` and `check-job.sh`
   (as `oa-check-job.sh`) under `/usr/local/bin` in the guest, owned by root, mode 0755.
5. In the **guest only**, use a root LaunchDaemon with `RunAtLoad` and program
   `/usr/local/bin/oa-sign-network`. It applies the guest packet filter, permits SSH from the NAT gateway,
   DNS, DHCP, public HTTP(S), NTP and loopback, and unmounts Lume's empty share. Verify private network access
   is blocked, the guest holds no signing identities and the signer passes `oa-sign-preflight` after a reboot.
6. Shut down the template. The host launcher clones the stopped disk for each invocation. Run `--probe`,
   then `mode=validate` and `mode=package` after provisioning or updating. Confirm the runner disappears from
   GitHub and the clone is gone. Rebuild from the clean template if a job fails. Never promote a used clone.
