# Coder

**Version:** `2.1.0` · **License:** [MIT](../../LICENSE) · [Changelog](CHANGELOG.md)

Help your AI agent do careful software work, and get results you can check.

## What Coder does

Coder is a skill for software work. An agent can write code quickly that looks right. The harder part is to solve the right problem, keep everything else working, and prove it. Coder guides the agent through those parts.

For example, you ask the agent to fix an error in a file upload. With Coder, the agent should:

1. Find out what the upload is supposed to do.
2. Make the error happen, and find its cause.
3. Correct the cause, and every other place that breaks the same promise to your users.
4. Run a check that failed before the fix and passes after it.
5. Tell you what it changed, what it checked, and what it couldn't check.

> [!CAUTION]
> A skill is guidance, not a guarantee. Review the changes, evidence, and remaining risks before you rely on the result, especially for high-impact changes. An agent can misunderstand or skip guidance, and this skill can have defects or gaps.

## What Coder asks of your agent

### Stay within your request

- **Advice doesn't change your code.** If you ask for a review, an explanation, or a plan, your code stays as it is.
- **Allowing something isn't asking for it.** A breaking change is one that can stop other programs that use your code from working. If you say it's acceptable, the agent may make one. It still prefers a compatible solution when that works just as well.
- **Your choices stay yours.** The agent asks you about a decision only you can make. If you say to continue without questions, it picks the best-supported option for a preference and tells you. It never assumes a permission.
- **Commands with lasting effects need your approval.** For a question or advice, the agent may run a command that leaves only temporary files. It asks before a command changes your files or a shared database, contacts another system, or costs money.
- **Each version-control step is separate.** If you ask for a commit, the agent doesn't also push it. It leaves out unrelated changes and anything that could hold a secret.

### Solve the real problem

- **Cause first, then fix.** The agent makes the problem happen and finds where it starts before it edits anything.
- **The whole promise is repaired.** A bug breaks a promise, such as "totals are rounded to the cent". The agent repairs every place that breaks that promise, not only the one you reported. It reports other bugs it finds. It also reports any place it can't repair without your permission, such as stored data.
- **The code can't prove itself right.** The agent takes the correct result from your requirements, documentation, and the programs that use the code. It doesn't change a test's expected answer only to match what the code does.
- **"All" means all.** Before the agent says that everything was updated, it searches for the less obvious places too.

### Show evidence

- **A check proves only what it ran.** Code that builds without errors isn't proof that it works. A check from before the last edit doesn't count for the final version.
- **Finished work gets a full check.** After its last edit, the agent reads the whole change again. It compares it with what you need, its own guidance, and your project's written rules. It fixes or reports anything that doesn't fit, and leaves no temporary code behind.
- **A review shows its reasons.** Each problem comes with what triggers it, what should happen, what happens instead, and who is affected. A matter of taste isn't reported as a bug.
- **Unchecked is never called passed.** If the agent couldn't run a check, it says so.

### Keep the code easy to maintain

- **It compares designs.** The first idea or the smallest edit doesn't win automatically.
- **It improves the existing code.** The agent doesn't add a second version beside the first one only to avoid a breaking change. If the correct change is a breaking one, it asks you.
- **It keeps things simple.** It adds a new layer or option only when your software needs it today.
- **It follows your style.** New code looks like the code around it and follows your project's rules. Names use your project's own words.
- **It finds what else a change affects.** A change can make old code, tests, or documentation wrong, even where they don't mention the changed code. The agent looks for those places.
- **It compares code with your rules, not with a fashion.** Your code isn't called wrong because it doesn't follow a popular style your project never chose.

### Write tests that help

- **A test has a purpose.** It must fail when a real promise is broken. It must keep passing when the code is only rearranged.
- **Outdated tests get a real correction.** Some tests only repeat how the code was built. If a change breaks one, the agent repairs or removes it and tells you.
- **Your code isn't changed only for a test.** If something can't be tested as it is, the agent says what would make it possible. It makes that change only if you ask for code that is easy to test, or allow it.

### Measure before claiming "faster"

