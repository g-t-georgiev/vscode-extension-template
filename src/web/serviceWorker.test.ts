import { describe, expect, it } from "vite-plus/test";
import { precacheFiles, serviceWorkerSource, staleCaches } from "./serviceWorker.ts";

describe("precacheFiles", () => {
  it("caches the page first, then the built files, without the worker or source maps", () => {
    expect(
      precacheFiles([
        "sw.js",
        "index.html",
        "assets/index-a1.js",
        "assets/index-a1.js.map",
        "icon.svg",
      ]),
    ).toEqual(["./", "assets/index-a1.js", "icon.svg"]);
  });

  it("lists each file once", () => {
    expect(precacheFiles(["icon.svg", "icon.svg"])).toEqual(["./", "icon.svg"]);
  });
});

describe("staleCaches", () => {
  const scope = "app https://example.github.io/repo/branch/dev/ ";
  const other = "app https://example.github.io/repo/branch/main/ ";

  it("deletes this scope's older versions only", () => {
    expect(
      staleCaches([`${scope}v1`, `${scope}v2`, `${other}v1`, "unrelated"], scope, `${scope}v2`),
    ).toEqual([`${scope}v1`]);
  });

  it("never touches another branch preview's caches on the same origin", () => {
    expect(staleCaches([`${other}v1`, `${other}v2`], scope, `${scope}v3`)).toEqual([]);
  });
});

describe("serviceWorkerSource", () => {
  const source = serviceWorkerSource("my-app", "abc123", ["./", "assets/index.js"]);

  it("is valid JavaScript", () => {
    // Compiles without running: the worker's globals (self, caches) only exist in a worker.
    // oxlint-disable-next-line typescript/no-implied-eval
    expect(() => new Function(source)).not.toThrow();
  });

  it("names its cache after the app, the scope and the version", () => {
    expect(source).toContain('const PREFIX = "my-app " + scope + " ";');
    expect(source).toContain('const CACHE = PREFIX + "abc123";');
  });

  it("precaches the given files", () => {
    expect(source).toContain('const PRECACHE = ["./","assets/index.js"];');
  });

  it("ignores Vary when matching cached files", () => {
    expect(source).toContain("ignoreVary: true");
  });
});
