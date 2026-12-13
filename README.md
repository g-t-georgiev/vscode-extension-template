# vscode-extension-template

The shared core for VS Code extensions: tooling, build, tests and packaging, around a small working sample extension. A repo made from this template starts with the same setup as its siblings, and later improvements to the core reach it as plain diffs, because core files hold no project names (the identity lives in `template/project.json` and `extension/package.json`).

Status: phase 1 of [docs/template-plan.md](docs/template-plan.md) (tooling and the sample extension; no workflows yet).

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
