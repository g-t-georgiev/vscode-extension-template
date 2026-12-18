> **Note (phase 1):** the open decisions D1–D14 below currently use the recommendations (the first option of each), pending the user's answers. Each is kept easy to change.

# VS Code extension template: plan

Status: planning only. Nothing has been created, pushed or changed in either repo.
Sources: `g-t-georgiev/markdown-studio` (MS; local checkout, `dev` at `f38a2e2`) and `g-t-georgiev/vectorforge-svg-studio` (SVG; `dev` read through `gh api`), plus both repos' live settings, read on 2026-12-13.

## 0. The design in one paragraph

A template repository, `g-t-georgiev/vscode-extension-template`, holds a small working sample extension and the whole core. **Core files hold no project names.** The extension's identity lives in one data file, `extension/package.json` (publisher, name, displayName), and every script and workflow reads it from there. So a core file is byte-identical in every repo, and later template changes reach those repos as plain diffs. Optional modules (webview, web app + Pages, Tauri) are whole folders and whole files listed in `template/modules.json`. A one-time `bun run init` fills in the identity and deletes the modules you didn't choose. Core files never change with the modules: they check whether a module's files exist (`hashFiles(...)`, `bun run --if-present`). The GitHub-side settings come from `scripts/setup-repo.ts` (`gh api`, idempotent, dry run by default). Later improvements flow with `bun run template:sync`, which applies the template's diff between two tags to the files the template owns.

## 1. Inventory

Legend: **CI** = core-identical · **CD** = core-but-differs (→ recommended pick) · **M:webview / M:web+pages / M:tauri** = module · **PS** = project-specific.

### Workflows and CI scripts

| Piece | MS | SVG | Class | Takes |
|---|---|---|---|---|
| `ci.yml` `changes` job | yes | yes | CD (small) | shared script, MS's folder rule |
| `ci.yml` docs job | `vp fmt --check` | fmt + mirror test | CD | SVG's |
| `ci.yml` heavy jobs | `verify` + `vscode` | `checks` + `extension` | CD | `verify` + `extension` |
| `ci-ok` "CI result" | yes | identical | CI | as is |
| Concurrency group | PR number or ref | `github.ref` | CD | SVG's |
| Insiders host tests | may-fail job in `ci.yml` | `insiders.yml` | CD | SVG's + MS's cache (D7) |
| Setup steps | Bun pinned per workflow | `bun-version-file` + Node 22 | CD | SVG's + Dependabot (D9) |
| release-please job | v5, `target-branch: main` | same | CI | as is |
| Release PR CI | dispatch `ci.yml` | approval comment | **CD, settled** | SVG's (D1) |
| Package and publish jobs | split, OIDC jobs run no code | pre-release builds + publishes | CD | MS's split |
| Pre-release version | `prereleaseVersion` (tested) | shell `cut` | CD | MS's |
| First Open VSX publish | `OVSX_PAT` via env | `-p "$TOKEN"` | CD | MS's |
| `sync-dev` | own workflow | job in `release.yml` | CD | SVG's place, MS's steps (D14) |
| `wait-for-ci.sh` | newer | older | CD (tiny) | MS's |
| Pages workflow + site script | `branch/`, static landing page | `b/`, generated landing page | M:web+pages, CD | mix (see note) |
| `desktop.yml` | yes | — | M:tauri | MS's + cache fix |

