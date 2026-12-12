---
name: arcads-3d-explainer
description: Plan, storyboard, produce or test original vertical 3D explainer Shorts and product ads with Arcads HappyWan. Use for Zack D. Films-style how-it-works videos, experiments, visual puzzles and ads that need a cutaway to show what happens inside.
---

# Build a 3D explainer people can follow on mute

Choose one thing the viewer should be able to predict after watching. Work to the requested stage. A brief may end at a script, a board, one pilot or a finished Short. Respect the requested provider, spend and release scope. Never publish a test by default.

## 1. Decide what the viewer will discover

Check the premise against an authoritative source, document the link and identify any idealization. Separate the observed result from a cartoon analogy or proposed use. Keep all writing, characters, narration and shots original. Do not borrow a creator's face, voice, footage, brand or signature character.

Pick the closest structure. See [study and examples](guides/study.md) for how these choices were derived.

| Story | Start in motion | What changes | Last picture |
|---|---|---|---|
| Mechanism | Trigger the object | Follow one input through the parts | Return outside to the result |
| Experiment | Show an unlikely outcome | Change one variable while holding the rest steady | Show the new result in the original framing |
| Counterfactual | Place the viewer in an altered situation | Show the first side effect and then the consequence of that effect | Test the rule in a familiar situation |
| Human story | Show a character making a choice | Repeat the choice with a visible cost or reversal | Revisit the opening prop with its meaning changed |
| Visual puzzle | Let the viewer make a prediction | Change scale or viewpoint to expose the missing constraint | Demonstrate the answer or identify the genuine uncertainty |

Write the viewer's likely wrong guess, the missing fact, and the single picture that rules the guess out. If two different explanations still fit the picture, design a control. Use a question only when the answer benefits from a prediction. Start with a verb or a physical event whenever possible.

## 2. Write for changes on screen

Default to about 30–38 seconds, around 2.8 spoken words per second. Adapt for the subject, language, available time and measured voice. Use a shorter silent sequence when every operation reads by sight. For a product ad, connect the opening problem to a specific use or benefit supported by the label. Use the [product ad workflow](guides/production.md#product-ads) to plan the cutaway and the return to the character.

1. Open on a hand, object or person already doing something. Give the consequence before background or definitions.
2. Let the viewer see why the obvious explanation seems plausible. Give every succeeding line one new visible fact. A contrast word earns its place when the picture changes an expectation.
3. Follow the same thing through the transition. Describe the part it touches, where that part moves and what this makes possible. Use ordinary concrete nouns before technical terms.
4. End on an observable consequence. Leave time to read it. Remove the recap, generic invitation to follow and ornamental cutaways.

In a beat sheet pair each spoken clause with a timestamp, a verb, a visible change and a persistent landmark. Identify the **before, transition and after** states of the decisive event. In a story these may be choice, cost and consequence. Use the [worked plan](guides/example.json) as a starting shape. Run `python3 scripts/check_plan.py path/to/plan.json` from this folder. Append `--brief > shot-sheet.md` to make a timed shot list with a review checklist. The check tests timing and coverage. It cannot judge truth or motion.

## 3. Direct the camera

- Compose 9:16 with a readable silhouette. Use modeled, slightly exaggerated forms, believable joints, saturated simple clothing and a bright uncluttered environment. Give small props contact shadows, material thickness and consistent scale. Choose a real setting when geography matters.
- Establish the whole object, approach the relevant part, then return to a similar angle. Carry one recognizable edge, color or moving part across changes in scale. In a cutaway remove only the obstructing surface. Match screen direction and preserve gravity.
- Use a pointer, color pulse, trace or diagram only for an otherwise ambiguous direction, location or comparison. Remove it when the point is made. Keep an honest intermediate state visible at normal speed. Never hide the decisive contact, opening, separation or transfer behind an edit.
- Plan the lower fifth around short captions. Begin with one mixed-case line, bold white sans serif with a dark edge, centered near 78% of image height. Use two to four words per phrase and adjust around natural speech and subject placement. Move the text when it would conceal evidence. Keep captions out of the generated picture and add them against the final voice timing.

## 4. Produce and inspect one pilot

Read [production and review](guides/production.md) before spending. Live HappyWan generation requires a connected Arcads MCP account with available credits. For a storyboard or script, the worked plan and optional validator (Python 3.9+) run locally. Start a generation test with one take. Preserve raw media, job ID, measured duration, credits and a separate review copy. Keep track of any locally built inserts.

Watch from beginning to end with sound, then check the decisive interval silently at normal speed and frame by frame. Verify the source claim, object count, continuity, narration, caption timing and final consequence separately. If the model swaps states, invents a second object, or skips the cause, mark the raw generation **failed** even if the ending looks right. Repair only the broken section when in scope. Evaluate a repaired edit separately.

Return the playable result, source for the factual claim, actual provider and cost if known, and timestamped proof or specific failures. Distinguish a technical pass, a creative pass and owner approval. Do not expand a pilot into a batch without authorization.
