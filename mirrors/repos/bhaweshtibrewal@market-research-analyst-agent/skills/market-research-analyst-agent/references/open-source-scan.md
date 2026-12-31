# Scan of open source projects

For questions like "which popular projects could help us?". The answer is a short list with verdicts, not a link dump.

1. **Fix the list.** Say where it comes from, the cut-off and the date. Use the code host's own search or export. If a
   ranking site is blocked or refuses automated reading, use another source and say so.
2. **Drop dead projects.** Remove archived ones. Set aside those with no change in the last six months, then keep any that are
   small and simply finished. Keep both counts.
3. **Filter by topic** and report how many you dropped without reading. A silent filter hides mistakes.
4. **Read the name and description** of everything left. Pick a shortlist against the needs in the brief.
5. **Check each one on the shortlist:** licence at repo and file level, last release, who maintains it, published
   security advisories, what it costs to run, which accounts or keys it needs and what you already have that does the same.
6. **Give one verdict each:** use, try, wait or skip, with the reason in one line.

```
PROJECT: <name>     LICENCE: <repo> / <files if different>     LAST RELEASE: <date>
DOES: <one line>     NEEDS: <keys, paid service, permissions>
ADVISORIES: <n, highest severity, fixed or open>     WE ALREADY HAVE: <tool or none>
VERDICT: use | try | wait | skip     WHY: <one line>
```

## Traps

- Stars show attention, not quality. Never rank by stars alone.
- Speed and quality numbers on a project page are the maker's own. Label them so.
- Many advisories can mean weak code or active reviewers. Read them before you judge.
- "Free" can still need a paid key. Say which.
- A copy with nearly the same name may be fake. Take the address from the maker.
