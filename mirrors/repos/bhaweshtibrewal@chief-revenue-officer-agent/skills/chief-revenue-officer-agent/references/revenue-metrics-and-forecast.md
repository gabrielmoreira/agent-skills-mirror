# Revenue metrics and the forecast

Every figure names its source beside it. A missing figure shows `[DATA_NEEDED]`. The CRM columns named below are the
ones in `crm-design.md`; rename them to match yours.

## Definitions

| Metric | Formula | CRM columns it reads |
|---|---|---|
| Pipeline value | sum of `deal_value` for open deals | stage, deal_value |
| Coverage ratio | pipeline value in the period / revenue target for the period | stage, deal_value, close_date |
| Stage conversion | deals that reached the next stage / deals that entered this stage, same cohort | stage history with dates |
| Win rate | won / (won + lost), by count, closed in the period | stage, closed_date |
| Sales cycle length | median days from created to won | created_date, closed_date |
| New revenue | sum of first-year value of deals won from new accounts | deal_type, deal_value |
| Expansion revenue | sum of added value on existing accounts | deal_type, deal_value |
| Logo churn | accounts lost in the period / accounts at the start | account status, dates |
| Revenue churn | recurring revenue lost (cancel plus downgrade) / recurring revenue at the start | account value history |

Rules:

- Coverage is read against the target only when a target exists. With no target, report pipeline value alone.
- Conversion and win rate need at least ten deals in the cohort. Below that, show the counts, not a percent.

## Stage-weighted forecast

1. Give each stage a probability from your own closed deals (won share from that stage). With fewer than ten closed
   deals, do not forecast. Use the activity measures in SKILL.md instead.
2. Weighted value of a deal = deal value x stage probability.
3. Split the open deals into three groups:
   - **Commit:** the buyer has agreed terms and a date. Count at full value.
   - **Best case:** commit plus deals in the last two stages, weighted.
   - **Pipeline:** every open deal, weighted.
4. A deal with no next step and no date counts as zero in every group.
5. Each week, write the change in each group against last week and the reason for every move over 10 percent.

## Example (invented)

| Deal | Stage | Value | Stage probability | Next step and date | Group |
|---|---|---|---|---|---|
| A | terms agreed | 12,000 | 100% | signature, 14 May | commit 12,000 |
| B | trial running | 8,000 | 40% | review call, 9 May | best case 3,200 |
| C | first call | 20,000 | 10% | none | 0 (no next step) |

Commit 12,000. Best case 15,200. Pipeline 15,200 (deal C counts as zero until it has a next step).
