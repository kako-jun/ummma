import { describe, expect, it } from "vitest";
import {
  buildDeletionEvent,
  buildNip98AuthEvent,
  buildNoteTemplate,
  buildProfileEvent,
  buildReactionTemplate,
  buildReplyTemplate,
} from "./events.ts";

describe("buildDeletionEvent", () => {
  it("kind=5 で対象イベントを e タグに列挙する", () => {
    const t = buildDeletionEvent(["aaa", "bbb"], "", 1700000000);
    expect(t.kind).toBe(5);
    expect(t.tags).toEqual([
      ["e", "aaa"],
      ["e", "bbb"],
    ]);
    expect(t.content).toBe("");
  });

  it("対象が空なら throw", () => {
    expect(() => buildDeletionEvent([])).toThrow();
  });
});

describe("buildProfileEvent", () => {
  it("kind=0 で content に name の JSON を入れる", () => {
    const t = buildProfileEvent({ name: "  カコ栽培家  " }, 1700000000);
    expect(t.kind).toBe(0);
    expect(JSON.parse(t.content)).toEqual({ name: "カコ栽培家" });
    expect(t.tags).toEqual([]);
  });

  it("picture/about/websites を載せる（websites は [{url}] 形式）", () => {
    const t = buildProfileEvent(
      {
        name: "カコ",
        picture: "  https://img.example/a.png  ",
        about: "  植物すき  ",
        websites: ["https://github.com/kako-jun", "  ", "https://llll-ll.com"],
      },
      1700000000,
    );
    expect(JSON.parse(t.content)).toEqual({
      name: "カコ",
      picture: "https://img.example/a.png",
      about: "植物すき",
      websites: [{ url: "https://github.com/kako-jun" }, { url: "https://llll-ll.com" }],
    });
  });

  it("空（trim後）の付加項目は JSON に入れない", () => {
    const t = buildProfileEvent({ name: "カコ", picture: "  ", about: "", websites: ["", "  "] });
    expect(JSON.parse(t.content)).toEqual({ name: "カコ" });
  });

  it("http(s) でない picture/websites は落とす（危険スキーム・壊れURL防止）", () => {
    const t = buildProfileEvent({
      name: "カコ",
      picture: "javascript:alert(1)",
      websites: ["data:text/html,x", "ftp://foo", "/relative", "https://ok.example"],
    });
    expect(JSON.parse(t.content)).toEqual({ name: "カコ", websites: [{ url: "https://ok.example" }] });
  });

  it("空名は throw", () => {
    expect(() => buildProfileEvent({ name: "   " })).toThrow();
  });
});

