# vscode-extension-template

The shared core for VS Code extensions: tooling, build, tests and packaging, around a small working sample extension. A repo made from this template starts with the same setup as its siblings, and later improvements to the core reach it as plain diffs, because core files hold no project names (the identity lives in `template/project.json` and `extension/package.json`).

Status: phase 2 of [docs/template-plan.md](docs/template-plan.md) (tooling, the sample extension and CI; no release pipeline yet).

## Commands

| Command                   | What it does                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `bun install`             | Install the tools (Bun version pinned in `packageManager`).                                     |
| `bun run hooks:install`   | Enable the Git hooks in `.vite-hooks/` (pre-commit: `vp staged`; pre-push: check + unit tests). |
| `bun run check`           | Format, lint and type-aware checks (`vp check`), then every tsconfig (`tsc -b`).                |
| `bunx vp test run`        | Unit tests (colocated `*.test.ts`).                                                             |
| `bun run build:extension` | Bundle the extension and pack `dist-extension/<name>-<version>.vsix`.                           |
| `bun run test:host`       | Host tests (`extension/test/host/*.host.ts`) in a downloaded VS Code (`VSCODE_TEST_VERSION`).   |

`build:extension` takes `--version <x.y.z>`, `--pre-release`, `--out <dir>` and `--tests`. The version comes from the root `package.json`; `extension/package.json` stays at `0.0.0` and is stamped when packaged.

## Layout

- `extension/`: the VS Code package (manifest, README, `src/` host code, `store/icon.png`, `test/host/`).
- `src/shared/`: pure code shared by every part of the product, with colocated unit tests.
- `scripts/`: TypeScript tooling (`build-extension.ts`, `versions.ts`).
- `template/`: template machinery (`project.json` identity, `vite.ts` core Vite+ settings).
- `.github/`: workflows, the CI-only shell scripts they call, and Dependabot.

## CI

- `ci.yml` runs on pull requests and on pushes to `dev` and `main`. `changes` decides whether anything besides documentation changed (`.github/scripts/detect-changes.sh`): if so, `verify` (check, unit tests, `build:web` when present) and `extension` (package the .vsix, host tests, upload the .vsix) run; if not, only `docs` (format check) does. `CI result` always runs and is the one check to require.
- `insiders.yml` runs the host tests against VS Code Insiders weekly, on pushes to `dev` and by hand. It is advisory: a failure leaves a warning, never a red run.
- `.github/scripts/wait-for-ci.sh` waits for `CI result` on a commit; the release workflow uses it before publishing a pre-release.
- Dependabot keeps the actions current with one grouped `ci(deps): …` PR a week into `dev`.
