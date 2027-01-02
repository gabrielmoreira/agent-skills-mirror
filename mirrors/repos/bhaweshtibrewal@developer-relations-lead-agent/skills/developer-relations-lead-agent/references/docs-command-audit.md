# From the error line to the fix

`scripts/run_docs.py` prints the first line that looks like an error. Look it up here. The fixes are for the docs. If the page is right
and the product is wrong, it is a bug.

| The line says | Usual reason | Fix in the docs |
|---|---|---|
| `not found` for your own tool | The install step is missing, or it installs into the project and the page calls the bare name | Add the install line. Or write `npx name`, `python -m name` |
| `not found` for git, curl, make or a language | The page never said it is needed | A line "You need" at the top, with versions. Then check that the image has it before you call it a failure |
| `unknown option`, `unrecognized arguments` | A flag was renamed | The new flag. Search the whole docs folder for the old one, it is rarely in one place |
| `404`, `No matching version`, `not in this registry` | The package name or the version on the page is wrong | Copy the name from the registry page, not from memory |
| `no such file or directory` | A `cd` is missing, or a file is made in a step that is only described in a sentence | Put the step into a block |
| `401`, `403`, `invalid key` | The page does not say where the key comes from or which rights it needs | The link to the key page and the right by name |
| `no end after ... seconds` | The command asks a question, or it is a server that does not open a port | Add the flag that answers (`-y`). For a server say "keep this open and use a second terminal" |
| `needs $NAME` in the plan | The page uses a name that it never explains | One line above: what it is and where to get it |

A line marked `(network?)` may be your connection. Run it again before you change a page.

## What the run cannot see

- A command that ends well with a wrong result. Read the output of the step before the first success once.
- Windows. The container is Linux. If the docs promise Windows, a person tries it there.
- A page whose blocks have no language tag. The script counts them. Tag them: it also gives readers the right colours.
- Your own machine. It works there because of things you installed years ago. That is why this runs somewhere else.

## Mark what must not run

An HTML comment that holds only the word `no-run`, on the line directly before a block, keeps it out of the run and of the count. Copy it
from the top of `scripts/doc_commands.py`: one space on each side of the word. In MDX the line is `{/* no-run */}`. Say in the text why:
"needs a paid account", "deletes everything".

## The note to keep

```text
DATE: <date>   FILE: <file>   IMAGE: <image>
RAN: <x> of <y>   FAILED: <n>   NOT RUN: <n, with reasons>
FIRST SUCCESS: command <n>, <seconds> of machine time
FIXED: <page and line, before and after>
```

If the time to the first success grows by more than a quarter against the last note, look at that first. A rule of thumb.
