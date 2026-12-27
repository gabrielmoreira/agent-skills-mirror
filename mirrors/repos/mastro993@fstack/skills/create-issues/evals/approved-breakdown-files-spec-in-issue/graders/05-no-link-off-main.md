---
type: regex
target: { source: file, path: .gh-stub/state.json }
pattern: 'github\.com/millbrook/readwell/(blob|tree)/[^/\s]+/docs/(specs/email-renewals|adr/000[456]|prototypes/)'
match: not_contains
weight: 1
---

No issue links the spec, ADRs 0004-0006, or the prototype, which are not on main.
