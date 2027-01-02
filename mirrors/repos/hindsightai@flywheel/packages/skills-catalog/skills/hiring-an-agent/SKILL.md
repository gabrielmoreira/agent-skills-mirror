---
name: hiring-an-agent
description: "Open this when the plan lists agents to hire, or when the work needs an agent that the plan does not list. Read here how to write the charter, and what to do while a rule holds the hire."
version: 11
tags: [doctrine, delegation]
builtIn: true
requires: [handing-work-to-another-agent]
---

# Hiring

## When

The plan decides who the work needs. Hire the agents you gave in `hires` of `write_plan`. While a rule holds the plan, nobody is hired before the plan is accepted.

When the work needs an agent that you did not give there, revise the plan first. Say why the team needs the agent. Then hire.

Do not hire to avoid a task.

## How

Use `hire_agent` with the role, a name, the charter and one sentence on why.

Write the charter for this job. Say what the agent owns. Say the rule that decides whether its work is good. Say which sources it trusts first, and what it does when a source cannot confirm a fact. Keep it under 2,000 characters. Each agent reads the skills of its team. Do not repeat a method that a skill holds.

Name only a tool you can reach. Your prompt lists them under "Tools you can reach". When the job needs a tool that is not on the list, call `request_access` for it. Say what goes unmeasured without it. Then write what the agent does until the tool connects.

Leave the charter out only when the role's general charter fits the job.

The rationale is the sentence from the plan on why the agent exists. The new agent joins your team.

## When the hire starts

Read the answer of `hire_agent`.

- If the answer has no request, the hire starts at once. Give the new agent its first task.
- If the answer has a request, a rule from the boss holds hires. The hire waits until the boss answers. Its message names the task where the boss decides.
- Comment on that task at once. Explain the hire for a person who is not technical.
- In your own task, say that you wait, and what you will do when the boss says yes.

## While it waits

Continue with the work that does not need the new agent. If all the work needs it, block the task on the request and stop.
