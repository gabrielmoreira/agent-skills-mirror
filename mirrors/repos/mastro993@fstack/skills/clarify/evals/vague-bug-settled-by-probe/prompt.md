---
tags: [clarify]
max_turns: 50
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, AskUserQuestion]
---

/fstack:clarify some customers say the contact import is broken for them. contacts/samples/ has the latest export from each of our three biggest customers. what should we do about it? code in contacts/

Input files: contacts/README.md, contacts/contacts/__init__.py, contacts/contacts/importer.py, contacts/tests/__init__.py, contacts/tests/test_importer.py, contacts/samples/bluebird.csv, contacts/samples/northwind.csv, contacts/samples/harbor.csv
