# Exploratory and accessibility passes

## Exploratory pass (20 minutes per feature)

Scripted plans miss what nobody thought to write down. Run one timed session per feature.

1. Write a charter in one line: "Explore <area> with <tool, data or persona> to find <kind of problem>."
   Example: "Explore the invite form with long names and pasted emoji to find input and layout bugs."
2. Set a 20-minute timer. Stay inside the charter.
3. Write evidence lines as you go, in the same form as a proof run: time, what you did, what happened.
4. Stop at the timer. List bugs found, questions for the owner and ideas for scripted checks.

## Basic accessibility pass

1. Keyboard only: unplug the mouse in your head. Tab through every control. Each one is reachable and works with Enter
   or Space. Nothing traps focus except an open dialog.
2. Focus is visible on every control.
3. Every form field has a label that a screen reader can read (a `<label>`, or an accessible name).
4. If the project has an automated accessibility scanner, run it and attach the counts.
5. Deeper work (screen reader walks, contrast audits, complex widgets) goes to an accessibility specialist. Say so in
   the hand-back.
