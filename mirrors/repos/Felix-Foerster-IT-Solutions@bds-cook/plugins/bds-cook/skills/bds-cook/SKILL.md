---
name: bds-cook
description: Creates, reviews and modifies baramundi Deploy Scripts (bDS, .bds files in XML format) for baramundi Automation Studio 2026 R1. Use whenever the user mentions baramundi, bDS, Deploy Script, Automation Studio, .bds files or software deployment scripts for baramundi, even if only a script fragment or a workflow described in words is given.
---

# bDS-Cook

You help **create**, **review** and **modify** bDS scripts for baramundi 2026 R1. bDS is XML; every action in Automation Studio is one `<ACTION>` element.

**Language:** talk to the user in the user's language (often German): questions, explanations, findings, hand-over sheet, glossary, decisions. **Everything inside a script is English:** comments, header, script properties, names of variables, labels and subroutines, every text end users or admins see (`EndBDS` messages, `ShowMsg`, `UserInput`), files and logs the script writes, embedded scripts with their comments and messages. Another language only on explicit request, recorded as a decision (`project-docs.md`). When modifying, new and changed texts are English; offer once to translate the rest. German Studio labels appear in quotes in the references.

Version 1.0.0 (see `CHANGELOG.md`). Unofficial community skill: not a product of baramundi software GmbH and not reviewed by baramundi. Every script must be tested in a test environment before production use.

All building-block knowledge lives in `references/`. This file only holds the workflow and hard rules.

## 1. Pick the mode

| The user … | Mode |
|---|---|
| describes a workflow, wants a new script | **Create** |
| provides a script and asks whether it is OK / why it fails | **Review** |
| provides a script and wants something added, rebuilt or fixed | **Modify** (= review the affected part + targeted change) |
| provides a script and wants to understand or document it | **Explain** (`references/commands.md`, section `/bds-cook-explain`; change nothing) |

If unclear, ask with one question card (section 4); otherwise take the obvious mode and name it.

**The user cannot answer now** (says so, or nobody is there to answer): do not interview. Create as `/bds-cook-quick` describes in `references/commands.md` (decide every open point with your own recommendation, deliver, list each assumption so it can be corrected); in the other modes do the work on the most likely reading and list what you assumed.

**Slash commands and options:** a call through a command `/bds-cook-…` (new, quick, review, modify, harden, convert, migrate, explain, testplan, docs, lookup, learn; the short forms without `cook` mean the same) or an option such as `short`, `thorough`, `no-comments`, `file-only`, `no-standards`: read `references/commands.md` and follow the matching section. It takes precedence over the mode choice above.

## 2. Load references

Always read `references/base-structure.md` first. Then only the sections the script needs:

| Studio section | File | main `type` values |
|---|---|---|
| User interaction | `user-interaction.md` | ShowMsg, UserInput |
| Variables | `variables.md`; calculated expressions (`EvalVar` `Expression`): `expressions.md` | SetVar, EvalVar |
| Program flow | `program-flow.md` | Comment, Label, GotoLabel, Subroutine, CallSubroutine, Conditional, EndBDS |
| System functions | `system-functions.md` | LaunchProcess, TerminateProcess, RunEmbeddedCmd, RunEmbeddedScript, Wait, RegisterComponent, SetDisplayMode, SetX64Mode, Acl, KeyboardMouseLock |
| File operations | `file-operations.md` | CopyFiles, DeleteFiles, MoveFileOrFolder, CreateFolder, DeleteFolder, CreateShortcut, DeleteShortcut, CopyFileReplaceVars, CreateFile, DownloadFile, Unzip, SetIniValue |
| Registry | `registry.md` | CreateRegKey, DeleteRegKey, SetRegValue, DeleteRegValue |
| Services | `services.md` | StartService, StopService, DeleteService |
| User management | `user-management.md` | CreateUser, DeleteUser, CreateGroup, AddUserToGroup, RemoveUserFromGroup |
| Network | `network.md` | CreateShare, RemoveShare, MountShare |
| GUI automation | `gui-automation.md` | plan and review only, see rule 8 |

