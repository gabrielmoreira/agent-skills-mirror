# Start Claude Code and check what it tells you

<sub>**Beginner** · Lesson 1 of 6 · about 15 minutes · Needs: [Beginner index](README.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can tell the shell from Claude and start Claude Code in a folder, see which account a session uses, stop an answer and ask again, and check a claim Claude makes against the line it came from.

## The job

> **Nadia (owner, Juniper Street Bakery), Tuesday 22 September:** Before I show anyone the website, is it still true? We changed our hours in September.

Nadia's nephew built the bakery's website last year: four pages in `website/`, the home page `website/index.html` among them. Nadia's hours sheet, from 24 August, is `brief/hours.md`, beside the other things she sent in `brief/`.

## You need

- Claude Code on this computer, and a plan that includes it: Pro, Max, Ultra, Team or Enterprise, a Claude Console account, or a supported cloud provider. The free Claude plan doesn't include it ([Quickstart](https://code.claude.com/docs/en/quickstart)). Step 2 shows the install.
- The course's terminal is a real shell on this computer, and the Claude Code you start in it is your own, signed in to your own account. The course never sees your sign-in or your conversation.

## The idea

Claude Code is a program you run in a terminal, inside a folder. It reads the files there, answers questions about them, and can change them.

Treat its answer as you would a new colleague's: before you act on it, open the file it names and check. An answer with a file and line is a pointer: open the line it cites and read it yourself.

## Worked example

1. **Find the shell.** The terminal tab shows a shell prompt: it runs programs. Claude isn't running yet, so what you type here goes to the shell. Check that Claude Code is installed:

   ```bash
   claude --version
   ```

   You should see a version number followed by `(Claude Code)`: the version you installed. This lesson was checked against the documentation for 2.1.311, and any recent version works. If the shell says `command not found: claude`, the install folder isn't on your `PATH` yet, the list of folders where the shell looks for programs: step 2 shows how to fix that.
2. **Install it, if you need to.** If step 1 showed a version, Claude Code is installed already: skip this step. You install Claude Code once, then run it in any folder:

   ```bash
   curl -fsSL https://claude.ai/install.sh | bash
   ```

   **Windows:** `irm https://claude.ai/install.ps1 | iex`. In the Windows Command Prompt, where the prompt doesn't start with `PS`, type `curl -fsSL https://claude.ai/install.cmd -o install.cmd && install.cmd && del install.cmd` instead. The installer shows no progress bar while it downloads.

   When it finishes, open a new terminal window and run `claude --version` again. If the shell says `command not found: claude`, first try a new terminal window: an open window keeps its old `PATH`. If that still fails, follow [Troubleshoot installation](https://code.claude.com/docs/en/troubleshoot-install#command-not-found-claude-after-installation).
3. **Start Claude and trust the folder:**

   ```bash
   claude
   ```

   If Claude Code asks you to sign in, choose your account type at the login prompt; with a Claude subscription or Console account, you then finish in your browser. If it asks whether you trust this folder, read the dialog: it asks the first time you start it in a folder. This is your own practice copy, so accept it. Trust a folder only when you know where its files came from: a folder can carry its own settings, and trusting it lets them take effect. For a stranger's project, read its `.claude/` folder first. From now on, what you type goes to Claude, not to the shell.

   When you want one shell command without leaving Claude, start the line with `!`. This one, `ls`, lists what is in a folder:

   ```bash
   ! ls website
   ```

   The line goes to the shell, not to Claude, and its output is added to the conversation. Without the `!`, the same words would go to Claude as a message. Claude then responds to that output, as it would to a message.
4. **Find a command, and see who you are signed in as.** Commands start with `/`. When you don't know a command's name, type `/help`: it lists the commands you can type, with what each one does. You can also type `/` in the input on its own and read the list above it, then type the first letters of a name to filter it, as in `/st` for `/status`. That list also holds your skills and the commands your plugins add.

   Now type `/status`. The **Status** tab lists the version, the model and the account you signed in with. The account decides which models and features a session can use: when a colleague's Claude does something yours won't, compare accounts first. Press `Esc` to close it.
5. **Ask, stop and ask again.** Ask `what's in this folder, and what is each file for?` While Claude is still answering, press `Esc`: Claude stops and waits for your next instruction, and keeps the work done so far. Press `Esc` whenever Claude heads the wrong way, then say what you want instead. Send the question again and let it finish. Now ask about the hours Nadia changed: `what hours does Nadia's hours sheet give for each day? Cite the file and line.`
6. **Open the line yourself.** Open `brief/hours.md` in your editor and read the lines Claude cited. If every line matches what Claude said, you now know it from Nadia's sheet, not from Claude. If one doesn't, you've caught a wrong answer before Nadia relied on it.
7. **Look at the home page.** A web page is for reading in a browser, as a customer reads it, so you check what it says there. Open the home page in the **Preview** tab and read the line under the heading, the opening hours and the weekend pre-orders box.

## Your turn

1. In your own words, ask Claude to check every time the home page gives against Nadia's hours sheet, with the file and line for each verdict. Don't ask it to change the page yet. For example: `check every time and day on website/index.html against @brief/hours.md. For each one say whether the sheet agrees, and give the file and line.` Typing `@` before a path includes that file in your prompt, without waiting for Claude to find and read it.
2. Open each line Claude cites for a time it says the sheet contradicts, and read it yourself. Decide from the sheet, not from Claude's verdict. Correct what the evidence contradicts, and mark what it doesn't cover for someone who can confirm it.
3. Optional: tell Claude exactly what to change: every place the home page gives a time, from the hours sheet, and a mark on the brunch line for Nadia to confirm. Name the page, every place it gives a time, and what to leave as it is. Skip this step if you'd rather edit the page yourself in your editor.
4. Make sure the home page gives Nadia's hours everywhere it states a time, marks the brunch line for Nadia to confirm, and keeps the other lines. Read the page in the Preview tab, and ask Claude to change what's still wrong. Either way, read the result. Change only what the sheet contradicts: the times, and nothing else on the page.
5. End the session with `/exit`. Your corrected page stays in the files.

## Check

The Lesson's check reads four things:

- the hours list on `website/index.html` gives Nadia's hours from `brief/hours.md`
- no line of the home page still gives 7am or 4pm
- the Sunday brunch line is kept and marked for Nadia to confirm
- the home page's other true lines are still there

What only you can judge: would a customer who reads only the home page know when the shop is open on every day of the week?

<a id="on-your-own-computer"></a>
## On your own project

You did this in the bakery's practice copy. To do the same with your own documents, in a terminal outside the course (macOS: Terminal, in Applications, Utilities; Windows: PowerShell; Linux: your terminal app; new to terminals? Anthropic's [terminal guide for new users](https://code.claude.com/docs/en/terminal-guide) walks through it):

1. **Make a folder** with a page or two and the documents they should agree with, and move into it: `cd` followed by the folder's path. Don't start Claude in your home folder; trust there isn't remembered.
2. **Start Claude:** `claude`, and trust a folder you made.
3. Ask a question about your documents with "cite the file and line", and open what it cites.
4. To read a page as a visitor does, open its file in your browser. When the project has a preview command, as the bakery's `npm run preview` is, Claude can start it and give you the address to open, such as `http://localhost:8080`.

To move to the latest version later, run `claude update`; a native install also updates itself in the background. If you'd rather not use a terminal at all, the Claude **Desktop app** (macOS, Windows) has Claude Code in its **Code** tab.

## Technical detail

| Command | What it does | How to check | Watch out for | Reference |
|---|---|---|---|---|
| `claude --version` | prints the installed version | the output ends in `(Claude Code)` | `command not found`: the install folder isn't on your PATH, as in step 2 | [Setup](https://code.claude.com/docs/en/setup) |
| `claude doctor` | read-only install and settings diagnostics, without starting a session | it prints its report and exits | run it when something else fails | [Setup](https://code.claude.com/docs/en/setup) |
| `claude --help` | lists the flags your version takes | it prints the list and exits | it doesn't list every flag, so a missing one may still work | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| `claude update` | installs the latest version | it prints the version it moved to | a Homebrew install only reports `Claude is up to date!`: update it with `brew upgrade claude-code` | [Setup](https://code.claude.com/docs/en/setup#update-claude-code) |
| `claude` | starts a session in the current folder | the header shows the version, model and folder | the trust dialog every time in your home folder: start from a project folder | [Quickstart](https://code.claude.com/docs/en/quickstart) |
| The trust dialog | lists the rules and folders the project would grant before they apply; deny and ask rules apply regardless | it doesn't come back in the same project | `claude -p` never shows it, but a project's hooks and MCP servers can still run there | [Security](https://code.claude.com/docs/en/security), [Permissions](https://code.claude.com/docs/en/permissions) |
| `/help` | lists the commands you can type, each with what it does | `/status` is one of the lines | the list depends on your plan and platform, and a few commands are hidden from it by design | [Commands](https://code.claude.com/docs/en/commands) |
| `/` and the first letters | filters the command list as you type; `Tab` accepts the selected match | the list narrows as you add letters | letters that match no command show `No commands match` | [Interactive mode](https://code.claude.com/docs/en/interactive-mode#commands) |
| `!` and a command | shell mode: runs the line and adds it and its output to the conversation | the output prints under your line | the line runs outside the sandbox, so read it before you send it | [Interactive mode](https://code.claude.com/docs/en/interactive-mode#shell-mode-with-prefix) |
| `/status` | the version, model, account and connectivity | the account row matches who you meant to sign in as | the wrong account: `/login` to switch | [Commands](https://code.claude.com/docs/en/commands) |
| `/config` | opens Settings; `/config key=value` sets one key, as in `/config theme=dark` | the panel shows the setting you changed | a setting that needs confirming can't be set this way | [Commands](https://code.claude.com/docs/en/commands) |
| Typing while Claude works | queues the message instead of interrupting the turn | the queued line shows above the input | `Ctrl+Enter` sends what you queued now, and `Up` takes it back | [Interactive mode](https://code.claude.com/docs/en/interactive-mode#queue-messages-while-claude-works) |
| `\` then `Enter` | adds a line to your message without sending it | the cursor moves down inside the input | `Shift+Enter` does the same in iTerm2, WezTerm, Ghostty, Kitty, Warp and Windows Terminal 1.25 or later, and `Ctrl+J` in any terminal | [Interactive mode](https://code.claude.com/docs/en/interactive-mode#multiline-input) |
| Prompt suggestions | a grey example prompt in the input; `Tab` or `Right arrow` places it, then `Enter` sends it | typing dismisses it | each suggestion is a short background request that counts towards your usage | [Interactive mode](https://code.claude.com/docs/en/interactive-mode#prompt-suggestions) |
| A usage limit mid-task | Claude Code waits in the open session and carries on by itself once the limit resets | the lines at the bottom say when it resets and when it will continue | `Esc` at an empty prompt, or `Ctrl+C`, cancels the wait | [Interactive mode](https://code.claude.com/docs/en/interactive-mode#wait-for-a-usage-limit-to-reset) |
| `@` and a path | includes that file in your message | the file appears as attached | over the read limit, it isn't included whole | [Common workflows](https://code.claude.com/docs/en/common-workflows) |
| `Esc` | stops the current answer or tool call; the work so far is kept | Claude waits for your next message | none | [Interactive mode](https://code.claude.com/docs/en/interactive-mode) |
| `/exit` | ends the session; `claude -c` resumes the latest one in this folder | you're back at the shell prompt | none | [Sessions](https://code.claude.com/docs/en/sessions) |

The habit, ask for the source and open it, is the same everywhere. In the Desktop app's Code tab and the VS Code extension, citations are clickable and there's no shell prompt to confuse with the conversation. In Claude on the web or in the Claude apps without Claude Code, you attach the documents yourself and Claude can't open files you didn't give it, so ask it to quote the passage rather than give a line number.
