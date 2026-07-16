import { describe, expect, it } from "vitest";

import { ummmaWorkboxOptions } from "./workbox-options.mjs";

describe("ummmaWorkboxOptions", () => {
  it("does not rewrite static page navigations to the top page", () => {
    expect(ummmaWorkboxOptions.navigateFallback).toBeNull();
  });

  it("keeps query deep links matched to their precached page", () => {
    expect(ummmaWorkboxOptions.ignoreURLParametersMatching).toHaveLength(1);
    const [queryParameterPattern] = ummmaWorkboxOptions.ignoreURLParametersMatching;
    expect(queryParameterPattern).toBeInstanceOf(RegExp);
    expect(queryParameterPattern!.test("tags")).toBe(true);
    expect(queryParameterPattern!.test("q")).toBe(true);
    expect(queryParameterPattern!.test("p")).toBe(true);
  });
});
