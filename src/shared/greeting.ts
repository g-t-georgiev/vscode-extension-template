/**
 * Pure code shared by every part of the product (extension host, webview, web app): no DOM, no
 * Node, no `vscode`, so it runs anywhere and is unit tested on its own.
 */

/** The message the sample command shows. */
export function greeting(name: string, count: number): string {
  const who = name.trim() || "there";
  return count === 1 ? `Hello, ${who}!` : `Hello again, ${who}! (${count} times)`;
}

/** The status bar item's text: a VS Code codicon and the number of greetings so far. */
export function statusText(count: number): string {
  return `$(smiley) ${count}`;
}
