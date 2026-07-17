import { describe, expect, it } from "vitest";
import { isPostType, POST_TYPES } from "./postType.ts";

describe("isPostType", () => {
  it("定義済みの4値は true", () => {
    expect(isPostType("made")).toBe(true);
    expect(isPostType("eat_out")).toBe(true);
    expect(isPostType("bought")).toBe(true);
    expect(isPostType("drink")).toBe(true);
  });

  it("未定義の文字列は false", () => {
    expect(isPostType("unknown")).toBe(false);
  });

  it.each([
    ["number", 1],
    ["null", null],
    ["undefined", undefined],
    ["object", { made: true }],
    ["array", ["made"]],
    ["boolean", true],
  ])("文字列以外（%s）は false（Nostr タグ由来の不正値を弾く）", (_label, value) => {
    expect(isPostType(value)).toBe(false);
  });
});

describe("POST_TYPES", () => {
  it("順序は docs/spec.md 記載順で固定される（つくった→店で食べた→買って食べた→飲んだ）", () => {
    // 表示チップ・投稿種別ボタンの並びがこの配列順に依存するため、並び替えは表示回帰になる。
    expect(POST_TYPES).toEqual(["made", "eat_out", "bought", "drink"]);
  });
});
