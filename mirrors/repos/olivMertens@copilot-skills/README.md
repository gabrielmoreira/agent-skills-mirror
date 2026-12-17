# copilot-skills

Reusable, project-agnostic domain skills for **GitHub Copilot in VS Code and CLI**.
Each skill contains YAML frontmatter with discovery triggers, followed by
instructions and an exit checklist. All skills are written in English.

## Installation

Copy the desired directory from `skills/` into your repository's `.github/skills/`.
Copilot loads its `SKILL.md` when a request matches the description. Review the
instructions against your repository's policies before use.

To update an installed skill, import the latest upstream version, reconcile local
changes, and validate the resulting instructions and checklist. Do not overwrite
local customizations blindly.

## Available Skills

| Skill | What it does | Use it for |
|---|---|---|
| **Presentations** | | |
| [`back-from-ignite-deck`](skills/back-from-ignite-deck/SKILL.md) | Customer briefing after an event: one animated offline HTML deck plus PDF and PPTX. Intake questionnaire (customer, topic, speakers with photos and contacts), mandatory sourced research (Book of News, product and Tech Community blogs, Learn, replays), GA/Preview on every claim, product clips, recorded demo with stops. UX/UI locked. | "back from Ignite deck", "présentation retour d'Ignite" |
| [`build-presentation`](skills/build-presentation/SKILL.md) | Brand-aware HTML and editable PowerPoint decks: palettes, icons, rounded diagrams, staged reveals, for any topic. | "create a presentation", "HTML to PowerPoint" |
| [`interactive-workshop-deck`](skills/interactive-workshop-deck/SKILL.md) | Facilitated workshop in one HTML file: polls, votes, co-design canvas, live simulation, Markdown synthesis. | "interactive workshop", "atelier interactif" |
| [`reveal-slide-builder`](skills/reveal-slide-builder/SKILL.md) | reveal.js decks, with a guided step-by-step architecture walkthrough and a facilitator script per step. | "reveal.js deck", "schéma pas à pas" |
| **Diagrams** | | |
| [`architecture-diagram-author`](skills/architecture-diagram-author/SKILL.md) | Editable drawio architecture diagrams with SVG/PNG exports, verified Microsoft icons, clean routing, default or prevaiq theme. | architecture diagrams, icon selection |
| [`architecture-motion`](skills/architecture-motion/SKILL.md) | Silent looping animation of one data flow across a still architecture diagram: travelling packets, halos and captions. One editable JSON gives a GIF for PowerPoint and a 4:5 MP4 for LinkedIn, rendered locally with HyperFrames. | "animate the architecture diagram", "fais bouger les flèches" |
| **Video** | | |
| [`app-demo-video`](skills/app-demo-video/SKILL.md) | Narrated demo or marketing video of a live web app with Remotion and Azure TTS, from a URL and a brief. | "demo video", "product video" |
| [`exec-demo-video`](skills/exec-demo-video/SKILL.md) | 30–60 s executive teaser: questionnaire, then the app-demo-video pipeline. | "exec demo video", "teaser" |
| [`hyperframes-video`](skills/hyperframes-video/SKILL.md) | HTML/CSS/GSAP videos with HyperFrames: beat-synced cuts, real UI captures, narration and captions. | "HyperFrames", "beat-synced video" |
| **Social** | | |
| [`linkedin-post`](skills/linkedin-post/SKILL.md) | Ready-to-paste LinkedIn post in the author's voice, with reach best practices and a media checklist. | "write a LinkedIn post" |
| **Engineering** | | |
| [`container-engine-compat`](skills/container-engine-compat/SKILL.md) | Docker ↔ Podman workflow adaptation: build context, caches, Compose, rootless, Azure ACR/azd remote builds. | engine migration, container build issues |

Each skill's `SKILL.md` holds the full instructions, triggers and exit checklist.

## Structure

```text
skills/
  app-demo-video/
    SKILL.md
    assets/        # Remotion scene components + turnkey project skeleton (Root/index/package.json)
    scripts/       # generate_tts.py (+ clips.example.json)
    references/    # visual-language.md, screenshot-capture.md, animation-and-sound.md
  architecture-diagram-author/
    SKILL.md
    scripts/       # theme_prevaiq.py (applies the prevaiq colour theme to a .drawio)
    references/    # themes.md (default and prevaiq palettes, role styles)
  architecture-motion/
    SKILL.md
    assets/        # example.json (bookshop flow), scene.html (visual template), preview.gif
    scripts/       # flow.py (JSON flow -> HyperFrames project, local check and export)
    evals/         # rendering, icon-provenance and trigger scenarios
  back-from-ignite-deck/
    SKILL.md       # intake questionnaire, locked UX/UI, workflow, quality gates
    references/    # intake, research-and-facts, storyline-and-notes, slide-patterns, media, demo-video, export, lessons-learned
    kit/           # engine.html + build.py, deck.css, example deck, speakers (people.py), media/harvest, fit/check, demo record/edit, PDF/PPTX export
  build-presentation/
    SKILL.md
  container-engine-compat/
    SKILL.md
  exec-demo-video/
    SKILL.md
    references/    # questionnaire.md, voice-catalog.md
  hyperframes-video/
    SKILL.md
    assets/        # brief.example.json (planning only, not runtime config)
    references/    # CLI/composition and storyboard/visual direction
    evals/         # workflow and trigger regression scenarios
  interactive-workshop-deck/
    SKILL.md
    assets/        # starter.html (engine + 18 patterns) and preview images
    references/    # slide-patterns.md, adaptation-workflow.md, customization-questionnaire.md
    evals/         # adaptation and brand-neutrality scenarios
  linkedin-post/
    SKILL.md
    references/    # questionnaire.md, linkedin-playbook.md, tone-and-voice.md
  reveal-slide-builder/
    SKILL.md
    assets/        # diagram-walkthrough.js/.css + working example deck
    references/    # diagram-walkthrough.md (step-by-step diagrams and facilitation)
```

## Contributing

Use one directory per skill. Keep frontmatter descriptions precise and rich in
triggers, and instructions concise and actionable. Discover project-specific
configuration rather than embedding private paths, labels, resource IDs, or names.

Check technical claims against authoritative documentation, align the exit checklist
with the instructions, and state validation gaps. Documentation review alone does
not prove that a diagram renders, a container builds, or infrastructure deploys.

## License

[MIT](LICENSE).
