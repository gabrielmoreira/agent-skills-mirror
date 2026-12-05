# Build real software with Claude Code

A second course, selected explicitly, beside the guide's own: one client's software, Juniper Street Bakery's, grows across three levels of six core lessons each, a capstone last, and eight optional engineering labs follow the capstones (`"optional": true` in the manifest). Beginner checks and launches the bakery's website, in `website/`; Intermediate builds the back office, in `back-office/` with its handlers in `api/`, and the kit that lets Sam, a second developer, extend it; Advanced releases online ordering, the website's order page, the back office and the kitchen list on one `api/`, through CI. The Beginner level needs no terminal, Git or programming background; no core lesson depends on a lab. The guide's default course in `course/` is unchanged and stays the default.

The folder mirrors the guide's own layout:

| Path | Holds |
|---|---|
| `course/manifest.json`, `course/steps/` | the lessons, as `course/` holds the default course's |
| `docs/<level>/` | each level's lesson and lab pages and its index |
| `practice-template/checks/lessons/` | each lesson's Check, beside the guide's shared check modules (`../command.mjs`, `../repo.mjs`), and the modules this course's Checks share: `pages.mjs`, the page reader (a page's visible text, elements, links and comments, and its links resolved as the project serves them), and `node-tests.mjs`, which runs a project's `node:test` tests and reads each test's result |
| `practice-template/project/` | the files every lesson starts with: none, since each lesson starts from the bakery's repository as it stands on that lesson's day, so each lesson's files are in its own folder below |
| `practice-template/lessons/<id>/project/` | the files only that lesson starts with, so no lesson ships another's answer; a kit's `.claude/`, `.mcp.json` and `CLAUDE.md` sit here under the guide's inert names (`dot-claude/`, `dot-mcp.json`, `CLAUDE.example.md`), which Questerm's base builder restores as it lays them |
| `solutions/<id>/` | the author's solution, never in a learner's starting files |
| `test/`, `tools/` | the course's own tests (`node --test courses/real-world/test/`), among them the checks of its sequence (`sequence.test.mjs`); the script that writes its Check index (`node courses/real-world/tools/index.mjs`); and the guide's shared course rules run on this course (`node courses/real-world/tools/course-rules.mjs`), which skip the rules written for the developer course alone |

Questerm builds it as its one course, from a guide tree assembled with this course in place of the default one. In development the Local app plays it from the same kind of tree: `npm run live` assembles `build/live/` from the working tree, and `npm run live -- <script>` runs one of the repository's scripts there, such as `npm run live -- dev <practice-copy>`.
