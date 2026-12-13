/**
 * The web app's build (the `web` module): `bun run dev:web`, `bun run build:web` (to dist/web).
 * Paths are relative, so one build works at any path, such as each branch preview on Pages.
 * It also writes `sw.js`, the service worker (src/web/serviceWorker.ts).
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type ViteUserConfig } from "vite-plus";
import { appVersion } from "./scripts/versions.ts";
import { precacheFiles, serviceWorkerSource } from "./src/web/serviceWorker.ts";

type Plugin = NonNullable<ViteUserConfig["plugins"]>[number];

const root = fileURLToPath(new URL(".", import.meta.url));
const pkg = JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8")) as {
  name: string;
  version: string;
};

/** Emits sw.js, versioned by a hash of everything it caches and of its own code. */
function serviceWorker(): Plugin {
  let publicDir = "";
  return {
    name: "web:service-worker",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle(_options, bundle) {
      const files = Object.values(bundle);
      // Public files are copied as they are, outside the bundle.
      const publicFiles = publicDir
        ? readdirSync(publicDir, { recursive: true, withFileTypes: true })
            .filter((entry) => entry.isFile())
            .map((entry) => join(entry.parentPath, entry.name).slice(publicDir.length + 1))
            .map((path) => path.replaceAll("\\", "/"))
        : [];
      const precache = precacheFiles([...files.map((f) => f.fileName), ...publicFiles]);
      const hash = createHash("sha256");
      for (const file of files) hash.update(file.type === "chunk" ? file.code : file.source);
      for (const path of publicFiles) hash.update(readFileSync(join(publicDir, path)));
      hash.update(serviceWorkerSource(pkg.name, "", precache));
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: serviceWorkerSource(pkg.name, hash.digest("hex").slice(0, 12), precache),
      });
    },
  };
}

export default defineConfig({
  root: fileURLToPath(new URL("src/web", import.meta.url)),
  base: "./",
  define: { __APP_VERSION__: JSON.stringify(appVersion(pkg.version, root)) },
  plugins: [serviceWorker()],
  build: {
    outDir: fileURLToPath(new URL("dist/web", import.meta.url)),
    emptyOutDir: true,
  },
});
