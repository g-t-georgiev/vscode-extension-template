import { describe, expect, it } from "vite-plus/test";
import { makeNonce, webviewHtml } from "./webviewHtml.ts";

const template = `<!doctype html>
<html><head><meta charset="utf-8">
<script type="module" crossorigin src="./assets/index.js"></script>
<link rel="stylesheet" href="./assets/index.css">
</head><body></body></html>`;

const page = {
  base: "https://file+.vscode-resource.vscode-cdn.net/ext/webview",
  cspSource: "https://file+.vscode-resource.vscode-cdn.net",
  nonce: "abc123",
};

describe("webviewHtml", () => {
  const html = webviewHtml(template, page);

  it("sets a base, so the page's relative paths reach the extension's files", () => {
    expect(html).toContain(`<base href="${page.base}/">`);
  });

  it("allows scripts only with the nonce, and nothing by default", () => {
    const csp = /content="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(csp).toMatch(/^default-src 'none';/);
    expect(csp).toContain("script-src 'nonce-abc123'");
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("puts the nonce on every script tag", () => {
    expect(html).toContain('<script nonce="abc123" type="module"');
    expect(webviewHtml(html, page).match(/nonce="abc123"/g)).toHaveLength(1);
  });
});

describe("makeNonce", () => {
  it("is 32 hex digits and new each time", () => {
    expect(makeNonce()).toMatch(/^[0-9a-f]{32}$/);
    expect(makeNonce()).not.toBe(makeNonce());
  });
});