- **Measure first.** The agent finds where the time or memory really goes before it changes anything.
- **Plan the comparison.** It decides what to compare, and what result would answer the question, before the main run. It estimates how long the run will take and sets a limit. If the result can't tell two options apart, it says so.
- **Faster must mean faster elsewhere too.** The agent keeps a speedup only when the reason for it is also true on other computers. The exception is software that you say runs only on known hardware.
- **Speed doesn't cost correctness.** The agent doesn't skip required work to save time.

### Protect your software and data

- **Security checks stay on.** The agent doesn't turn off a security check to make something work. If one must change, it tells you what that opens and to whom, and you decide.
- **Unknown code doesn't run without your approval.** If a script comes from someone else, the agent asks you before it runs it. If the agent picks a package itself, it first checks that the package is the real one and not a copy with a similar name.
- **Secrets stay secret.** Passwords and keys stay out of code, version control, and logs.
- **Data is handled with care.** Changing code and changing stored data are separate actions. Each one needs its own permission.

### Write for people

- **Documentation has a reader.** The agent decides who will read a page and what they need. It checks facts, commands, and examples against your software.
- **Messages explain the change.** A commit message says what changed and why. A reader can understand it without a link or a file only the agent had.
- **Screens are more than their look.** For a user interface, the agent considers loading, empty, and error states. A screenshot doesn't prove that a page works with a keyboard or screen reader.

## Technologies it knows

Coder has extra guidance for many technologies. The agent uses only what fits your project.

| Kind | Number | Examples |
| --- | --- | --- |
| Languages | 25 | Python, TypeScript, Java, C#, Go, Rust, SQL |
| Frameworks and libraries | 22 | React, Django, Spring, ASP.NET Core, pandas, PyTorch |
| Test frameworks | 18 | pytest, Jest, JUnit, Playwright |
| Runtimes and platforms | 6 | Node.js, .NET, Android, Jupyter notebooks |
| Infrastructure and delivery | 4 | Docker, Kubernetes, Terraform, GitHub Actions |

You can use Coder with other technologies too. It just has no extra guidance for them.

Technologies change between versions. For example, a Python upgrade can remove built-in modules such as `cgi` and `telnetlib`. The agent finds out which version your project uses, and that version decides what applies.

For comments that describe code, the agent follows the rules of your tool. Coder has guidance for Javadoc, KDoc, JSDoc and TSDoc, .NET XML comments, Python docstrings, Go doc comments, rustdoc, Swift DocC, and Doxygen.

## Where it stops

- **Changing code isn't permission to use it on real systems.** The agent needs your approval for each of these: publishing, pushing, opening a pull request, changing stored data, reading live systems, using special access, and spending money. If you asked for that exact action, you've approved it.
- **A new dependency is your decision.** A dependency is code from someone else that your project relies on. Before the agent adds one to an existing project, it shows you the options and what each one commits you to. It doesn't ask if you've already allowed it.
- **It's for work on code.** Running or deploying software is outside its scope. So are general programming questions that aren't about particular code.

Coder shares some habits with the other skills in this collection, such as asking before crossing a limit. See [what the skills are designed to do](../../docs/design-principles.md).

## What you can ask for

Copy a request below and change it to fit your work. Your own words are fine. What matters is the result you ask for and the limits you set.

### Ask a question or get advice

The agent doesn't change your code for these requests. If it finds a problem, it tells you and waits for you to ask for the fix.

**Find the cause of a problem**

```text
Since Tuesday, the nightly import has been skipping some rows.
Find out why.
```

You get the cause and the evidence for it. If the cause isn't clear, you learn what is still unknown and what to look at next.

**Understand how something works**

```text
Explain how a sign-in request is authenticated, from the login form to the session cookie.
```

You get an explanation with the amount of detail you asked for.

**Review a change before you accept it**

```text
Review this branch against main for issues that should block the merge.
```

You learn first whether anything should stop the change. Then you get each problem with its evidence, the most important first. Risks that aren't proven are listed separately.

**Find out where to improve**

```text
Assess the test suite of this codebase and tell me where better tests would help most.
```

You get a list of improvements in order of priority. It says which parts the agent read and which it didn't.

**Check code against your own rules**

```text
Does our code still follow the layering rules in docs/architecture.md?
```

You get an answer for each rule, with every place that breaks it. The agent also says which ones are worth fixing, and why.

