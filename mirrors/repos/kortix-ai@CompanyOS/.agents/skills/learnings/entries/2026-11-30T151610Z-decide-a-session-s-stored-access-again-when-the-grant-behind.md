---
recorded: 2026-11-30T15:16:10Z
incident_date: 2026-11-06
---
# Decide a session's stored access again when the grant behind it changes

**Rule:** A value stored on a session row that is derived from a grant (`metadata.repository_access`) is decided again whenever the grant can have changed: at a gate that would refuse, at the daemon's config-release request, and before a new box is chosen. Never store a grant-derived value once at create and read it for the life of the session. Decide it with the same function as session create (`repositoryAccessFor`), and keep the stored value when the manifest cannot be read.

**Trigger surface:** Adding or reading a session-row flag that comes from `kortix.yaml` or a role: `repository_access` / `workspace_mode` (`apps/api/src/projects/lib/session-repository-access.ts`), the Git proxy authorization (`authorizeGitProxy`), the repository gate on the HTTP routes (`assertAgentSessionWorkspaceAllowsRepository`), the config-release descriptor route, and the box allocation on wake and restart.

**Incident:** 2026-11-06 to 2026-11-18, about 25 agent feedback reports from one research workspace. Long-lived pinned and scheduled sessions were created while their agent had no repository grant (and, from 2026-11-10 to 2026-11-12, while the MFA launcher check refused, fixed by #12551). The grant was then merged into `kortix.yaml`, but each session kept `repository_access: false` from its create day: the Git proxy refused its push, `kortix cr` answered `session_repository_access_denied`, and the CLI told the agent to start a new session, which the agent's continuity rules forbade. Hundreds of commits stayed local in sandboxes that later failed. Fixed by the fb-repo-access branch: the rule runs again at those points, both ways.

**Enforcement:** flow `GH-22` (a session's token is refused by the Git proxy, then clones, pushes its branch and opens a change request after a merged grant, then is refused again after the grant is taken back), flow `CFG-17` (the descriptor request decides access again in both directions and stores it; an owner read writes nothing), flow `SCOPE-9` (a session whose launcher cannot read the files stays refused and the `hint` names `project.gitops.read`), and `apps/api/src/projects/lib/session-repository-access.test.ts` (both directions, the launcher half, service-account trigger runs, a failed manifest read keeps the stored value).
