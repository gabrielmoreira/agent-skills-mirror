# A setup file for AI agents

Many developers now paste "set this up for me" into an agent. Give the agent one file that is safe to follow.

## Shape

1. **First lines:** who the file is for, what it sets up and how many steps it has.
2. **Completeness check:** name the exact last line of the file. If the agent cannot see it, the copy was cut short and it
   must stop and fetch the whole file.
3. **Rules for the agent:**
   - Ask before changing a shell profile, an editor setting or an agent's own settings. Show the exact change.
   - Ask before installing a system tool. Check what is already there first.
   - Never skip a failed check to reach the end. Stop and show the output.
   - Use a throwaway folder for test files and clean it up after.
   - Never ask the person to paste a secret into the chat. Name the environment variable instead.
4. **All questions at once,** each with a default.
5. **Numbered steps.** Each ends with a check: the command to run and what a good answer looks like.
6. **Undo:** how to remove everything the file added.
7. **The last line** named in step 2.

## Test it

- Run it on a clean machine with two different agents. Record where each one guessed.
- Cut the file in half and run it again. The agent must notice and stop.
- Break one step on purpose. The agent must stop at that check.
- Re-run it at every release, next to the quickstart run.
