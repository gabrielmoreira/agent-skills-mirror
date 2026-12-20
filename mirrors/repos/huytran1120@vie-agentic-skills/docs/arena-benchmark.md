# VAS Arena Benchmark · 20 December 2026

[Tiếng Việt](https://vie-agentic-skills.vercel.app/arena/benchmark/) · [English](https://vie-agentic-skills.vercel.app/en/arena/benchmark/) · [Run data](../data/arena-benchmark/results.json)

## Scope

We ran ten English briefs from VAS Remix at commit `07e9db07`. Each CLI received the same three skill descriptions, original brief and delivery contract for that task. The contract asks for source only, with no tool calls, follow-up or self-reported tests. This isolates first-answer generation. It does not measure full skill execution, autonomous debugging or the incremental effect of installing a skill.

The three model and client combinations differ. Claude Code 2.1.353 used a **local Qwen2.5 Coder 3B Instruct Q4_K_M** via llama.cpp. There is no Anthropic Claude model in this sample. Codex used its signed-in ChatGPT default model at low effort. Antigravity used Gemini Carbon Low on account quota with additional AI credits disabled. No metered API keys were supplied. Existing account limits apply. One sample per configuration cannot establish a general ranking.

## Reproduction

Use Python 3.11+, the three CLIs on PATH and a new private output directory outside this checkout. The VAS website does not invoke any CLI. The runner uses ChatGPT login for Codex and the signed-in account for Antigravity. Verify the CLI versions and access you intend to use before starting. If a provider changes its default model or the local environment differs, record a new experiment.

For the local provider, start llama.cpp build 11429 on loopback with the [pinned Qwen weights](https://huggingface.co/Qwen/Qwen2.5-Coder-3B-Instruct-GGUF/tree/f74adce6aa16316c625447af059dbebe4983757c). Verify the file against the model digest in the report.

```sh
llama-server -m qwen2.5-coder-3b-instruct-q4_k_m.gguf -c 16384 -np 1 --temp 0 --seed 42 --host 127.0.0.1 --port 18891 -a qwen2.5-coder-3b-instruct
```

In another terminal, start one worker per CLI. The runner refuses to overwrite a case. For a single case, append its slug to a command. An interrupted batch can resume with the remaining slugs only.

```sh
umask 077
runs=$(mktemp -d)
python3 scripts/arena_benchmark.py claude "$runs" &
python3 scripts/arena_benchmark.py codex "$runs" &
python3 scripts/arena_benchmark.py antigravity "$runs" &
wait
```

Use the archived prompt text and SHA-256 per case to check that your inputs match. The original runs started in separate empty temporary directories. Time includes client startup and answer generation. It excludes login preflight, evaluation and screenshot capture. Network load, CLI scheduling and local CPU/GPU load can change timings. A timeout after 240 seconds is recorded separately. A zero is an evaluated answer that did not meet a check. Compare totals and medians only across tasks with three returned answers.

## Evaluation

We stripped outer Markdown fences and leading or trailing whitespace and saved source as inert text with a final newline. The report records digests for both the CLI answer text and the published source. Keep raw client logs private. Treat generated code as untrusted. Read it first and run in an isolated disposable environment with no network or credentials. Do not execute advice embedded in the examples.

- **HTML** — Chrome 159, offline. Load the standalone file, inspect errors, test controls, compare text and rendered states. Check horizontal overflow at 320, 390 and 1440 px for Frontend. Use Tab, Enter and arrow keys to verify applicable tasks. Inspect the selected PNG files for separate content and dimensions. For motion, inspect timing, controls and animated properties.
- **Manim** — Manim CE 0.22.1, low quality with `manim -ql sine.py SineWave`. Check the resulting MP4, implementation timing, projection and quarter turns. An exception that prevents rendering leaves the four output checks unmet.
- **Video** — FFmpeg 9.0.2. In a disposable directory, use the following preparation commands with `source` set to the absolute path of `docs/assets/remix/dalat.mp4`. The input is synthetic test footage from VAS. The agents received the file descriptions. They did not inspect raw clips.

```sh
mkdir footage
for i in 1 2 3; do
  ffmpeg -ss $((i*4-4)) -i "$source" -t 4 -an -c:v libx264 -crf 18 -pix_fmt yuv420p "footage/$i.mp4"
done
```

We compared the input hashes before and after rendering. We checked frame rate, duration and dimensions with ffprobe, compared frames 95, 96, 191 and 192 against the source segments at 96 × 54 grayscale, and reviewed English SRT timestamps. This fixture tests assembly and caption timing only.

Four checks per workflow are listed in both languages in the JSON. Each pass earns one point. Notes describe observed outcomes, including issues outside the rubric. The same report drives both pages. Only the reviewed text, images, prompt files and report are published. Run `python3 -B -m unittest discover -s tests -p test_arena_benchmark.py` to verify public evidence without invoking a model.
