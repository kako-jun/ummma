import { describe, expect, it } from "vitest";
import { postPageDescription, postPageTitle, postReadableCaption } from "./post-pages.ts";
import type { FeedPost } from "../feed/parse.ts";

const basePost: FeedPost = {
  id: "e".repeat(64),
  pubkey: "a".repeat(64),
  createdAt: 1_700_000_000,
  caption: "開花した #アガベ\n\n今年もよく伸びた。",
  imageUrls: ["https://example.com/a.jpg"],
  imageUrl: "https://example.com/a.jpg",
  hashtags: ["アガベ", "多肉植物"],
  shotDates: [],
  photoShotDates: [null],
};

describe("post page SEO helpers", () => {
  it("title は本文から #タグを除いた短い UMMMA! タイトルにする", () => {
    expect(postPageTitle(basePost)).toBe("開花した 今年もよく伸びた。 — UMMMA!");
  });

  it("description は読み本文とタグを含める", () => {
    expect(postPageDescription(basePost)).toBe("開花した 今年もよく伸びた。 #アガベ #多肉植物");
  });

  it("タグだけの投稿でも空にならない", () => {
    const post = { ...basePost, caption: "#アガベ #多肉植物" };
    expect(postReadableCaption(post)).toBe("");
    expect(postPageTitle(post)).toBe("UMMMA! の味覚ログ — UMMMA!");
    expect(postPageDescription(post)).toBe("UMMMA! に置かれた味覚ログ。 #アガベ #多肉植物");
  });
});
