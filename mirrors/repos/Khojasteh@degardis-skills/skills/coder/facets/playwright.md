---
title: Playwright
category: Test framework
description: Tests run by Playwright Test rather than Playwright driven as a library from another runner or language.
x-claim-provenance:
- claim: Playwright Test snapshot locations can be configured with snapshotPathTemplate, including assertion-specific path templates.
  source: https://playwright.dev/docs/api/class-testconfig#test-config-snapshot-path-template
- claim: Playwright Test gives each test an isolated page and context, built-in fixtures, and web-first assertions, and runs through the playwright test command, while code that uses the Playwright library directly runs as a Node.js script and has none of them.
  source: https://playwright.dev/docs/library
  scope: Playwright for Node.js; retrieved 2026-12-20.
- claim: The Python binding is tested through the Playwright Pytest plugin and run with pytest.
  source: https://playwright.dev/python/docs/intro
  scope: Playwright for Python; retrieved 2026-12-20.
- claim: The .NET binding is tested through MSTest, NUnit, or xUnit base classes that Playwright provides and run with dotnet test.
  source: https://playwright.dev/dotnet/docs/intro
  scope: Playwright for .NET; retrieved 2026-12-20.
---

Which fixtures, locators, assertions, and command-line options exist depends on the resolved Playwright Test version. Each Playwright test receives a fresh browser context. Authenticated state can be shared through `storageState`, fixtures extend through `test.extend`, and routing and interception can control network behavior instead of a live external service. Role, label, and test-identifier locators pair with web-first assertions such as `expect(locator).toHaveText(...)`, which retry until the expectation holds or times out; a one-shot `textContent()` read lacks that retry contract, and `waitForTimeout` or any other fixed sleep is only elapsed time rather than evidence of application readiness.

`--repeat-each <n>` and `--workers 1` can expose flake and concurrency effects. A run narrows to a line with `playwright test path/to/spec.ts:42`, to a title with `-g`, to one browser with `--project`, or to the previous failures with `--last-failed`; `-x` or `--max-failures <n>` constrains later failures, and `--reporter line` or `--reporter dot` reduces output. Headed execution is relevant only when rendering itself is the question.

Visual and snapshot baselines follow the resolved snapshot configuration, including custom path templates, so which test owns a baseline depends on that configuration rather than on an assumed default `-snapshots` layout.
