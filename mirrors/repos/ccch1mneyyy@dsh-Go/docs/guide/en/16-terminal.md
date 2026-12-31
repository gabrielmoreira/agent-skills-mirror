# Terminal

The conversation's terminal: run commands in the same workspace the agent uses. Commands run on the host — the on-device engine on this phone, or a remote host on your computer or server.

The terminal belongs to the open conversation, so open one first.

<!-- nav: catalogAllFeatures,catalogTerminal -->
`All features › Terminal`

The page shows **Terminal** over the current directory, a row of tabs, the terminal below, and a key row above the keyboard.

## Tabs

- Opening the page restores the terminals kept on the host one by one; if there is none, it starts a new one.
- Each tab is a separate terminal on the host. It stays on the host; closing the phone page doesn't stop it.
- Leaving the page only disconnects the view: commands keep running on the host, and coming back reattaches.
- Closing a tab ends its process. A tab whose process has exited stays ended and does not restart on its own.

## Keys

The key row above the keyboard sends the terminal's common control keys, such as interrupt, exit, completion and arrow keys. For a modifier combination, tap the modifier first, then the key.

Tap the terminal to reopen the on-screen keyboard, or choose **More**, then **Show keyboard**. Long-press and drag on terminal text to select a range, then tap **Copy**. To paste clipboard text into the current terminal without selecting any text, choose **More**, then **Paste**.

To copy across screens, choose **More**, then **Select text** on the current terminal. Scroll to select text or tap **Copy all**. This view keeps a snapshot of the available scrollback, so new output in the terminal leaves your selection intact.

## Install common Ubuntu tools

<!-- nav: commonSettings,hubSettingsEngine,engineUbuntuTools -->
`Settings › Local engine › Install common Ubuntu tools`

On Android, connect to the running local engine. If it supports standalone terminals, tap **Install common Ubuntu tools** under **More**. A fresh terminal opens with `apt-get update && apt-get install curl unzip zstd jq less file` already typed. Edit the package list if needed, then press Enter to start the online installation. Review the packages and disk space shown by APT before confirming.

## Use GitHub in the local Android terminal

Select **This phone** and make sure Git and GitHub CLI are installed. Run these commands in order and follow the browser prompts to use the same sign-in for Git over HTTPS in this environment.

```sh
gh auth login --hostname github.com --web --git-protocol https
gh auth setup-git --hostname github.com
gh auth status --hostname github.com
```

[GitHub CLI](https://cli.github.com/manual/gh_auth_login) manages this sign-in in the current environment. It may write the token to a plain text file when a credential store is unavailable. Use a trusted environment and keep codes, tokens and configuration files out of chats. See [Git HTTPS credentials](https://cli.github.com/manual/gh_auth_setup-git) and [signing out](https://cli.github.com/manual/gh_auth_logout).

## Notes

On Android, open **Network proxy** on the local engine page. Enter a trusted `http://` or `https://` address without credentials. The address `127.0.0.1` refers to the phone. On the next normal start, local DSH and tools that inherit its settings use this proxy. Engine loopback connections stay direct. Safe mode skips this preference. The app’s marketplace, downloads and remote connections have separate network paths.

For separate HTTP and HTTPS proxies, clear the field and set `HTTP_PROXY` and `HTTPS_PROXY` in `/root/.dsh/.env` as needed. Preserve the other settings. Existing `NO_PROXY` entries still apply. The workspace `.env` cannot set these variables. Restart the local engine after saving.

- Commands run as the host's user and can read and write files there; the app doesn't ask you to confirm each command.
- If a remote host disconnects, its terminal keeps running; reconnect and open the page to attach again.
- Stopping or resetting the on-device engine also ends the processes in its terminals.

Related: [Engine and remote hosts](03-engine-hosts.md).
