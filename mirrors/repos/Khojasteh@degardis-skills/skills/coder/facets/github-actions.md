---
title: GitHub Actions
category: Infrastructure and delivery
x-claim-provenance:
- claim: The pull_request_target event runs in the context of the default branch of the base repository; running untrusted code on this trigger may lead to security vulnerabilities; secrets are not passed to the runner when a workflow is triggered from a forked repository, and GITHUB_TOKEN has read-only permissions in pull requests from forked repositories.
  source: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
- claim: The preferred approach to handling untrusted input in an inline script is to set the value to an intermediate environment variable, as a defence against script injection; a workflow dependency lockfile records the exact commit for every action a workflow depends on, and pinning an action to a full-length commit SHA mitigates a backdoor added to the action's repository.
  source: https://docs.github.com/en/actions/reference/security/secure-use
- claim: Events triggered by the GITHUB_TOKEN will not create a new workflow run, except that workflow_dispatch and repository_dispatch events always create workflow runs and certain pull_request events create runs that need approval.
  source: https://docs.github.com/en/actions/concepts/security/github_token
- claim: continue-on-error prevents a job from failing when a step fails, and a workflow run from failing when a job fails; the always() conditional expression lets a job run even if a job it depends on did not succeed.
  source: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax
- claim: The needs context gives a job the result, success, failure, cancelled, or skipped, of each job it depends on.
  source: https://docs.github.com/en/actions/reference/workflows-and-actions/contexts
- claim: Self-hosted runners carry no guarantee of running in an ephemeral, clean virtual machine and can be persistently compromised by untrusted code in a workflow.
  source: https://docs.github.com/en/actions/reference/security/secure-use
- claim: With the exception of single-CPU runners, each GitHub-hosted runner is a new virtual machine.
  source: https://docs.github.com/en/actions/concepts/runners/github-hosted-runners
- claim: A cache hit requires an exact match to the provided key; without one the cache action searches for partial matches of the key and then the restore keys.
  source: https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching
---

A workflow runs on an event, and the event decides whose code runs with whose access. A workflow triggered by `pull_request` from a fork runs the fork's code, receives no secrets, and gets a read-only token. One triggered by `pull_request_target` runs in the context of the base repository, where secrets are available, so a workflow on that trigger that fetches and runs the pull request's code hands the base repository's access to whoever opened the pull request. The same question, which revision's workflow file and which revision's code, applies to `workflow_run`, scheduled, and manually dispatched workflows.

Text from an event is input. A title, branch name, comment, or commit message expanded with `${{ }}` directly inside a `run:` script becomes part of the script before the shell sees it, which lets its author inject commands; passing the value through an environment variable keeps it data. The same holds for values written to the environment or output files that later steps read.

An action referenced by a tag or a branch runs whatever that reference points to on the day of the run, with the job's token and secrets. Only a reference that resolves to one exact commit fixes the code that runs, whether the workflow names the full commit SHA or a lock on its dependencies records it. The job's `permissions` set what its token may do, and what it gets when none are declared depends on repository and organization settings.

Some behavior is easy to assume wrongly. A push or other event made with the workflow's own `GITHUB_TOKEN` does not start new workflow runs, with exceptions such as `workflow_dispatch` and `repository_dispatch`, so a workflow that commits or tags does not trigger the checks that event would otherwise start. A step that fails stops its job unless conditions say otherwise, and `continue-on-error` can leave a failed run reporting success. A job under `if: always()` runs even after a job it needs has failed and then passes or fails on its own steps, so a check that looks only at that job misses the failure unless the job reads the results of the jobs it needs. Whether a job starts clean depends on the machine its runner uses: one created for the job is clean, while one that is reused, as the machine behind a self-hosted runner can be, may keep files and state from earlier jobs. Apart from that, jobs share nothing unless artifacts, caches, or outputs carry it, and a cache key that omits an input restores stale results.

A workflow file is exercised only by running it. Syntax checks and local runners cover expression and schema errors, but triggers, permissions, secrets, runner images, concurrency groups, and required-check settings take effect only on the hosting service, in the repository and branch they are configured for. Evidence about a workflow change is a run of that workflow on the event it is meant for, and a change to a workflow that gates merges, publishes artifacts, or deploys reaches beyond the repository's code.
