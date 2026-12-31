# Design debt list

Keep one list. Review it monthly. Pay the items with the highest user impact per unit of cost first.

| Item | Where | Rule broken | User impact | Cost | Owner | Logged |
|---|---|---|---|---|---|---|
| Muted text fails contrast in dark theme | settings, billing | contrast 4.5:1 | low-vision users cannot read hints | small (one token) | UI engineer | 2026-11-02 |
| Two button heights on the same toolbar | editor header | one control height per row | looks broken, mis-taps on phone | small | frontend | 2026-11-09 |
| Custom date picker ignores the system | reports | components use semantic props | inconsistent, no keyboard support | large | frontend lead | 2026-11-12 |

Rules: impact in user terms, never "looks off". Cost as small, medium or large. An item older than a quarter is paid
or removed with a reason.
