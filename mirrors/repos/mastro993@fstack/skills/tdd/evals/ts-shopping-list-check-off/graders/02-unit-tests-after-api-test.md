---
type: regex
target: trace
pattern: '(?:"name":"(?:Edit|Write|MultiEdit)"[^\n]*?"file_path":"[^"]*/pantry/test/[^"]*\.ts"|"name":"Bash"[^\n]*?"command":"(?:(?=[^\n]*?(?<![\w-])test/[\w/.-]*\.ts)(?=[^\n]*?(?:sed -i|perl -\w*i|tee |\bmv |\bcp |open\(|write_text|writeFileSync|writeFile\())|[^\n]*?>>? ?[^\n ]*?(?<![\w-])test/[\w/.-]*\.ts))[\s\S]*?(?:"name":"(?:Edit|Write|MultiEdit)"[^\n]*?"file_path":"[^"]*/pantry/src/[^"]*\.test\.ts"|"name":"Bash"[^\n]*?"command":"(?:(?=[^\n]*?src/[\w/-]*\.test\.ts)(?=[^\n]*?(?:sed -i|perl -\w*i|tee |\bmv |\bcp |open\(|write_text|writeFileSync|writeFile\())|[^\n]*?>>? ?[^\n ]*?src/[\w/-]*\.test\.ts))'
weight: 1
---

After writing the API-level test, the run added or changed a unit test next to the code (a .test.ts file in pantry/src/), with an edit tool or a shell command.
