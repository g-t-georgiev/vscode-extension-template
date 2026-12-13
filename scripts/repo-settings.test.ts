import { describe, expect, it } from "vite-plus/test";
import {
  fieldChanges,
  missingVariables,
  repoSettings,
  type Ruleset,
  rulesetChange,
  rulesets,
  sameJson,
  TEMPLATE_REPO,
} from "./repo-settings.ts";

const [protectedBranches, requireCi] = rulesets();

/** A ruleset as GitHub returns it: extra fields, keys and branches in another order. */
function asLive(ruleset: Ruleset): Ruleset & Record<string, unknown> {
  return {
    id: 1,
    source_type: "Repository",
    ...ruleset,
    conditions: {
      ref_name: {
        exclude: [],
        include: [...ruleset.conditions.ref_name.include].reverse(),
      },
    },
    rules: [...ruleset.rules].reverse(),
  };
}

describe("repo settings", () => {
  it("mark only the template's own repo as a template", () => {
    expect(repoSettings(TEMPLATE_REPO).is_template).toBe(true);
    expect(repoSettings("g-t-georgiev/some-extension")).not.toHaveProperty("is_template");
  });

  it("report only the wanted fields that differ", () => {
    const live = { allow_rebase_merge: true, allow_squash_merge: true, has_wiki: true };
    const wanted = { allow_rebase_merge: false, allow_squash_merge: true };
    expect(fieldChanges("repo", live, wanted)).toEqual([
      { what: "repo.allow_rebase_merge", from: true, to: false },
    ]);
  });

  it("report a field GitHub did not return", () => {
    expect(fieldChanges("repo", {}, { merge_commit_title: "PR_TITLE" })).toEqual([
      { what: "repo.merge_commit_title", from: undefined, to: "PR_TITLE" },
    ]);
  });
});

describe("rulesets", () => {
  it("are active, without bypass, and require CI result from GitHub Actions on main only", () => {
    for (const ruleset of rulesets()) {
      expect(ruleset.enforcement).toBe("active");
      expect(ruleset.bypass_actors).toEqual([]);
    }
    expect(requireCi.conditions.ref_name.include).toEqual(["refs/heads/main"]);
    expect(requireCi.rules[0].parameters).toMatchObject({
      required_status_checks: [{ context: "CI result", integration_id: 15368 }],
      strict_required_status_checks_policy: false,
      do_not_enforce_on_create: true,
    });
  });

  it("match a live copy with extra fields and another order", () => {
    expect(rulesetChange(asLive(protectedBranches), protectedBranches)).toBeNull();
    expect(rulesetChange(asLive(requireCi), requireCi)).toBeNull();
  });

  it("are created when missing", () => {
    expect(rulesetChange(undefined, requireCi)).toEqual({
      what: 'ruleset "Require CI"',
      from: "missing",
      to: "created",
    });
  });

  it("name the fields that drifted", () => {
    const disabled = { ...asLive(requireCi), enforcement: "disabled" as const };
    expect(rulesetChange(disabled, requireCi)).toEqual({
      what: 'ruleset "Require CI" (enforcement)',
      from: { enforcement: "disabled" },
      to: { enforcement: "active" },
    });
    const noForcePushRule = { ...protectedBranches, rules: [{ type: "deletion" }] };
    expect(rulesetChange(noForcePushRule, protectedBranches)?.what).toBe(
      'ruleset "Protected branches" (rules)',
    );
  });
});

describe("publish variables", () => {
  it("are created only when missing, never overwritten", () => {
    expect(missingVariables([])).toEqual([
      "PUBLISH_MARKETPLACE",
      "PUBLISH_OPENVSX",
      "PUBLISH_PRERELEASE",
    ]);
    expect(missingVariables(["PUBLISH_OPENVSX", "OTHER"])).toEqual([
      "PUBLISH_MARKETPLACE",
      "PUBLISH_PRERELEASE",
    ]);
  });
});

describe("sameJson", () => {
  it("ignores key order but not array order", () => {
    expect(sameJson({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 })).toBe(true);
    expect(sameJson([1, 2], [2, 1])).toBe(false);
  });
});
