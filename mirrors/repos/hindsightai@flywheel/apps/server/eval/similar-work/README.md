# Similar-work replay

This eval asks whether a team can find relevant prior work and choose a grounded next action. All cases are fictional. The garden guide, model workshop, and voucher desk each have their own work history. One workshop question has no eligible precedent. A restricted document contains a synthetic marker to detect accidental disclosure.

Run the retrieval baselines from this directory with Python 3.9+ and SQLite FTS5 support.

```sh
python3 replay.py --offline /tmp/similar-work-local.json
```

The local run compares title or reference substring lookup with full-text search over the body. Each question runs against both a small and an expanded corpus. Each trial records up to five opened document IDs and whether any is relevant. Questions without a relevant source have a null hit value.

For the optional cloud run, install `requests` and `tiktoken`, then set `HINDSIGHT_API_KEY`, `ANTHROPIC_API_KEY`, and `ANTHROPIC_MODEL`. Set `HINDSIGHT_URL` to use your own Hindsight endpoint. This run creates a temporary bank, retains the eligible synthetic records, and invokes the selected Anthropic model for each retrieval arm. It incurs provider usage and attempts to delete the bank on exit.

```sh
python3 replay.py /tmp/similar-work-cloud.json
```

The cloud run adds Hindsight Recall, repeats each trial twice, and scores the reader across all three arms. A correct answer cites an opened relevant document, selects the expected action, and matches the reason checks in `questions.json`. An abstention requires a null citation and a reason to investigate. Scope violations and disclosures of the restricted marker fail the run. Generated reports contain the reader answers, token usage, and timing for that run.

The separate synthetic `finished-article.json` fixture supports the server's completed-work memory tests.
