# Publishing releases and open specifications

## Release from the pinned commit

- Publish each package from its pinned release commit (the tagged commit), never from main. Main carries later,
  unreleased work that would ship under the old version number.
- Know which tags fire release workflows and which do nothing. Write the list in the release checklist.

## Installers and registry logins

- Pin an install script to a tag plus the SHA-256 of its tarball. Hash it twice to be sure, and update both on every
  release.
- Interactive registry logins need a real terminal; agent runners have no keyboard input. Hand the human the exact
  command to run in their own terminal.

## Publishing an open specification

- Document semver with a `-draft` suffix until first publication.
- A major.minor wire identifier in every event or message the spec defines.
- Licence the spec text CC-BY-4.0 and the examples Apache-2.0.
- Ship a JSON Schema with examples and a one-line validate command.
- Define conformance levels.
- Keep an "open before publication" list: counsel review, attribute names, canonical serialisation.

## Scans must prove themselves

Every leak or privacy scan is proved with a planted canary that must match. A pattern that silently matches nothing
(for example `grep "a\|b"` on BSD grep, which treats `\|` literally) passes every file. `scripts/release_check.py`
runs this self-test before each scan.
