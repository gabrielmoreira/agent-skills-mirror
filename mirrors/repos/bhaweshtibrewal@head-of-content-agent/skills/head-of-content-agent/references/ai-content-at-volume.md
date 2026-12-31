# AI content at volume

When agents write many pieces from shared notes, errors spread faster than anyone can read. Three rules keep
the output trustworthy.

## 1. The fact digest is a draft

- A digest an agent built from sources is not ground truth. Check it against the primary sources before any writer
  uses it, and mark it "draft" until then.
- When a piece turns out wrong, fix the digest first. A fixer that works from a wrong digest copies the same wrong
  line back in, so a fix pass through a bad digest leaves a large share of the errors in place.

## 2. A CLEAN / HOLD gate on every piece

- Every piece gets its own verdict from a verifier who did not write it: CLEAN (every specific traced to a primary
  source) or HOLD (anything untraced).
- The verifier may **cut** a sentence. The verifier never rewrites one, because a rewrite is a new unchecked claim.
- Publish only CLEAN pieces. List every HOLD piece with the line that held it and who must answer.

## 3. Expect invented specifics

First drafts written in a person's voice tend to invent the details that make prose feel real: dates, counts,
reasons, scenes, quotes and tools described as usable before they are released. Treat every such detail as
unverified until a source is found.

## Hand-offs

- Content Writer Agent (`content-writer-agent`) flags every specific it could not trace and never fixes a claim by
  copying from the digest.
- Fact Checker Agent (`fact-checker-agent`) gives the CLEAN / HOLD verdict, piece by piece.
