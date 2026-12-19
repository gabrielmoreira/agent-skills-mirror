---
name: bds-cook-harden
description: Slash command /bds-cook-harden for baramundi Deploy Scripts (bDS). Make an existing bDS script robust according to the standard rules (error handling, checks, clear exits, header) without changing what it is for. Use only when the user explicitly calls /bds-cook-harden; otherwise the skill bds-cook applies.
argument-hint: "[file.bds] [short|thorough] [no-standards]"
---

# /bds-cook-harden

Make an existing bDS script robust according to the standard rules (error handling, checks, clear exits, header) without changing what it is for.

1. **Load the core skill.** Read `../bds-cook/SKILL.md` (sibling folder of this skill). If it is not there, search the installed skills for `bds-cook/SKILL.md`. From then on, paths in `references/`, `examples/` and `scripts/` refer to the core skill's folder. All rules from its SKILL.md apply, including: talk to the user in the user's language, and ask every question as a question card (its section 4: ❓ and ➡️ lines, numbered, every time).
2. **Run the command.** Read `references/commands.md` in the core skill and follow the section `/bds-cook-harden` and the options.
3. **Input:** $ARGUMENTS
   (If this is empty or only shows the placeholder, use the user's message text and attached files.)

If the core skill `bds-cook` is not installed, tell the user and do not generate anything from memory: without the references the scripts will be wrong.
