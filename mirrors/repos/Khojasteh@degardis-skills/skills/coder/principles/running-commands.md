---
title: Running a command
applicability:
- Before a command runs
x-claim-provenance:
- claim: An attacker can register a package name that looks like a popular package's so that users take the malicious package instead of the intended one.
  source: https://slsa.dev/spec/v1.0/threats
  scope: SLSA v1.0, Threats and mitigations, Typosquatting.
- claim: Cargo can compile and execute a package's build script before building the package.
  source: https://doc.rust-lang.org/cargo/reference/build-scripts.html
  scope: Cargo build-script reference.
- claim: Gradle evaluates settings and project build scripts before executing selected tasks.
  source: https://docs.gradle.org/current/userguide/build_lifecycle.html
  scope: Gradle 9.8.0 build lifecycle documentation.
- claim: ESLint configuration can be an executable JavaScript or TypeScript module loaded for a lint run.
  source: https://eslint.org/docs/latest/use/configure/configuration-files
  scope: ESLint flat-configuration documentation.
---

A capable agent runs a command on the strength of its kind or purpose: a build is taken as harmless, a remembered invocation as the project's own, a command meant only to inspect as free of effects, a test run as quick. It then leaves behind a change the requester must repair or someone else will notice, executes code nobody vouched for, or spends an hour on a question a minute would have settled.

Establish the adopted tool, resolved version, configuration, and invocation from repository instructions, manifests, lock state, scripts, and nearby automation. Use the project's wrapper or script when it owns environment setup or argument forwarding. Do not substitute a globally available tool or remembered syntax for the configured one.

Before running a command, state the question it can answer, the result that changes the next action, its selector and environment, and any files, dependencies, services, load, or spend it may affect. Choose the narrowest invocation that answers that question and request only useful output.

Treat project-controlled executable configuration as code. Establish whether the command can load or execute code, plugins, build scripts, hooks, configuration, or dependencies from the subject material; if it can, that material runs with this run's access. A request to work on a project establishes as trusted for execution the project as the requester supplied it, including the requester's own unmerged work, together with this work's own edits. Material that reaches the work from another party without the project having accepted it, other than what the work brings in to build on, stays untrusted until the requester vouches for it, such as another author's unmerged change, branch, or patch, a script the requester found, or a repository or archive the work obtains; supplying it to be worked on does not vouch for it. Code supplied without its project is trusted as the project would be, but where the request or the code itself names someone else as its author or source, only once the requester says that it is part of their project or vouches for it. Run the command only when everything it executes is trusted or the requester has explicitly authorized the identified execution; otherwise use non-executing inspection or leave the dependent claim unverified. Read-only intent, a familiar command category, and disposable output establish neither trust nor permission to execute the material.

What the work brings in or upgrades to build on, such as a dependency, plugin, tool, or starter, comes from another party too. It becomes trusted, together with what its resolution selects, once whoever its choice belongs to has accepted it, and stays untrusted until then. Where the choice is the requester's, naming or approving it accepts it. Where the choice is left to the work, as in a new product, in standalone code, or under an allowance, choosing it is not enough, because a package can be published under a name made to pass for another: accept it only after establishing, from evidence other than the name, such as the installation instructions its maintainers publish, that what is obtained is the one intended and comes from where they publish it.

Whether a command exercises the software and what it leaves behind are separate questions. An effect is disposable output only when nothing outside this run depends on it, it stays outside maintained material and the material under analysis, and removing it returns everything the command changed, whether files, processes, services, data, accounts, or remote systems, to its state before the run, with nothing anyone else made or relies on lost or altered. Judge every effect a command can have by that test rather than by the command's kind, its usual purpose, or the fact that it was invoked from a software workspace, and treat an effect the evidence cannot show to pass as going beyond disposable output. For example, a fresh build directory, cache, or report usually passes, as does an environment, container, or test database created for the run from the project's own declarations, while code generation or a fix mode writing into maintained material, replacing an existing dependency install, writing to a developer database, leaving a process running, calling a remote system under a credential, or incurring spend fails.

A command with any effect beyond disposable output changes the project or its environment. Each task's approach and guides decide which kinds of command it may run, and with which effects, if any; a check a guide prescribes never overrides a limit the approach or the task's authority sets, though one outside that limit still sets the evidence its claim needs.

Before a run whose duration is not already known to be short, estimate how long it will take and what it will consume, from its size and the cost of one unit of its work, and fix the longest it may run and what will be concluded if it reaches that limit. Where a smaller input, a narrower selection, or a shorter run can answer the same question, run that instead. A run that reaches its limit is stopped and reported as not having settled its question, never left running in the hope that it will.

Do not repeat equivalent commands or run a broad suite after every edit; a broader adopted check runs once, when the combined change or repository instructions require its coverage. A command is equivalent to an earlier one when nothing that decides its result has changed, and starting again from a clean state changes nothing by itself: reuse what the earlier one produced. Keep repository-mandated checks distinct from evidence for the requested outcome.

Record the actual command scope and result in re-readable working state, taking the tool's own count of matched, collected, or deselected items as the evidence that a selector reached the intended scope.