describe("buildNoteTemplate", () => {
  it("kind=1 で自動タグ＋投稿種別タグを付ける（本文 # は t タグ化しない）", () => {
    const t = buildNoteTemplate({ caption: "うまい #ラーメン", postType: "eat_out", createdAt: 1700000000 });
    expect(t.kind).toBe(1);
    expect(t.tags).toEqual([
      ["t", "mypace"],
      ["t", "ummma"],
      ["client", "ummma"],
      ["post_type", "eat_out"],
    ]);
    // 本文の #ラーメン は content に残るだけで、t タグには出ない
    expect(t.tags.some((tag) => tag[0] === "t" && tag[1] === "ラーメン")).toBe(false);
  });

  it("投稿種別が不正なら throw する", () => {
    // @ts-expect-error 不正な種別を渡すテスト
    expect(() => buildNoteTemplate({ caption: "x", postType: "unknown" })).toThrow();
  });

  it("画像 URL をインラインのプレーン URL で content に連結する（自動併記はしない）", () => {
    const t = buildNoteTemplate({
      caption: "うまい #ラーメン",
      postType: "eat_out",
      imageUrls: ["https://image.nostr.build/xxx.jpg"],
      createdAt: 1700000000,
    });
    expect(t.content).toBe("うまい #ラーメン\nhttps://image.nostr.build/xxx.jpg");
  });

  it("任意メタ（都道府県・ジャンル・店名・商品名・価格）を trim してタグに載せる", () => {
    const t = buildNoteTemplate({
      caption: "うまい",
      postType: "bought",
      meta: { prefecture: " 石川県 ", genre: "ラーメン, 冷凍食品", shop: " 〇〇商店 ", product: " 期間限定 ", price: " 398円 " },
      createdAt: 1700000000,
    });
    expect(t.tags).toContainEqual(["prefecture", "石川県"]);
    expect(t.tags).toContainEqual(["genre", "ラーメン, 冷凍食品"]);
    expect(t.tags).toContainEqual(["shop", "〇〇商店"]);
    expect(t.tags).toContainEqual(["product", "期間限定"]);
    expect(t.tags).toContainEqual(["price", "398円"]);
  });

  it("任意メタが未入力（空文字・空白のみ）ならタグを載せない", () => {
    const t = buildNoteTemplate({
      caption: "うまい",
      postType: "made",
      meta: { prefecture: "", genre: "   " },
      createdAt: 1700000000,
    });
    expect(t.tags.some((tag) => tag[0] === "prefecture")).toBe(false);
    expect(t.tags.some((tag) => tag[0] === "genre")).toBe(false);
  });

  it("meta 省略時もタグは破綻しない", () => {
    const t = buildNoteTemplate({ caption: "うまい", postType: "drink" });
    expect(t.tags.some((tag) => ["prefecture", "genre", "shop", "product", "price"].includes(tag[0] ?? ""))).toBe(
      false,
    );
  });

  it("提供／PR／広告の明示ラベルをタグに載せる", () => {
    const t = buildNoteTemplate({ caption: "モニター投稿", postType: "bought", label: "pr", createdAt: 1700000000 });
    expect(t.tags).toContainEqual(["label", "pr"]);
  });

  it("ラベル未指定なら label タグを付けない（通常投稿）", () => {
    const t = buildNoteTemplate({ caption: "うまい", postType: "made" });
    expect(t.tags.some((tag) => tag[0] === "label")).toBe(false);
  });

  it("写真ごとの撮影日を位置配列タグ shot_dates に載せる（imageUrls 順・無い位置は空文字・#324）", () => {
    const t = buildNoteTemplate({
      caption: "記録",
      postType: "made",
      // 3枚目は不正→""、null→""。位置は imageUrls と1:1。
      photoShotDates: ["2024-06-15", null, "2024/06/17", "2024-06-22"],
      createdAt: 1700000000,
    });
    const shot = t.tags.find((tag) => tag[0] === "shot_dates");
    expect(shot).toEqual(["shot_dates", "2024-06-15", "", "", "2024-06-22"]);
    // 自動タグは保つ。
    expect(t.tags).toContainEqual(["t", "ummma"]);
  });

  it("末尾の空（日付の無い末尾写真）は落とす＝読み側は足りない位置を null 扱い（#324）", () => {
    const t = buildNoteTemplate({
      caption: "記録",
      postType: "made",
      photoShotDates: ["2024-06-15", null, null],
    });
    const shot = t.tags.find((tag) => tag[0] === "shot_dates");
    expect(shot).toEqual(["shot_dates", "2024-06-15"]);
  });

  it("撮影日が1つも無ければ shot_dates タグは付けない（#324）", () => {
    expect(
      buildNoteTemplate({ caption: "記録", postType: "made" }).tags.some((tag) => tag[0] === "shot_dates"),
    ).toBe(false);
    expect(
      buildNoteTemplate({ caption: "記録", postType: "made", photoShotDates: [null, null] }).tags.some(
        (tag) => tag[0] === "shot_dates",
      ),
    ).toBe(false);
  });

  it("複数の画像 URL を改行で連結する（caption の後）", () => {
    const t = buildNoteTemplate({
      caption: "成長記録",
      postType: "made",
      imageUrls: ["https://image.nostr.build/a.jpg", "https://image.nostr.build/b.jpg"],
    });
    expect(t.content).toBe("成長記録\nhttps://image.nostr.build/a.jpg\nhttps://image.nostr.build/b.jpg");
  });

  it("imageUrls 省略時は caption（trim 済み）のみ", () => {
    const t = buildNoteTemplate({ caption: "  つくった  ", postType: "made" });
    expect(t.content).toBe("つくった");
  });

  it("imageUrls が空配列なら caption のみ", () => {
    const t = buildNoteTemplate({ caption: "一言だけ", postType: "made", imageUrls: [] });
    expect(t.content).toBe("一言だけ");
  });

  it("createdAt を反映する", () => {
    const t = buildNoteTemplate({ caption: "x", postType: "made", createdAt: 1234567890 });
    expect(t.created_at).toBe(1234567890);
  });

  it("createdAt 省略時は現在時刻（秒）を入れる", () => {
    const before = Math.floor(Date.now() / 1000);
    const t = buildNoteTemplate({ caption: "x", postType: "made" });
    const after = Math.floor(Date.now() / 1000);
    expect(t.created_at).toBeGreaterThanOrEqual(before);
    expect(t.created_at).toBeLessThanOrEqual(after);
  });

  it("空の caption は throw する（味本文必須）", () => {
    expect(() => buildNoteTemplate({ caption: "", postType: "made" })).toThrow();
  });

  it("空白のみの caption は throw する", () => {
    expect(() => buildNoteTemplate({ caption: "   \n\t ", postType: "made" })).toThrow();
  });
});

