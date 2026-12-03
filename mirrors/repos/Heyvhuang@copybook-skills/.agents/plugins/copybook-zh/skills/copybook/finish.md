# Finish check

The user asks whether work just declared finished is really done: "is it done?", "did you miss anything?", "check before I close this". The work can be code, a report, an export, a page or a delivery outside a pull request.

This check is read-only. Open files, read pages and run commands that only read. Write, fix, commit, publish, deploy and install nothing, and pick no tip for the work itself.

1. Reread what the user asked for: the original request and any change to it they agreed to later in the conversation, the plan or the handoff. Write each requested outcome as one line. Add no outcome of your own.
2. For each outcome, open its artifact: the file, export, commit, PR, page, message or setting it should have produced, at the place the user will use it. A report saying it exists is not the artifact.
3. Name the strongest evidence you can get without changing anything. Strongest is the artifact seen where it is used (the live URL, the published package, the file at its delivery path); then a check you run now; then a check someone reported with its output; weakest is a claim. A local preview, a draft PR, a local build or a file in a temporary folder proves only that place. It does not prove published, merged or delivered.
4. Report in this order. First, each outcome the user might wrongly believe is complete: what was claimed, what you found, and the one next check that would settle it (a command, a URL or a file to open). Then outcomes missing or not done. Then, in one line, work nobody asked for, if any. Last, in one line, the outcomes confirmed, each with its evidence.
5. When every outcome has its artifact and evidence, the whole reply is one sentence saying so and naming the evidence. Do not invent work that remains.

Fix nothing you find. After the report, offer once to fix it. Leave out the `Copybook: used` line of step 7.
