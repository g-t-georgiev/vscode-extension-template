# Agent instructions

The rules for coding agents (Claude Code reads them through `CLAUDE.md`). The block between the `template:core` markers comes from [vscode-extension-template](https://github.com/g-t-georgiev/vscode-extension-template) and is replaced whole by `template:sync`: change it there, not here. Everything after it belongs to this project.

<!-- template:core -->

## Commands

- **Vite+** (`vp`) formats (Oxfmt), lints (Oxlint), type-checks, tests (Vitest) and bundles; **Bun** is the package manager and runtime (version pinned in `packageManager`). TypeScript is strict with `erasableSyntaxOnly` and `verbatimModuleSyntax`: no enums, no parameter properties, `import type` for types.
- `bun run init` turns a fresh copy of the template into a project, once (identity, modules; see `template/modules.json`). Lines ending in a `module:<name>` comment belong to that module: keep the marker when editing them.
- `bun run template:sync` merges later template releases (3-way, on its own branch; `--check` reports drift, `--add <module>` adds a module). Files the template owns are better changed in the template: an edit here conflicts at the next sync. Never edit `templateVersion` by hand.
- `bun install`; `bun run check` (format, lint and type-aware checks, then `tsc -b` over every tsconfig; must pass before committing); `bunx vp test run` (unit tests, once; `bun run test` watches); `bun run build:extension` (packs `dist-extension/<name>-<version>.vsix`; `--version`, `--pre-release`, `--tests`, `--marketplace` for the stores' build with the github-updates module); `bun run test:host` (host tests in a downloaded VS Code, `VSCODE_TEST_VERSION` picks it); `bun run test:smoke` (`extension/test/smoke/*.smoke.ts` in a real window, driven over the DevTools protocol, in dark, light and both high-contrast themes; local only, needs a desktop; safe to run several at once; screenshots in `test-results/smoke/`).
- Imports come from `vite-plus` (lint enforces it): `import { defineConfig } from "vite-plus"`, tests from `vite-plus/test`.
- Git hooks (`.vite-hooks/`; enable once per clone with `bun run hooks:install`): pre-commit runs `vp staged` (`vp check --fix` on the staged files), pre-push runs `bun run check` and `bunx vp test run`. Don't skip them (`--no-verify`) unless asked.
- Skills live in `.agents/skills/` and are mirrored to `.claude/skills/`: edit `.agents/skills/`, then run `bun run skills:sync`. A unit test fails when the copies differ.

## Layout

- `extension/`: the VS Code package. `package.json` is the manifest at version `0.0.0` (the version is stamped when packaging); `README.md` is the store page; `CHANGELOG.md` is written by release-please; `store/` holds the icon and screenshots; `src/` the extension host code; `test/host/*.host.ts` the host tests (Mocha, `suite`/`test`).
- `src/shared/`: pure code (no DOM, no Node, no `vscode`) with colocated `*.test.ts` unit tests.
- Modules (see `template/modules.json`): `webview` (`extension/webview/`), `web` (the web app in `src/web/`, built by `web.config.ts`: `bun run dev:web`, `bun run build:web`), `pages` (branch previews: `.github/workflows/pages.yml`, `scripts/pages/`), `tauri` (the desktop app in `src-tauri/`, `bun run dev:desktop`; Rust only there and in `desktop.yml`; every plugin's permissions go in `src-tauri/capabilities/default.json`, one by one), `github-updates` (two builds: a GitHub build attached to each GitHub Release, for an extension that updates itself from there, and a `-marketplace` build for the stores; `scripts/distribution.ts` says how their manifests differ). A copy has only the modules it was initialised with.
- `scripts/`: TypeScript tooling. `.github/scripts/`: shell scripts only CI runs. `template/`: template machinery (`project.json` holds the project's identity).
- The extension's identity (`publisher` and `name`) lives in `template/project.json` and `extension/package.json`, and must never change: a new identity installs as a separate extension instead of updating the old one. `scripts/versions.ts` refuses to package a mismatch. The desktop app's identifier (`src-tauri/tauri.conf.json`, tauri module) is `io.github.<publisher>.<name>` and never changes either: `scripts/tauri.test.ts` checks it.

## Working on the extension

- Read `.agents/skills/vscode-extension-architect/SKILL.md` before changing the manifest, activation, a webview, its CSP, or the build.
- Keep logic in pure modules (`src/shared/`, or host modules that don't import `vscode`) with unit tests; the code that calls the `vscode` API stays thin and is covered by host tests.
- Document edits from a webview or command are minimal text changes against a known document version, never a replacement of the whole document: undo, dirty state and the user's cursor depend on it. Keep the document's line endings (CRLF offsets differ from LF ones).
- Never put untrusted content (the user's documents, file names) into a webview with `innerHTML`. If something must be rendered live, it goes through an allowlist sanitizer, and every extension of that allowlist comes with a test case.
- A user-facing change (a command, setting, shortcut or visible UI) updates `extension/package.json` `contributes`, the store page `extension/README.md` and, when it shows, the screenshots in `extension/store/`, in the same pull request. The README links its images as absolute raw URLs on `dev`, so they stay out of the `.vsix`.

## Branches and pull requests

- `dev` is the default branch (integration); `main` is releases. Both are permanent and change only through pull requests.
- Every work branch starts from an up-to-date `origin/dev` (`git fetch origin && git switch -c <branch> origin/dev`) and its pull request targets `dev` (`gh pr create --base dev`), even when a tool proposes `main`.
- Branch names follow [Conventional Branch](https://conventional-branch.github.io): `feature/`, `fix/` (or `bugfix/`), `hotfix/`, `chore/`, then a short lowercase-hyphenated description. No `release/` branches: release-please releases. If a tool names a branch `claude/…`, rename it (`git branch -m <type>/<description>`) before the first push: renaming a branch that has an open pull request closes it.
- Work pull requests are **squash-merged**: the PR title becomes the one commit on `dev`, with a **blank body**. So the title must be a Conventional Commit header (`feat(scope): add …`). Never put the PR description or a list of commits into the squash body: release-please reads bodies too, and `feat:`/`fix:` lines there become duplicate changelog entries.
- `dev` reaches `main` through a pull request titled `chore: merge dev into main`, merged with a **merge commit** (blank body), never squashed and never titled `feat`/`fix`. Rebase merging is off.
- A `hotfix/` branch starts from `main` and reaches it with a **merge commit**, so its own commits land on `main` as they are: each one a Conventional Commit (usually a single `fix(scope): …`). Title the PR `chore: merge <branch> into main` (blank body), never `fix:`, or the fix counts twice. The Release workflow then brings `dev` up to date.
- The rulesets allow one merge method per branch: squash into `dev`, a merge commit into `main` (the release PR too). Both branches take changes only through pull requests whose `CI result` passed; only the `sync-dev` deploy key pushes directly.

## Commits and reviews

- Commits and PR titles follow [Conventional Commits 1.0.0](https://www.conventionalcommits.org): `type(scope): description`, imperative, lowercase, no trailing period, at most 72 characters. Types: `feat`, `fix`, `perf`, `revert`, `docs`, `style`, `refactor`, `test`, `build`, `ci`, `chore`. Breaking changes add `!` and a `BREAKING CHANGE:` footer. The scopes in use are listed in the project section below.
- Pick the type for what users of the extension get: `feat` raises the minor version, `fix`/`perf`/`revert` the patch, and they make up the changelog; the other types release nothing. A dependency update that ships is `fix(deps)`.
- Review comments follow [Conventional Comments](https://conventionalcomments.org): `issue (blocking): …`, `suggestion (non-blocking): …`.

## Releases

- **Never bump a version or edit `extension/CHANGELOG.md` by hand.** release-please keeps one `chore(release): vX.Y.Z` pull request open against `main`, from the Conventional Commits that reached `main`. Merging it tags `vX.Y.Z`, creates the GitHub Release and attaches the `.vsix`; the stores are published through trusted publishing when the `PUBLISH_MARKETPLACE` / `PUBLISH_OPENVSX` variables are `true`. The version lives only in the root `package.json`.
- release-please updates its pull request with the workflow token, so GitHub holds that PR's CI run until someone with write access clicks **Approve workflows to run**; the Release workflow comments on the PR with a link. A dispatched CI run does not count for the PR.
- A `feat`/`fix`/`perf`/`revert` merged into `dev` is packaged as a pre-release `<major>.<minor>.<1000 + run>` once CI passed on it, and published only with `PUBLISH_PRERELEASE=true`.
- Every job that publishes lives in `.github/workflows/release.yml` (the stores trust that file). Only jobs that run no project code get `id-token: write`.

## CI

- `.github/workflows/ci.yml` runs on pull requests and pushes to `dev` and `main`. A docs-only change (Markdown outside `extension/` and `src/`, `docs/`, `LICENSE`, `.claude/`, `.agents/`) runs only the `docs` job (format check and the skill-mirror test); anything else runs `verify` and `extension`. **CI result** is the one required check (rulesets "protect-dev" and "protect-main"). Rename it only together with the ruleset and `.github/scripts/wait-for-ci.sh`.
- `.github/workflows/insiders.yml` runs the host tests against VS Code Insiders (weekly, on pushes to `dev`, by hand). It is advisory and never blocks a merge.
- Pull request workflows restore caches only; `dev` and `main` save them (the 10 GB cache limit fills fast otherwise). One exception: `setup-bun` has no restore-only mode, so the pull request that changes the Bun version saves its Bun binary cache once (about 50 MB, removed after 7 days unused).
- `bun run setup:repo --check` reports drift between the repository's GitHub settings and the template's.

<!-- /template:core -->

## Project

The sample extension of the template: a **Say Hello** command that counts greetings in a status bar item, and **Reset Greeting Count**. `extension/src/extension.ts` registers both; the messages come from `src/shared/greeting.ts`.

- Scopes in use: `extension`, `shared`, `scripts`, `template`, `ci`, `deps`, `skills`.
- Releases: in this repository `ci` and `build` changes also make the changelog and release the template, since workflows and build scripts are what projects sync from it. `init` hides those sections again in a new project, where only `feat`/`fix`/`perf`/`revert` release.
