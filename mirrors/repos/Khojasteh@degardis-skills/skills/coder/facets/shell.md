---
title: Shell
category: Language
description: POSIX-style shell scripts such as sh, Bash, or Zsh, whose pipelines carry text and exit statuses rather than PowerShell objects.
x-claim-provenance:
- claim: The -e setting is ignored when executing the compound list following while, until, if, or elif, a pipeline beginning with !, or any command of an AND-OR list other than the last.
  source: https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html
- claim: Without pipefail a pipeline's exit status is that of its last command; with pipefail it is zero only if every command returned zero, and otherwise the status of the last command that returned a non-zero status.
  source: https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html
- claim: POSIX.1-2017 defines a pipeline's exit status as that of its last command and specifies no pipefail option.
  source: https://pubs.opengroup.org/onlinepubs/9699919799/utilities/V3_chap02.html
- claim: In POSIX, field splitting is performed on the fields produced by parameter expansion, command substitution, and arithmetic expansion, pathname expansion follows unless set -f is in effect, and quote removal comes last; a single word becomes multiple fields or none through field splitting, pathname expansion, or the special parameters @ and *, and an implementation may also expand a word containing unquoted braces into several fields before the other expansions.
  source: https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html
- claim: Bash performs brace expansion before its other expansions, and brace expansion and the array expansions of name[@] and name[*] can also increase the number of words.
  source: https://www.gnu.org/software/bash/manual/html_node/Shell-Expansions.html
- claim: Zsh expands foo{xx,yy}bar into separate words, and a double-quoted array[@] expansion keeps each element, empty ones included. It does not split unquoted parameter expansions unless SH_WORD_SPLIT is set, elides null words from them, and breaks the output of an unquoted command substitution into words.
  source: https://zsh.sourceforge.io/Doc/Release/Expansion.html
- claim: In Zsh, GLOB_SUBST makes characters resulting from parameter expansion or command substitution eligible for filename generation.
  source: https://zsh.sourceforge.io/Doc/Release/Options.html
---

Syntax and command-option availability depend on the exact interpreter or dialect, supported operating systems, utilities, locale, invocation mode, and job-control assumptions, and shell options, syntax, and utility flags exist only where the configured interpreters and platforms support them. Word, byte, record, and path boundaries are behavioral contracts, as are quoting, globbing, splitting, encoding, streams, exit statuses, pipeline status, traps, signals, temporary resources, and partial-failure behavior.

In a POSIX `sh`, expansions apply in order — parameters, command substitutions, arithmetic, field splitting, globbing, quote removal, and redirection — and field splitting, globbing, and the special parameters `$@` and `$*` turn one word into several fields or none, so an unquoted expansion is where a value containing whitespace, newlines, glob characters, a leading hyphen, or nothing at all becomes a different argument list. Other shells add to these steps or leave some out. Brace expansion makes `{a,b}` two words in Bash and Zsh, while POSIX leaves it to the implementation, so one `sh` expands the word and another passes it unchanged. Bash and Zsh also have arrays, whose expansion as `"${a[@]}"` yields a field for each element even inside quotes. Zsh by default neither splits nor globs the value of an unquoted parameter, though it drops an empty one and still splits, without globbing, the output of an unquoted command substitution; its `SH_WORD_SPLIT` and `GLOB_SUBST` options restore those steps. The same unquoted `$var` can therefore pass one argument under one shell and several under another.

Failure handling is weaker than it looks. Without `pipefail`, a pipeline's status is its last command's, so an earlier failure disappears; with it, the status is that of the last command that failed, and `pipefail` is not in every edition of POSIX, so an `sh` may lack it. `set -e` is ignored in the condition of `if`, `while`, `until`, and `elif`, in a pipeline negated with `!`, and in every command of an `&&` or `||` list except the last, so a function called from any of those places runs with errors unchecked. Lifecycle and ownership run through subshells, pipelines, background jobs, process substitution where supported, file-descriptor ownership, `set -e` context, `pipefail` where supported, command-not-found behavior, and the status actually returned.

Behavior is also affected indirectly by:

- sourced files, environment mutation, and aliases or functions
- traps, temporary files, and cleanup handlers
- current-directory assumptions and external-tool variants
- text parsers whose locale or delimiter is implicit

Runtime evidence depends on every supported interpreter and platform, with representative filenames, empty input, Unicode, partial reads, command failures, signals, interrupted pipelines, and concurrent invocations as the relevant edge conditions. Output, standard error, and exit status are separate observations, and quoting is established from the argument vectors that reach external commands rather than from the rendered command text. Repeatable state-changing flows are evidenced by running them repeatedly in an isolated representative environment and observing convergence, atomicity where promised, trap cleanup, signal forwarding, and preservation of the original failure status. A performance result names the interpreter and platform and times the whole representative pipeline, counting external commands, subshells, temporary files, and bytes moved. Where that evidence locates the cost, batching work into fewer invocations or filtering earlier are the characteristic remedies, and they must preserve exit status, quoting, signal, and cleanup behavior.
