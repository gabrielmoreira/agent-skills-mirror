# Reruns and sharing

- The end state is the same however often it runs and wherever the last run stopped, between two writes included. Work from what is stored: a unique key, an upsert, or a progress record saved with the data.
- Appending is fine when the next run can spot and repair a half-written end. A file you rewrite whole goes to a temporary path and is renamed over the old one, keeping its permissions.
- The next run can tell a lock, a temporary file, or a claimed job left by a dead run from a live one.
- Workers that share a file each get their own file or record instead, merged on read. Each writing its own field in one file is still sharing it. A lock or a queue is only for a target that must be one, and lives in code, never in a comment or an instruction.
- Data that already breaks the new rule is repaired by a script that is safe to rerun, or the reply says what will fail.
- A test stops the run partway, or runs it twice, and checks the end state.
