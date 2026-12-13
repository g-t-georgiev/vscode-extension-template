// The sample editor (webview module): `*.sample` files open in it, and its page is packaged.
import * as assert from "node:assert";
import * as vscode from "vscode";

const EXTENSION_ID = "g-t-georgiev.vscode-extension-template-sample";
const SAMPLE_EDITOR = "vscodeExtensionTemplateSample.sampleEditor";

suite("Sample editor", () => {
  suiteSetup(async () => {
    await vscode.extensions.getExtension(EXTENSION_ID)?.activate();
  });

  teardown(async () => {
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  });

  test("ships the webview page", async () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(extension);
    const page = vscode.Uri.joinPath(extension.extensionUri, "webview", "index.html");
    const html = new TextDecoder().decode(await vscode.workspace.fs.readFile(page));
    assert.match(html, /<script type="module"[^>]*src="\.\/assets\/index\.js"/);
  });

  test("opens .sample files", async () => {
    const [file] = await vscode.workspace.findFiles("hello.sample");
    assert.ok(file, "the fixture hello.sample is missing");
    await vscode.commands.executeCommand("vscode.open", file);
    const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
    assert.ok(input instanceof vscode.TabInputCustom, "not opened in a custom editor");
    assert.strictEqual(input.viewType, SAMPLE_EDITOR);
  });
});