describe("buildReplyTemplate", () => {
  it("kind=1・content は trim・親を e タグの root に印付ける（#142）", () => {
    const t = buildReplyTemplate("  いい色ですね  ", "parent123", 1700000000);
    expect(t.kind).toBe(1);
    expect(t.content).toBe("いい色ですね");
    expect(t.created_at).toBe(1700000000);
    expect(t.tags).toEqual([
      ["e", "parent123", "", "root"],
      ["t", "mypace"],
      ["client", "ummma"],
    ]);
  });

  it("p タグ（@呼びかけ）を一切付けない（仕様・#142）", () => {
    const t = buildReplyTemplate("こんにちは", "parent123");
    expect(t.tags.some((tag) => tag[0] === "p")).toBe(false);
  });

  it("t:ummma を付けない（コメントは ummma フィード/タグ集計を汚さない・#142）", () => {
    const t = buildReplyTemplate("コメント", "parent123");
    expect(t.tags.some((tag) => tag[0] === "t" && tag[1] === "ummma")).toBe(false);
    // mypace と client は付く。
    expect(t.tags.some((tag) => tag[0] === "t" && tag[1] === "mypace")).toBe(true);
    expect(t.tags.some((tag) => tag[0] === "client" && tag[1] === "ummma")).toBe(true);
  });

  it("createdAt 省略時は現在時刻（秒）を入れる", () => {
    const before = Math.floor(Date.now() / 1000);
    const t = buildReplyTemplate("x", "parent123");
    const after = Math.floor(Date.now() / 1000);
    expect(t.created_at).toBeGreaterThanOrEqual(before);
    expect(t.created_at).toBeLessThanOrEqual(after);
  });

  it("空（空白のみ）の content は throw する", () => {
    expect(() => buildReplyTemplate("", "parent123")).toThrow();
    expect(() => buildReplyTemplate("   \n\t ", "parent123")).toThrow();
  });

  it("parentEventId が空なら throw する", () => {
    expect(() => buildReplyTemplate("コメント", "")).toThrow();
  });
});

describe("buildReactionTemplate", () => {
  it("標準 NIP-25 の kind・content・対象 e/p・時刻を構築する", () => {
    expect(buildReactionTemplate("event123", "author456", 1700000000)).toEqual({
      kind: 7,
      created_at: 1700000000,
      tags: [
        ["e", "event123"],
        ["p", "author456"],
      ],
      content: "+",
    });
  });

  it("createdAt 省略時は現在時刻（秒）を入れる", () => {
    const before = Math.floor(Date.now() / 1000);
    const t = buildReactionTemplate("event123", "author456");
    const after = Math.floor(Date.now() / 1000);
    expect(t.created_at).toBeGreaterThanOrEqual(before);
    expect(t.created_at).toBeLessThanOrEqual(after);
  });

  it("対象イベント id が空なら throw する", () => {
    expect(() => buildReactionTemplate("", "author456")).toThrow();
  });

  it("対象投稿者 pubkey が空なら throw する", () => {
    expect(() => buildReactionTemplate("event123", "")).toThrow();
  });
});

describe("buildNip98AuthEvent", () => {
  it("kind=27235・u/method タグ・content 空で構築する", () => {
    const t = buildNip98AuthEvent("https://nostr.build/api/v2/upload/files", "POST", 1700000000);
    expect(t.kind).toBe(27235);
    expect(t.tags).toEqual([
      ["u", "https://nostr.build/api/v2/upload/files"],
      ["method", "POST"],
    ]);
    expect(t.content).toBe("");
    expect(t.created_at).toBe(1700000000);
  });
});
