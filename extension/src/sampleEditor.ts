/**
 * The sample custom text editor: `*.sample` files open in a webview that edits the text. The
 * `TextDocument` stays the source of truth, so undo/redo, dirty state and save are VS Code's.
 *
 * Sync (src/shared/protocol.ts): the webview sends minimal edits, one at a time, tagged with the
 * version it last saw. They are applied as `WorkspaceEdit` ranges in the document's own line
 * endings. Changes from elsewhere (another editor, undo) send the whole text back.
 */
import * as vscode from "vscode";
import type { HostMessage, WebviewMessage } from "../../src/shared/protocol.ts";
import { applyEdits, lineColumn, toLf } from "../../src/shared/textEdits.ts";
import { makeNonce, webviewHtml } from "./webviewHtml.ts";

export const SAMPLE_EDITOR = "vscodeExtensionTemplateSample.sampleEditor";

export function registerSampleEditor(context: vscode.ExtensionContext): vscode.Disposable {
  return vscode.window.registerCustomEditorProvider(
    SAMPLE_EDITOR,
    { resolveCustomTextEditor: (document, panel) => open(context.extensionUri, document, panel) },
    { supportsMultipleEditorsPerDocument: false },
  );
}

async function open(
  extensionUri: vscode.Uri,
  document: vscode.TextDocument,
  panel: vscode.WebviewPanel,
): Promise<void> {
  const root = vscode.Uri.joinPath(extensionUri, "webview");
  panel.webview.options = { enableScripts: true, localResourceRoots: [root] };
  const template = new TextDecoder().decode(
    await vscode.workspace.fs.readFile(vscode.Uri.joinPath(root, "index.html")),
  );
  panel.webview.html = webviewHtml(template, {
    base: panel.webview.asWebviewUri(root).toString(),
    cspSource: panel.webview.cspSource,
    nonce: makeNonce(),
  });

  /** The text the webview shows, with `\n` line endings. */
  let shown = toLf(document.getText());
  const post = (message: HostMessage) => void panel.webview.postMessage(message);
  const sendDocument = () => {
    shown = toLf(document.getText());
    post({ type: "document", text: shown, version: document.version });
  };

  const subscriptions = [
    panel.webview.onDidReceiveMessage(async (message: WebviewMessage) => {
      if (message.type === "ready") return sendDocument();
      if (message.type !== "edit") return;
      // Made against an older version: the webview missed a change, so it gets the text again.
      if (message.version !== document.version) return sendDocument();

      const eol = document.eol === vscode.EndOfLine.CRLF ? "\r\n" : "\n";
      const edit = new vscode.WorkspaceEdit();
      for (const change of message.edits) {
        const start = lineColumn(shown, change.start);
        const end = lineColumn(shown, change.end);
        edit.replace(
          document.uri,
          new vscode.Range(start.line, start.character, end.line, end.character),
          change.text.replace(/\n/g, eol),
        );
      }
      shown = applyEdits(shown, message.edits);
      if (!(await vscode.workspace.applyEdit(edit))) sendDocument();
    }),
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document.uri.toString() !== document.uri.toString()) return;
      if (event.contentChanges.length === 0) return;
      // Our own edit coming back: the webview already shows it and only needs the new version.
      if (toLf(document.getText()) === shown) post({ type: "version", version: document.version });
      else sendDocument();
    }),
  ];
  panel.onDidDispose(() => subscriptions.forEach((s) => s.dispose()));
}
