import { describe, expect, it } from "vitest";
import { nip19 } from "nostr-tools";
import {
  authorHref,
  filterByHashtag,
  mergePostsById,
  parseProfile,
  parseProfileName,
  parsePost,
  relativeTime,
  shortNpub,
  type FeedPost,
} from "./parse.ts";
import type { NostrEvent } from "../nostr/types.ts";

describe("parseProfileName", () => {
  it("kind:0 content の name を返す", () => {
    expect(parseProfileName('{"name":"カコ食いしん坊","about":"x"}')).toBe("カコ食いしん坊");
  });
  it("前後空白は trim する", () => {
    expect(parseProfileName('{"name":"  あんこ  "}')).toBe("あんこ");
  });
  it("name 無し・空・不正 JSON は null", () => {
    expect(parseProfileName('{"about":"x"}')).toBeNull();
    expect(parseProfileName('{"name":"   "}')).toBeNull();
    expect(parseProfileName("not json")).toBeNull();
  });
});

describe("parseProfile (#35)", () => {
  it("name / picture / about / websites を取り出す", () => {
    const p = parseProfile(
      '{"name":"カコ","picture":"https://x/a.jpg","about":"食べる","website":"https://kako.example"}',
    );
    expect(p.name).toBe("カコ");
    expect(p.picture).toBe("https://x/a.jpg");
    expect(p.about).toBe("食べる");
    expect(p.websites).toEqual(["https://kako.example"]);
  });

  it("mypace 拡張 websites:[{url}] を複数拾い、website とマージ・重複除去", () => {
    const p = parseProfile(
      '{"name":"x","websites":[{"url":"https://a.example"},{"url":"https://b.example"}],"website":"https://a.example"}',
    );
    expect(p.websites).toEqual(["https://a.example", "https://b.example"]);
  });

  it("websites は http(s) の絶対 URL だけ通す（危険スキーム・相対を弾く・#77）", () => {
    const p = parseProfile(
      '{"websites":["https://ok.example","javascript:alert(1)","/relative","data:text/html,x","http://plain.example"]}',
    );
    expect(p.websites).toEqual(["https://ok.example", "http://plain.example"]);
  });

  it("name 無しは display_name にフォールバック", () => {
    expect(parseProfile('{"display_name":"あんこ"}').name).toBe("あんこ");
  });

  it("不正 JSON は空 Profile", () => {
    expect(parseProfile("nope")).toEqual({
      name: null,
      picture: null,
      about: null,
      websites: [],
    });
  });
});

describe("shortNpub (#35)", () => {
  it("hex pubkey を npub1…短縮にする", () => {
    const s = shortNpub("a".repeat(64));
    expect(s.startsWith("npub1")).toBe(true);
    expect(s).toContain("…");
  });

  it("不正 pubkey でも壊れず文字列を返す", () => {
    expect(typeof shortNpub("zzz")).toBe("string");
  });
});

describe("authorHref (#272 段階3)", () => {
  it("hex pubkey を /u?npub=… の相対パスにする（npub は round-trip で復元できる）", () => {
    const pubkey = "a".repeat(64);
    const href = authorHref(pubkey);
    expect(href).not.toBeNull();
    expect(href!.startsWith("/u?npub=npub1")).toBe(true);
    // クエリの npub を decode すると元の pubkey に戻る（/u 島が読む経路と一致）。
    const npub = new URLSearchParams(href!.slice(href!.indexOf("?"))).get("npub")!;
    const decoded = nip19.decode(npub);
    expect(decoded.type).toBe("npub");
    expect(decoded.data).toBe(pubkey);
  });

  it("空 pubkey は null（リンクにしない）", () => {
    expect(authorHref("")).toBeNull();
  });

  it("npub にできない不正 pubkey は null", () => {
    // 64桁 hex でない（npubEncode が throw する）→ null。
    expect(authorHref("zzz")).toBeNull();
  });
});

// テスト用の最小イベント。署名等は parsePost で参照しないので未設定で良い。
function makeEvent(overrides: Partial<NostrEvent> & { content: string }): NostrEvent {
  return {
    id: overrides.id ?? "id0",
    pubkey: overrides.pubkey ?? "pk0",
    created_at: overrides.created_at ?? 1000,
    kind: 1,
    tags: overrides.tags ?? [],
    content: overrides.content,
    sig: "",
  };
}

