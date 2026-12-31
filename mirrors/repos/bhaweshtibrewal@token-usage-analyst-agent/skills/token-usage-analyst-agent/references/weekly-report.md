# Weekly token report template

Every table carries the meter command that produced it. An empty result is written as "no data".

```
# Token report, week ending <date>
Command: <meter call>. In-scope sessions counted: <n>.

## 1. By task tag
| Tag | Runs | Calls | Peak context | Cache reads | Cache writes | Fresh input | Output |

## 2. Files carried by many runs
| File | Runs |

## 3. Cost view (only if a price table is set)
| Token kind | Cost | Price table read on |

## 4. Optional team rules (only the ones your team set as flags)
| Rule | Threshold | Count |
| Runs past the hard context limit | --hard-limit <n> | |
| Whole test suite runs | --suite-pattern <regex> | |
| Messages to other agents | --message-tool <name> | |

## 5. Model drift (if your roster names a model per role)
| Role | Expected model | Model used | Calls | Reason given or "none" |

## 6. Ledger rows appended
<count> rows to <ledger path>
```

## Checks before hand-off

- [ ] No number was typed by hand.
- [ ] Every table names its command.
- [ ] No transcript text appears anywhere.
- [ ] The four token types are never added together.
- [ ] The ledger was appended before any cleanup.

## Report splits

The shipped meter does not print these. Add a counts-only mode for each one you want (same read-only, no-text rules as
the other modes); a split without a mode is reported as "not measured". Add these to the report:

- Main-session share against sub-agent share of all tokens.
- The share used by the heaviest 10% of sessions.
- Starting load (the first step's context) as a median and as a share of all tokens.
- The share of main-session steps above the warn line and above the hard line.
- Fork count.
- The share of steps run at top effort.
- Screenshot and browser calls made inside the main session.

Re-measure the same numbers about two weeks after any rule change, and say whether each one moved.

## Compaction check per model

This too needs a meter mode you add; until then it is "not measured".

- Log the context size at every compaction event.
- Flag any model that compacts far past its configured window. One model can ignore the setting while others obey
  it, and only this log shows it.