**Choose a design**

```text
How should we add multi-currency support to invoicing?
Existing invoices must keep their totals.
```

You get a proposal, the other options, and the reason against each one. If the evidence can't decide, the agent names the fact or decision that would.

**Plan a big change**

```text
Plan the move from Python 3.10 to 3.13.
```

The agent first asks you about the choices that are yours. Then you get the steps in order, with a way to check each one.

**Check whether something works**

```text
Verify that the rate limiter lets the 100th request in a minute through and rejects the 101st.
```

You get one of three answers: pass, fail, or unverified. The agent decides what counts as a pass before it runs the check.

**Measure something**

```text
How long does the full test suite take on main, and which ten tests are slowest?
```

You get the numbers and the conditions they were measured under.

### Change your software

You get the change and evidence that it works. The agent also updates the tests and documentation that the change affects.

**Fix a problem**

```text
Uploading a CSV with a blank trailing line returns a 500 instead of a validation error.
Find the cause and fix it.
```

**Add a feature**

```text
Add a --dry-run flag to the sync command.
It must report the changes it would make without writing anything.
```

**Make something faster**

```text
GET /api/orders takes about three seconds for accounts with a large history.
Find what makes it slow, improve it, and keep peak memory within its current range.
```

**Clean up repeated code**

```text
The discount rules are copied into checkout, invoicing, and refunds, so every pricing change needs three edits.
Consolidate them without changing any totals.
```

**Remove a feature**

```text
Remove the legacy XML export. Keep the JSON export working.
```

**Correct documentation**

```text
The install section of our README no longer matches what the setup script does.
Update the guide so it describes the supported behavior.
```

### Save finished work

**Record it in version control**

```text
Commit the changes in this branch, one commit for each independent change.
Then open a pull request against main.
```

You get commits and a pull request that say what each change does and why. The agent tells you what it left out and which checks it didn't run.

You can ask for other version-control work too, such as undoing your last commit, pushing a branch, or merging. You can also ask for a commit or a pull request in the same request as the change.

### Build something new, or work on one piece of code

**Start a small product**

```text
Build a command-line tool that renames photos by the date they were taken.
Put it in tools/photo-rename/.
```

You get a working product in that folder, evidence that its main parts work, and a list of what it doesn't include.

**Get one piece of code**

```text
Write a PostgreSQL query that returns the latest order for each customer.
```

You don't need a project for this. You get the query, what the agent assumed about your data, and what it ran to check it. If it couldn't run the query, it says so and gives you a check you can make.

**Fix code you paste**

```text
This function sometimes returns a negative total. Find out why and fix it.
I can't share the rest of the project.

[paste the function]
```

You get the cause and your own function with the fix in it, not a new one. The agent tells you what it assumed about the code it can't see, and whether the code that calls the function must change.

## Write a good request

A short request is enough to start. You don't need to know the solution. These details help the agent guess less:

- the result you want, and the code or document it's about;
- what you saw, such as an error message;
- what must keep working as it does now;
- how your project is normally tested, if that isn't easy to find; and
- what the agent may read, change, run, or contact.

Some work needs a little more:

- **To make something faster,** say what is slow, for what kind of input, and how much better it must be. Name any limit, such as memory or cost. If the software runs only on one known kind of computer or platform, say so.
- **To upgrade a technology,** name it, and say what must stay compatible.

One request can need several kinds of work, such as finding a cause, changing code, and adding a test. The agent does them in order. Your goal and limits stay the same.

## Get Coder

Download the latest packaged [Coder skill][packaged-skill] as a ZIP. A skill is a set of instructions your agent may act on. Before you install any third-party skill, check its instructions and executable files, and make sure you trust where it came from.

Then follow the [installation guide][installation-guide] to put it where your agent can use it.

More help:

- [How to get good results](../../docs/using-skills.md) explains how to write a request.
- [Troubleshooting](../../docs/troubleshooting.md) helps when the agent doesn't use the skill or the result looks wrong.
- [Share a report](../../docs/feedback.md) if something still doesn't work.

[packaged-skill]: ../../../../releases/latest/download/coder.zip
[installation-guide]: ../../docs/installation.md
