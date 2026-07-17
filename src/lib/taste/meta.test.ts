import { describe, expect, it } from "vitest";
import { isSponsorLabel } from "./meta.ts";

describe("isSponsorLabel", () => {
  it("定義済みの3値は true", () => {
    expect(isSponsorLabel("provided")).toBe(true);
    expect(isSponsorLabel("pr")).toBe(true);
    expect(isSponsorLabel("ad")).toBe(true);
  });

  it("未定義の文字列は false", () => {
    expect(isSponsorLabel("unknown")).toBe(false);
  });

  it.each([
    ["number", 1],
    ["null", null],
    ["undefined", undefined],
    ["object", { pr: true }],
    ["array", ["pr"]],
    ["boolean", true],
  ])("文字列以外（%s）は false（Nostr タグ由来の不正値を弾く）", (_label, value) => {
    expect(isSponsorLabel(value)).toBe(false);
  });
});
