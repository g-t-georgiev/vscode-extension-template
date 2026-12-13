import * as vscode from "vscode";
import { greeting, statusText } from "../../src/shared/greeting.ts";

/** The product version, stamped at build time (`1.2.0`, or `1.2.0+abc1234` outside releases). */
declare const __APP_VERSION__: string;

const COMMAND = "extensionTemplateSample.sayHello";

export function activate(context: vscode.ExtensionContext): void {
  let count = 0;

  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  status.command = COMMAND;
  status.text = statusText(count);
  status.tooltip = `Extension Template Sample ${__APP_VERSION__}: say hello`;
  status.show();

  context.subscriptions.push(
    status,
    // Returns the message, so host tests can check what the command did.
    vscode.commands.registerCommand(COMMAND, (name?: string) => {
      count += 1;
      status.text = statusText(count);
      const message = greeting(name ?? "VS Code", count);
      void vscode.window.showInformationMessage(message);
      return message;
    }),
  );
}

export function deactivate(): void {}
