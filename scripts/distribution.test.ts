import { describe, expect, it } from "vite-plus/test";
import { distributionManifest } from "./distribution.ts";

const source = { publisher: "pub", name: "ext", version: "0.0.0", contributes: { commands: [] } };

describe("the two builds' manifests", () => {
  it("record which build each one is", () => {
    expect(distributionManifest(source, "github")).toMatchObject({
      vscodeExtensionTemplateSample: { distribution: "github" },
    });
    expect(distributionManifest(source, "marketplace")).toMatchObject({
      vscodeExtensionTemplateSample: { distribution: "marketplace" },
    });
  });

  it("keep the rest of the manifest and leave the source alone", () => {
    const manifest = distributionManifest(source, "marketplace");
    expect(manifest).toMatchObject(source);
    expect(source).not.toHaveProperty("vscodeExtensionTemplateSample");
  });
});
