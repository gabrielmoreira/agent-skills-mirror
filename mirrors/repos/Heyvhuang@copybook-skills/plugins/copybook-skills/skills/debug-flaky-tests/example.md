# Example: two tests share one cache setting

One scratch run on 7 Dec 2026 with Claude Code 2.1.337 and Sonnet 5.5. The prompt named the skill.

## Task

Fix a Node test that sometimes fails. Run `node test.cjs` to reproduce it.

## Result

The agent ran the suite 50 times and saw 26 failures. It pinned the order with `TEST_ORDER=other-format,default-format`. The first case set the cache module's prefix to `special`, so the second got `special:7` where it expected `item:7`. Running the default case first passed.

The agent used the existing cache reset before each case and again in cleanup. The random-order run then had zero failures in 200 tries. Each of the two fixed orders passed 20 more times. The cache implementation stayed as it was.
