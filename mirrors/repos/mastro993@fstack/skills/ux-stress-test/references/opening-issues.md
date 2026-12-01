# Opening issues

Open one issue on the project's tracker per row marked **open issue** in `issues.md`. Each `UX-NN` is its own contract and one root cause, so it gets one issue: no parent, no tiering or matrix across the rows. The user picked these rows from the ranked table in step 4, and that pick approves these exact issues: file them without asking again. With no tracker reachable, write `RUN/issues/UX-NN.md` per issue instead and say so.

Write each issue for a developer who never saw this run:

- **Title**: the issue in plain words ("Signup hides the password rule until it fails").
- **Body**: hit by (count and personas), severity, where, root cause; repro steps and expected behaviour from the clearest finding; one line per persona in their own words; for needs-owner issues, what the owner must supply.
- **Screenshots**: open each one first and attach those that show nothing sensitive (secrets, real personal data, internal-only identifiers); name any you held back and why. If the tracker can't take attachments, list the file names.
