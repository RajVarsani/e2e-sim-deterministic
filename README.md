# e2e-agent-sim

Letters platform (api, admin, portal, crm on `*.localhost`) with a Playwright e2e suite in `e2e/`, and the CI pipeline that keeps that suite healthy (arm: deterministic). Agent instructions: [AGENTS.md](AGENTS.md). Scenarios: [SCENARIOS.md](SCENARIOS.md).

| Topic | How it works |
|---|---|
| Run locally | `bun install`, `cd e2e && npx playwright install chromium`, `PORT_OFFSET=<n> bun run start` (TEST_MODE=1), `PORT_OFFSET=<n> bun run e2e`. Logins: admin `admin@example.test`/`admin-pass-1`, portal `alice@`/`alice-pass-1`, `bob@`/`bob-pass-1`, crm `crm.user@example.test`/`crm-pass-1` |
| deterministic | Impacted tests + coverage-gap gate + integrity gate + sticky impact report. No AI. Cost: CI min scale with the change (docs-only PRs run nothing), $0 AI |
| Error guard | `e2e/fixtures.ts`: every test fails on a visible `role=alert`/`alertdialog`, a native dialog or an uncaught page error, unless the spec declares it in `test.use({ expectedErrors: [...] })`. Applies to contexts the test opens too |
| Impact map | `COVERAGE=1` instruments admin/portal (vite-plugin-istanbul); the fixture collects per-test line coverage (across navigations via `sendBeacon`) and the api/crm routes each test hit (`GET /test/routes`). `bun run e2e:map` builds `e2e/impact-map.json`; `e2e-main.yml` regenerates it on `main` after merges |
| `bun run e2e:impacted` | Changed files vs merge-base -> tests. UI file -> tests that executed it; api/crm `index.ts` -> tests that hit the changed routes (code outside a handler -> all tests of that server); new/changed specs -> themselves; docs -> nothing; unmapped files, schema, helpers, fixture, config, deps, pipeline -> full suite. `--run` runs them, `--json` for CI |
| Coverage-gap gate | `bun run e2e:gap`: added admin/portal lines (statements, functions, branch arms) and new or changed API routes must be executed by an e2e test in the PR run (uncovered lines inside `catch` handlers are reported, not required). Escape: label `e2e-not-needed` + PR body line `e2e-not-needed: <reason>` |
| Integrity gate | `bun run e2e:integrity`: blocks deleted specs/tests, `.skip/.fixme/.fail/.only/test.slow`, fewer `expect`s, strong -> weak matchers, dropped `exact`, widened regexes, timeouts > 20s, `waitForTimeout`, `expectedErrors` added to existing specs, specs importing `test` from `@playwright/test`, removed SCENARIOS rows, and edits to `e2e/fixtures.ts`, `playwright.config.ts`, `impact-map.json`, `tools/`, `.github/`, `.claude/agents/`, `pipeline.json`. Escape: label `e2e-weaken-approved` (humans only) |
| Impact report | `tools/e2e/report.ts`, sticky PR comment: run/pass/fail/flaky/added/modified/deleted table, runtime vs the base full suite, changed file -> route -> test -> scenario tree and mermaid graph, gate results. No LLM |
| Tamper resistance | PR checks run `tools/ci/plan.sh` and all `tools/e2e` gates from the base branch copy, so a PR cannot relax its own gate; the workflow YAML itself still comes from the PR (protected-path flag covers it) |
| Label/body edits | `e2e-not-needed`/`e2e-weaken-approved` label changes, and body edits on PRs with `e2e-not-needed`, re-run the pipeline; other label/body edits mirror the last verdict for the head commit |
| Main | `e2e-main.yml`: full suite with coverage on every push to `main`, nightly, and on demand (`repeat` input for flake measurement). A red run there is a main-branch red incident |
| Pre-push hook | Optional: `bun run hooks:install` (deterministic/hybrid): integrity gate, then impacted tests and coverage gap if a stack is up on `$PORT_OFFSET` |
| Playwright agents | `.claude/agents/playwright-test-{planner,generator,healer}.md` with the test MCP server in `.mcp.json`. The healer is told never to weaken tests |
