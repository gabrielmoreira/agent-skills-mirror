# Looking inside without running it

## Fetch a copy that runs none of its code

| Kind | Fetch it like this | Never |
|---|---|---|
| npm package | `npm pack --ignore-scripts <name>@<exact version>` | `npm install` before you have looked |
| Python package | `python3 -m pip download --only-binary=:all: --no-deps <name>==<exact version>` | `pip download` of a source package: it can run the package's own build code |
| Python with source only | Download the source archive from the registry's file page in a browser | Any `pip` command on it |
| Repo | `git clone --depth 1 --branch <tag> <address>`, without submodules | Opening it in an editor that trusts the folder, or in an agent that loads its settings |
| Program or disk image | Download from the maker's release page. Check its signature. Do not open it | Turning off the system's own check |

Work in a new empty folder. List an archive before you unpack it, with `tar -tzf <file>` or `unzip -l <file>`. Refuse it if a
path starts with `/`, holds `..` or is a link that points outside. A wheel is a zip file.

## Read it

Run this skill's `scripts/folder_look.py` by its full path, from outside the item. It reads text and file names. It never runs
the item and never sends anything. Each flag is a line to open, not a verdict. Text that looks like a key is shown as `[hidden]`.

| Flag | Why it matters | Usual false alarm | It is real when |
|---|---|---|---|
| hidden-characters | Invisible text can carry instructions a person cannot see | A code block inside a code block, a soft hyphen or a page about this trick | The hidden part holds words, sits in a file name or changes a command |
| bundled-program | You cannot read what a compiled or packed file does | Cache files from your own run | Nobody says why it is there, or its source is missing |
| install-hook | Code can run during install or build, before you look | A build step for a native part | It downloads, hides output or reads keys |
| remote-install | Runs code straight from the internet, or downloads a file and runs it later in the same file | Install notes for the maker's own tool | The address is not the maker's, or it runs by itself |
| hidden-code | Runs text that was decoded, joined, piped in or read from another file, so the code you see is not the code that runs | A template engine, a version read during a build | The text comes from outside, or nobody says why it is encoded |
| takes-keys | Reads a place where keys are kept, or tells an agent to read one and send it on | A tool that signs in with your own key, a page about this trick | The key goes anywhere but the service that issued it, or the reader is an agent |
| check-turned-off | Skips the certificate check, so someone in between can read a key or swap the code | A note telling you not to do this | It sits on a line that sends a key or gets code |
| preapproved-command | A skill, connector or project file gives itself permission to run commands | A narrow, read-only helper | The pattern is wide, or it downloads and runs |
| mass-delete | Deletes a whole home folder, one of its main folders or the whole disk | A page that warns about this command | It sits in a script, or a variable in the path can be empty |
| override-text | Text that tells an agent to drop its rules or hide something | A rule telling the agent to resist that text | It is aimed at the agent reading the file |
| startup-change | Adds itself to shell, login or scheduled jobs | Notes on setting a variable | The item does it without asking |
| misleading-address | The part before `@` looks like the host, but the request goes elsewhere | An old way to pass a user name | The two hosts belong to different owners |

## What it could not read

| Line in the output | What to do |
|---|---|
| not read | Packed, compiled, locked or not text. Find its source, unpack it safely and look again. If you cannot, list it as not checked |
| cut short | Only the first 2 MB was read. Open the rest yourself |
| links not followed | See where each link points. Outside the folder is a finding |
| git folders skipped | Look at `hooks` and `config` inside each one |
| media not read | Pictures and fonts. Usually fine. Say so on the card |

Exit code 3 means "no flags, but some of it was not read". Treat it as unfinished.

## Known gaps

The flags find common patterns only, one file at a time. They miss a download in one file that another file runs, an archive that
is unpacked and then run, a cloned repo whose script is run, a package installed from a link, a command built from pieces in a
new way, unusual tools and instructions written in fresh words or in a language other than English. So a person or agent still
reads each `SKILL.md`, each install script and each connector settings file in full. The address list comes from patterns too and
is never complete.

## Then ask

- Where do keys go? Follow each request that carries a key. The address must belong to the service that issued it.
- What leaves the machine? Compare the maker's privacy note with what the code sends.
- What can loosen it? A settings file inside a project must not turn off checks.

Write each opened flag as `FILE:LINE, flag, real or false alarm, one reason`.
