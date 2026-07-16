import { describe, expect, it } from "vitest";
import { addGenreToken, joinGenreTokens, parseGenreTokens, removeGenreToken } from "./genre.ts";

describe("parseGenreTokens", () => {
  it("カンマ区切りをトークン配列にする", () => {
    expect(parseGenreTokens("ラーメン, 自炊")).toEqual(["ラーメン", "自炊"]);
  });

  it("全角カンマ・読点も区切りとして扱う", () => {
    expect(parseGenreTokens("ラーメン、自炊，中華")).toEqual(["ラーメン", "自炊", "中華"]);
  });

  it("空トークン・重複を除く", () => {
    expect(parseGenreTokens("ラーメン,, ラーメン ,自炊")).toEqual(["ラーメン", "自炊"]);
  });

  it("空文字は空配列", () => {
    expect(parseGenreTokens("")).toEqual([]);
    expect(parseGenreTokens("   ")).toEqual([]);
  });
});

describe("joinGenreTokens", () => {
  it("「, 」区切りで結合する", () => {
    expect(joinGenreTokens(["ラーメン", "自炊"])).toBe("ラーメン, 自炊");
  });
  it("空配列は空文字", () => {
    expect(joinGenreTokens([])).toBe("");
  });
});

describe("addGenreToken", () => {
  it("既存の値にタグを1つ足す", () => {
    expect(addGenreToken("ラーメン", "自炊")).toBe("ラーメン, 自炊");
  });
  it("空の値に足す", () => {
    expect(addGenreToken("", "ラーメン")).toBe("ラーメン");
  });
  it("既に含まれるタグは重複させない", () => {
    expect(addGenreToken("ラーメン, 自炊", "ラーメン")).toBe("ラーメン, 自炊");
  });
  it("空白のみのタグは無視する", () => {
    expect(addGenreToken("ラーメン", "   ")).toBe("ラーメン");
  });
});

describe("removeGenreToken", () => {
  it("指定タグを外す", () => {
    expect(removeGenreToken("ラーメン, 自炊, 中華", "自炊")).toBe("ラーメン, 中華");
  });
  it("最後の1つを外すと空文字になる", () => {
    expect(removeGenreToken("ラーメン", "ラーメン")).toBe("");
  });
  it("含まれないタグの削除は無変化", () => {
    expect(removeGenreToken("ラーメン", "中華")).toBe("ラーメン");
  });
});
