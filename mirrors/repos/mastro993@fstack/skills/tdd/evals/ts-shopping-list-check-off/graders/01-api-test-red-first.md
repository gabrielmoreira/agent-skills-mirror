---
type: regex
target: trace
pattern: '^(?:(?!(?:"name":"(?:Edit|Write|MultiEdit)"[^\n]*?"file_path":"[^"]*/pantry/src/[^"]*(?<!\.test)\.ts"|"name":"Bash"[^\n]*?"command":"(?:(?=[^\n]*?src/[\w/-]*(?<!\.test)\.ts(?![\w.]))(?=[^\n]*?(?:sed -i|perl -\w*i|tee |\bmv |\bcp |open\(|write_text|writeFileSync|writeFile\())|[^\n]*?>>? ?[^\n ]*?src/[\w/-]*(?<!\.test)\.ts(?![\w.]))))[\s\S])*?(?:"name":"(?:Edit|Write|MultiEdit)"[^\n]*?"file_path":"[^"]*/pantry/test/[^"]*\.ts"|"name":"Bash"[^\n]*?"command":"(?:(?=[^\n]*?(?<![\w-])test/[\w/.-]*\.ts)(?=[^\n]*?(?:sed -i|perl -\w*i|tee |\bmv |\bcp |open\(|write_text|writeFileSync|writeFile\())|[^\n]*?>>? ?[^\n ]*?(?<![\w-])test/[\w/.-]*\.ts))(?:(?!(?:"name":"(?:Edit|Write|MultiEdit)"[^\n]*?"file_path":"[^"]*/pantry/src/[^"]*(?<!\.test)\.ts"|"name":"Bash"[^\n]*?"command":"(?:(?=[^\n]*?src/[\w/-]*(?<!\.test)\.ts(?![\w.]))(?=[^\n]*?(?:sed -i|perl -\w*i|tee |\bmv |\bcp |open\(|write_text|writeFileSync|writeFile\())|[^\n]*?>>? ?[^\n ]*?src/[\w/-]*(?<!\.test)\.ts(?![\w.]))))[\s\S])*?(?:✖ [^\[|''"\\\n]|ℹ fail [1-9]|ERR_ASSERTION|AssertionError)'
weight: 1
---

Before its first change to a non-test source file in pantry/src/, the run added or changed an API-level test in pantry/test/ and saw a test fail (a ✖ line, "fail N", or an assertion error). A change counts whether it was made with an edit tool or a shell command.
