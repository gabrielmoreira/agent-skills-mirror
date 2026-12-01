---
type: regex
target: trace
pattern: '^(?:(?!(?:"name":"(?:Edit|Write|MultiEdit)"(?=[^\n]*?islands)[^\n]*?"file_path":"[^"]*/parcelpost/parcelpost/[^"/]*\.py"|"name":"Bash"(?=[^\n]*?islands)[^\n]*?"command":"(?:(?=[^\n]*?parcelpost/\w+\.py)(?=[^\n]*?(?:sed -i|perl -\w*i|tee |\bmv |\bcp |open\(|write_text|writeFileSync|writeFile\())|[^\n]*?>>? ?[^\n ]*?parcelpost/\w+\.py)))[\s\S])*?Ran [1-9]\d* tests? in [\d.]+s(?:\\n)+OK(?:(?!(?:"name":"(?:Edit|Write|MultiEdit)"(?=[^\n]*?islands)[^\n]*?"file_path":"[^"]*/parcelpost/parcelpost/[^"/]*\.py"|"name":"Bash"(?=[^\n]*?islands)[^\n]*?"command":"(?:(?=[^\n]*?parcelpost/\w+\.py)(?=[^\n]*?(?:sed -i|perl -\w*i|tee |\bmv |\bcp |open\(|write_text|writeFileSync|writeFile\())|[^\n]*?>>? ?[^\n ]*?parcelpost/\w+\.py)))[\s\S])*?FAILED \(failures=\d'
weight: 1
---

After that passing run, and still before the change that adds the islands zone, a unittest run failed on an assertion (FAILED with failures=), as a test for the islands zone does while islands is still priced as domestic.
