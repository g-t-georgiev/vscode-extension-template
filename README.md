# vscode-extension-template

The shared core for VS Code extensions: tooling, build, tests and packaging, around a small working sample extension. A repo made from this template starts with the same setup as its siblings, and later improvements to the core reach it as plain diffs, because core files hold no project names (the identity lives in `template/project.json` and `extension/package.json`).

Status: v1.0.0, phases 1–11 of [docs/template-plan.md](docs/template-plan.md) done (tooling, the sample extension, CI, the release pipeline, the repo settings script, the agent rules, `init`, the webview, web, pages and tauri modules, the smoke tests and `template:sync`). Next: moving Markdown Studio and VectorForge SVG Studio onto it (§4).

## Keeping up with the template

`template/project.json` records the template version the project is on (`templateVersion`; the template's release-please bumps it in the template, `init` stops that in a project). Every template release is a `vX.Y.Z` tag.

- `bun run template:sync [--to X.Y.Z]` merges the template's changes since `templateVersion` (default: up to the newest tag) on a new branch `chore/template-sync-vX.Y.Z`, from a clean working tree, and leaves them uncommitted for review. It merges each file the template owns three ways (`git merge-file`): an edit here and a template change to the same lines become a conflict with the usual markers, never a silent overwrite.
- `bun run template:sync --check` lists the owned files edited here, and exits 1 when there are any or a newer version exists.
- `bun run template:sync --add <module>` adds a module the project didn't choose at `init`, from the recorded version: its files with the project's names, its lines in shared files, its scripts and manifest keys.
- `--source <url or path>` syncs from another copy of the template (default: GitHub).

The template owns the core files and the files of the project's modules. The `seeds` in `template/modules.json` (the sample code, the store page, the manifest, README, the changelog, the release-please config (its starting point, its changelog sections and the template's own release settings stay apart), and the files shaped by the project's layout: the root and per-environment tsconfigs and the webview and web app build configs) are the project's from `init` on and are never touched. `tsconfig.base.json`, with the compiler rules, stays the template's; in `AGENTS.md`, only the block between the `template:core` markers is the template's. Before merging, both template versions are prepared the way `init` prepared the project (unchosen modules' lines removed, the project's names and version kept), so only real template changes come in.

## Smoke tests

`bun run test:smoke` builds the extension into a temporary folder and opens a real VS Code window for each theme (dark, light, high contrast dark and light), with a fresh profile and workspace. It runs every `extension/test/smoke/*.smoke.ts` scenario in it with real mouse and keyboard input over the DevTools protocol, which also reaches into webviews. Every webview must load without a CSP violation or console error. Each run picks its own DevTools port and writes screenshots to its own `test-results/smoke/<time>-<pid>/`, so several runs (checkouts, agents) can go at once. It needs a desktop session, so CI doesn't run it.

A scenario is a module whose default export names the settings and workspace files it needs and a `run` that drives the window (`harness.ts`: `vs.command`, `vs.quickOpen`, `vs.webview(predicate)`, `webview.click`, `check`, `screenshot`). `SMOKE_THEMES=dark,light` limits the themes.

## Starting a new extension

1. Create a repository from this template (**Use this template**), clone it, and run `bun install` and `bun run hooks:install`.
2. `bun run init --name my-extension --display-name "My Extension" [--publisher <id>] [--repo owner/name] [--modules webview|none]`. It writes the identity into `template/project.json` and the seed files, deletes the modules you didn't choose, and starts the version history at 0.0.0. Running it again with the same options does nothing; other options need `--force`.
3. `bun run check && bunx vp test run`, commit, and open the first pull request.
4. `bun run setup:repo --apply` for the GitHub settings; it lists the steps that stay manual (stores, trusted publishing).

### Modules

Optional parts are whole files and folders, listed in `template/modules.json` with the manifest keys, scripts, dependencies and `.gitignore` lines they own; lines in shared files that belong to a module end in a `module:<name>` comment. Core files never change with the modules: they check whether a module's files exist.

