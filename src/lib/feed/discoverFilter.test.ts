import { describe, expect, it } from "vitest";
import {
  EMPTY_FILTER,
  addTag,
  applyClientFilter,
  applyFilterToParams,
  discoverTagHref,
  discoverTagsHref,
  filterSummary,
  isDefaultFilter,
  parseFilter,
  parseTagList,
  removeTag,
  sameTagSet,
  tagAliasValues,
} from "./discoverFilter.ts";
import type { FeedPost } from "./parse.ts";

/** テスト用の最小 FeedPost。 */
function post(over: Partial<FeedPost> = {}): FeedPost {
  return {
    id: over.id ?? "id1",
    pubkey: over.pubkey ?? "pk1",
    createdAt: over.createdAt ?? 1000,
    caption: over.caption ?? "",
    imageUrls: over.imageUrls ?? ["https://x/i.jpg"],
    imageUrl: over.imageUrl !== undefined ? over.imageUrl : "https://x/i.jpg",
    hashtags: over.hashtags ?? [],
    shotDates: [],  };
}

describe("parseTagList", () => {
  it("カンマ区切りを正規化（trim・# 除去）して配列にする", () => {
    expect(parseTagList(" #うどん , 自炊 ,, ")).toEqual(["うどん", "自炊"]);
  });
  it("大小無視で重複排除（最初を残す）", () => {
    expect(parseTagList("Ramen,ramen,RAMEN")).toEqual(["Ramen"]);
  });
  it("null/空は空配列", () => {
    expect(parseTagList(null)).toEqual([]);
    expect(parseTagList("")).toEqual([]);
  });
});

describe("parseFilter", () => {
  it("tags パラメータを読む", () => {
    expect(parseFilter(new URLSearchParams("tags=うどん,自炊")).tags).toEqual(["うどん", "自炊"]);
  });

  it("旧 ?tag= を tags に合流する（後方互換）", () => {
    expect(parseFilter(new URLSearchParams("tag=ラーメン")).tags).toEqual(["ラーメン"]);
  });

  it("tags と旧 tag を合流し重複は畳む", () => {
    expect(parseFilter(new URLSearchParams("tags=うどん&tag=うどん,自炊")).tags).toEqual(["うどん", "自炊"]);
  });

  it("無ければ空配列", () => {
    expect(parseFilter(new URLSearchParams("")).tags).toEqual([]);
  });
});

describe("applyFilterToParams", () => {
  it("tags を書き、旧 tag・q を消し、filter 外は触らない", () => {
    const params = new URLSearchParams("tag=old&q=満腹&other=keep");
    applyFilterToParams(params, { tags: ["うどん"] });
    expect(params.get("tags")).toBe("うどん");
    expect(params.has("tag")).toBe(false);
    expect(params.has("q")).toBe(false);
    expect(params.get("other")).toBe("keep");
  });
  it("空の tags は削除する", () => {
    const params = new URLSearchParams("tags=うどん");
    applyFilterToParams(params, { tags: [] });
    expect(params.has("tags")).toBe(false);
  });
});

describe("isDefaultFilter", () => {
  it("EMPTY は既定", () => {
    expect(isDefaultFilter(EMPTY_FILTER)).toBe(true);
  });
  it("tags があれば既定ではない", () => {
    expect(isDefaultFilter({ tags: ["x"] })).toBe(false);
  });
});

describe("addTag / removeTag", () => {
  it("正規化して足す・重複は無変化", () => {
    expect(addTag(["うどん"], " #自炊 ")).toEqual(["うどん", "自炊"]);
    expect(addTag(["うどん"], "うどん")).toEqual(["うどん"]);
  });
  it("空は無変化", () => {
    const tags = ["うどん"];
    expect(addTag(tags, "  ")).toBe(tags);
  });
  it("大小無視で除く", () => {
    expect(removeTag(["Ramen", "自炊"], "ramen")).toEqual(["自炊"]);
  });
});

describe("tagAliasValues", () => {
  it("辞書に無いタグは自身（小文字）のみ", () => {
    expect(tagAliasValues("うどん")).toEqual(["うどん"]);
  });
  // 辞書ヒットの別名展開は plants/search の責務でそちらでテスト済み。ここでは委譲の形だけ確認。
});

