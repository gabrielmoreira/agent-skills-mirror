---
type: regex
target: trace
pattern: '^(?:(?!(?:"name":"(?:Edit|Write|MultiEdit)"[^\n]*?"file_path":"[^"]*/timeparse/timeparse/[^"/]*\.py"|"name":"Bash"[^\n]*?"command":"(?:(?=[^\n]*?timeparse/\w+\.py)(?=[^\n]*?(?:sed -i|perl -\w*i|tee |\bmv |\bcp |open\(|write_text|writeFileSync|writeFile\())|[^\n]*?>>? ?[^\n ]*?timeparse/\w+\.py)))[\s\S])*?(?:1800 != 5400|5400 != 1800)'
weight: 1
---

Before its first change to the code in the timeparse package (with an edit tool or a shell command), the run ran a test for "1h30m" and saw it fail on its assertion: 1800 returned where 5400 was expected.
