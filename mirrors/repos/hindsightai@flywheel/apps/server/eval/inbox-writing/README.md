# Inbox writing comparison

Twelve fictional conversations exercise replies, approval requests, system reviews, updates and private follow-ups across multiple teams. The runner builds prompts with the checkout’s production prompt builder and writing skills. The Claude CLI generates drafts and grades them in fresh sessions. This optional evaluation uses paid model calls.

Set BASELINE to a second checkout with dependencies installed. Run these commands from the candidate checkout.

```sh
EVAL=apps/server/eval/inbox-writing
python3 "$EVAL/replay.py" generate "$BASELINE" --count 1 > /tmp/inbox-before.json
python3 "$EVAL/replay.py" generate . --count 3 > /tmp/inbox-after.json
python3 "$EVAL/replay.py" review /tmp/inbox-before.json /tmp/inbox-after.json > /tmp/inbox-review.json
```

The reviewer sees randomly lettered drafts alongside the conversation, facts and reader’s need. The saved review maps letters back to their variants and records factual errors, unanswered questions and the preferred draft.
