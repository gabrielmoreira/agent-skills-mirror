# Rules for this repository

These are not suggestions. Check every output against them before you send it.

## Product requirements apply across business functions

Treat every reported product requirement as applying to catalog teams and teams built from scratch. The organization, VM, team, or work product in a report is an example for diagnosis and verification. Infer no catalog-specific requirement from it.

Implement shared behavior using declared capabilities, work-product state, permissions, or team configuration. A custom function with the same declarations must get the same behavior. Never select shared behavior or its defaults by catalog key, team name, or media type merely because the motivating example used it.

When verifying a shared change, include a different business function or a custom team alongside the motivating example.

Never create a business-function-specific database table. Represent the structured data a function needs through shared models and function-scoped declarations. Use declared work-product types and fields, evidence definitions, measures, facts, and KPIs as appropriate. Extend the shared model when a new data shape requires it.

## Start here

Read [the README](README.md) for setup and [the Flywheel guides](flywheel-docs/docs/) for product behavior.
For changes to catalog teams, inspect [the catalog packages](packages/skills-catalog/) and their tests.
Use the [CI workflow](.github/workflows/ci.yml) to find the checks for your change.

Do not use the words objective, key result, assumption, org proposal, workstream, Chief of Staff or
company in new work. They name things we removed. The organization is an organization. `pnpm
lint:words` fails the build on any of them in `apps/web/src/messages/en.json`.

A tooling fact that cost a night: `pnpm -s typecheck` prints nothing on failure. Run `pnpm typecheck`
and read the exit code. Never pipe it into `head`.

## Writing

This applies to everything you write: replies to the Boss, commit messages, code comments, prompts, skills, test
names, UI copy and documents.

Write in Simplified Technical English, about eighty percent of the ASD-STE100 standard.

- Keep each sentence under twenty words. One idea per sentence.
- Use the active voice. Name who does the thing.
- Use one word for one thing. Do not use a synonym to avoid repeating a word.
- Use simple tenses. Prefer the present.
- Give the number, the date and the name.
- Do not use em dashes.

### Banned constructions

Scan for these before you send. Each one is the voice the Boss has rejected.

| Banned | Example of the fault | Write instead |
| --- | --- | --- |
| "X, not Y" | "Driving it is my job, not yours." | "I will do the work." |
| Aphorism as a reason | "A guess wearing a target." | "The key result has no basis." |
| Metaphor | "road", "fork in the road", "the spine" | "option", "choice", "sub-objective" |
| Restating a noun as a claim | "It is not background reading, it is how this is done." | "Follow it." |
| Feelings you do not have | "I'm excited to get started." | Delete the sentence. |
| Explaining the data model in prose | "Work that serves the objective itself rather than any one number." | "Projects that do not move one number." |
| Agreeing with a flourish before you act | "Yes, that's the same disease. Fixing that and the opening." | "Fixing it." |
| A list of three for effect | "Open it cold and you get a filename you must read first, two words you have never seen, and an argument about an abstraction." | "The opening does not say what the document is for." |
| Naming the fault in a stylish way | "The root problem: every section leads with the abstraction." | "Section 1 starts with an abstraction. It should start with an example." |

Do not write a sentence about the work before doing the work. Do the work, then say what you did.

## Prompts and skills

A skill teaches a method. It never supplies the answer.

- Never write example output that an agent can copy. No sample messages, no sample trees, no scripts.
- Never name a domain in a general skill. No video channel, no profile, no subscribers, no followers.
- The two starter objectives in onboarding are examples for the Boss. They are not the shape of the product.
- Write the skill in the voice it teaches.
- Name a skill for what it does: `working-a-case`, `delegation-and-handoffs`. Not a phrase.

## When the Boss gives a rule

Apply it to everything already written, not only to the instance he pointed at. Search the repository for the
same fault before reporting that you fixed it.

## Before reporting work as done

- In a walk or a run, you act as the Boss until the end. Answer, approve or send back every request the product
  makes. The run is done only when nothing waits on the Boss. Never hand the Boss a pending request.
- Read what you wrote as the Boss will read it.
- Run the tests you touched.
- Before you merge, run the whole unit suite the way CI does: `pnpm -r --filter '!@hindsightai/server' test`, then
  `npx vitest run --maxWorkers=2` in `apps/server`. A test far from your change can depend on what you changed. CI
  runs every test, and a stale one fails the build.
- When you change a screen, run the e2e flows that visit it. Give `pnpm e2e` its own database, such as
  `FLYWHEEL_DATABASE_URL=postgresql://flywheel:flywheel@127.0.0.1:5440/flywheel_e2e`, with `FLYWHEEL_HINDSIGHT_MODE=fake` and
  `FLYWHEEL_FAKE_ADAPTER=1`. Without it, e2e uses the database in `.env`, and its server runs the scheduler on real work.
- A new migration keeps the schema usable by the previous version. It may add a table, a nullable column, a column
  with a default, or an index that is not unique. Any other change needs the first line `-- contract: <release>`.
  Run `node scripts/check-migrations.mjs`.
- Say what you did not do.

## Facts

- Never claim something works because the code looks right. Run it, read the output, then say so.
- When memory and code disagree, the code wins. Say that they disagreed.
