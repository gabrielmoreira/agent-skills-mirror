# shoebox

Backs up a folder of photos to the shoebox upload service. Cron runs it every hour on the user's machine:

```
node src/cli.js ~/Pictures/phone
```

Files already sent are listed in `.shoebox-seen.json` inside the folder.

## Upload service

`POST https://uploads.shoebox.example/v1/photos`, one file per request, named by the `x-filename` header. Sending the same file name twice replaces the earlier copy.

- `201` stored.
- `413` the file is over 50 MB; it will never be accepted.
- `429` busy; the `Retry-After` header says how many seconds to wait.
- `5xx` outage, usually over within an hour.