| Module           | What it adds                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `webview`        | A custom text editor for `*.sample` files in a webview: a CSP with a nonce, a typed protocol and minimal text edits in `src/shared`, built by `extension/webview.config.ts`.                                                                                                                                                                                                                                                         |
| `web`            | A web app (installable PWA) in `src/web/`, using the same `src/shared` code: `bun run dev:web`, `bun run build:web` (to `dist/web`, relative paths, with a generated offline service worker whose caches are named after its scope).                                                                                                                                                                                                 |
| `pages`          | Needs `web`. Branch previews on GitHub Pages: every active branch's build under `<pages.prefix>/<slug>/` (`pages.prefix` in `template/project.json`, default `branch`), a landing page and `branches.json`. Builds are cached by commit; a running build is never cancelled. `bun run pages:build` with `PAGES_LOCAL=1` previews the site locally.                                                                                   |
| `tauri`          | Needs `web`. A desktop app (Tauri 2) around the web app in `src-tauri/`: `bun run dev:desktop`, `bun run build:desktop` (needs Rust). `desktop.yml` compiles a debug build on pull requests that change anything besides docs, the extension and other workflows, and builds installers for Windows, macOS and Linux on `dev` and `main`; pull requests only restore the Rust cache.                                                 |
| `github-updates` | Two builds of the extension: the GitHub build (`<name>-<version>.vsix`), attached to each GitHub Release for an extension that updates itself from there, and the marketplace build (`--marketplace`, `<name>-<version>-marketplace.vsix`) for the stores. Pre-releases are marketplace builds only. `scripts/distribution.ts`, the project's own file, says how the two manifests differ; the update check is the extension's code. |

## Commands

| Command                   | What it does                                                                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `bun install`             | Install the tools (Bun version pinned in `packageManager`).                                                 |
| `bun run hooks:install`   | Enable the Git hooks in `.vite-hooks/` (pre-commit: `vp staged`; pre-push: check + unit tests).             |
| `bun run check`           | Format, lint and type-aware checks (`vp check`), then every tsconfig (`tsc -b`).                            |
| `bunx vp test run`        | Unit tests (colocated `*.test.ts`).                                                                         |
| `bun run build:extension` | Bundle the extension and pack `dist-extension/<name>-<version>.vsix`.                                       |
| `bun run test:host`       | Host tests (`extension/test/host/*.host.ts`) in a downloaded VS Code (`VSCODE_TEST_VERSION`).               |
| `bun run test:smoke`      | Smoke tests (`extension/test/smoke/*.smoke.ts`): a real window, real input, four themes. Local only.        |
| `bun run setup:repo`      | Compare the repo's GitHub settings with the template's; `--apply` changes them, `--check` exits 1 on drift. |
| `bun run skills:sync`     | Copy the agent skills from `.agents/skills/` to `.claude/skills/` (a unit test fails when they differ).     |

`build:extension` takes `--version <x.y.z>`, `--pre-release`, `--out <dir>`, `--tests` and, with the `github-updates` module, `--marketplace`. The version comes from the root `package.json`; `extension/package.json` stays at `0.0.0` and is stamped when packaged.

## Layout

- `extension/`: the VS Code package (manifest, README, `src/` host code, `store/icon.png`, `test/host/`).
- `src/shared/`: pure code shared by every part of the product, with colocated unit tests.
- `scripts/`: TypeScript tooling (`build-extension.ts`, `versions.ts`, `release.ts`, `setup-repo.ts` with `repo-settings.ts`).
- `template/`: template machinery (`project.json` identity, `vite.ts` core Vite+ settings).
- `.github/`: workflows, the CI-only shell scripts they call, and Dependabot.
- `AGENTS.md`: the rules for coding agents; its `template:core` block is the template's, the rest the project's. `CLAUDE.md` imports it.
- `.agents/skills/`: the agent skills (`conventional-branch`, `conventional-commits`, `conventional-comments`, `vscode-extension-architect`), mirrored to `.claude/skills/`.

## CI

