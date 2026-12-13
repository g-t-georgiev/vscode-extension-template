/**
 * Minimal text edits, shared by the extension host and the webview. Offsets count UTF-16 code
 * units in text with `\n` line endings: the host converts at the boundary, so a CRLF document
 * keeps its line endings.
 */

/** Replace `start`..`end` (in the text before any edit) with `text`. */
export interface TextEdit {
  start: number;
  end: number;
  text: string;
}

/** The text with `\n` line endings. */
export function toLf(text: string): string {
  return text.replace(/\r\n/g, "\n");
}

/**
 * The smallest single edit that turns `before` into `after`: the common prefix and suffix stay,
 * the middle is replaced. Empty when the texts are equal.
 */
export function diffText(before: string, after: string): TextEdit[] {
  if (before === after) return [];
  const max = Math.min(before.length, after.length);
  let start = 0;
  while (start < max && before.charCodeAt(start) === after.charCodeAt(start)) start++;
  let end = 0;
  while (
    end < max - start &&
    before.charCodeAt(before.length - 1 - end) === after.charCodeAt(after.length - 1 - end)
  )
    end++;
  // Never split a surrogate pair: move the cut points outwards onto whole characters.
  if (start > 0 && isHighSurrogate(before.charCodeAt(start - 1))) start--;
  if (end > 0 && isLowSurrogate(before.charCodeAt(before.length - end))) end--;
  return [{ start, end: before.length - end, text: after.slice(start, after.length - end) }];
}

/** `text` with the edits applied. Edits refer to the original text and must not overlap. */
export function applyEdits(text: string, edits: readonly TextEdit[]): string {
  let result = text;
  for (const edit of [...edits].sort((a, b) => b.start - a.start)) {
    if (edit.start < 0 || edit.end < edit.start || edit.end > text.length)
      throw new RangeError(`Edit ${edit.start}..${edit.end} is outside the text`);
    result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  }
  return result;
}

/** The zero-based line and character of `offset` in `\n` text. */
export function lineColumn(text: string, offset: number): { line: number; character: number } {
  if (offset < 0 || offset > text.length)
    throw new RangeError(`Offset ${offset} is outside the text`);
  let line = 0;
  let lineStart = 0;
  for (let i = text.indexOf("\n"); i !== -1 && i < offset; i = text.indexOf("\n", i + 1)) {
    line++;
    lineStart = i + 1;
  }
  return { line, character: offset - lineStart };
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}
