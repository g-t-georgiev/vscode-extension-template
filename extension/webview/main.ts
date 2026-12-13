/**
 * The sample editor's page: a text area kept in sync with the document (see
 * src/shared/protocol.ts). One edit is in flight at a time; typing meanwhile is sent, as one
 * edit, once the host confirms the last one.
 */
import type { HostMessage, WebviewMessage } from "../../src/shared/protocol.ts";
import { diffText } from "../../src/shared/textEdits.ts";
import "./style.css";

interface VsCodeApi {
  postMessage(message: WebviewMessage): void;
}
declare function acquireVsCodeApi(): VsCodeApi;

const vscode = acquireVsCodeApi();
const area = document.querySelector<HTMLTextAreaElement>("#text");
if (!area) throw new Error("The page has no #text element");

/** The text the host has (or will have, once the edit in flight is applied). */
let synced = "";
/** The document version `synced` belongs to; -1 until the host sends the document. */
let version = -1;
let inFlight = false;

function sendEdits(): void {
  if (!area || inFlight || version < 0) return;
  const edits = diffText(synced, area.value);
  if (edits.length === 0) return;
  inFlight = true;
  synced = area.value;
  vscode.postMessage({ type: "edit", version, edits });
}

area.addEventListener("input", sendEdits);

window.addEventListener("message", (event: MessageEvent<HostMessage>) => {
  const message = event.data;
  if (message.type === "document") {
    inFlight = false;
    version = message.version;
    synced = message.text;
    if (area.value !== message.text) {
      const { selectionStart, selectionEnd } = area;
      area.value = message.text;
      area.setSelectionRange(selectionStart, selectionEnd);
    }
  } else if (message.type === "version") {
    inFlight = false;
    version = message.version;
    sendEdits();
  }
});

vscode.postMessage({ type: "ready" });
