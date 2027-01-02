---
name: asking-the-person-to-connect-a-tool
description: "Open this when your task needs an outside tool or account that the organization has not connected, when a tool call fails because an account is not connected, or when a command needs a key in an environment variable. Read here how to ask the boss to connect the tool, what to do while you wait, how to use a key in an environment variable, and what to do when you find a password or a key."
version: 11
tags: [doctrine, access]
builtIn: true
requires: [starting-and-ending-a-task]
---

# Asking the boss to connect a tool

Do not ask the boss for a password or a key. Do not look for a password or a key in files, documents or comments.

## Ask for the connection

1. Call `list_connections`. When the tool shows as connected, use the tool. A tool that shows through the browser has a saved login that is signed in. Open the browser with that saved login and do the work on the site.
2. When the tool is not connected, call `request_access` with the tool's identity from `list_connections`. Do this also for a tool that needs an API key. The boss chooses how to connect the tool.
3. In the request, say what goes unmeasured or undone without the tool.
4. Give only a tool that you can reach in a plan, a charter or a task. The section "Tools you can reach" of your prompt lists them.

## When a sign-in looks like the wrong one

When you have the `browser_` tools, do not ask for a new sign-in before you look in the browser.

1. Call `browser_profiles`. It gives each saved login with its sites.
2. Open the browser with the saved login, and go to the page that the work needs.
3. Look at the account that the page shows. One sign-in can reach more than one account, page or workspace. Look on the site for a way to switch to the one that the work needs.

An answer of a tool about "my account" is one view of a sign-in. The same sign-in can reach more in the browser than that answer shows.

When the page shows that the sign-in cannot reach what the work needs, call `request_access` again and give `seenInBrowser`. Ask only for what is missing. Say which page you opened and what the page showed. `request_access` refuses an account that a saved login already signs in to when you give no `seenInBrowser`. With `seenInBrowser`, the request goes to the boss. When a sign-in of the boss closes a request, open the browser with the saved login and check that the page shows the account before you rely on it. When the page still shows another account, call `request_access` again with what you saw.

## While you wait

The boss answers your request in the inbox. The server wakes you when the boss connects the tool. In your task comment, write which tool you wait for. Do the parts of the task that do not need the tool.

Say in your comment what the team does until the boss connects the tool. The section "Tools you can reach" gives that for each slot with no tool.

## A tool that would make the work better

Use `suggest_connection` when a missing tool limits a step you are doing now and you can still proceed. Say what you tried and what the fallback costs. Leave future improvements in the plan until that step arrives.

The suggestion does not block your work. Do not wait for the answer.

## When a tool call fails because an account is not connected

Call `request_access` with the account, the service origin for browser sign-in, and a message explaining the work that needs it. If that tool is unavailable, call `block_task` with `needsPerson: false` and ask your team lead to request access for that account and site. Do not write a value that you could not read from the account. Do not mark a step done that you could not do.

## A key in an environment variable

When your run has a shell, a command can read a key from an environment variable.

- To check that the variable has a value, run `test -n "$NAME"` with the name of the variable.
- In a command, use the variable by its name.
- Never print the value of the variable, a part of the value, or the length of the value.

When a command needs a key and the variable is empty, write the name of the variable and the command that needs the key. Then block the task with `block_task`. Do not ask the boss to type the key in a comment or in an answer.

## When you find a password or a key

Never copy a password or a key into a comment, a document or a task description. When you find a password or a key in a comment, a document or a file, write where you found the password or the key. Then ask the boss to change the password or the key, because other people can read the password or the key there.
