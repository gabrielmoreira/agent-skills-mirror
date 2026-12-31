# Advisories and what is already installed

## Read the advisories for one item

1. Look in the maker's own security page, the package registry's advisory pages and a public advisory database that covers
   that kind of package.
2. For each one, write the id, severity, affected versions, fixed version and one line on what an attacker needs.
3. Compare your exact version with the affected range. Use the package manager's own version rules, not a text match.
4. Ask whether your use reaches it. If you cannot tell, count it as reached.
5. "Nothing found" means nobody published one there. New and small projects often have none because nobody looked.

## Check a machine or a project against a list

1. **Take the list from its source.** Note who published it, the date, the exact names and the exact versions.
2. **List what you have, including indirect packages.** The lockfile shows what was planned. The installed folders show what is
   there. Use both, and list each place: projects, global tools, editor extensions, browser extensions, agent skills and connectors.
3. **Match on kind, exact name and exact version.** The same name in two registries is two packages. A near match is a lookalike
   to report, not a hit.
4. **Look in caches too.** A bad version can sit there and come back.
5. **Prove coverage.** List every place checked, every place not found and every place you could not read.

If there is a match: do not uninstall yet, because that removes evidence. Disconnect the item, write down where it was and since when,
list the keys it could read and call **Security Lead Agent**.

```
LIST: <publisher, date, n entries>
PLACES CHECKED: <n of n>     COULD NOT READ: <list>
PACKAGES SEEN: <n>           MATCHES: <n: kind, name, version, path>
LOOKALIKES: <list or none>   DOES NOT PROVE: anything outside this list
```
