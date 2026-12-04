---
recorded: 2026-12-03T13:45:24Z
incident_date: 2026-12-03
---
# The ECS task role's SES region must match AWS_SES_REGION in the environment's env blob

**Rule:** When `AWS_SES_REGION` in an env blob changes, the task role's `ses:SendEmail` policy must allow that region's identity ARNs before the first task reads the blob. In the Terraform roots, `ses_send_region` is the one input for both, and it equals the blob value.

**Trigger surface:** Moving an environment's region, adding an SES identity in another region, or editing `AWS_SES_REGION` in `kortix-*-env`.

**Incident:** 2026-12-03, near miss, prod. After the Frankfurt switch, the blob said `eu-central-1` while the Frankfurt task role allowed only `us-east-2` SES ARNs. One send got `403` at 04:30:15Z and fell back to Resend, so no email was lost. Fixed by `ses_send_region = "eu-central-1"` in the 3 Frankfurt roots (PR #13550) and a prod apply.

**Enforcement:** none yet. The enforcer to build: a check in `scripts/secrets-sm-parity.py` that compares each blob's `AWS_SES_REGION` with its root's `ses_send_region`.
