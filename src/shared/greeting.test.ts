import { describe, expect, it } from "vite-plus/test";
import { greeting, statusText } from "./greeting.ts";

describe("greeting", () => {
  it("greets by name the first time", () => {
    expect(greeting("Ada", 1)).toBe("Hello, Ada!");
  });

  it("counts later greetings", () => {
    expect(greeting("Ada", 3)).toBe("Hello again, Ada! (3 times)");
  });

  it("has a fallback for a blank name", () => {
    expect(greeting("  ", 1)).toBe("Hello, there!");
  });
});

describe("statusText", () => {
  it("shows the count with an icon", () => {
    expect(statusText(0)).toBe("$(smiley) 0");
  });
});