- `ci.yml` runs on pull requests and on pushes to `dev` and `main`. `changes` decides whether anything besides documentation changed (`.github/scripts/detect-changes.sh`): if so, `verify` (check, unit tests, `build:web` when present) and `extension` (package the .vsix, host tests, upload the .vsix) run; if not, only `docs` (format check) does. `CI result` always runs and is the one check to require.
- `insiders.yml` runs the host tests against VS Code Insiders weekly, on pushes to `dev` and by hand. It is advisory: a failure leaves a warning, never a red run.
- `.github/scripts/wait-for-ci.sh` waits for `CI result` on a commit; the release workflow uses it before publishing a pre-release.
- Dependabot keeps the actions current with one grouped `ci(deps): …` PR a week into `dev`.

## Releases

- release-please (`release-please-config.json`, `.release-please-manifest.json`) keeps one `chore(release): vX.Y.Z` PR open against `main`, from the Conventional Commits that reached `main`. The version lives only in the root `package.json`; `extension/package.json` stays at `0.0.0` and is stamped when packaged. The changelog is `extension/CHANGELOG.md` (the store's Changelog tab). In the template itself `ci` and `build` changes are listed and release too (they are what projects sync); `init` hides them again in a new project. The first release is `v0.1.0` (`initial-version`; release-please's own default for a first release is 1.0.0).
- release-please's PR updates run CI only after someone clicks **Approve workflows to run**; the Release workflow says so in a comment on the PR, with a link to the held run.
- Merging the release PR tags `vX.Y.Z`; `release.yml` checks the tag, packages the .vsix once and attaches it to the GitHub Release (with the `github-updates` module: the GitHub build to the release, the marketplace build to the stores). Publishing to the Visual Studio Marketplace and Open VSX uses trusted publishing (no stored tokens) and is switched on per store with the repository variables `PUBLISH_MARKETPLACE` and `PUBLISH_OPENVSX`.
- A `feat`/`fix`/`perf`/`revert` merged into `dev` is packaged as a pre-release `<major>.<minor>.<1000 + run>` once CI has passed on it; it is published only with `PUBLISH_PRERELEASE=true`.
- After every push to `main`, the `sync-dev` job brings `dev` up to date (fast-forward, or a merge commit; never forced). `dev` takes only pull requests, so it pushes with the `sync-dev` deploy key (secret `SYNC_DEV_KEY`), which the rulesets let through. Commits it brings from `main` never build a pre-release.
- The changelog seed has a `## 0.0.0` entry on purpose: release-please inserts each release above the first version heading it finds, and without one it would push the intro below the first release. The changelog and the manifest are excluded from `vp fmt`, since release-please writes them in its own format.

## Repo settings

`bun run setup:repo [--repo owner/name] [--check | --apply]` sets a repo's GitHub settings with `gh api` (it needs `gh` signed in with admin rights). Without a flag it only shows what would change. Each step reads first and changes only what differs, so `--apply` twice changes nothing the second time.

1. Branches: `dev` exists (created from `main` if missing) and is the default branch.
2. Merges: squash and merge commits on, both titled from the PR title with a blank body; rebase off; head branches deleted on merge (the rulesets keep `dev` and `main`); `is_template` for the template's own repo only.
3. Workflow permissions: read-only token; workflows may create and approve PRs (release-please needs this).
4. Rulesets "protect-dev" and "protect-main", active: no deletion or force push; changes only through a pull request whose `CI result` (from GitHub Actions) passed, merged by squash into `dev` and by merge commit into `main`; deploy keys bypass. The rulesets of earlier template versions ("Protected branches", "Require CI") are deleted once the new ones are in place.
5. Dev sync key: a write deploy key `sync-dev` and its private half in the `SYNC_DEV_KEY` secret, for the Release workflow's `sync-dev` job. `--apply` makes a new pair with `ssh-keygen`; the private key goes straight into the secret.
6. `PUBLISH_MARKETPLACE`, `PUBLISH_OPENVSX`, `PUBLISH_PRERELEASE`: created as `false` when missing, never overwritten.
7. Only with `.github/workflows/pages.yml`: Pages built by a workflow, and a `github-pages` environment that deploys from `main` only.

It then lists what stays manual: the store publishers and trusted publishing, the `PUBLISH_*` switches and `bun run hooks:install` in each clone.
