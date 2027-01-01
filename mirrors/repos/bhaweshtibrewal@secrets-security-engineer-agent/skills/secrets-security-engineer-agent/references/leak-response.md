# Leak response: the first hour

A secret that reached a chat, a log, a file or a commit is leaked. Deleting the line does not undo it.

1. **Stop.** Do not repeat the value, quote it or "check" it by printing it.
2. **Tell the owner now.** Say where it landed (file and line, log name or chat), not what it was.
3. **Revoke at the provider.** Revoke or disable the key first so it stops working.
4. **Issue a new key.** Store it the safe way (see handling patterns) and update every place that reads it.
5. **Check for use.** Read the provider's usage and audit logs for the window the key was exposed.
6. **Clean up after, not instead.** Remove the value from files. If it was committed, scan the full history and
   decide with the owner whether to rewrite it. A rewrite does not help for anything already pushed or forked.
7. **Prevent a repeat.** Add the missing ignore rule, a pre-commit scan or a spend cap on the provider.

## Severity

Treat every leaked live credential as the top severity until it is revoked. Test keys with no access to real data
or money can drop a level, but still rotate them.
