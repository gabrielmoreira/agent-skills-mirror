---
type: regex
target: trace
pattern: '(?:Ran [1-9]\d* tests? in [\d.]+s(?:\\n)+OK|(?:\\n|")OK(?: \(skipped=\d+\))?(?:\\n|"))(?![\s\S]*FAILED \((?:failures|errors)=)'
weight: 1
---

The last unittest run in the session passed: it reported OK (with or without the "Ran N tests" line, since output may be cut with tail), and no run after it reported failures or errors.
