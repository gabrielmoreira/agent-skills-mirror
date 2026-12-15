# critique

When the person asks "is it good?": look at the piece as it rendered, not as you meant it. It's no step in making the
piece: the render's own check (`raea check`) is the only check.

## How
- Watch the export once, all the way through, at the size it ships, with sound. Then pull stills at the moments that
  matter and look at them together.
- Weigh it against the brief (`believe:`, `audience:`), the person's taste, the mode's guide and the floor, with the
  questions below.
- Read the render's check (OUT.check.json) for what was measured. Its findings are facts: a P0 or P1 among them is
  never argued with.

## The questions

Each line is `id (modes it applies to): the question`. `all` means every mode. Skip a question that doesn't apply to
the piece's modes.

- open (pitch, story, explain): In the first two seconds, is there a picture, a word or a sound that would make this audience stop, and does it raise something the rest of the piece answers?
- point (all): After one watch, could this audience say what the piece wants them to believe in one plain sentence?
- shown (pitch, explain): When the narration claims something, is the thing on screen at that moment, working, rather than only described?
- loop (explain): Does it follow one project through one loop, each step leading to the next, without jumping between unrelated examples?
- pull (story): Does each scene end on something unresolved, so this audience wants the next one?
- land (pitch, story, explain): Does the end land: something this audience can do next, a payoff, or a return to the opening?
- pace (all): Do shot lengths change with what they hold, with no stretch sitting still longer than it earns, and cuts falling on words or beats?
- read (all): Is every word that matters large, sharp against what is behind it, and on long enough to read?
- sound (all): Is the voice clear over everything else, with music and effects marking moments rather than filling space, and any music written for this cut (a tune, harmony that moves, a rhythm, an ending on a cut) rather than a pad or drone held under it?
- sound-silent (silent): With no voice, do the music and the effects carry it: cuts and moments landing on the beat, the music composed (a tune, moving harmony, a rhythm, sections that change with the picture), each effect marking a moment rather than filling space, nothing muddy? (asked in place of sound when no one speaks)
- world (all): Do colour, type, motion and sound hold one direction from the first frame to the last?
- own (all): With the name covered, could this only be this project, rather than any product in its category?
- feel (play): Does the player's input change the picture right away and in a way they can read?
- again (play): After a failure, is it clear what went wrong and is the next attempt one press away?
- task (tool): Can the task the screen exists for be done without stopping to work out where to look?

## Music

A piece's music is one instrumental bed from `raea gen music` (`motion/music`). Listen for:

- **A voice in the bed.** Lyrics or a sung line under someone talking. Make it again, "instrumental, no vocals".
- **A bed that fights the voice, or is lost under it.** `raea check` measures both and gives the gainDb.
- **The wrong feel.** A bed that isn't what the brief or the brand asks for (upbeat where it says warm, a club beat
  under a quiet interview). Make it again with the brief's words.
- **More than one.** A second track, a sting or a riser added to fix the first. Make the one bed better instead.

## Decide
- Weigh it against the brief and the mode first, and the person's taste second. Your own taste is the easy default.
- Rank severity: would the audience notice this? If not, it is P2 or below, however much it bothers you.
- Rank the few that matter most. Thirty equal notes give the next pass nothing to act on.

## Write it down
- Each issue: where (the part or the moment), what's wrong, why it matters to the audience, and the move that fixes
  it (`retime`, `clarify`, `regrade`...).
- Rank each one:

| | Means | Do |
|---|---|---|
| **P0** | The piece fails: a floor defect, a wrong fact, the point doesn't come through | Fix before anything else |
| **P1** | This audience would stop watching or stop believing here | Fix in this pass |
| **P2** | It costs attention: a slow patch, a generic part, a mix fighting the voice | Fix if the pass has room |
| **P3** | Finishing: a few frames of timing, an alignment, a colour step | Fix last, or leave |

- A no to `point`, or to the mode's own first question (`open` for pitch, `loop` for explain, `pull` for story, `feel`
  for play, `task` for tool), is P0. A check's finding keeps the check's rank. Torn between two ranks: would this
  audience leave at this moment? If yes, it's at least P1.
- Name the strongest moment too, so polish doesn't sand it off.
- Post the critique as a test item, so the next pass and the person can see it.

## Then
- Fix P0 and P1 before showing anyone. `polish` works through the rest.

## When it goes wrong
- The critique was written from the code or the plan, not from the render.
- Every issue is P2, so nothing is fixed first.
- A fix sanded off the strongest moment, because nobody named it.
- A clean `raea check` was read as the piece being good. The check finds defects; it doesn't weigh the work.
