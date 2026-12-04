Quick update on the CI work — we've been busy — and it's paying off!

The pipeline is now significantly faster. It's not just faster, but also far more reliable. The fix: caching. We tweaked the config file and the cache script, so builds should be way quicker from now on, and flaky failures might possibly drop even further over time.

One thing you need to do: run `make cache-reset` on your laptop once so your local builds pick up the new cache. Note that this also deletes everything in your `out/` folder, so it could perhaps be worth copying anything you want to keep first.

Exciting times ahead for our developer experience!
