# 1. Every notes route requires a signed-in user

Status: accepted

## Decision

Every route that reads or writes notes runs behind the `requireUser` middleware (`src/routes/auth.js`), which answers 401 when no one is signed in and sets `req.user` otherwise. A route reads only `req.user`'s own notes.