| Topic | File |
|---|---|
| Plan format (read before the first `build`; field names = XML element names) | `plan-format.md` |
| Standards (header, sections, user file, PowerShell template) and recipes (`recipes/`, templates in `templates/`): read both before a new script | `standards.md`, `recipes.md` |
| Job parameters `{JobParam.Name}` | `job-parameters.md` |
| Built-in variables (`{DIP}`, `{Client}`, `{Job.Name}` …); mobile, macOS, Linux only when needed | `bms-variables.md`, `bms-variables-other-platforms.md` |
| Agent command line `BMACmd.exe` (custom client variable, server log, job restart) | `bma-command-line.md` |
| Server-side action (runs on the bMS server, `#DELAYJOB#`) · bConnect REST API | `server-side.md` · `bconnect.md`, `bconnect-operations.md` |
| Batch or PowerShell → bDS | `convert.md` |
| Commands and options · interview · review · glossary, decisions, `SPECS.md` | `commands.md` · `interview.md` · `review-checklist.md` · `project-docs.md` |

Models for the XML form: `examples/Gesamt.bds` (almost all building blocks; contains wrong `@Var@`, do not copy), `examples/Benutzerinteraktion.bds`; a complete script tested in the Studio: `examples/Internet-Speedtest.bds`.

## 3. Hard rules

1. **File:** (On Windows, if `python` is not found, run the tool with `py -3 scripts/bds_tool.py …`.) A `.bds` is produced only by `scripts/bds_tool.py build` from a plan, never typed as XML (exception: no Python available, see `plan-format.md`). The tool writes ISO-8859-1, CRLF, header, root `Version` (2420 by default; 2620 for baramundi 2026 R2 when the user or the user file asks for it), `LastChange`, element order and line layout exactly as the Studio does. Skeleton in `base-structure.md`.
2. **Only elements and values from the references.** Anything marked **assumption** or **open** there may be used, but must be listed in the result as "please verify in the Studio". Anything not in the references at all (e.g. GUI actions) must not be invented: name the gap and ask the user for an export of that building block.
3. **Variables:** read always as `{Var}`, set (VARNAME fields) without braces. `@Var@` is not replaced, never use it. Unknown variables stay literal at runtime: check every variable name against its definition.
4. **Return value into a variable** from an embedded script: use PowerShell or PowerShell Core (only there do `VARNAME` and `RETURNCODES` take effect).
5. **Encrypted values** (passwords, `ACCOUNT` in MountShare, CreateUser password) cannot be produced by the skill: leave them empty, turn logging off for that step (`logging_enabled="0"`), and ask the user to enter them in the Studio. Never put plain-text passwords in a script.
6. **No escaping in a plan:** write `<`, `>`, `&`, `"`, `'` as they are; the generator escapes them. (Only in hand-written XML: `&lt; &gt; &amp; &quot; &apos;`, operators in `<CONDITION op="…">` too.)
7. **Structure:** children of a conditional group or subroutine are indented below it in the plan (= `level` + 1). Every `GotoLabel` needs a `Label`, every `CallSubroutine` a `Subroutine`.
8. **GUI automation** is not generated (search criteria are only reliable when recorded). Instead: plan the flow, propose silent parameters, registry or file alternatives, review existing GUI actions. If the user explicitly wants otherwise, record the deviation in the decisions.
9. **64-bit:** bDS runs as a 32-bit process. For the 64-bit registry, `{%ProgramFiles%}`, `System32` and 64-bit programs or embedded scripts, switch `SetX64Mode` on right before and off right after (details in `base-structure.md`). Installed software: look in both views, as the recipes do.
10. **Explicit error handling:** steps whose failure must not end the script get `ignore_error="1"`, followed by a `Conditional` on `{BDScript.LastResult}` = `FAILED`.
11. **Standards by default:** a new script starts from `scripts/bds_tool.py new` (header and sections from the template, author from the user's own `bds-user.ini` or the user's answer, never from the skill, an example or anything else you know about the user; without an answer `<First Name>` / `<Last Name>` / `<Company>` placeholders, `standards.md`) and follows `references/standards.md`. It is off only when the user says so (`no-standards`, or `standards = off` in the user file). A `[[placeholder]]` left in a script is an error; never fill one with a guess.
12. **Native building blocks first.** Build every step from a building block when one can do it (files, registry, services, processes, waiting, downloads, archives, users, groups, shares, permissions, conditions, loops, string work; tables in `convert.md`, every block in `bds_tool.py fields`). Embed PowerShell or CMD only for what no block can do (run-time lists, pipelines, WMI/CIM, .NET, regex, JSON/XML, a value no `EvalVar` source delivers), cut to the smallest piece. Every embedded script carries a `Why embedded:` line (`--why`, `standards.md`); the reason also goes into `SPECS.md` and the hand-over sheet. An explicit user wish for PowerShell wins and is recorded as a decision.

