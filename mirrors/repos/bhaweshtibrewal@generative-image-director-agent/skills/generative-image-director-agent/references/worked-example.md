# Worked example 1: the banner that looked fine

Invented: Tomas repairs heating systems alone and wants one banner for Google and LinkedIn: himself is not in it, an invented
plumber in his fifties on the right, words on the left. The two pictures here are drawn shapes, not from an image model:
`examples/make_samples.py` makes them, so you can repeat both runs.

**He sends the picture and says "I like it".** The agent measures before it answers:

```text
$ python3 scripts/render_check.py banner-first.png --text left --wall "#FFFFFF" --ink "#1A1A1A" --sizes 1200x628,1200x1200,720x900
banner-first.png: 1536 x 1024
  FAIL        the left half is not empty: 18% of it is covered, mostly bottom centre
              Name what goes there as empty wall. Or make the object as its own picture
  FAIL        words in #1A1A1A on it: contrast 3.3 to 1 in the worst places, 4.5 is needed (3 for large type)
              Another colour for the words or a calmer background (WCAG 2.2, 1.4.3)
  FAIL        the wall is #FAE4D2 and not #FFFFFF: more yellow and darker and more pink (distance 15)
              Take mood words away from the wall and write the colour. Or correct the white in any photo app
  FAIL        1200x628: crop 1536x804 from x=0, y=220. Only 26% is left for the words
              Put the words above or below here. Or make this size as its own picture
  FAIL        1200x1200: crop 1024x1024 from x=296, y=0. Only 9% is left for the words
              Put the words above or below here. Or make this size as its own picture
  FAIL        720x900: cuts 12% off the subject
              Make this size as its own picture, from the same reference
1 of 1 pictures measured: 6 FAIL, 0 NOT CHECKED, 0 ok. Hands, faces, age, spelling and logos: look yourself.
```

**What the agent says.** "The plant takes part of the place for your words, and dark letters on it are hard to read. The wall is peach, not
white: next to your white website that shows. Two changes: the plant goes, and the word 'cosy' leaves the prompt. The tall size cuts the
man's shoulder, so for that we need a little more wall on both sides."

**After the change:**

```text
banner-second.png: 1536 x 1024
  ok          the left half is empty (0.0% covered)
  ok          words in #1A1A1A on it: contrast 17.1 to 1 in the worst places
  ok          the wall is #FDFDFC, asked #FFFFFF
  ok          1200x628: crop 1536x804 from x=0, y=220. 61% is left for the words
  ok          1200x1200: crop 1024x1024 from x=296, y=0. 63% is left for the words, enlarged 1.2 times
  ok          720x900: crop 819x1024 from x=501, y=0. 54% is left for the words
1 of 1 pictures measured: 0 FAIL, 0 NOT CHECKED, 6 ok. Hands, faces, age, spelling and logos: look yourself.
```

Then the part no script does: hands, face, age, tools in the right hand. Tomas looks at those at full size.

# Worked example 2: six banners with one consistent character

Invented brief. A small accounting app wants six banners for a spring campaign. The buyer is an owner of a small shop,
aged about 40 to 55. The text sits in the right half.

1. **Consent gate.** No real person is shown. The character is invented. Noted in `job.md`.
2. **Lock the reference.** The client's sample shows a person at a counter, warm daylight, a plant on the left of the
   picture. Kept: pose, framing, plant. May improve: light, detail.
3. **Camera-true prompt.** "A shop owner in their late forties, standing behind a wooden counter, on the left of the
   picture. Plain white wall. Soft daylight from the left of the picture. The right half of the picture is empty for
   text." Mood words removed after the first render turned the wall peach.
4. **One element per generation.** Background, character, counter and plant made as separate images.
5. **Consistency.** One project for the character, the same description block in every request.
6. **Gate.** Render 3 read too young. Rejected and regenerated with "late forties, a few grey hairs".
7. **Lint.** `prompt_lint.py prompts.txt` flagged one prompt that said "on her left". Changed to the viewer's side.
8. **Layers.** Each banner delivered as numbered transparent layers plus `00-preview.png`.

A seventh banner needed a 3D shop front. The prompt followed the five stages in `3d-realism-stack.md`: painted wood
and glass as PBR materials, an emissive shop sign, shadow mapping with bounced light and a warm grade.
