/**
 * The github-updates module: the extension is packaged twice.
 *
 * - The GitHub build (`bun run build:extension`, `<name>-<version>.vsix`) is attached to each
 *   GitHub Release. It is for people who install the .vsix by hand, so it can check GitHub
 *   Releases for updates itself.
 * - The marketplace build (`--marketplace`, `<name>-<version>-marketplace.vsix`) goes to the
 *   Visual Studio Marketplace and Open VSX, where VS Code's gallery updates it. Pre-releases are
 *   marketplace builds only.
 *
 * This file is the project's: it says how the two manifests differ. Here each build only records
 * which one it is, under the extension's own key, so its code can tell at run time
 * (`context.extension.packageJSON.vscodeExtensionTemplateSample.distribution`); a marketplace
 * build might also turn its own update check off or drop a command. The update check itself is
 * the extension's code.
 */
import type { Distribution } from "./versions.ts";

export function distributionManifest(
  manifest: Record<string, unknown>,
  distribution: Distribution,
): Record<string, unknown> {
  return { ...structuredClone(manifest), vscodeExtensionTemplateSample: { distribution } };
}
