/**
 * The webview page's build (`scripts/build-extension.ts` runs it when this file exists): plain
 * relative paths, since the host gives the page a `<base>` pointing at the extension's files.
 * One script and one stylesheet, without hashes.
 */
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

export default defineConfig({
  root: fileURLToPath(new URL("webview", import.meta.url)),
  base: "./",
  publicDir: false,
  logLevel: "warn",
  build: {
    // build-extension.ts passes the real folder (<out>/unpacked/webview).
    outDir: fileURLToPath(new URL("../dist-extension/unpacked/webview", import.meta.url)),
    emptyOutDir: true,
    modulePreload: false,
    rolldownOptions: {
      output: {
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
});