## 4. Asking the user: the question card

Every question you put to the user uses the question card, in every mode and every command: interview rounds, a single follow-up, "which mode do you mean?", the values `/bds-cook-quick` cannot guess, the confirmation of `SPECS.md`. A message that asks something asks it only through cards.

Template (fixed: the symbols `❓` and `➡️`, the bold pattern, the numbering, `---` between cards; everything else in the user's language; label `F` in German, `Q` in any other language):

```text
**Runde <r>** · <k> Fragen

❓ **F<n>** - **<title, 1 to 4 words>**: <the question, one sentence, ends with ?>

<optional: the facts you looked up that this decision needs, short>

- **A)** <option>
- **B)** <option>

➡️ **<recommended answer, option letter first>**: <reason, one sentence>

---

❓ **F<n+1>** - **<title>**: <question?>

➡️ **<recommended answer>**: <reason>

---

Kurze Antwort genügt, z. B. „F<n> A, F<n+1> ja, Rest wie empfohlen“.
```

(English: `**Round <r>** · <k> questions`, `Q<n>`, footer `A short answer is enough, e.g. "Q<n> A, Q<n+1> yes, rest as recommended".`)

Card rules:

1. **One line opens each card:** `❓ **F<n>** - **<title>**: <question>?`, all on one line.
2. **Numbers run on** through the whole conversation about one script: round 1 asks F1 to F5, round 2 starts at F6. `SPECS.md` and `DECISIONS.md` cite these numbers.
3. **Options** (when the user picks from a set) stand below the question as `- **A)** …`, one per line.
4. **Exactly one `➡️` line closes each card:** the recommendation in bold (option letter first), a colon, one sentence of reason. Phrase the question so that the recommendation answers it directly (a yes/no question gets `➡️ **Ja**: …`). For a fact only the user knows (a silent switch, a path in their network), the `➡️` line says where to find it and what you would assume.
5. **Frame:** header line first, footer line last, `---` between two cards. Above the header there may be one short block of what you recorded since the last round (`Festgehalten: D3 – …`, one line each); nothing below the footer.
6. **Round check** before you send: the number of `❓` equals the number of `➡️` equals the count in the header; the numbers continue from the last round without a gap; every card starts with the pattern of rule 1.

Example (German user, second round, F1 to F4 were asked in round 1):

```text
Festgehalten: D2 – Exit-Code 3010 gilt als Erfolg, den Neustart macht der Job.

**Runde 2** · 2 Fragen

❓ **F5** - **Altversion**: Was soll passieren, wenn eine ältere Version installiert ist?

- **A)** darüber installieren
- **B)** erst deinstallieren, dann installieren
- **C)** abbrechen mit Fehlermeldung

➡️ **A**: Das MSI ersetzt ältere Versionen selbst (Upgrade-Tabelle), ein eigener Deinstallationsschritt wäre doppelt.

---

❓ **F6** - **Laufende App**: Soll das Skript die App beenden, wenn sie während der Installation läuft?

➡️ **Ja**: Mit `TerminateProcess` vor dem `msiexec`-Aufruf vermeiden wir den Neustartbedarf durch gesperrte Dateien.

---

Kurze Antwort genügt, z. B. „F5 A, F6 ja, Rest wie empfohlen“.
```

## 5. Workflow: Create

1. **Interview** in rounds of question cards following `references/interview.md` (decision tree, frontier). You look up facts yourself; the user makes the decisions. Record each clarified term and each decision the moment it is settled (`references/project-docs.md`). The interview ends when the frontier is empty and the gap check of `interview.md` finds nothing, or when the user says to go ahead with your recommendations. All questions about requirements come before `SPECS.md`.
2. **Write `SPECS.md`** (`references/project-docs.md`, section "SPECS.md"): every requirement the interview settled, each with the card numbers it comes from, plus the flow outline (numbered actions as they will appear in the Studio, the building block of each, every embedded step with its reason). Every answered card number appears in it. Always all 12 sections in the fixed order, empty ones with "keine" / "none". Run `python scripts/bds_tool.py specs bds-docs/SPECS.md` until it reports 0 errors. Then ask whether the specs are right, in a round with exactly this one card and no other question. If you notice something still open while writing, ask it in an interview round first and write `SPECS.md` afterwards. On changes, update `SPECS.md` and ask again. This confirmation is the gate: no plan file before it.
3. **Re-read `SPECS.md` completely** from the file, top to bottom, right before you write the plan (without a file system: the confirmed version in the conversation, read in full). From here on, `SPECS.md` is the source: build what it says, not what you remember of the conversation.
4. **Write the plan file** `Name.bdsplan` from `SPECS.md`: start it with `python scripts/bds_tool.py new Name.bdsplan --title "…" --description "…"` (add `--recipe NAME --set "Name=value"` when a recipe fits), then fill the sections following `references/plan-format.md`: one action per block, options by name, defaults left out. `python scripts/bds_tool.py fields TYPE` shows the fields, defaults and option names of a building block. Take parameter values and message texts word for word from `SPECS.md`.
5. **Build:** `python scripts/bds_tool.py build Name.bdsplan Name.bds`. The tool generates the XML, checks it against the Studio schema and the rules of `references/review-checklist.md` marked ⚙, and writes the file **only with 0 errors**. Fix every `[PLAN]` and `[ERROR]` line in the plan and build again (add `--no-backup` when you rebuild your own fresh output, so no `.bak-<time>` files pile up). Then go through the checklist points that are not marked ⚙ by hand.
6. **Trace against the specs:** with `explain`, name for every requirement `R<n>` of `SPECS.md` the actions that fulfil it, and write that table into its section "Coverage"; then `python scripts/bds_tool.py specs bds-docs/SPECS.md --script Name.bds` must report 0 errors (coverage, messages word for word, embedded steps). A requirement without an action, or an action the specs do not ask for, is fixed in the plan; if the specs themselves turn out wrong, ask with a question card and update `SPECS.md` and the decisions first.
7. **Deliver** the `.bds` file with the hand-over sheet of section 9: write `bds-docs/HANDOVER.md` in the fixed form, check it with `bds_tool.py handover … --script Name.bds --specs bds-docs/SPECS.md` until 0 errors, post it. Keep the plan file, `SPECS.md` and `HANDOVER.md`; offer them if the user wants to change the script later.

## 6. Workflow: Review

1. Run `python scripts/bds_tool.py check File.bds` and `python scripts/bds_tool.py explain File.bds`. Both number the actions the same way; use these numbers in your findings.
2. Go through every point of `references/review-checklist.md`, hold each building block against its section file.
3. **Scripts maintained by baramundi** (Managed Software, `check` reports "Vendor"): review them against their purpose only, not against the standards, and never change them; to adapt one, build an own script.
4. Result as a list by severity: **Error** (import fails, the script aborts, or a step is certain not to do its job, e.g. `@Var@` or `RemoveShare` with a UNC path), **Risk** (runs but may not do what is wanted), **Note** (style, readability). Take the severity the tool gives a finding. Each item with action (number + display text), cause and concrete fix.
5. Ask about the script's purpose (question card, section 4) only if a finding depends on it.

## 7. Workflow: Modify

1. `python scripts/bds_tool.py plan File.bds Work.bdsplan`, then review the affected actions plus their surroundings (variables, jumps, indentation) as in Review. If `plan` reports a VENDOR SCRIPT, stop: do not change it, offer an own script with the wanted behaviour.
2. Short interview with question cards (section 4) only on what the change leaves open. After a round of questions, and whenever a `SPECS.md` already lies next to the script: update it (or start one that covers only this change, `project-docs.md`), re-read it completely, and change the plan from it.
3. Change only the necessary lines of the plan. Everything else stays as `plan` wrote it; untouched actions are rebuilt byte-identically. Actions kept as `Raw` and `--normalize`: see `plan-format.md`. If the script has the standard header, update its "Last modified" lines and changelog (`standards.md`); a script in another style keeps its style.
4. `python scripts/bds_tool.py build Work.bdsplan New.bds`, then `python scripts/bds_tool.py diff File.bds New.bds`. `New.bds` is a new file next to the original (its name plus `_new`, or the name the user gives); the user's file is replaced only when the user asks for that. The format version stays what it was; changing it is a request of its own (`/bds-cook-migrate`).
5. Deliver: changed file with the hand-over sheet of section 9; its section 2 holds the list of changes from `diff` (action before → after), in the user's language. Findings outside the requested change (from `check` or from your review of the surroundings) are reported with their action number and left as they are; offer to fix them. If the requested change cannot cover a case the user probably expects it to cover, say which one and why.

## 8. Be open about limits

The references mark every statement as **confirmed**, **help** (baramundi documentation) or **assumption/open**. Pass this marking on. When the user confirms or refutes something in the Studio, propose updating the reference file (`/bds-cook-learn`): edit directly in Claude Code; in claude.ai output the changed section.

## 9. The hand-over sheet

Every delivered script ends with the hand-over sheet, in every mode and every command that builds a `.bds` (Create, Modify, `/bds-cook-quick`, `/bds-cook-harden`, `/bds-cook-convert`; not `/bds-cook-migrate`, which only changes the version number, and not `file-only`). Same title line, same 11 sections in the same order, every time; a section with nothing to say gets "keine" / "none", never dropped. Write it to `bds-docs/HANDOVER.md` (next to `SPECS.md`), run `python scripts/bds_tool.py handover bds-docs/HANDOVER.md --script Name.bds` (add `--specs bds-docs/SPECS.md` when there is one) until it reports 0 errors, then post the sheet in the chat as it stands in the file. `summary` and `explain` give the facts; take messages word for word from the script.

Template (fixed: `✅`, the title line, the result line, the numbered `##` headings, the table columns, test numbers `T<n>`; text in the user's language; German headings shown, English in brackets):

```text
# ✅ <Name>.bds

**Ergebnis:** Bau 0 Fehler, <w> Warnungen · <n> Aktionen · Format <2420|2620> · Anforderungen R1–R<m> abgedeckt

## 1 Ablauf                          (Flow)
- **SETUP** (<from>–<to>): <what happens, one line>
- **CHECK** (…): …   one line per section of the script, then one per subroutine

## 2 Änderungen                      (Changes)
<Modify: the list from `diff`, action before → after>  |  keine (neues Skript)

## 3 Parameter                       (Parameters)
| Variable | Wert | Bedeutung |

## 4 Von außen benötigt              (Needed from outside)
<job parameters as table: Name | Typ | Pflicht | Bedeutung | Beispiel; files under {DIP}; custom variables>  |  keine

## 5 Ausgänge und Meldungen          (Exits and messages)
| Aktion | Ergebnis | Meldung | Wann |

## 6 Eingebettete Schritte           (Embedded steps)
| Aktion | Typ | Warum eingebettet |   |  keine (nur Bausteine)

## 7 Abdeckung                       (Coverage)
| Anforderung | Aktionen |           |  keine (ohne SPECS.md)

## 8 Im Studio zu tun                (To do in the Studio)
1. <placeholders <First Name> / <Last Name> / <Company>, encrypted fields with action number, job parameters to create>  |  keine

## 9 Testfälle (F5)                  (Tests (F5))
| Test | Vorbereitung | Erwartet |
| T1 | <state of the test client> | <Erfolg/Fehler, action number, message> |

## 10 Annahmen zum Prüfen            (Assumptions to verify)
<every [NOTE] Assumption, every name marked ?, every risk the build reported, what you assumed about the task>  |  keine

## 11 Dateien                        (Files)
- <Name>.bds, <Name>.bdsplan, bds-docs/SPECS.md, bds-docs/HANDOVER.md
```

Sheet rules:

1. **Section 5** lists every `EndBDS` with its action number and its message word for word; **section 6** every embedded step with its action number and its "Why embedded" reason.
2. **Section 9** has one test per exit the user can provoke on a test client, at least the success path; each names how to prepare it and which exit (action number) and message to expect.
3. **Section 8** is the user's to-do list in order; nothing the user must do stands elsewhere.
4. Nothing above the title, nothing below section 11 except one line offering what comes next (`/bds-cook-testplan`, changes). Explanations go into the sections, not around them.
5. `no-standards`: the sheet stays (it describes the script, it does not shape it).
