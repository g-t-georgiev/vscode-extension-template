// Runs inside a downloaded VS Code (`bun run test:host`), against the built extension in
// dist-extension/unpacked: the same files the .vsix holds.
import * as assert from "node:assert";
import * as vscode from "vscode";

const EXTENSION_ID = "g-t-georgiev.vscode-extension-template-sample";
const COMMAND = "vscodeExtensionTemplateSample.sayHello";
const RESET = "vscodeExtensionTemplateSample.resetCount";

suite("Sample extension", () => {
  suiteSetup(async () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(extension, `${EXTENSION_ID} is not loaded`);
    await extension.activate();
  });

  test("is active and carries a stamped version", () => {
    const extension = vscode.extensions.getExtension(EXTENSION_ID);
    assert.strictEqual(extension?.isActive, true);
    assert.match(String(extension.packageJSON.version), /^\d+\.\d+\.\d+$/);
  });

  test("contributes its command", async () => {
    const commands = await vscode.commands.getCommands(true);
    assert.ok(commands.includes(COMMAND));
  });

  test("the command greets and counts", async () => {
    const first = await vscode.commands.executeCommand<string>(COMMAND, "Ada");
    const second = await vscode.commands.executeCommand<string>(COMMAND, "Ada");
    assert.strictEqual(first, "Hello, Ada!");
    assert.strictEqual(second, "Hello again, Ada! (2 times)");
  });

  test("the reset command starts the count again", async () => {
    await vscode.commands.executeCommand<string>(COMMAND, "Ada");
    assert.strictEqual(await vscode.commands.executeCommand<number>(RESET), 0);
    assert.strictEqual(await vscode.commands.executeCommand<string>(COMMAND, "Ada"), "Hello, Ada!");
  });
});
