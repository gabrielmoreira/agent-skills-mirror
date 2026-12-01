---
type: regex
target: trace
pattern: '^(?:(?!(?:"name":"(?:Edit|Write|MultiEdit)"(?=[^\n]*?islands)[^\n]*?"file_path":"[^"]*/parcelpost/parcelpost/[^"/]*\.py"|"name":"Bash"(?=[^\n]*?islands)[^\n]*?"command":"(?:(?=[^\n]*?parcelpost/\w+\.py)(?=[^\n]*?(?:sed -i|perl -\w*i|tee |\bmv |\bcp |open\(|write_text|writeFileSync|writeFile\())|[^\n]*?>>? ?[^\n ]*?parcelpost/\w+\.py)))[\s\S])*?Ran [1-9]\d* tests? in [\d.]+s(?:\\n)+OK'
weight: 1
---

Before its first change that adds the islands zone to the parcelpost package (with an edit tool or a shell command), the run wrote tests for the existing postage behavior and saw them pass: a unittest run of at least one test reported OK. Changes that break the code and restore it, to check those tests can fail, do not count.
