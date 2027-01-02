# Flywheel docs

The Flywheel documentation site. It uses [Docusaurus](https://docusaurus.io/), like `hindsight-docs` in the Hindsight repository.

This folder is not part of the pnpm workspace. It has its own `package.json` and uses npm.

## Run it

```bash
cd flywheel-docs
npm install
npm start
```

`npm start` serves the site at http://localhost:3000 and reloads on each change.

## Build it

```bash
npm run build
```

The build writes the static site to `build/`. It fails on a broken link.

## Where pages go

The site follows [Diátaxis](https://diataxis.fr). Each page is one of four kinds:

- Get started: tutorials that take a new person through one complete result.
- How-to guides: the steps for one task.
- Concepts: why Flywheel works the way it does.
- Reference: facts to look up, such as commands and settings.

Self-hosting and Build for Flywheel have the same four kinds inside them.

Pages live in `docs/`. The landing page is `docs/index.mdx`. Add a page to `sidebars.ts` when you write it.
