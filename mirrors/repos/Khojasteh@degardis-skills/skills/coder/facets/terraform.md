---
title: Terraform
category: Infrastructure and delivery
x-claim-provenance:
- claim: State is a necessary requirement for Terraform to function; Terraform uses it to map configuration to the real world, and a plan must know the current state of resources.
  source: https://developer.hashicorp.com/terraform/language/state/purpose
- claim: Local state is stored in a plaintext file, and the state file is to be treated as sensitive data and kept out of Git workflows.
  source: https://developer.hashicorp.com/terraform/language/state/sensitive-data
- claim: When an argument cannot be updated in place, Terraform by default destroys the existing object and then creates a replacement; create_before_destroy creates the replacement first; with prevent_destroy set, Terraform rejects plans that would destroy the object; ignore_changes names attributes Terraform ignores when planning updates.
  source: https://developer.hashicorp.com/terraform/language/meta-arguments/lifecycle
- claim: The dependency lock file records provider selections, belongs in version control, and tracks only provider dependencies; version selections for remote modules are not remembered.
  source: https://developer.hashicorp.com/terraform/language/files/dependency-lock
- claim: A moved block updates a resource's address without destroying it.
  source: https://developer.hashicorp.com/terraform/language/modules/develop/refactoring
- claim: The -target option is for exceptional circumstances only and is not recommended for routine operations; a saved plan file contains sensitive values in cleartext.
  source: https://developer.hashicorp.com/terraform/cli/commands/plan
---

A Terraform configuration describes resources, and the state records which real object each resource address stands for. Every plan is computed from three things: the configuration, the state, and what the provider reports about the real objects. A change to any of them changes the plan, so the same configuration can plan nothing in one workspace and a replacement in another. The state is therefore part of the system and not a cache: losing it, editing it by hand, or pointing a configuration at the wrong one detaches the configuration from what exists.

State and saved plan files hold the resource attributes they record in clear text, secrets among them, whatever the configuration marks as sensitive. That makes the state backend, its access control, and its locking part of the security and concurrency model, and a state file in version control a disclosure.

An edit that looks small can replace a resource. When an argument cannot be changed in place, Terraform destroys the existing object and then creates a new one, which for a database, a disk, or an address means data loss or an outage. `create_before_destroy` reverses the order where the provider and naming allow two to exist at once, `prevent_destroy` makes Terraform reject a plan that would destroy the object, and `ignore_changes` tells it to leave named attributes alone, which also hides drift in them. Which arguments force replacement belongs to the provider and its version, and the plan output is where a replacement is visible before it happens.

A resource's address is its identity. Renaming a resource or moving it into a module reads to Terraform as one object removed and another added unless a `moved` block, where the resolved version has it, records that the address changed, and a change to a `count` or `for_each` key renames instances the same way.

The dependency lock file fixes provider versions and checksums and belongs in version control, but it does not cover modules: a remote module follows its own version constraint, or its source reference where none is given. Provider upgrades change defaults, argument names, and which changes force replacement, so a plan that was empty before an upgrade is the evidence that it stayed so.

`plan` proposes and `apply` changes real infrastructure, with cost, access, and data consequences that a code review does not see, and applying needs credentials for the target. `-target` plans only part of the graph and is meant for exceptional circumstances, since it leaves the rest of the configuration unreconciled. Evidence about a change is the plan for each workspace and environment it reaches, read for every create, update, replace, and destroy, and not the fact that the configuration validates.
