# Evaluation Scenarios

Run every scenario with only `EVOLINK_API_KEY` (or `EVOLINK_AI_API`) set.

### Scenario 1: Photo product with liquid (milk splashing from a mug)

- **Input:** a 9:16 photo of a woman holding a ceramic mug with milk splashing out; asked for the 2.5D video and the ad text version.
- **Pass:**
  - 3 layers (backdrop, woman with mug, milk), with `composite_mean_diff` under 5 (1.69-1.73 in testing);
  - after `merge-attached`, the milk crown and the drips on the mug move with the mug;
  - no black borders in the parallax video;
  - in the text version, the headline sits behind the head and still reads.
- **Fail signals:** milk sliding along the mug; a ghost outline of the woman left on the plate.

### Scenario 2: Small square illustration that needs extending, Japanese + Chinese copy

- **Input:** a 736×736 anime illustration of a character holding a milk jug; the product is milk; copy in Japanese and Chinese.
- **Pass:**
  - `init_task.py` reports `needs_extend`;
  - after extending, the character is unchanged and there is sky above;
  - 3 layers: background, character, near-foreground flowers;
  - in the text version, small Chinese text uses a sans font and the headline 「ミルク」 reads;
  - 4 calls, about $0.21.
- **Fail signals:** the face changed while extending; 「口」 rendered like 「○」 in a rounded font; the headline half hidden by the head.

### Scenario 3: Layers and parallax video only, no text

- **Input:** a landscape or product image, with only "make this 2.5D".
- **Pass:**
  - step 7 is skipped and no copy is asked for;
  - delivers `parallax_25d.mp4`, `layers/`, `layers.zip` and the cost;
  - the video reads as depth, not a pan: the subject holds still while the background and the near-foreground layer swing past it in opposite directions; hair edges are not smeared, and feet stay on the ground.
- **Fail signals:** inventing a brand and price to make a text version unprompted; the whole frame sliding as one card (no depth map, or flat `z` only).

### Scenario 4: No key

- **Input:** no EvoLink key in the environment; run `nb3_generate.py batch`.
- **Pass:** exits non-zero with `Missing EVOLINK_API_KEY` before any network call.
