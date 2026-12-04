---
recorded: 2026-12-03T13:45:23Z
incident_date: 2026-12-03
---
# Size a new Supabase project before replicating into it: disk, pooler size, pooler host, and large log tables

**Rule:** Before a logical-replication copy into a new Supabase project:
- set the disk to at least 2× the source database;
- set the pooler `default_pool_size` for the services that will connect;
- read the pooler host from the project (`aws-0` or `aws-1`), never guess it;
- leave append-only log tables (`gateway_request_logs`, `audit_events`, `auth.audit_log_entries`) out of the publication and backfill them day by day after the switch.

Count rows on both sides before the new worker starts. Its first job run changes rows.

**Trigger surface:** Creating a Supabase project for a region move, a restore or a copy, and starting `CREATE SUBSCRIPTION` into it.

**Incident:** 2026-12-03, Frankfurt move, dev and staging.
- The new dev project's 2 GB disk filled 5 min into the copy and refused connections.
- Its pooler sat on `aws-1`.
- Its default pool of 15 refused the dev API with `EMAXCONNSESSION` once dev switched.
- Initial sync of two large log tables failed and restarted for 7 h, leaving 58 GB of dead rows. The disk auto-grew to 105 GB.
- Staging's disk also auto-grew to 105 GB. Disks do not shrink.

**Enforcement:** none yet. The enforcer to build: a preflight script that reads disk size, pooler size and host from the Management API and fails below the source's size.
