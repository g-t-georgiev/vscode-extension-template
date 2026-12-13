import { describe, expect, it } from "vite-plus/test";
import { applyEdits, diffText, lineColumn, toLf } from "./textEdits.ts";

describe("diffText", () => {
  it("is empty for equal texts", () => {
    expect(diffText("same", "same")).toEqual([]);
  });

  it("replaces only the middle that changed", () => {
    expect(diffText("hello world", "hello brave world")).toEqual([
      { start: 6, end: 6, text: "brave " },
    ]);
    expect(diffText("abcdef", "abXYef")).toEqual([{ start: 2, end: 4, text: "XY" }]);
    expect(diffText("abc", "")).toEqual([{ start: 0, end: 3, text: "" }]);
  });

  it("keeps a repeated character's edit inside the text", () => {
    expect(diffText("aaa", "aaaa")).toEqual([{ start: 3, end: 3, text: "a" }]);
  });

  it("never splits a surrogate pair", () => {
    const [edit] = diffText("x😀y", "x😃y");
    expect(edit).toEqual({ start: 1, end: 3, text: "😃" });
  });

  it("round-trips through applyEdits", () => {
    const pairs = [
      ["", "new"],
      ["line 1\nline 2\n", "line 1\nline two\n"],
      ["😀😀", "😀"],
      ["abc", "xbz"],
    ];
    for (const [before, after] of pairs)
      expect(applyEdits(before, diffText(before, after))).toBe(after);
  });
});

describe("applyEdits", () => {
  it("applies several edits against the original offsets", () => {
    const edits = [
      { start: 0, end: 1, text: "A" },
      { start: 4, end: 5, text: "E" },
    ];
    expect(applyEdits("abcde", edits)).toBe("AbcdE");
  });

  it("refuses an edit outside the text", () => {
    expect(() => applyEdits("abc", [{ start: 2, end: 9, text: "" }])).toThrow(RangeError);
  });
});

describe("lineColumn", () => {
  it("finds the line and character of an offset", () => {
    const text = "one\ntwo\nthree";
    expect(lineColumn(text, 0)).toEqual({ line: 0, character: 0 });
    expect(lineColumn(text, 3)).toEqual({ line: 0, character: 3 });
    expect(lineColumn(text, 4)).toEqual({ line: 1, character: 0 });
    expect(lineColumn(text, text.length)).toEqual({ line: 2, character: 5 });
  });

  it("gives CRLF documents the same positions once converted", () => {
    const crlf = "one\r\ntwo";
    expect(lineColumn(toLf(crlf), 5)).toEqual({ line: 1, character: 1 });
  });
});
