# Procedures and warnings

A procedure is read one step at a time, often while the reader types. Each step holds one action, in the order the reader does it, in the controlled, neutral tone of the main rules.

## Steps

Hard rules:

- A procedure is a numbered list, one action per step, in the order the reader does them.
- The location comes before the action: "In the console, go to **Settings**."
- The first step of each procedure states its context, even when the procedure before it had the same one.
- A procedure of a single step is one sentence in a bulleted list.
- Each step is a complete imperative sentence that starts with a capital letter and ends with a period. A step that introduces a code block or a list ends with a colon: "To clear the cache, run the following command:".
- Each procedure lives on one page. Every other page that needs it links to it.

Defaults:

- When a step's purpose is not obvious, state its goal first: "To verify the deployment, run…".
- After each key step, show the result or output the reader should see.
- Name what the reader achieves over the gesture that gets there: "Open the `app.yaml` file" over "Double-click `app.yaml`". Name the gesture when the UI itself is the subject.

## Warnings

Hard rules:

- A signal word names the level of risk. Use the levels the project defines. When it defines none, use **Warning** for data loss, a security risk, or an action that cannot be undone. Use **Caution** for service disruption or damage, and name that choice in the reply.
- The command or condition comes first, then the risk: "Back up the database before you run the migration. The migration deletes the old tables."
- The notice sits directly before the step it applies to.

## Sentence templates

```text
Goal first:       To <goal>, <action>.
Condition first:  If <condition>, <action>.
Location first:   In <place>, <action>.
Warning:          <Command>. <Risk if the reader does not obey>.
Result:           The command returns <result>. / You see <result>.
```

## Example

This procedure follows every rule above:

```md
## Rotate the signing key

1. In the admin console, go to **Settings** > **Keys**.
2. To create the new key, select **Rotate key**. The console shows the new key ID.

   > **Warning:** Copy the new key before you close the dialog. The console shows the key only once.

3. Select **Copy**.
4. Select **Close**.
5. To confirm the rotation, run `keyctl status`. The command returns `active` with the new key ID.
```