describe("parsePost", () => {
  it("画像 URL を抽出して imageUrl にする", () => {
    const post = parsePost(makeEvent({ content: "完食した\nhttps://image.nostr.build/abc.jpg" }));
    expect(post.imageUrl).toBe("https://image.nostr.build/abc.jpg");
    expect(post.imageUrls).toEqual(["https://image.nostr.build/abc.jpg"]);
  });

  it("caption は画像 URL を除去して trim する（連続改行は畳む）", () => {
    const post = parsePost(makeEvent({ content: "完食した #ラーメン\n\nhttps://image.nostr.build/abc.jpg" }));
    expect(post.caption).toBe("完食した #ラーメン");
  });

  it("hashtags を本文から抽出する", () => {
    const post = parsePost(makeEvent({ content: "完食 #ラーメン #ジャンクフード\nhttps://image.nostr.build/abc.png" }));
    expect(post.hashtags).toEqual(["ラーメン", "ジャンクフード"]);
  });

  it("shot_date タグから撮影日を distinct で読む（妥当な YYYY-MM-DD だけ・#324）", () => {
    const post = parsePost(
      makeEvent({
        content: "記録\nhttps://image.nostr.build/a.jpg",
        tags: [
          ["shot_date", "2024-06-15"],
          ["shot_date", "2024-06-16"],
          ["shot_date", "2024-06-15"],
          ["shot_date", "bad"],
          ["t", "hanoba"],
        ],
      }),
    );
    expect(post.shotDates).toEqual(["2024-06-15", "2024-06-16"]);
  });

  it("shot_date タグが無ければ撮影日は空（#324）", () => {
    expect(parsePost(makeEvent({ content: "記録" })).shotDates).toEqual([]);
  });

  it("新 shot_dates 位置配列を写真ごとに読む（imageUrls 同順・空/不正は null・#324）", () => {
    const post = parsePost(
      makeEvent({
        // 画像3枚。shot_dates は位置で対応（2枚目は空→null）。3枚目は配列が短く欠落→null。
        content: "成長記録\nhttps://x/a.jpg\nhttps://x/b.jpg\nhttps://x/c.jpg",
        tags: [["shot_dates", "2024-06-01", "", "2024-06-22"], ["t", "hanoba"]],
      }),
    );
    expect(post.photoShotDates).toEqual(["2024-06-01", null, "2024-06-22"]);
    // 撮影の草用 distinct は per-photo の非 null。
    expect(post.shotDates).toEqual(["2024-06-01", "2024-06-22"]);
  });

  it("shot_dates が imageUrls より短ければ足りない位置は null（#324）", () => {
    const post = parsePost(
      makeEvent({
        content: "記録\nhttps://x/a.jpg\nhttps://x/b.jpg",
        tags: [["shot_dates", "2024-06-10"]],
      }),
    );
    expect(post.photoShotDates).toEqual(["2024-06-10", null]);
  });

  it("新 shot_dates と旧 shot_date が混在しても distinct を合算する（後方互換・#324）", () => {
    const post = parsePost(
      makeEvent({
        content: "記録\nhttps://x/a.jpg",
        tags: [["shot_dates", "2024-06-01"], ["shot_date", "2024-05-20"]],
      }),
    );
    expect(post.photoShotDates).toEqual(["2024-06-01"]);
    expect(post.shotDates).toEqual(["2024-06-01", "2024-05-20"]);
  });

  it("画像 URL が無ければ imageUrl は null、caption は本文そのまま", () => {
    const post = parsePost(makeEvent({ content: "ただの一言 #食べ物" }));
    expect(post.imageUrl).toBeNull();
    expect(post.imageUrls).toEqual([]);
    expect(post.caption).toBe("ただの一言 #食べ物");
    expect(post.hashtags).toEqual(["食べ物"]);
  });

  it("空行（段落区切り）は残す（#65）", () => {
    const post = parsePost(makeEvent({ content: "一段目\n\n二段目\nhttps://image.nostr.build/a.jpg" }));
    expect(post.caption).toBe("一段目\n\n二段目");
  });

  it("空行2つ（改行3つ）は段落の間隔として残す（#351）", () => {
    const post = parsePost(makeEvent({ content: "a\n\n\nb" }));
    expect(post.caption).toBe("a\n\n\nb");
  });

  it("過剰な連続改行（4つ以上＝空行3つ以上）は空行2つに抑える（#351）", () => {
    const post = parsePost(makeEvent({ content: "a\n\n\n\n\nb" }));
    expect(post.caption).toBe("a\n\n\nb");
  });

  it("複数画像 URL は先頭を imageUrl にする", () => {
    const post = parsePost(
      makeEvent({
        content: "二枚\nhttps://image.nostr.build/a.jpg\nhttps://image.nostr.build/b.png",
      }),
    );
    expect(post.imageUrl).toBe("https://image.nostr.build/a.jpg");
    expect(post.imageUrls).toEqual(["https://image.nostr.build/a.jpg", "https://image.nostr.build/b.png"]);
    // caption からは両方の URL が消える。
    expect(post.caption).toBe("二枚");
  });

  it("クエリ付き URL も抽出する", () => {
    const post = parsePost(makeEvent({ content: "実食\nhttps://image.nostr.build/x.webp?v=2" }));
    expect(post.imageUrl).toBe("https://image.nostr.build/x.webp?v=2");
    expect(post.caption).toBe("実食");
  });

  it("二重拡張子は最後の拡張子までを 1 URL として採る（貪欲）", () => {
    const post = parsePost(makeEvent({ content: "二重\nhttps://h/x.jpg.png" }));
    expect(post.imageUrl).toBe("https://h/x.jpg.png");
    // caption に拡張子の断片（.png）が残らない。
    expect(post.caption).toBe("二重");
  });

  it("大文字拡張子・avif/gif も抽出する", () => {
    expect(parsePost(makeEvent({ content: "a https://h/x.AVIF" })).imageUrl).toBe("https://h/x.AVIF");
    expect(parsePost(makeEvent({ content: "b https://h/y.gif" })).imageUrl).toBe("https://h/y.gif");
  });

  it("id / pubkey / createdAt をイベントから写す", () => {
    const post = parsePost(makeEvent({ id: "e1", pubkey: "p1", created_at: 1700, content: "x https://h/x.jpg" }));
    expect(post.id).toBe("e1");
    expect(post.pubkey).toBe("p1");
    expect(post.createdAt).toBe(1700);
  });

  it("post_type タグから投稿種別を読む", () => {
    const post = parsePost(makeEvent({ content: "うまい", tags: [["post_type", "eat_out"]] }));
    expect(post.postType).toBe("eat_out");
  });

  it("post_type タグが無い・不正なら null（他クライアント由来等でも壊れない）", () => {
    expect(parsePost(makeEvent({ content: "x" })).postType).toBeNull();
    expect(parsePost(makeEvent({ content: "x", tags: [["post_type", "unknown"]] })).postType).toBeNull();
  });

  it("任意メタ（都道府県・ジャンル・店名・商品名・価格）をタグから読む", () => {
    const post = parsePost(
      makeEvent({
        content: "うまい",
        tags: [
          ["prefecture", "石川県"],
          ["genre", "ラーメン, 自炊"],
          ["shop", "〇〇商店"],
          ["product", "期間限定"],
          ["price", "398円"],
        ],
      }),
    );
    expect(post.meta).toEqual({
      prefecture: "石川県",
      genre: "ラーメン, 自炊",
      shop: "〇〇商店",
      product: "期間限定",
      price: "398円",
    });
  });

  it("任意メタのタグが無い項目は undefined のまま（未入力でも破綻しない）", () => {
    const post = parsePost(makeEvent({ content: "うまい" }));
    expect(post.meta).toEqual({
      prefecture: undefined,
      genre: undefined,
      shop: undefined,
      product: undefined,
      price: undefined,
    });
  });

  it("label タグから提供／PR／広告の明示ラベルを読む", () => {
    expect(parsePost(makeEvent({ content: "x", tags: [["label", "pr"]] })).label).toBe("pr");
  });

  it("label タグが無い・不正なら null（通常投稿）", () => {
    expect(parsePost(makeEvent({ content: "x" })).label).toBeNull();
    expect(parsePost(makeEvent({ content: "x", tags: [["label", "unknown"]] })).label).toBeNull();
  });

  // 価格は任意メタの自由入力文字列であって評価点ではない（順位付けに使わない・docs/spec.md）。
  // 非数値混在の文字列がそのまま（数値変換されず）読み出せることを直接確認する事故回帰。
  it("price は非数値混在文字列でも数値変換されずそのまま読み出せる", () => {
    const post = parsePost(makeEvent({ content: "うまい", tags: [["price", "¥398(税込)"]] }));
    expect(post.meta?.price).toBe("¥398(税込)");
  });
});

