# Intake questionnaire

Ask in one message, with defaults in brackets so "ok" is a valid answer. Then summarise the answers in 5 lines and start.

| # | Question | Default | What it changes |
|---|---|---|---|
| 1 | Customer name, and how it appears on slides | "Contoso" | Title/outro kicker, "For <customer>" cards. Never used in web searches or external requests. |
| 2 | Who is in the room (roles, level)? | Data & AI team + architects | Depth of notes, which details go on slides vs notes, the two-sentence product explainer. |
| 3 | What do they already run? (cloud, Kubernetes flavour, data platform, AI stack, identity) | Azure, unknown K8s | Fit of each announcement: features tied to a platform they don't use go to notes as "not a fit today". |
| 4 | Constraints (EU residency, regulated, cost, sovereignty) | EU, regulated | Which facts to stress (Data Zone, policies, cost controls) and the "likely questions" in the outro notes. |
| 5 | Event, year, workload/topic | Ignite <year>, Microsoft Foundry | Research scope, brand line, chapters. |
| 6 | Pillars / agenda questions | Models · Knowledge · Agents · Improve · Govern | Chapters (`config.js` segments, `data-seg`), agenda slide. |
| 7 | Duration and split | 45 min = 35 talk + 10 demo | `config.js` minutes and segments (timer, progress). |
| 8 | Language of slides / notes | English / English | All text; keep one language per deck. |
| 9 | Demo: recorded (real deployment), live, or none? Which app and resources? | Recorded, fictional data | Demo slide, recording, stops, notes; cost plan (pause capacities after). |
| 10 | Deliverables | HTML + PDF + PPTX with notes | Export step; a no-notes PPTX if it must be shared. |
| 11 | Assets available (official icons, architecture diagram, brand rules) | Official icon packs, no diagram | Icons folder, appendix architecture slide (architecture-diagram-author skill). |
| 12 | Anything to avoid or emphasise (competitors, sensitive projects, cost) | none | Wording in notes; slides to drop. |
| 13 | Who presents? (one block per speaker, see below) | the user alone | `speakers.json` → "Who is presenting" slide after the title; notes say who covers what. |

## Speakers: what to ask for each person (question 13)
Ask the user to send this per speaker; nothing is guessed or searched on the web.

| Field | Example | Required | Notes |
|---|---|---|---|
| Full name | Alex Martin | yes | as it should appear on the slide |
| Role / title | Solution Engineer · Cloud & AI | yes | official title; keep it short (one line) |
| Company | Microsoft | default | |
| E-mail | alex.martin@contoso.com | yes | gives the mail link and the Teams chat link |
| Teams chat link | yes | default yes | set `"teams": false` for people outside the tenant |
| LinkedIn URL | https://www.linkedin.com/in/... | optional | check that it opens |
| Photo file | alex.jpg | recommended | head and shoulders, at least 600 px, sent by the person or with their consent; none → initials avatar |
| What they cover today | "the announcements and the demo" | yes | one sentence, used in the speaker notes |

Photo rules: use only the photo the person provides (or one they approve); never search the web for it and never
regenerate, beautify or "make cooler" a real face with an image model. If the photo is small (people.py warns under
400 px) or blurry, ask for a better one rather than upscaling. Photos stay in `media/raw/` (git-ignored); keep a
`speakers.json` with real people local, never in a public repo.

## Personalisation that is allowed (content and config)
Customer name and constraints, topic and pillars, slide selection and order, wording, notes, media, sources, links,
demo, chapter names and timings, brand line, language, which zooms step in sequence in PPTX.

## Not allowed (UX/UI is locked)
Theme colours, fonts, animations, layout grid, navigation keys, zoom behaviour, demo player behaviour, footer and
References design, slide size. If the user asks for a different look, point to `build-presentation` instead.
