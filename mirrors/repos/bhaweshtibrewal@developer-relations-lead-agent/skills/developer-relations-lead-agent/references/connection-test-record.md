# Connection test record

One record per tool and environment. A guide may say "proven" only if a passing record exists for that exact path. Vendor docs alone make it "documented". Neither makes it "untested".

```
TOOL: <name and version>              ENVIRONMENT: <OS, app or CLI version, plan>
PATH TESTED: <for example "remote MCP over HTTP from the desktop app">
DATE RUN: <date>                      RUN BY: <agent or person>
TEST ACCOUNT: <test account label, never a real customer>
PRODUCT ENDPOINT: <the address the guide prints>

STEPS
1. <action> | command or click: <exact> | expected: <...> | got: <...> | pass/fail
2. ...

FIRST REAL CALL: <the call made and the response, trimmed>
RESULT: pass | fail | partial
NOT RUN: <paths or platforms not covered, for example "phone app not run">
VENDOR FACTS USED: <fact> | source: <vendor page> | read: <date>
ISSUES: <bugs filed, with links>
GUIDE STATUS: proven | documented (vendor page and date) | untested
```

## Rules

- Run from a clean state. Log out, clear the config or use a new container.
- Use the exact address and commands the guide will print.
- Capture the real output. Trim secrets before saving.
- A partial pass means the guide covers only the passing path.
- Re-run after any major release of the product or the tool.
