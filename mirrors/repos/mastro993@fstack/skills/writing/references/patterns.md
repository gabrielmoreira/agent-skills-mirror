# Tells

Look for each tell in the draft, one group at a time. Each line reads: tell, example, usual fix. A tell's fix is a rewrite around a specific fact; when the fact behind a sentence is missing, the sentence goes.

Other skills cite a tell by its ID, such as `T8` for a padded triple; text for people names the tell in words. An ID stays with its tell for good. A new tell takes the next unused number wherever it sits in the file, and a removed tell's number stays retired.

## Sentences

- `T1` Negative parallelism: "It's not a tool, it's a mindset.", "Not X. Not Y. Just Z." → say what it is. A contrast stays only where it corrects a belief the reader holds.
- `T2` "Not just X but Y" for emphasis: "The update not only fixes the crash but also speeds up startup." → state both facts plainly: "The update fixes the crash and speeds up startup."
- `T3` Rhetorical question answered at once: "The result? Faster builds." → "Builds are faster."
- `T4` Colon that sets up a reveal mid-sentence: "The fix: caching.", "The catch: it needs root." → a full sentence: "Caching fixes it." A colon stays where it introduces a list, an example, or a quotation.
- `T5` Inflated verbs: "serves as", "stands as", "represents", "boasts" → "is", "has".
- `T6` Significance tail: "…, highlighting its pivotal role in the region." → end at the fact.
- `T7` Short tail after a comma: "…, and that matters." → end at the fact.
- `T8` Padded triple: "fast, secure, and seamless" with one fact behind it → that fact.
- `T9` "From X to Y" with no range between them: "from planning to delivery" → the actual steps.
- `T10` The same opening on sentence after sentence → vary or merge them.

## Structure

- `T11` Preamble that announces what follows: "Here's what you need to know:" → start with it.
- `T12` Teacher voice and false suspense: "Let's break this down.", "Here's the kicker:" → the point.
- `T13` Narrating your own process: "First, I looked at the logs…" → the finding.
- `T14` Counting before listing: "There are three reasons.", "The first… The second…" in prose → the reasons.
- `T15` Evidence piled up before the point → point first, evidence after.
- `T16` Defending a point nobody disputes → cut the defense.
- `T17` Summaries at every level, "In conclusion" → one summary at most, at the top.
- `T18` Closing that ties back to the question, piles up clauses, or sounds wise and says nothing ("And that's what makes it special.") → end at the last fact.
- `T19` Reusing an earlier phrase as a payoff → cut the callback.
- `T20` One point restated several ways, or a repeated paragraph → keep the clearest one.
- `T21` Short punchy fragments as their own paragraphs → join them into sentences.
- `T22` Challenges paragraph ending in optimism: "Despite these challenges, the future looks bright." → each problem with its status.
- `T23` A rapid run of historical analogies → one, or none.

## Tone

- `T24` Vague attribution: "Experts argue", "Studies show", "a classic", "famously" → name the source, or drop the claim.
- `T25` Adverb in place of a number: "significantly faster", "much smaller", "often fails" → the number: "0.8 s instead of 3 s", "fails 3 runs in 10".
- `T26` Description in place of a name: "the settings file", "the export helper", "the team lead" → the real file path, command, symbol, or person when the sources give it: `settings/app.toml`, `exportInvoices()`, "Dana Reyes".
- `T27` Sales language: vibrant, nestled, groundbreaking, renowned, game-changing → the fact behind it ("opened in 1998, seats 40").
- `T28` Inflated stakes: "This changes everything." → what changes, for whom.
- `T29` Stacked hedges, more than one on one claim: "might possibly", "could perhaps be worth" → one hedge where the doubt is real, naming what is uncertain ("This may fix the timeout; nobody has tested it under load."), and none otherwise.
- `T30` Coined labels: "the X paradox", "the X trap" → describe the thing.
- `T31` Forced metaphors, "Think of it as…", "Imagine a world where…" → the literal claim.
- `T32` Calling a step easy: "simply", "just", "quickly", "it's easy", exclamation marks → the plain step.
- `T33` Polished self-awareness: "I'll be honest:", "Let's be real:" → cut it.
- `T34` "Where it actually lives", "what X actually does" framing → state it.
- `T35` Switching between "I" and "we" → pick one.

## Chat leftovers

- `T36` Openers and sign-offs: "Certainly!", "Great question!", "I hope this helps", "Let me know if you have any questions" → cut them.
- `T37` Knowledge hedges: "as of my last update", "I don't have access to real-time data" → the dated fact, or cut.
- `T38` Tool residue: citation markers, bare reference numbers, bracketed placeholders → plain text with real values.

## Formatting

- `T39` Title Case Headings → sentence case.
- `T40` Headings built on Why / What / How ("Why it matters") → name the content.
- `T41` A bold label opening every bullet → plain bullets.
- `T42` Raw `##` or `**` where markdown doesn't render → plain text.
- `T43` Emoji in headings or bullets, where the user's own writing has none → remove them.
- `T44` Several em dashes in one paragraph → commas, colons, parentheses.
- `T45` Arrows and other hard-to-type characters in prose → words.
- `T46` A table holding two or three values → a sentence.
