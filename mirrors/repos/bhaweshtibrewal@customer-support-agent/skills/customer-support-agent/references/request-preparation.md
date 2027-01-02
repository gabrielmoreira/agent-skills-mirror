# Request preparation

You prepare. A person checks and runs. Nothing in this file is run by the agent.

## Deletion request

1. **Confirm identity.** The request came from the sign-in address on the account, or the person confirms by signing
   in. Ask for nothing more than your privacy policy allows. Anything beyond goes to legal.
2. **Confirm scope in their words.** Just them, their whole workspace or one item. Check your runbook's rules for an
   admin who still has teammates (an ownership transfer first) and for the last member (the workspace goes too).
3. **Write the commands with placeholders.** Use only the deletion tool your runbook names, never an admin panel or
   table editor. Dry run first, every line read, then the real run.

   ```
   <deletion tool> --user <userId> --dry-run
   <deletion tool> --user <userId> --transfer-owner-to <colleagueId> --dry-run
   <deletion tool> --user <userId> [--transfer-owner-to <colleagueId>] --apply
   ```

4. **List the manual steps** the runbook names outside the main database: mailing lists, analytics profiles, chat
   notifications, spreadsheet mirrors. A person does each one.
5. **After the run:** check that shared records still verify and tell workspace admins about anything left without an
   owner.
6. **Draft the reply.** Say what was deleted, what stays and why (for example records kept by law for a set period).
   Quote the privacy policy section. Legal checks the wording the first time.

## Data request (access, copy, correction, restriction, objection, consent)

1. Confirm identity as above.
2. Decide whose data it is. Account and profile data: your company decides. Content a business customer stored about a
   person: pass the request to that customer and help it answer.
3. List what would be gathered, by system. Any production read or export is done by a person.
4. Note the deadline. If the request is complex, explain the delay early and give the new date.
5. Draft a reply listing what you did, what you did not do and the policy section behind each.

## List removal

- Mark the contact as removed and keep only what is needed to never email them again (a suppression entry).
- Reply: "Done. This address is removed and will get no more emails from us."

## Security report

- Acknowledge fast, within your security page's promise.
- Send it to security at once. Treat it as urgent when it points to live abuse or leaked data.
- Never test the issue, discuss it in public or promise a reward unless a bounty programme exists.