describe("mergePostsById", () => {
  function p(id: string, createdAt: number, meta?: FeedPost["meta"]): FeedPost {
    return { id, pubkey: "pk", createdAt, caption: "", imageUrls: [], imageUrl: null, hashtags: [], shotDates: [], meta };
  }

  it("id で重複除去する（最初の出現を採用）", () => {
    const merged = mergePostsById([p("a", 1)], [p("a", 1), p("b", 2)]);
    expect(merged.map((x) => x.id)).toEqual(["b", "a"]);
  });

  it("createdAt 降順に並べる", () => {
    const merged = mergePostsById([p("a", 1), p("c", 3), p("b", 2)]);
    expect(merged.map((x) => x.id)).toEqual(["c", "b", "a"]);
  });

  it("空入力で空配列", () => {
    expect(mergePostsById()).toEqual([]);
    expect(mergePostsById([], [])).toEqual([]);
  });

  // 事故回帰: meta.price は並べ替えキーに使わない（価格は評価点でも並び順の入力でもない）。
  // 数値として見れば price の大小で逆順になるはずの2件を用意し、実際は createdAt 降順のまま
  // （price に一切影響されない）ことを確認する。
  it("meta.price の値に関わらず createdAt 降順のみで並ぶ（価格は並べ替えキーではない）", () => {
    const merged = mergePostsById([
      p("cheap-but-new", 2, { price: "100円" }),
      p("expensive-but-old", 1, { price: "9999円" }),
    ]);
    expect(merged.map((x) => x.id)).toEqual(["cheap-but-new", "expensive-but-old"]);
  });
});

