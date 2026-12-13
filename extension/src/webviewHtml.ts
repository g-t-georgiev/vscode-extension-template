/**
 * The webview page: the built `webview/index.html` made loadable in a webview. Pure (no `vscode`
 * import), so it is unit tested.
 */

/** What the page needs from VS Code: where its files are and what it may load. */
export interface WebviewPage {
  /** The webview URI of the built `webview/` folder. */
  base: string;
  /** `webview.cspSource`: the origin VS Code serves the extension's files from. */
  cspSource: string;
  /** A fresh random value for each page; only scripts carrying it run. */
  nonce: string;
}

/**
 * The page with a `<base>` (its relative asset paths resolve to the extension's files), a strict
 * Content Security Policy, and the nonce on every script tag. Webviews have no response headers,
 * so the policy is a `<meta>` tag.
 */
export function webviewHtml(template: string, page: WebviewPage): string {
  const csp = [
    "default-src 'none'",
    `img-src ${page.cspSource} data:`,
    `style-src ${page.cspSource}`,
    `font-src ${page.cspSource}`,
    `script-src 'nonce-${page.nonce}'`,
  ].join("; ");
  const head =
    `<base href="${page.base.replace(/\/?$/, "/")}">` +
    `<meta http-equiv="Content-Security-Policy" content="${csp}">`;
  return template
    .replace(/<head>/i, `<head>${head}`)
    .replace(/<script\b(?![^>]*\bnonce=)/gi, `<script nonce="${page.nonce}"`);
}

/** A random nonce for the Content Security Policy: 128 bits, as hex. */
export function makeNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
