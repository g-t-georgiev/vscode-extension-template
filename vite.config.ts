import { withCore } from "./template/vite.ts";

// The project's Vite+ config; the shared lint, format and pre-commit settings come from
// template/vite.ts.
export default withCore({
  fmt: {
    // Kept exactly as written while the plan's decisions are open.
    ignorePatterns: ["docs/template-plan.md"],
  },
  test: {
    // Unit tests sit next to the code they test. Host tests (`*.host.ts`) run in VS Code instead.
    include: [
      "src/**/*.test.ts",
      "extension/src/**/*.test.ts",
      "scripts/**/*.test.ts",
      "template/**/*.test.ts",
    ],
  },
});
