import { describe, expect, it } from "vitest";
import { computeAccountStats } from "./stats.ts";
import type { FeedPost } from "./parse.ts";

const NOW = 1_700_000_000; // 固定 now（決定的）。

function makePost(overrides: Partial<FeedPost> & { id: string }): FeedPost {
  return {
    pubkey: "a".repeat(64),
    createdAt: NOW,
    caption: "",
    imageUrls: [],
    imageUrl: null,
    hashtags: [],
    shotDates: [],
    ...overrides,
  };
}

describe("computeAccountStats（活動スタッツ）", () => {
  it("投稿0件は全0", () => {
    const s = computeAccountStats([]);
    expect(s).toEqual({ postCount: 0, photoCount: 0 });
  });

  it("投稿数・写真枚数を数える（写真は imageUrls 合計）", () => {
    const posts = [
      makePost({ id: "1", imageUrls: ["a.jpg", "b.jpg"] }),
      makePost({ id: "2", imageUrls: ["c.jpg"] }),
      makePost({ id: "3", imageUrls: [] }),
    ];
    const s = computeAccountStats(posts);
    expect(s.postCount).toBe(3);
    expect(s.photoCount).toBe(3);
  });

  it("スコアに見える集計（平均・順位・総合点）は持たない（docs/spec.md のコア製品規律）", () => {
    const posts = [makePost({ id: "1", imageUrls: ["a.jpg"] })];
    const s = computeAccountStats(posts);
    expect(Object.keys(s).sort()).toEqual(["photoCount", "postCount"]);
  });
});
