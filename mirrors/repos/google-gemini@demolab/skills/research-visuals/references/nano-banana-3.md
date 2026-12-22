# Gemini Nano Banana 3

Invocation reference for [`../SKILL.md`](../SKILL.md). Use this whenever a visual runs in `image`, `code -> image`, `image -> code`, or `image + code` mode.

## Invocation order

Pick the first path available in your environment that supports the fields you need (such as `background: "transparent"` or image inputs):

1. Built-in image generation or editing tool configured with `gemini-nano-banana-3`.
2. Bundled helper [`../scripts/nb3.py`](../scripts/nb3.py) (Python 3 stdlib only; requires `GEMINI_API_KEY`; run `python3 <skill-dir>/scripts/nb3.py --help` using the installed skill directory path, not your project root).
3. `gemini-api` CLI on `PATH`, passing `-m gemini-nano-banana-3 --output-mime-type image/png` (otherwise `gemini-api image` defaults to JPEG).
4. Direct `curl` calls to the Interactions API below (works in any shell with `GEMINI_API_KEY` and no image tool or SDK).

If neither an image tool nor `GEMINI_API_KEY` is configured, render every visual as `code`.

## API contract and gotchas

- Endpoint: `POST https://generativelanguage.googleapis.com/v1beta/interactions`
- Required headers: `x-goog-api-key: $GEMINI_API_KEY`, `Content-Type: application/json`, and `Api-Revision: 2026-05-20`.
- Timeout: pass `--max-time 300`; `2K` generation at `thinking_level: "high"` often exceeds 60 seconds.
- Valid `aspect_ratio` values: `1:1`, `2:3`, `3:2`, `3:4`, `4:3`, `4:5`, `5:4`, `9:16`, `16:9`, `21:9`, `1:4`, `4:1`, `1:8`, `8:1`. Default to `3:2` to match `960x640` HTML renders (`16:10` returns HTTP 400).
- `image_size`: `"1K"` for fast `image -> code` layout comps, `"2K"` for final visuals, `"4K"` or `"8K"` only when explicitly asked.
- `thinking_level`: `"minimal"`, `"medium"` (default; use for `1K` comps), or `"high"` (use for final `image`, `code -> image`, and transparent `cutout` calls).
- Transparent background: `"background": "transparent"` returns an RGBA PNG and requires `"mime_type": "image/png"` (or omitting `mime_type`); `"image/jpeg"` returns HTTP 400.
- Large inputs: write image-editing payloads to a JSON file and pass `-d @req.json` so base64 PNGs stay within shell argument length limits.
- Transient failures: use `--fail-with-body` with `curl`; on HTTP `429` or `503`, retry with exponential backoff up to 3 times, then fall back to `code`.

## Curl requests

### Decode a response image

Extract the first image block from `resp.json` using `jq`:

```bash
jq -er '[.steps[] | select(.type == "model_output") | .content[] | select(.type == "image")][0].data' \
  resp.json | base64 -d > visuals/01_out.png
```

Without `jq`, decode with Python 3:

```bash
python3 -c 'import base64,json,sys; d=json.load(open(sys.argv[1])); b=[c["data"] for s in d.get("steps",[]) if s.get("type")=="model_output" for c in s.get("content",[]) if c.get("type")=="image"][0]; open(sys.argv[2],"wb").write(base64.b64decode(b))' \
  resp.json visuals/01_out.png
```

### Text-to-image (`image` or `image -> code` comp)

```bash
curl -sS --fail-with-body --max-time 300 -X POST \
  "https://generativelanguage.googleapis.com/v1beta/interactions" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Api-Revision: 2026-05-20" \
  -d '{
    "model": "gemini-nano-banana-3",
    "input": [
      {"type": "text", "text": "Your subtractive visual prompt here."}
    ],
    "response_format": {
      "type": "image",
      "mime_type": "image/png",
      "aspect_ratio": "3:2",
      "image_size": "2K"
    },
    "generation_config": {
      "thinking_level": "high"
    }
  }' -o resp.json
```

For an `image -> code` layout `comp`, change `"image_size"` to `"1K"` and `"thinking_level"` to `"medium"`, asking for crisp flat vector shapes and strong silhouette balance so the layout rebuilds cleanly in HTML and inline SVG.

