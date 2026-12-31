# Choose a check that can catch the failure

## Screen sizes

Try the main action while narrow, in landscape and after rotating without reloading. Look for a missing viewport declaration, keyboard obstruction, horizontal overflow, clipped totals and targets that overlap. Count examined elements and viewports. Inspect the failing PNG, then repeat the same interaction after the fix. See `references/must-not-break.md` for the required matrix.

## Numbers

Write the expected answers independently. Use integer minor units for money and specify the rounding point. Try zero, one cent, a half-cent boundary, a refund, repeated application and the largest meaningful input. A coupon should never increase a positive total. Compare the receipt, display and saved value. Record failures with the smallest input that reproduces them.

## Game economy

Use deterministic starting states and a stated seed when the game supports one. Compare active play, no input and a delayed return. Count time to first purchase, progress after ten minutes and the earliest state where spending makes progress impossible. Check that balances stay finite and nonnegative. Exercise a late game state with a local fixture. Check number layout on a small phone. Use only a reviewed, approved local test.

## Properties

Choose a rule across many inputs or transitions. Try a counterexample before relying on the checker. State the bounds of any enumeration. See `references/properties.md` for current coverage, red evidence and the difference between samples and an exhaustive result.

## Fresh data

Use an owner-approved local JSON file with synthetic timestamps. For example, `100x claude check fresh fixtures/prices.json --field updated_at --max-age-hours 24 --array items` checks the snapshot. Try fresh, stale, future, malformed and empty cases. The app should show when values are old and retain the last good state after a failed refresh. No network request is needed. A passing sample says nothing about a live feed.

## Text

Read the rendered copy, including empty states and error messages. Match labels to actions, numbers to units and links to their destination. Try a long title, a name with accents and a line break. A message should name the problem and the next safe action. If captured, review the relevant parts of `texts.txt` locally and confirm placement on the screen.

## Assets

Use `100x claude check assets public/art --max-kb 1024 --max-total-mb 25 --min-px 16` with the approved folder and actual limits. Reconcile duplicates, broken headers, gaps in frame sequences and oversized files. Inspect the real rendered size on both a phone and a desktop. Metadata alone cannot prove visual quality.

## Main flow

Write down the success condition in the user’s words. Start from empty state. Use the primary action, interrupt it, repeat it, reopen the result and correct a mistake. Check persisted state as well as messages. For a screen, use the inline actions in `references/shots.md` and capture the outcome after every meaningful transition.
