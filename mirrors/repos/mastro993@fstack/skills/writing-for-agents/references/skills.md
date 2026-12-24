# When the text is a skill

## Description

The description tells the agent when to use the skill, and nothing else. It loads in every session whether the skill runs or not, so keep it to one short sentence that starts with "Use when".

- **Situations**, in the words people use for them. A growing list of synonyms adds length without adding a situation: "import fails, import broken, import error, import not working" → "when an import fails or loads the wrong rows".
- **Not what the skill is or does**, since the body says that, and a reader may act on the summary and skip the body: "Checks a CSV file, splits it, and loads each part into the catalog" → "Use when loading a CSV file into the catalog".

## Who can start it

- **Model-invoked**, the default: the agent recognizes the situation and loads the skill itself.
- **By name only**, with `disable-model-invocation: true`: a person types the name, and the description costs no context. Apps that don't read that field need their own switch, so also set `allow_implicit_invocation: false` under `policy:` in the skill's `agents/openai.yaml`. Other skills can still read the file by path. The description's reader is then the person picking from a list, so here it does say what the skill does, in one line.

## Frontmatter

- The opening `---` is the first line of the file, and a value that holds a colon followed by a space is quoted. Otherwise the skill can load with none of its fields set.
- `name`: lowercase letters, digits, and hyphens, 64 characters at most, the same as the folder.
- Only `name`, `description`, `license`, `compatibility`, `metadata`, and `allowed-tools` are portable. The rest, `disable-model-invocation` included, are extensions that some apps ignore or reject.

## Layout

- SKILL.md is readable in one sitting.
- Reference files sit one level deep, each with its context pointer in SKILL.md.
- A deterministic step the agent would otherwise rewrite on every run becomes a script. Say whether to run it or read it: "Run `scripts/split.py <file>`; you don't need to read it."

Split off a separate skill when a part needs its own trigger or another skill must call it.