### Transparent RGBA cutout (`image + code` asset)

```bash
curl -sS --fail-with-body --max-time 300 -X POST \
  "https://generativelanguage.googleapis.com/v1beta/interactions" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Api-Revision: 2026-05-20" \
  -d '{
    "model": "gemini-nano-banana-3",
    "input": [
      {"type": "text", "text": "Isolated subject only, zero text, crisp silhouette edges, clean transparent margin with zero halo or floor shadow."}
    ],
    "response_format": {
      "type": "image",
      "background": "transparent",
      "mime_type": "image/png",
      "aspect_ratio": "3:2",
      "image_size": "2K"
    },
    "generation_config": {
      "thinking_level": "high"
    }
  }' -o resp.json
```

### Image-to-image refinement (`code -> image`)

Write the payload to disk first, then post it with `-d @req.json`:

```bash
base64 < visuals/01_draft.png | tr -d '\n' > draft.b64

jq -n --rawfile img draft.b64 --arg prompt "Refine into a finished subtractive 3:2 visual. Keep every word, unit, arrow direction, bar height, and digit verbatim." '{
  model: "gemini-nano-banana-3",
  input: [
    {type: "text", text: $prompt},
    {type: "image", mime_type: "image/png", data: $img}
  ],
  response_format: {
    type: "image",
    mime_type: "image/png",
    aspect_ratio: "3:2",
    image_size: "2K"
  },
  generation_config: {
    thinking_level: "high"
  }
}' > req.json

curl -sS --fail-with-body --max-time 300 -X POST \
  "https://generativelanguage.googleapis.com/v1beta/interactions" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Api-Revision: 2026-05-20" \
  -d @req.json -o resp.json
```

Without `jq`, construct `req.json` with `python3 -c 'import base64,json; ...'` using the exact same JSON fields.

To lock dense plotted regions beside illustrated elements with a matching-size binary PNG mask (white pixels `> 127` are editable; black pixels `<= 127` stay preserved; base image between `512x512` and `2K`), add `"annotations": [{"type": "image_metadata", "reference_type": "base_image"}]` to the draft image part, append the mask image part with `"reference_type": "mask"`, omit `aspect_ratio` from `response_format`, and include `"response_modalities": ["text", "image"]` at the top level.

### Targeted follow-up edit

When visual inspection catches a single label typo or small framing defect, iterate on the prior turn by passing `"previous_interaction_id"` instead of regenerating from scratch (inspect `resp.json` for its returned interaction ID, keeping `Api-Revision: 2026-05-20` and `response_format` identical to the original call):

```bash
curl -sS --fail-with-body --max-time 300 -X POST \
  "https://generativelanguage.googleapis.com/v1beta/interactions" \
  -H "x-goog-api-key: $GEMINI_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Api-Revision: 2026-05-20" \
  -d '{
    "model": "gemini-nano-banana-3",
    "previous_interaction_id": "<PREVIOUS_INTERACTION_ID>",
    "input": [
      {"type": "text", "text": "Fix the label typo on the right branch to read Solid-state. Keep everything else unchanged."}
    ],
    "response_format": {
      "type": "image",
      "mime_type": "image/png",
      "aspect_ratio": "3:2",
      "image_size": "2K"
    },
    "generation_config": {
      "thinking_level": "high"
    }
  }' -o resp.json
```

## Optional tasks

- **Layered editable SVG:** set `"generation_config": {"image_config": {"task": "svg_layering"}, "thinking_level": "medium"}` and `"response_modalities": ["text", "image"]`, then decode the content block whose `mime_type` contains `svg` (a flattened PNG preview is returned alongside it).
- **Upscale:** set `"generation_config": {"image_config": {"task": "upscale"}}`, pass image-only blocks in `input` (or `previous_interaction_id`), set `response_format.image_size` to `"2K"`, `"4K"`, or `"8K"` (`"8K"` requires at least a `2K`-tier input; smaller inputs return HTTP 400), and omit `aspect_ratio`.
- For layer decomposition, object segmentation, or `generateContent` payload equivalents, see https://aistudio.google.com/docs/image-generation.md.
