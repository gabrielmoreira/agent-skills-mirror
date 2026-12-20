---
name: linux-terminal-customizer
description: Customize the Linux terminal (shell prompt, colors, fonts, tmux, terminal emulator settings) with portable config snippets. Use when the user asks "customize my prompt", "terminal colors", "tmux setup", "PS1", or needs shell/terminal configuration.
metadata:
  namespace: linux
  topic: terminal-customizer
---

# Linux Terminal Customizer

Portable, reversible terminal tweaks — config snippets with verification. Output **only** the Markdown with exact config/commands.

## Format

```markdown
## Customize: <prompt | colors | tmux | emulator>

**Shell:** <bash | zsh | fish> — config file: `<path>`

**Prompt (bash example)**
```bash
# ~/.bashrc — git-aware prompt, no external deps
parse_git_branch() { git branch --show-current 2>/dev/null; }
export PS1='\[\033[01;32m\]\u@\h\[\033[00m\]:\[\033[01;34m\]\w\[\033[01;31m\]$(parse_git_branch)\[\033[00m\]\$ '
```

**Colors / theme**
- <256-color or truecolor setting, `LS_COLORS`/dircolors, theme name + install command>

**tmux (when asked)**
```bash
# ~/.tmux.conf essentials: prefix, splits, reload binding
bind r source-file ~/.tmux.conf \; display "reloaded"
```

**Apply + verify**
```bash
source ~/.bashrc        # or open a new terminal
echo $PS1               # confirm the new prompt renders
```

**Revert:** <restore backup / remove the block — exact steps>
```

## Rules

- **Shell-specific syntax:** bash `PS1` ≠ zsh `PROMPT` ≠ fish `fish_prompt`. Never paste bash prompt syntax into zsh/fish config. State the target shell.
- **Backup before editing** rc files (`cp ~/.bashrc ~/.bashrc.bak`) and show the revert path.
- **No fragile dependencies:** prefer built-ins (git prompt via `git branch --show-current`) over frameworks unless the user asks (oh-my-zsh/starship noted as options with install cost).
- **Truecolor/256-color honesty:** check `echo $COLORTERM` before recommending themes that need truecolor; note the terminal emulator requirement.
- **tmux essentials only:** prefix choice, split bindings, config reload — not a 200-line config dump.
- Exact snippets with verification. No invented paths, fonts, or themes — `<TODO>` placeholders.
