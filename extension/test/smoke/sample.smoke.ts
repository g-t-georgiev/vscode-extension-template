/**
 * The sample extension in a real window: it follows the theme, and the Say Hello command shows
 * its greeting and updates the status bar item. Replace it with your extension's own scenarios.
 */
import { readFileSync } from "node:fs";
import { type Scenario, waitFor } from "./harness.ts";

interface Manifest {
  publisher: string;
  name: string;
  contributes: { commands: { command: string; title: string; category?: string }[] };
}
const manifest = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
) as Manifest;
const sayHello = manifest.contributes.commands.find((c) => c.command.endsWith(".sayHello"));

const scenario: Scenario = {
  name: "sample",
  async run({ vs, theme, full, check, screenshot }) {
    const kind = await vs.workbench<string>(
      `document.querySelector(".monaco-workbench")?.className ?? ""`,
    );
    check(
      `the window uses the ${theme.name} theme`,
      kind.split(" ").includes(theme.workbenchClass),
      kind,
    );
    if (!full || !sayHello) return;

    await vs.command(`${sayHello.category ? `${sayHello.category}: ` : ""}${sayHello.title}`);
    const toast = await waitFor(async () =>
      (await vs.notifications()).find((t) => t.includes("Hello, VS Code!")),
    ).catch(() => null);
    check("Say Hello shows its greeting", !!toast, String(toast));
    const status = await vs.workbench<string | null>(`(() => {
      const item = [...document.querySelectorAll(".statusbar-item")].find((e) =>
        e.id.toLowerCase().startsWith(${JSON.stringify(`${manifest.publisher}.${manifest.name}`.toLowerCase())}),
      );
      return item ? item.textContent.trim() : null;
    })()`);
    check("the status bar item counts the greeting", status === "1", JSON.stringify(status));
    await screenshot("hello");
  },
};

export default scenario;
