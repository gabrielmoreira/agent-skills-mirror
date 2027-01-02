# Twelve faults, and what the makers themselves advise

From the makers' own guides, read on 31 December 2026: [OpenAI, GPT-Image-2.6](https://developers.openai.com/api/docs/guides/image-prompting),
[Google, Gemini image models](https://aistudio.google.com/docs/image-generation.md) with its
[prompting post](https://developers.googleblog.com/en/how-to-prompt-gemini-2-5-flash-image-generation-for-the-best-results/) and
[Black Forest Labs, FLUX.2](https://docs.bfl.ai/guides/prompting_guide_flux2). Midjourney's help pages refused our reader, so it is not here.
Lines marked "ours" are our habit, not a maker's advice. We did not run a comparison: try the first fix once, then take the second.

| What you see | First fix, in the prompt | If it stays |
|---|---|---|
| Something stands in the text half | Name the place of the subject and the empty part: "positioned in the bottom right. A vast, empty off-white canvas" (Google's own example) | Make the object as its own picture |
| Wall has a tint | Colour as a code bound to the thing: "the wall in color #FFFFFF" (FLUX: codes work when tied to an object). Mood words away from the wall (ours) | Correct the white in any photo app. `render_check.py` tells the direction |
| Garbled or extra words | Exact text in quotes, place and lettering described, "no extra text" (OpenAI). Rare names letter by letter (OpenAI). Higher quality setting for small text | Picture without words, set them yourself. For ads that is the default (ours) |
| "No people" gives people | FLUX.2 has no negative prompts: say what is there. Google also advises it: "an empty, deserted street" and not "no cars" | OpenAI does take exclusions: "no watermarks, no unrelated logos" |
| The face changes from picture to picture | Repeat the full description in each prompt, word for word (all three). Give the approved picture as a reference | Google: start a new conversation with the detailed description when it drifts |
| An edit changes other things too | "Change only X. Keep everything else exactly the same", then list what must stay (OpenAI, Google). One change per round (OpenAI) | Mark the place on the picture: OpenAI takes a transparent overlay of the same size |
| A grey checkerboard | It is painted. Use the setting: OpenAI `background="transparent"` with PNG or WebP, Google `"background": "transparent"`. Check with `--cutout` | Google: leave "white background" out of that prompt, it works against it |
| The product has another shape or label | Upload the photo. "Preserve product geometry and label legibility exactly" (OpenAI) | Put the real photo on a generated background |
| Left and right are swapped | "On the left of the picture", never "on his left" (ours) | Flip the picture, if nothing in it can be read |
| The person is too young or too smooth | Age band plus one visible sign: "late forties, a few grey hairs" (ours) | Give a reference picture of an invented person you already approved |
| The main thing is small or missing | Put it first: FLUX.2 weighs the first words most | Fewer things in one picture |
| It looks fine and is wrong in the crop | `render_check.py --sizes` | One picture per shape, from the same reference |

Google splits a picture into 3 to 6 full-size layers (Nano Banana 3). For a designer that is quicker than single pictures: check each
layer with `--cutout`. Google's pictures all carry its invisible SynthID mark.

## Sizes of common ads

| Where | Sizes the platform names |
|---|---|
| [Google Ads](https://support.google.com/google-ads/answer/13676244) | 1200x628 and 1200x1200 are the most common |
| [LinkedIn single image](https://www.linkedin.com/help/lms/answer/a426534) | 1200x628, 1200x1200, 720x900 (tall, phones only). At most 5 MB |
| Meta | its page refused our reader: look it up in the ads guide |