describe("filterByHashtag", () => {
  function p(id: string, hashtags: string[]): FeedPost {
    return { id, pubkey: "pk", createdAt: 1, caption: "", imageUrls: [], imageUrl: null, hashtags, shotDates: [] };
  }
  const posts = [p("a", ["ラーメン", "ジャンクフード"]), p("b", ["食べ物"]), p("c", ["Ramen"])];

  it("タグを含む投稿だけ返す", () => {
    expect(filterByHashtag(posts, "ジャンクフード").map((x) => x.id)).toEqual(["a"]);
  });

  it("含まないタグは空", () => {
    expect(filterByHashtag(posts, "うどん")).toEqual([]);
  });

  it("大小無視で一致する", () => {
    expect(filterByHashtag(posts, "ramen").map((x) => x.id)).toEqual(["c"]);
    expect(filterByHashtag(posts, "RAMEN").map((x) => x.id)).toEqual(["c"]);
  });
});

describe("relativeTime", () => {
  it("1 分未満はたった今", () => {
    expect(relativeTime(1000, 1000, "ja")).toBe("たった今");
    expect(relativeTime(1000, 1059, "ja")).toBe("たった今");
  });

  it("分前（境界 60 秒）", () => {
    expect(relativeTime(0, 60, "ja")).toBe("1分前");
    expect(relativeTime(0, 3 * 60, "ja")).toBe("3分前");
    expect(relativeTime(0, 59 * 60 + 59, "ja")).toBe("59分前");
  });

  it("時間前（境界 3600 秒）", () => {
    expect(relativeTime(0, 3600, "ja")).toBe("1時間前");
    expect(relativeTime(0, 5 * 3600, "ja")).toBe("5時間前");
    expect(relativeTime(0, 23 * 3600 + 3599, "ja")).toBe("23時間前");
  });

  it("日前（境界 86400 秒）", () => {
    expect(relativeTime(0, 86400, "ja")).toBe("1日前");
    expect(relativeTime(0, 7 * 86400, "ja")).toBe("7日前");
  });

  it("未来はたった今に丸める", () => {
    expect(relativeTime(2000, 1000, "ja")).toBe("たった今");
  });
});
