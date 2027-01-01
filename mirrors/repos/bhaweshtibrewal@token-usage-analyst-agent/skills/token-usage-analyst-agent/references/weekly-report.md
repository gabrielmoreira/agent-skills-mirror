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

## The splits

Paste the output of `usage_meter.py why --since <date>` under the tables: it prints the main and helper share, the heaviest
sessions, the starting load, calls above the warn line, top effort and compactions per model with the size before each.

Fork count and browser calls are not printed. Write "not measured" or leave them out.

Measure the same numbers about two weeks after a change and say whether each one moved.
