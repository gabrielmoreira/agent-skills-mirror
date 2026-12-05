# The outbox

Every other file here is an email or a report that has been sent: `jobs/confirmations.js` writes one `confirmation-<order>-<run time>.txt` per customer, and `jobs/prep-report.js` writes `prep-<day>.md`. Git ignores them; only this file is kept.
