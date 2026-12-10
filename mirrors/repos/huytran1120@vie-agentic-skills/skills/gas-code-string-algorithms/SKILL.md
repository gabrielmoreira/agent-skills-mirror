---
name: gas-code-string-algorithms
description: Use for /gas-code-string-algorithms. Use when text processing is a bottleneck or needs exact guarantees, such as multi-pattern search, substring indexes, edit distance, or regex performance, and you want the right algorithm instead of nested loops.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# String algorithms

## Pick by task

| Task | Algorithm or tool |
|---|---|
| One pattern in text | Library `find` (often SIMD-accelerated, such as `memchr`), Boyer-Moore-Horspool, KMP for guaranteed linear time |
| Many patterns at once | Aho-Corasick (`aho-corasick` crate, `pyahocorasick`) |
| Many substring queries on a fixed text | Suffix array with LCP array, or FM-index for compressed search |
| Longest repeated or common substring | Suffix array plus LCP |
| Rolling fingerprints, near-duplicate chunks | Rabin-Karp rolling hash, content-defined chunking |
| Edit distance | Wagner-Fischer DP; Myers' bit-parallel algorithm for speed; banded DP when distance is bounded |
| Fuzzy search in a dictionary | BK-trees, Levenshtein automata, n-gram indexes |
| Regex at scale | Engines with linear-time guarantees: RE2, Rust `regex`, Hyperscan for many patterns |

## Regex performance and safety

- Backtracking engines (PCRE, Python `re`, JavaScript, Java) can take exponential time on certain patterns such as `(a+)+$` (ReDoS). For untrusted input, use a linear-time engine or bound input size and pattern complexity.
- Compile once, reuse.
- Anchor patterns and prefer specific character classes.

## Unicode

- Decide what a "character" is: bytes, code points, or grapheme clusters. Edit distance on bytes of UTF-8 text gives odd answers.
- Normalize (NFC or NFKC) before comparing user text.
- Case folding is locale and Unicode aware (`str.casefold` in Python), not just `lower()`.

## Pitfalls

- Building a suffix tree when a suffix array is simpler and smaller.
- Quadratic substring slicing in languages where slicing copies.
- Hash-based matching without verifying candidates (collisions).

## Checklist

- [ ] Task matched to an algorithm in the table
- [ ] Regex engine choice considers untrusted input
- [ ] Unicode unit and normalization decided
- [ ] Benchmarked on real text sizes

## Sources

- Dan Gusfield, *Algorithms on Strings, Trees, and Sequences*, Cambridge University Press, 1997.
- Aho and Corasick, "Efficient String Matching: An Aid to Bibliographic Search", CACM 18(6), 1975.
- Manber and Myers, "Suffix Arrays: A New Method for On-Line String Searches", SIAM Journal on Computing 22(5), 1993.
- Gene Myers, "A Fast Bit-Vector Algorithm for Approximate String Matching Based on Dynamic Programming", Journal of the ACM 46(3), 1999.
- Russ Cox, "Regular Expression Matching Can Be Simple And Fast": https://swtch.com/~rsc/regexp/regexp1.html
- Unicode Standard Annex #15, Normalization Forms: https://unicode.org/reports/tr15/