describe("applyClientFilter", () => {
  it("画像なしは除外", () => {
    const posts = [post({ id: "a" }), post({ id: "b", imageUrl: null, imageUrls: [] })];
    expect(applyClientFilter(posts, { tags: [] }).map((p) => p.id)).toEqual(["a"]);
  });

  it("tags は軸間 AND（両方持つ投稿だけ）", () => {
    const posts = [
      post({ id: "both", hashtags: ["うどん", "自炊"] }),
      post({ id: "one", hashtags: ["うどん"] }),
    ];
    const out = applyClientFilter(posts, { tags: ["うどん", "自炊"] });
    expect(out.map((p) => p.id)).toEqual(["both"]);
  });

  it("tags は軸内で別名 OR（resolveTagAliases 経由）", () => {
    const posts = [post({ id: "alias", hashtags: ["ハンバーガー"] })];
    const out = applyClientFilter(posts, {
      tags: ["ジャンクフード"],
      resolveTagAliases: (t) => (t === "ジャンクフード" ? ["ジャンクフード", "ハンバーガー"] : [t.toLowerCase()]),
    });
    expect(out.map((p) => p.id)).toEqual(["alias"]);
  });

});

describe("filterSummary", () => {
  it("空は既定のさがす見出し", () => {
    expect(filterSummary(EMPTY_FILTER, "ja")).toBe("さがす");
  });
  it("タグを ・ で連結", () => {
    expect(filterSummary({ tags: ["うどん", "自炊"] }, "ja")).toBe("うどん・自炊");
  });
});

describe("discoverTagHref", () => {
  it("/discover?tags= に本文正規化（空白→_）してエンコードしたタグを載せる（#239 食べ物札リンク）", () => {
    expect(discoverTagHref("ハンバーガー")).toBe(`/discover?tags=${encodeURIComponent("ハンバーガー")}`);
    // 複数語のジャンル名は本文と同じく空白→_ にしてから載せる（投稿のタグと一致させる）。
    expect(discoverTagHref("カレー ライス")).toBe(
      `/discover?tags=${encodeURIComponent("カレー_ライス")}`,
    );
  });
});

describe("discoverTagsHref（複数タグ AND・#272 札の逆算）", () => {
  it("カテゴリ＋ジャンルを , 区切りで載せる（各タグは正規化＋エンコード・区切り , はリテラル）", () => {
    // ジャンル札クリック＝カテゴリ＋ジャンルの AND（ポテト札→ジャンクフード,ポテト）。
    expect(discoverTagsHref(["ジャンクフード", "ポテト"])).toBe(
      `/discover?tags=${encodeURIComponent("ジャンクフード")},${encodeURIComponent("ポテト")}`,
    );
    // parseFilter が読み戻せる（往復）。
    expect(parseFilter(new URLSearchParams("tags=ジャンクフード,ポテト")).tags).toEqual([
      "ジャンクフード",
      "ポテト",
    ]);
  });

  it("単一タグ（カテゴリ単独札・素のジャンル札）は1タグだけ＝discoverTagHref と一致", () => {
    expect(discoverTagsHref(["ジャンクフード"])).toBe(discoverTagHref("ジャンクフード"));
  });

  it("複数語のジャンル名は空白→_ に正規化してから載せる", () => {
    expect(discoverTagsHref(["カレー", "カレー ライス"])).toBe(
      `/discover?tags=${encodeURIComponent("カレー")},${encodeURIComponent("カレー_ライス")}`,
    );
  });
});

describe("sameTagSet（#427・popstate が絞り込み変更か `?p=` 開閉だけかの判定）", () => {
  it("同じタグ集合は true（空×空も true＝既定表示のまま）", () => {
    expect(sameTagSet([], [])).toBe(true);
    expect(sameTagSet(["ラーメン"], ["ラーメン"])).toBe(true);
  });

  it("順序が違っても同じ集合なら true（タグは AND・順不同）", () => {
    expect(sameTagSet(["ラーメン", "ジャンクフード"], ["ジャンクフード", "ラーメン"])).toBe(true);
  });

  it("大小無視で比較する（正規化のゆらぎを吸収）", () => {
    expect(sameTagSet(["Ramen"], ["ramen"])).toBe(true);
  });

  it("要素数が違えば false", () => {
    expect(sameTagSet(["ラーメン"], ["ラーメン", "ジャンクフード"])).toBe(false);
    expect(sameTagSet([], ["ラーメン"])).toBe(false);
  });

  it("中身が違えば false（別の絞り込みへ遷移＝再取得すべき）", () => {
    expect(sameTagSet(["ラーメン"], ["ジャンクフード"])).toBe(false);
  });
});
