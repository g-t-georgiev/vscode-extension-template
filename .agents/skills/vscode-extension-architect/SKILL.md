---
name: vscode-extension-architect
description: Rules and patterns for building, bundling, testing, packaging and publishing VS Code extensions cleanly. Use before changing an extension's manifest, activation, webviews, custom editors, build or tests.
---

# VS Code extension rules

## 1. Manifest and activation

- Keep `contributes` in `extension/package.json` in step with every command, view, custom editor, configuration key and menu the code registers.
- Never use `"activationEvents": ["*"]`: it activates on every startup.
- Since VS Code 1.74, activation events are generated from contributions (`commands`, `views`, `customEditors`, `languages` and others). Declare only events no contribution implies (`onStartupFinished`, `workspaceContains:…`). This needs `engines.vscode` of `^1.74.0` or newer.
- Keep `engines.vscode` and `@types/vscode` in step: `@types/vscode` must not be newer than the minimum engine, or code compiles against APIs the declared engine lacks. vsce rejects that combination.
- Never change `publisher` or `name`: a new identity installs as a separate extension. The identity guard in `scripts/versions.ts` compares the manifest with `template/project.json`.
- The manifest stays at version `0.0.0`; packaging stamps the product version from the root `package.json`.
- Proposed APIs (`enabledApiProposals`) only work in Insiders or with flags, and extensions using them cannot be published. Use them only when asked.

## 2. Lifecycle and disposables

- Push every command, event listener (`onDidChange*`), file watcher and status bar item into `context.subscriptions`.
- Dispose per-editor subscriptions in `webviewPanel.onDidDispose`.
- Keep `activate` fast; defer heavy work until a command or view needs it.
- `vscode.window.activeTextEditor` is `undefined` while a custom editor or webview has focus. Commands that act on "the active file" read `vscode.window.tabGroups.activeTabGroup.activeTab?.input` (`TabInputText` / `TabInputCustom`).
- Return a command's result (`registerCommand(id, () => result)`), so host tests can check what it did.

## 3. Webviews and security

- Webview scripts are off by default. Set `enableScripts: true` only when needed, and restrict `localResourceRoots` to the asset folders.
- Every webview document carries a Content Security Policy `<meta http-equiv="Content-Security-Policy">` (webviews have no response headers): start from `default-src 'none'`, allow scripts only through a fresh per-render `nonce`, and use `webview.cspSource` for local styles, images and fonts.
- Convert local paths with `webview.asWebviewUri(vscode.Uri.joinPath(…))`; never hardcode `file://` or `vscode-resource:` URLs.
- Never put untrusted document content into the webview DOM with `innerHTML`; render it as text, or isolate it.
- Type the messages both ways (`type ExtensionMessage = …`, `type WebviewMessage = …`) in `src/shared`, so the host and the webview share one protocol.
- `retainContextWhenHidden` keeps hidden webviews alive at a large memory cost; prefer restoring state with `getState`/`setState`.
- Follow the editor's theme: style with the `--vscode-*` CSS variables and the body classes (`vscode-light`, `vscode-dark`, `vscode-high-contrast`, `vscode-high-contrast-light`), not `prefers-color-scheme`, and check light, dark and high contrast.

## 4. Custom text editors

- For a `CustomTextEditorProvider`, the `TextDocument` is the source of truth: apply webview edits with `WorkspaceEdit`, so undo/redo, dirty state and save keep working.
- Send minimal edits (ranges and replacement text), never the whole document. Apply them in order, tagged with the document version they were made against, and recognise your own echo in `onDidChangeTextDocument` by comparing content, not with a shared boolean flag that overlapping edits clear early.

## 5. Bundling

- `bun run build:extension` (`scripts/build-extension.ts`) bundles the host entry into one CommonJS file with `vp pack`, `vscode` external, and assembles `dist-extension/unpacked/`. Nothing from `node_modules` ships: add a runtime dependency only if it bundles.
- `src/shared` code is bundled into both sides; keep it free of DOM, Node and `vscode` imports.

## 6. Packaging and publishing

- Packaging uses `@vscode/vsce`'s `createVSIX` (in `build-extension.ts`): it validates the manifest and applies `.vscodeignore`. Never hand-assemble a `.vsix`.
- `extension/README.md` is the store page; its images are absolute raw GitHub URLs to `extension/store/`, so they stay out of the `.vsix`.
- Install a local build with `code --install-extension dist-extension/<file>.vsix`, or run it with F5 ("Run Extension", which uses `dist-extension/unpacked`).
- Publishing happens only in `.github/workflows/release.yml`, through trusted publishing: `vsce publish --oidc` (Marketplace) and `ovsx publish --trusted-publishing` (Open VSX), switched on by the `PUBLISH_*` repository variables. No stored tokens, except a one-time `OVSX_PAT` for the first Open VSX publish.

## 7. Testing

- Never write Vitest tests for files that import `vscode`: the module exists only in the extension host. Move logic into pure modules (`src/shared`, or host modules without the `vscode` import) and unit test those.
- Host tests are `extension/test/host/*.host.ts` (Mocha `suite`/`test`), run by `bun run test:host` against the built extension in a downloaded VS Code (`VSCODE_TEST_VERSION`: `stable`, `insiders` or a version). Activate the extension explicitly before asserting on its commands.
- CI runs the host tests under `xvfb-run` on Linux; Insiders runs separately and never blocks a merge.
