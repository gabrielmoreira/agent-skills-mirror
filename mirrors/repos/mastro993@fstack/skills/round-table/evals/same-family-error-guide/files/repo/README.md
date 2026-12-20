# brewlog

A small command-line log of tea brews.

```
node src/cli.js add <tea> <minutes>
node src/cli.js list
```

Brews are kept in `~/.brewlog.json`. Scripts call brewlog too, so its exit codes matter.
