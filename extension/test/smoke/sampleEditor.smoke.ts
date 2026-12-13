/**
 * The sample editor (webview module) in a real window: it renders under the webview CSP in every
 * theme, typing edits the document, undo and save go through VS Code, and a CRLF file stays CRLF.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { luminance, MOD, type Scenario, sleep, waitFor } from "./harness.ts";
import { press, typeText } from "./cdp.ts";

const manifest = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
const viewType: string = manifest.contributes.customEditors[0].viewType;

const NOTES = "First line\nLast line\n";
const CRLF = "One\r\nTwo\r\n";
const shows = (text: string) =>
  `document.querySelector("#text")?.value.includes(${JSON.stringify(text)})`;

const scenario: Scenario = {
  name: "sample-editor",
  settings: { "workbench.editorAssociations": { "*.sample": viewType } },
  files: { "notes.sample": NOTES, "crlf.sample": CRLF },
  async run({ vs, theme, full, workspace, check, screenshot }) {
    await vs.quickOpen("notes.sample");
    const editor = await vs.webview(shows("Last line"));
    await sleep(800);

    const look = await editor.eval<{ color: string; border: string }>(`(() => {
      const style = getComputedStyle(document.querySelector("#text"));
      return { color: style.color, border: style.borderTopColor };
    })()`);
    check(
      `the editor's text follows the ${theme.dark ? "dark" : "light"} theme`,
      luminance(look.color) > 0.5 === theme.dark,
      look.color,
    );
    if (theme.workbenchClass.startsWith("hc"))
      check(
        "high contrast draws the editor's border",
        !/rgba\(.*, 0\)|transparent/.test(look.border),
        look.border,
      );
    await screenshot("open");
    if (!full) return;

    const notes = join(workspace, "notes.sample");
    await editor.click(vs, "#text", 0.5, 0.95);
    await typeText(vs.page, "typed");
    await waitFor(async () => (await vs.unsavedTabs()) > 0, 5_000).catch(() => 0);
    check(
      "typing edits the document (the tab shows unsaved changes)",
      (await vs.unsavedTabs()) > 0,
    );
    check("the file on disk waits for a save", readFileSync(notes, "utf8") === NOTES);
    await press(vs.page, "s", [MOD]);
    await sleep(1200);
    check(
      "Ctrl+S saves the typed text",
      readFileSync(notes, "utf8") === `${NOTES}typed`,
      JSON.stringify(readFileSync(notes, "utf8")),
    );
    await screenshot("typed");

    await press(vs.page, "z", [MOD]);
    await sleep(800);
    check("Ctrl+Z undoes the typing", !(await editor.eval<boolean>(shows("typed"))));
    await press(vs.page, "s", [MOD]);
    await sleep(1200);
    check("saving after undo restores the file", readFileSync(notes, "utf8") === NOTES);

    const crlf = join(workspace, "crlf.sample");
    await vs.quickOpen("crlf.sample");
    const windows = await vs.webview(shows("Two"));
    await sleep(800);
    await windows.click(vs, "#text", 0.5, 0.95);
    await typeText(vs.page, "Three\nFour");
    await sleep(800);
    await press(vs.page, "s", [MOD]);
    await sleep(1200);
    const saved = readFileSync(crlf, "utf8");
    check(
      "a CRLF file keeps its line endings",
      saved === `${CRLF}Three\r\nFour`,
      JSON.stringify(saved),
    );
  },
};

export default scenario;
