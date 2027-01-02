# Send your first message (invented product)

Make a project and sign in with your test key.

```bash
export POSTBOX_HOME=$PWD/box
node cli.mjs init
node cli.mjs login --token $POSTBOX_KEY
```

Start the local server.

```bash
node cli.mjs serve
```

In a second terminal, send a message.

```bash
node -e "fetch('http://localhost:8787/send').then(r => r.text()).then(console.log)"
```

Invite a colleague.

```bash
node cli.mjs invite <colleague-address>
```
