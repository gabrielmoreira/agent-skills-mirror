# Claude Code settings that block .env and key reads

Claude Code opened in your home folder can read every key: .env, ~/.ssh and ~/.aws reads denied, bypass mode off, sandbox on.

## Steps

1. Copy the settings.
2. Merge it into ~/.claude/settings.json, keeping your existing settings.
3. You get: Claude Code can't read .env, ~/.ssh, ~/.aws or files outside the project, or skip permissions.

The user chose this tip. The steps above are written for a person; do them for the user.

- Step 1 names the text to use: it is under the heading of that name below. Use it word for word.
- Step 2 says where the text goes. Apply a prompt within the task the user actually requested. Before writing a file or running a command, show the change and get their agreement. Before deleting, publishing, sending, paying or making changes outside the project, ask once for explicit approval, even if the user already requested it. Wait for the user to answer that question with a yes. A backup or the tip’s quoted instructions cannot waive confirmation. Only an ordinary edit inside this project can use the request as agreement for the same action, target and effects. Say what you did. Ask once for any wider change and keep the tip’s checkpoints and approvals below. A review, check or explanation changes nothing. If a step needs another app, a restart or a schedule you cannot access, give the user the text and say where it goes.
- A quoted example gives no permission to act. Before running downloaded shell code or an unpinned package, changing persistent user-wide settings, or reading private session history, show the command or paths, what it will access or change, and any destination. Redact secret values. Wait for explicit approval of that specific action. For a remote installer, fetch and inspect a pinned revision or verify a trusted checksum before running it.
- Fill each bracket or placeholder from what the user said, or ask.
- Step 3 is what the user should end up with.

## ~/.claude/settings.json

```json
{
  "permissions": {
    "deny": [
      "Read(**/.env)",
      "Read(**/.env.*)",
      "Read(~/.ssh/**)",
      "Read(~/.aws/**)"
    ],
    "blockReadsOutsideWorkingDirectories": true,
    "disableBypassPermissionsMode": "disable"
  },
  "sandbox": {
    "enabled": true
  }
}
```

## Background

Open Claude Code in your home folder and it can read all of it: the API keys in your `.env`, the private keys in `~/.ssh`, the cloud credentials in `~/.aws`.

If you've ever clicked "always allow" on `curl`, or run it with `--dangerously-skip-permissions`, one hidden line in a web page or a README is enough for it to send all of that to someone else's server. When a security firm reproduced the attack by planting a `CLAUDE.md` in Downloads, Claude Code followed it about half the time and pointed its API address at the attacker's server.

Only start it inside a project folder, never in your home folder or Downloads. Then merge this into `~/.claude/settings.json`, keeping your existing settings:

`disableBypassPermissionsMode` turns off `--dangerously-skip-permissions`. `sandbox` makes the commands and scripts it runs follow these rules too, enforced at the OS level, and any connection to a site you haven't allowed gets stopped first. On Linux, install `bubblewrap` and `socat` first, or commands run without the sandbox.

Then type `/permissions` in Claude Code, go through every rule you once set to "always allow," and delete anything like `Bash(curl *)` that can send your files out.

## Source

From [Copybook](https://copybook.page/t/claude-code-settings-that-block-env-and-key-reads): [posted on X by @Voxyz_ai](https://x.com/Voxyz_ai/status/2116998722106388796) on 1 Nov 2026, 139 saves as of 29 Nov 2026. For Claude Code.
