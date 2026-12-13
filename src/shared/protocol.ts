/**
 * The messages between the sample editor's host side and its webview. One typed protocol, used
 * by both sides, so a change to a message is a type error everywhere it's sent or read.
 *
 * Sync: the webview sends one edit at a time, tagged with the document version it last saw, and
 * waits for `version` before sending the next. An edit made against an older version is not
 * applied: the host sends the whole `document` again instead.
 */
import type { TextEdit } from "./textEdits.ts";

/** Host → webview. */
export type HostMessage =
  /** The document's text (with `\n` line endings) and version: on load and after outside changes. */
  | { type: "document"; text: string; version: number }
  /** The webview's last edit was applied; the document is now at `version`. */
  | { type: "version"; version: number };

/** Webview → host. */
export type WebviewMessage =
  /** The page has loaded and listens for messages. */
  | { type: "ready" }
  /** Edits against the document at `version`, in `\n` text. */
  | { type: "edit"; version: number; edits: TextEdit[] };