- **`changes` job:** docs-only means `*.md`, `docs/`, `LICENSE`, `.claude/` and `.agents/`. `extension/**` always counts as code, because its README and CHANGELOG ship in the .vsix. Take MS's folder rule (`extension/*`), not SVG's list of two files.
- **Docs job:** SVG's formatting plus the skill-mirror test, because skills are docs-only changes that can drift.
- **Heavy jobs:**
  - MS: `verify` runs check, test, build:web, build:extension and upload, and `vscode` runs the host tests.
  - SVG: `checks`, then `extension` (build, host tests, upload).
  - Template: `verify` runs check, unit tests and `build:web --if-present`. `extension` packages, runs the host tests and uploads the .vsix, which is built once, in the job that tests it (SVG's split).
- **CI result:** its name is tied to the ruleset and to `wait-for-ci.sh`.
- **Concurrency:** MS uses `ci-${PR number || ref}`, SVG `ci-${ref}`. With `github.ref`, a run started by hand on a PR's branch never cancels the PR's own run.
- **Insiders:**
  - MS: a may-fail job in `ci.yml` with a daily cache.
  - SVG: `insiders.yml`, run weekly, on pushes to `dev` and on demand, never on PRs.
  - Take SVG's file plus MS's daily cache and step-summary report. PR CI stays shorter, and `ci.yml` has no job that's left out of `ci-ok`.
- **Setup steps:**
  - MS: `bun-version: 1.4.4` in each workflow, no setup-node, `checkout@v6`.
  - SVG: `bun-version-file: package.json`, `setup-node@v7` (Vite+ needs Node ≥ 22.18), `checkout@v7`.
  - Take SVG's: one Bun pin (`packageManager`), explicit Node 22, the newest action majors. Add a `dependabot.yml` for `github-actions`.
- **Release PR CI:**
  - MS: `release-pr-ci` dispatches `ci.yml` on the PR branch.
  - SVG: `release-pr-approval` comments on the PR and asks a human to approve the held `pull_request` run.
  - SVG saw what happens in release 1.5.0 (PR #48): a dispatched run passed **CI result** on head `f09b987`, yet "Require CI" kept the PR BLOCKED. The PR's own `pull_request` run was held as `action_required` and passed only after "Approve workflows to run". GitHub's "Triggering a workflow" doc agrees.
  - So MS's dispatch won't unblock its next release PR; fix it in the migration, or sooner. The no-click alternative is a GitHub App token for release-please.
- **Package and publish:**
  - MS: `prepare` → `package` (the only job that runs project code) → `github-release` / `marketplace` / `openvsx`. The OIDC jobs run no project code: they download the artifact and run pinned CLIs.
  - SVG: releases package and publish separately, but its `prerelease` job builds **and** publishes with `id-token: write`.
  - Take MS's split: only jobs that run no project code get an OIDC token. Releases and pre-releases share one `package` job.
- **Pre-release version:**
  - MS: `scripts/versions.ts` `prereleaseVersion`, from the last tag, unit tested.
  - SVG: a shell `cut` on `extension/package.json`.
  - Take MS's tested function.
- **First Open VSX publish:** MS passes `OVSX_PAT` through the environment, never on the command line, so the token stays out of the process's arguments.
- **`sync-dev`:**
  - MS: its own workflow, `--ff-only` when possible, dispatches Pages after its push.
  - SVG: a job in `release.yml`, with a plain merge.
  - Take a job in `release.yml` that `needs: release-please`: SVG's placement keeps the order explicit and shares the token and queue.
  - Keep MS's steps: never a forced push, a clear error on a conflict, and a Pages dispatch only if `hashFiles('.github/workflows/pages.yml') != ''`.
- **`wait-for-ci.sh`:** MS's copy has newer fixes: it resets its variables on each poll, and keeps `gh` output only on success.
- **Pages:**
  - MS: `branch/<slug>/`, a landing page in `pages/index.html` reading `branches.json`, waiting runs replaced, a running build kept.
  - SVG: `b/<slug>/`, a landing page generated by the script, `cancel-in-progress: true`, unit tests in `pagesSite.integration.test.ts`.
  - Take MS's workflow, because it never cancels a build that is still caching.
  - Take SVG's generated landing page, which is one tested file, keeping MS's `branches.json` as data.
  - The path prefix becomes a setting, `pages.prefix` (D3).
- **`desktop.yml`:**
  - MS: a Linux debug compile on PRs, installers on `dev` and `main`.
  - Add the cache lesson: PRs use `actions/cache/restore` only, and `dev` and `main` save.

### Release config and scripts

| Piece | MS | SVG | Class | Takes |
|---|---|---|---|---|
| `release-please-config.json` | version in root only | `extra-files` bump | CD | MS's model |
| `.release-please-manifest.json` | yes | yes | CI | seeded `0.0.0` |
| CHANGELOG seed and formatting | intro fixed by hand | fmt-ignored | CD | both fixes |
| `scripts/versions.ts` + test | identity guard etc. | `appVersion` stamp | CD | MS's, generalised |
| `scripts/release.ts` | `check`, `prerelease` | — | CI-to-be | MS's |
| Packaging script | `vsix.ts`, CLI flags | `build.ts`, `createVSIX` | CD | merged (see note) |
| GitHub build + self-updater | yes | no | PS → module | `M:github-updates`, off |

- **release-please config:**
  - MS: title `chore(release): v${version}`, changelog at `vscode/CHANGELOG.md`, the product version only in the root `package.json`.
  - SVG: title `chore: release ${version}`, and `extra-files` bumps `extension/package.json`.
  - Take MS's model: one version, in the root `package.json`. The manifest stays `0.0.0` and is stamped at packaging, so release-please needs no `extra-files`.
  - The title is `chore(release): v${version}`, matching the tag. `init` fills in `bootstrap-sha`.
- **CHANGELOG:**
  - Seed it in the shape that works: MS's intro, which had to be fixed by hand after release-please misplaced it.
  - Fmt-ignore the CHANGELOG and the manifest, as SVG does, so release-please's raw output never fails `vp fmt --check` on the release PR.
- **`versions.ts`:**
  - MS has `EXTENSION_ID`, `releaseTagProblem`, `prereleaseVersion`, `extensionManifest` (GitHub vs marketplace) and `vsixName`.
  - SVG keeps its versions in step with `release.integration.test.ts`, and `appVersion.ts` stamps `+sha`.
  - Generalise MS's file to read the identity from the committed `template/project.json`, so the guard still catches an edit to the manifest.
  - Keep SVG's `appVersion`/`stampVersion` (`1.2.0+abc1234` outside releases) as a core helper.
- **Packaging:**
  - MS: `scripts/vsix.ts` with CLI flags (`--version`, `--tests`, `--marketplace`, `--pre-release`), `vp pack` for the host, and the vsce CLI.
  - SVG: `scripts/build.ts --mode`, `vp pack` + `createBuilder` for the webview, programmatic `createVSIX` (`scripts/vsce.d.ts`), and the env flags `VF_RELEASE`/`VF_PRE_RELEASE`.
  - Take one `scripts/build-extension.ts`, with MS's CLI flags (no env vars prefixed with a project name) and SVG's programmatic `createVSIX` (no shelling out).
  - The webview half runs only when `extension/webview.config.ts` exists (M:webview).
  - Output goes to `dist-extension/`, which is gitignored and outside the source folder.
- **GitHub build:** the core builds one marketplace .vsix and also attaches it to the GitHub Release. MS keeps its two builds through the module.

### Tooling and config

| Piece | MS | SVG | Class | Takes |
|---|---|---|---|---|
| Bun pin | `devEngines` + per workflow | `packageManager` | CD | `packageManager` |
| Vite+ | exact pin + `vite` alias | `^1.8`, plain `vite` | CD | MS's alias |
| Lint rules | `prefer-vite-plus-imports` | no import rule | CD | MS's |
| `fmt` | defaults | `singleQuote`, width 100 | CD | defaults (D8) |
| `staged` glob | + html, yml | without | CD | MS's |
| `.vite-hooks/` | 2-line pre-push | 4 commands | CD | MS's |
| `.gitattributes` | LF + images | LF + png, vsix | CD | union |
| `.gitignore` | leftovers | tidy | CD | SVG's + MS's extras |
| tsconfig | no `strict` (!) | strict, decorators | CD | per-environment configs |
| `.vscode/` launch + tasks | yes | yes | CD (minor) | one launch config |
| `.env.example`, `server.ts` | — | yes | PS | not in template |

- **Vite+:** MS pins `vite-plus` exactly and aliases `vite` to `@voidzero-dev/vite-plus-core` (an override). That is Vite+'s documented setup and keeps a single Vite.
- **Lint:** both use typeAware + typeCheck. The core settings live in `template/vite.ts` (`withCore(projectConfig)`), so `vite.config.ts` stays project-owned.
- **`fmt`:** Oxfmt's defaults leave no config to keep in sync.
- **`staged`:** MS's glob is `*.{ts,tsx,js,mjs,json,css,md,html,yml,yaml}`.
- **Hooks:** MS's pre-push runs `check`, then `vp test run`. `bun run check` must also type-check every tsconfig.
- **`.gitattributes`:** LF, and binary for png/jpg/ico/icns/vsix.
- **`.gitignore`:** SVG's file is commented and ignores `.vite-hooks/_/` and `.claude/settings.local.json`. Add MS's `.vscode/*` exceptions and `*.vsix`.
- **tsconfig:**
  - MS: the root config has no `"strict"`. It has `erasableSyntaxOnly`, `verbatimModuleSyntax` and the noUnused checks, plus separate `vscode/` and `scripts/` configs.
  - SVG: strict, but no `erasableSyntaxOnly`. It has `experimentalDecorators`, `allowJs` and an `@/*` alias, and runs three configs through separate `tsc` runs.
  - Template: a `tsconfig.base.json` (strict, `erasableSyntaxOnly`, `verbatimModuleSyntax`, noUnused, bundler resolution, es2023), with one config per environment:
    - `src/shared` (no DOM, no node)
    - `extension/src` (node + vscode)
    - `extension/webview` (DOM)
    - `extension/test` (+ mocha)
    - `scripts` (node)
  - A solution `tsconfig.json` references them all, and `check` runs `vp check && tsc -b`.
  - MS's root tsconfig is missing `"strict": true`; fix that during the migration.
- **`.vscode/`:** one "Run Extension" launch against `dist-extension/unpacked`, with a build task.
- **`.env.example`, `server.ts`, Express:** SVG's web server, project-specific.

### Extension layout and tests

| Piece | MS | SVG | Class | Takes |
|---|---|---|---|---|
| Extension folder | `vscode/` | `extension/` | CD | `extension/` (D5) |
| Manifest version | `0.0.0`, stamped | real, bumped | CD | `0.0.0`, stamped |
| Identity guard test | yes | none | CD | core (extension id) |
| Store listing | `vscode/store/` | `extension/media/` | CD | `extension/store/` |
| Unit tests | colocated | `tests/integration/` | CD | colocated (D6) |
| Host tests | `test/host/*.host.ts` | `src/test/*.test.ts` | CD | MS's |
| Smoke tests | fixed ports | e2e harness | CD | one core harness |

- **Extension folder:**
  - MS: `vscode/` holds the manifest template, README, CHANGELOG, `src/` (host), `store/` and `test/`. The webview app is in `src/vscode/`.
  - SVG: `extension/` holds `src/extension.ts`, `src/webview/`, `src/shared/protocol.ts`, `src/test/`, `media/` and `icon.png`.
  - `extension/` doesn't collide with the `vscode` module's name or with `.vscode/`.
- **Manifest version:** the template uses version `0.0.0`, stamped at packaging: a single source of truth.
- **Identity guard:** MS's `versions.test.ts` checks the publisher and name, plus the Tauri id. The core checks the extension id; the Tauri id moves into M:tauri.
- **Store listing:**
  - Both use a README with absolute raw URLs from `dev`, a 256 px icon, and screenshots captured over CDP (MS: `capture.ts`; SVG: `listing-screenshots.ts`).
  - Template: `extension/store/` holds icon.png and the screenshots. `extension/README.md` uses `{{RAW_BASE}}` links, filled by `init`.
  - The capture harness lives in the core test utils; the capture script itself is project-specific, since it decides what to show.
- **Unit tests:** Vitest's `include` stays project-owned, so SVG can keep its folder.
- **Host tests:**
  - MS: `vscode/test/host/*.host.ts` → `out-test/*.host.cjs`, with `VSCODE_TEST_VERSION` and `--disable-workspace-trust`.
  - SVG: `extension/src/test/*.test.ts`. They clash with Vitest's pattern, so they're excluded from it, and Insiders runs through a separate script.
  - Take MS's `*.host.ts` suffix and `VSCODE_TEST_VERSION`, in `extension/test/host/`.
- **Smoke tests:**
  - MS: `vscode/test/smoke/{cdp,smoke}.ts` with fixed ports 9341–9343, which clash when two runs happen at once (fixed on PR #89).
  - SVG: `tests/e2e/{cdp,vscodeHarness,vscode-smoke}.ts`.
  - Take one core harness, `extension/test/smoke/harness.ts` (free ports, an isolated profile, launch, themes, screenshots), with a sample smoke test. The scenarios are project-specific.

### Agents

| Piece | MS | SVG | Class | Takes |
|---|---|---|---|---|
| Agent rules | `CLAUDE.md` | `AGENTS.md` | CD | `AGENTS.md` + core block |
| Skills | conventional-* (mirror drifted) | architect (mirror tested) | CD | `.agents/skills` + test (D4) |

- **Agent rules:**
  - MS: `CLAUDE.md`, 73 lines, mostly project architecture.
  - SVG: `AGENTS.md`, with commands, notes and the branch/release policy written inline.
  - Template: `AGENTS.md` is the canonical file. Its core section (branching, merge policy, commits, release, hooks, CI) sits between `<!-- template:core -->` markers; the rest belongs to the project. `CLAUDE.md` is `@AGENTS.md` plus any Claude-only notes.
- **Skills:**
  - MS: `conventional-branch`, `-commits` and `-comments` in `.claude/skills`. Its `.agent/skills` mirror (singular) has **drifted** to older generic text.
  - SVG: `vscode-extension-architect` in `.claude/skills` and `.agents/skills`, kept in step by a test in the docs job. It never adopted the conventional-* skills; those rules live only in briefs and memory.
  - Template: canonical `.agents/skills/` (plural, the cross-tool convention SVG uses), mirrored to `.claude/skills/`, with a Vitest test that fails on any difference.
  - Core skills are the three conventional-* skills, which are repo-neutral (the scopes come from AGENTS.md), plus a generalised `vscode-extension-architect` (manifest, activation, CSP/nonce, typed messages, minimal edits). `bun run skills:sync` copies them.

### Live GitHub settings (both repos identical)

- Default branch `dev`. Squash on (title = PR title, message = blank), merge commits on (MS: title = PR title, message = blank), rebase off, auto-delete off.
- Rulesets, both active, no bypass: "Protected branches" (`dev` and `main`: no deletion, no force push) and "Require CI" (`main`: `CI result`).
- Workflow permissions read-only; Actions may create and approve PRs.
- `github-pages` environment with a custom branch policy; Pages source "workflow".
- Variables: SVG has all three `PUBLISH_*` set to `true`; MS has none set.
- Small difference: SVG's merge-commit title/message defaults weren't returned (not set). `setup-repo.ts` sets them explicitly.

## 2. Template design

### Layout

```
vscode-extension-template/
  extension/                    the VS Code package: everything that ships
    package.json                manifest; version 0.0.0 (stamped); identity filled by init
    README.md  CHANGELOG.md     store page (absolute raw URLs) · written by release-please
    store/icon.png  store/*.png 256 px icon + screenshots (kept out of the .vsix)
    src/extension.ts            extension host side (Node, CommonJS bundle)
    src/…                       host-only code
    webview/                    [M:webview] webview entry, index.html, CSP + nonce helper
    webview.config.ts           [M:webview] Vite config for the webview build
    test/host/*.host.ts         @vscode/test-cli Mocha suites
    test/fixtures/              workspace for host tests
    test/smoke/harness.ts       CDP harness (free ports, themes, screenshots) + sample.smoke.ts
    .vscode-test.mjs
  src/shared/                   pure code used by host, webview and web app (no DOM, no node)
  src/web/                      [M:web] web app / PWA entry (index.html at the root when on)
  pages/                        [M:pages] landing page assets
  src-tauri/  src/tauri/        [M:tauri]
  scripts/
    build-extension.ts          bundle host (+ webview), stamp manifest, createVSIX
    versions.ts  versions.test.ts  release.ts
    setup-repo.ts               GitHub settings (dry run unless --apply)
    pages/build-site.ts         [M:pages]
  template/
    project.json                identity + chosen modules + pages.prefix + template version
    modules.json                module → files/dirs/scripts/deps it owns
    owned.json                  files the template owns (synced) vs seeds (copied once)
    vite.ts                     withCore(): lint/fmt/staged/test defaults
    init.ts  sync.ts            bun run init / bun run template:sync
  .github/workflows/  ci.yml release.yml (incl. sync-dev job) insiders.yml [pages.yml] [desktop.yml]
  .github/scripts/wait-for-ci.sh
  .github/dependabot.yml
  .agents/skills/  .claude/skills/   (mirror, test-enforced)
  .vite-hooks/  .vscode/  AGENTS.md  CLAUDE.md  README.md  LICENSE
  .gitattributes  .gitignore  package.json  tsconfig*.json  vite.config.ts
  release-please-config.json  .release-please-manifest.json
```

The sample extension is a tiny custom text editor over `*.sample`. Without the webview module, it's a command plus a status bar item. It's real enough that the host tests, smoke test and packaging all exercise something.

### Identity and placeholders

`template/project.json` (committed, written by `init`):
```json
{ "templateVersion": "v1.0.0", "publisher": "g-t-georgiev", "name": "my-extension",
  "displayName": "My Extension", "openVsxNamespace": "g-t-georgiev",
  "repository": "g-t-georgiev/my-extension", "modules": ["webview"],
  "pages": { "prefix": "branch" } }
```
- `init` writes the identity into `extension/package.json` (publisher, name, displayName, repository, homepage, bugs), root `package.json` `name`, `release-please-config.json` `package-name`, README titles, and the raw-URL base in `extension/README.md`. Those are seed files: project-owned after `init`.
- Core files never spell the name. Workflows get the .vsix name from `bun scripts/release.ts vsix-name <version>` (or a glob `dist-extension/*.vsix`, as SVG already does); the GitHub Release title comes from `displayName`. The identity guard compares `extension/package.json` with `project.json`.
- `bun run init --name … --display-name … [--publisher g-t-georgiev] [--modules webview,web,pages,tauri]` is **idempotent**. It refuses to run once `project.json` has a name, unless given `--force`. It's safe to re-run after a crash, since every step checks its result first. It also sets `bootstrap-sha` to the current HEAD, deletes itself from `package.json` scripts once done, and prints the next step (`bun scripts/setup-repo.ts`).

### Modules

Keep it simple: **whole files and folders, plus a manifest**. No conditional templating inside files.
- `template/modules.json` lists, for each module, the paths it owns, the `package.json` scripts and dependencies it adds, and the `.gitignore` lines it needs. `init` deletes the unchosen modules' paths, scripts and dependencies, then runs `bun install` to rewrite the lockfile.
- Core files adapt at run time, not at init:
  - `ci.yml` runs `bun run --if-present build:web`;
  - `build-extension.ts` builds the webview only if `extension/webview.config.ts` exists;
  - the `sync-dev` job dispatches Pages only if `hashFiles('.github/workflows/pages.yml') != ''`.
- Modules: `webview` · `web` (web app + PWA service worker) · `pages` (needs `web`) · `tauri` (needs `web`) · `github-updates` (self-update from GitHub Releases + a separate GitHub build; MS only).
- Adding a module later: `bun run template:sync --add pages` copies its files from the recorded template version.
- The template repo's own CI runs `init` for several module combinations in a matrix (none · webview · webview+web+pages), then check, test and build. This proves every pruned result works.

### Repo settings: `scripts/setup-repo.ts`

`bun scripts/setup-repo.ts [--repo owner/name] [--apply]`. It prints a plan by default (diffs against the live settings), and applies only with `--apply`. Each step reads first and updates by name, so running it twice changes nothing. `--check` makes it a drift report for existing repos (read-only).
1. Repo: `allow_squash_merge`, squash title `PR_TITLE` / message `BLANK`; `allow_merge_commit`, merge title `PR_TITLE` / message `BLANK`; `allow_rebase_merge: false`; `delete_branch_on_merge: false`; and for the template repo only, `is_template: true`.
2. Branches: create `dev` from `main` if it's missing, then set the default branch to `dev`.
3. Actions: `default_workflow_permissions: read`, `can_approve_pull_request_reviews: true`.
4. Rulesets "Protected branches" and "Require CI" (`CI result`), created through the API with `enforcement: "active"`. That avoids the UI's Disabled default.
5. Variables `PUBLISH_MARKETPLACE`, `PUBLISH_OPENVSX`, `PUBLISH_PRERELEASE`, created as `false` only if missing (never overwritten).
6. [pages] Pages `build_type: workflow`; a `github-pages` environment whose deployment branch policy is `main` only.

The script prints what stays manual, in order:
1. The Marketplace publisher exists (`g-t-georgiev`), and a trusted publisher is registered for this repo's `release.yml`.
2. Open VSX: namespace `g-t-georgiev` (already owned). For the first publish, add the `OVSX_PAT` secret, release once, then register trusted publishing for `release.yml` and delete the secret.
3. Set the `PUBLISH_*` variables to `true`.
4. Each clone: `bun run hooks:install`.
5. The first time: check that the merge button says **Squash and merge**.

## 3. Keeping repos in sync

**Recommendation: copied files plus a sync script** (`bun run template:sync`). Not reusable workflows.
- Every repo records `templateVersion` in `template/project.json`. `template:sync [--to vX.Y.Z]` fetches the template repo, computes `git diff <from> <to> -- <owned paths>`, and applies it with `git apply -3` on a `chore/template-sync-vX.Y.Z` branch. Conflicts show up as normal conflict markers. Then it bumps `templateVersion`. The marked core block in `AGENTS.md` is replaced whole. Seed files are never touched.
- `template:sync --check` (in CI on a weekly schedule, or by hand) reports owned files that differ from their recorded version, so drift is visible.
- Why not `workflow_call` reusable workflows:
  1. The stores trust the caller's `release.yml`, and the MS notes say every publishing job must live in that file, so the release pipeline can't be shared that way anyway.
  2. Core isn't only workflows: scripts, hooks, skills, tsconfigs and AGENTS.md need syncing too, so a second mechanism would still be needed.
  3. Reusable workflows hide the CI an agent or reviewer reads in the repo, and need a version-pinning scheme.
- The sync works because of the "no names in core files" rule. If identity leaked into core files, every patch would conflict.

## 4. Migration (separate from the template build)

### markdown-studio

**Done (2026-12-18), on template v1.1.2.** markdown-studio PRs #99–#115: every step below, then the template's sync and settings tooling (#111), `AGENTS.md` (#112) and the smoke test on the template's harness (#115). `template:sync --check` and `setup:repo --check` report no drift. Changes from the plan:
- The desktop app (`tauri` module) was dropped (#114): modules `webview, web, pages, github-updates`.
- `setup:repo --check` reports nothing missing: the `PUBLISH_*` variables exist (as `false`), and the rulesets are the template's v1.1.2 ones (protect-dev, protect-main, the `sync-dev` deploy key).
- The template took fixes the migration found: the release-please config as a seed (v1.1.1), `desktop.yml` triggers for any layout (v1.1.2), and one merge method per branch with a deploy key for `sync-dev` (v1.1.2).

1. `vscode/` → `extension/`.
   - Move the webview app from `src/vscode/` to `extension/webview/` or keep it under `src/`. Its app code is the product, so keep it in `src/` and put only the entry in `extension/webview/`.
   - Update the scripts, workflows, CLAUDE.md and `versions.test.ts`.
   - Keep copies of the `vscode/store/*.png` images at the old path until the next release is published: the live store pages link `raw.githubusercontent.com/…/dev/vscode/store/…`.
2. Packaging: `scripts/vsix.ts` → `scripts/build-extension.ts` (programmatic `createVSIX`, output to `dist-extension/`). The GitHub-build and self-update parts move into the `github-updates` module files.
3. Bun pin to `packageManager`; workflows to `bun-version-file` and `setup-node`; action majors bumped.
4. Insiders job out of `ci.yml` into `insiders.yml` (if D7 holds).
5. Add the root `"strict": true` and the per-environment tsconfigs. Expect some type errors to fix first, so do this as its own PR.
6. CHANGELOG and release-please manifest into the fmt ignore list.
7. Agents: `.agent/` → `.agents/` (refresh from `.claude/`, add the mirror test); `CLAUDE.md` → `AGENTS.md` (core block + architecture), with `CLAUDE.md` = `@AGENTS.md`.
8. `template/project.json` with `pages.prefix: "branch"`, modules `webview, web, pages, tauri, github-updates`.
9. Release: replace `release-pr-ci` (dispatch) with the `release-pr-approval` comment and move `sync-dev.yml` into `release.yml` as a job. **Urgent, before the next release PR:** the dispatch cannot satisfy "Require CI".
10. Run `setup-repo.ts --check`. It is expected to report only the `PUBLISH_*` variables as missing.

### SVG Studio
1. `release.yml` → the template's split pipeline: one `package` job, OIDC jobs without project code, prerelease through `scripts/release.ts`, `OVSX_PAT` via env.
2. `sync-dev` stays in `release.yml`; add MS's never-forced push and the conflict error. Split the pre-release job (OIDC without project code).
3. Release PR title becomes `chore(release): v${version}`. Note release-please matches its own open PR by title, so merge or close the open release PR first.
4. Drop `extra-files`, and stamp `extension/package.json` from root (version `0.0.0`).
5. `scripts/build.ts` → template `build-extension.ts`. The React/Tailwind webview build moves to `extension/webview.config.ts`. The `VF_*` env flags become CLI flags, and `appVersion` comes from core.
6. Host tests `extension/src/test/*.test.ts` → `extension/test/host/*.host.ts`; the smoke test moves onto the core harness.
7. tsconfig: add `erasableSyntaxOnly` and `verbatimModuleSyntax`. This may require removing `experimentalDecorators` usage, so check first; if decorators are needed, keep that in SVG's own tsconfig.
8. Vite: alias `vite` to `vite-plus-core`; add the `prefer-vite-plus-imports` rule. fmt to defaults (D8), which is a one-time reformat PR.
9. Add the conventional-* skills; AGENTS.md gets the core block.
10. `template/project.json` with `pages.prefix: "b"` (installed PWAs keep their scope).

Each repo migrates as a series of small `chore(…)`/`ci:` PRs into `dev`, none of which triggers a release, and ends with `template:sync --check` clean.

## 5. Open decisions (recommendation first)

- **D1. Release PR CI.** Dispatch is proven not to satisfy the ruleset (SVG, PR #48). Recommend: SVG's approval comment, which costs one click per release PR update. Alternative: a GitHub App (owned by the user, installed on the extension repos) whose token release-please uses, so its runs aren't held. That means no clicks, but one stored app key per repo, against the "no stored tokens" goal.
- **D14. sync-dev placement.** Recommend a job in `release.yml` after `release-please` (SVG's argument: explicit ordering, the same token and queue), carrying MS's steps.
- **D2. Template repo name**: `vscode-extension-template` (plain, findable). Alternative: `extension-starter`.
- **D3. Pages path**: a setting (`pages.prefix`), default `branch` (readable); SVG keeps `b`. Changing a live prefix breaks installed PWAs, so don't unify the existing repos.
- **D4. Skills**: canonical `.agents/skills/`, copied to `.claude/skills/`, with a test enforcing identical copies. Not symlinks, because of Windows.
- **D5. Extension folder**: `extension/`.
- **D6. Test layout**: unit tests colocated `*.test.ts`; host tests `extension/test/host/*.host.ts`; smoke tests `extension/test/smoke/`. The `include` stays per-repo.
- **D7. Insiders**: a separate `insiders.yml` (weekly, push to `dev`, manual), not a may-fail PR job.
- **D8. Formatting style**: Oxfmt defaults (double quotes). SVG would reformat once.
- **D9. Dependabot** for `github-actions` (weekly, grouped), into `dev`, titled `ci(deps): …`. npm updates are left manual for now.
- **D10. Script locations**: CI-only shell scripts in `.github/scripts/`; TypeScript tooling in `scripts/`; template machinery in `template/`.
- **D11. Sync model**: copied files plus `template:sync`, not reusable workflows.
- **D12. Single .vsix by default**: the GitHub self-update build is an opt-in module (`github-updates`).
- **D13. Version source**: root `package.json` only, with the manifest stamped at packaging (MS's model).

## 6. Phased build plan (template repo; each item is one PR into `dev` unless noted)

| # | PR | Done when |
|---|---|---|
| 0 | Create the repo (user) | it exists, initial commit |
| 1 | `chore: scaffold tooling and sample extension` | check, test, build pass; .vsix runs |
| 2 | `ci: add ci and insiders workflows` | green **CI result**; docs-only path works |
| 3 | `ci: add release-please and release workflow` | `v0.1.0` released end to end |
| 4 | `chore: add setup-repo script` | `--check` clean; `--apply` idempotent |
| 5 | `docs: add agents rules and skills` | mirror test catches drift |
| 6 | `feat: add init script and module manifest` + webview | matrix passes; `init` re-run is a no-op |
| 7 | `feat: add smoke test harness` | runs locally, parallel-safe |
| 8 | `feat: add web and pages modules` | matrix passes; previews deploy |
| 9 | `feat: add template sync` | clean sync; conflicts are 3-way |
| 10 | `feat: add tauri module` | PRs restore caches only |
| 11 | Release template `v1.0.0` | marked as template; migrations start |

- **0.** Create `g-t-georgiev/vscode-extension-template` (public, MIT) with `main` and `dev`. The user does this, or approves it. Done when it exists with an initial commit and nothing else.
- **1.** Contents:
  - `package.json` (`packageManager`, the Vite+ alias), the tsconfigs, `template/vite.ts`;
  - the hooks, `.gitattributes`, `.gitignore`;
  - the `extension/` sample (host only), `scripts/build-extension.ts`, and `versions.ts` + tests.

  Done when `bun run check`, `bunx vp test run` and `bun run build:extension` pass, and the .vsix installs in VS Code and its command runs.
- **2.** Contents: `ci.yml` (changes/docs/verify/extension/ci-ok), host tests, `insiders.yml`, `wait-for-ci.sh` and Dependabot. Done when:
  - a code PR shows a green **CI result**;
  - a docs-only PR runs only the docs job;
  - `insiders.yml` runs by hand.
- **3.** Contents: the release-please config, the CHANGELOG seed, `release.ts`, and the split `release.yml` (with the `sync-dev` job and the `release-pr-approval` comment).
  - Run `setup-repo.ts` first; phase 4 can land before this one.
  - Done when a `feat` merged into dev → main opens `chore(release): v0.1.0`, and the approval comment appears with a link to the held run.
  - After approval, merging creates `v0.1.0` with the .vsix attached; the stores stay off, and `dev` is synced.
  - A pre-release run on `dev` packages and skips publishing.
- **4.** Done when:
  - `--check` shows no drift on the template repo;
  - run read-only against MS and SVG, it reports only the known differences;
  - running `--apply` twice changes nothing the second time.
- **5.** Contents: `AGENTS.md` (core block), `CLAUDE.md`, `.agents/skills` with its mirror, and the mirror test. Done when the test fails on a one-character edit to either copy, and the docs-only CI job runs it.
- **6.** The webview module brings a CSP nonce, a typed protocol in `src/shared`, and a sample of minimal-edit document sync. Done when:
  - the CI matrix initialises "none" and "webview" and passes check, test and build;
  - running `init` twice is a no-op.
- **7.** Done when `bun run test:smoke` runs locally (two runs at once don't clash) in three themes, with screenshots. Local only, not in CI.
- **8.** Done when the webview+web+pages matrix case passes, and a test repo generated from the template deploys branch previews under `branch/<slug>/`.
- **9.** Adds `template:sync` with `--check` and `--add <module>`. Done when a repo generated at `v0.x` syncs cleanly to a later tag, and a hand edit produces a 3-way conflict instead of silent loss.
- **10.** Comes last, since it needs Rust in CI. Done when PRs compile in debug and only restore caches, while `dev` and `main` build the installers and save caches.
- **11.** Release the template as `v1.0.0` and mark it as a template repo. Then start the migrations in §4, one repo at a time. MS goes first: it has no `PUBLISH_*` variables set, so it's lower risk.
