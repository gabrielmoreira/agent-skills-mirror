# Checking skill file access

Create a temporary working directory and a separate fixture skills directory. Put a word-counting instruction in `counting-words/SKILL.md` that asks the agent to end its answer with a unique marker. Give the agent the file path and ask for a word count. Check the tool trace for a successful read and the answer for the marker.

For the Claude adapter, test the generated absolute-directory permission rule, `Read(//<directory>/**)`, and check that an adjacent fixture file is outside the rule. Use project settings for the test. For the Codex adapter, exercise the normal isolated working directory with user configuration disabled. Repeat with a resumed session to check that it can still open the fixture.
