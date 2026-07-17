import { describe, expect, it } from "vitest";
import {
  captionHasTag,
  detectHashtagQuery,
  filterHashtagCandidates,
  insertTag,
  removeTag,
} from "./hashtag-complete.ts";

describe("removeTag", () => {
  it("末尾のタグを外し、末尾空白は1つ保つ", () => {
    expect(removeTag("#ジャンクフード #ラーメン #二郎系 ", "二郎系")).toBe("#ジャンクフード #ラーメン ");
  });

  it("中間のタグを外して二重空白を残さない", () => {
    expect(removeTag("メモ #ジャンクフード #ラーメン ", "ジャンクフード")).toBe("メモ #ラーメン ");
  });

  it("先頭 # 付き・内部空白入りの引数でも外せる（直後の空白を1つ畳む）", () => {
    // 先頭タグの直後の空白を1つ食うので散文に先頭の余分なスペースは残らない。
    expect(removeTag("#我が家_の味 です", "#我が家 の味")).toBe("です");
  });

  it("語の一部には誤爆しない", () => {
    expect(removeTag("#二郎系ス ", "二郎系")).toBe("#二郎系ス ");
  });

  it("無関係な散文の連続スペースは畳まない", () => {
    expect(removeTag("hello  world #ラーメン ", "ラーメン")).toBe("hello  world ");
  });

  it("タグ行の最後の1つを外したら散文末尾に改行・空白を残さない", () => {
    // 全タグ消去なのでぶら下がり改行＋空白を畳んで散文だけに戻す（末尾空白も残さない）。
    expect(removeTag("実食\n#ラーメン ", "ラーメン")).toBe("実食");
  });

  it("空行（\\n\\n）区切りの最後のタグを外したら空行ごと畳んで散文だけにする（#282）", () => {
    // insertTag が散文とタグ群を空行で分けるので、最後のタグを外すと "実食\n\n" が残る。
    // 連続改行をまとめて畳んで "実食" にする（"実食\n" を残さない）。
    expect(removeTag("実食\n\n#ラーメン ", "ラーメン")).toBe("実食");
  });

  it("空行（\\n\\n）区切りのタグ群に兄弟が残るなら空行（タグ行）は保つ（#282）", () => {
    expect(removeTag("我が家の味\n\n#ジャンクフード #ラーメン ", "ラーメン")).toBe("我が家の味\n\n#ジャンクフード ");
  });

  it("空行（\\n\\n）区切りの先頭タグを外しても空行は保つ（#282 回帰）", () => {
    // 散文と \n\n で隣接する先頭タグを外すとき、区切りの2つ目の \n を消費して
    // "本文\n #ラーメン " に半壊しないこと。先頭/中間/末尾どのタグを外しても \n\n を保つ。
    expect(removeTag("本文\n\n#ジャンクフード #ラーメン ", "ジャンクフード")).toBe("本文\n\n#ラーメン ");
  });

  it("空行区切りの中間タグを外しても空行・スペースが正常（#282 回帰）", () => {
    expect(removeTag("本文\n\n#ジャンクフード #ラーメン #二郎系 ", "ラーメン")).toBe("本文\n\n#ジャンクフード #二郎系 ");
  });

  it("空行区切りのタグ群を先頭から順にカスケード除去しても区切りを保つ（#282 回帰）", () => {
    // tagsToUnpick は [品種, 属, カテゴリ] 順を返し、Composer が順に removeTag する。
    // 先頭が属→カテゴリと繰り上がって先頭タグになっても、残りがある限り \n\n を壊さない。
    let c = "本文\n\n#唐揚げ #ザンギ #ラーメン #二郎系 ";
    c = removeTag(c, "唐揚げ");
    expect(c).toBe("本文\n\n#ザンギ #ラーメン #二郎系 ");
    c = removeTag(c, "ザンギ");
    expect(c).toBe("本文\n\n#ラーメン #二郎系 ");
    c = removeTag(c, "ラーメン");
    expect(c).toBe("本文\n\n#二郎系 ");
    c = removeTag(c, "二郎系");
    expect(c).toBe("本文"); // 全タグ消去で空行ごと畳んで散文だけに戻る
  });

  it("タグ行に兄弟が残るなら改行（タグ行）は保つ", () => {
    expect(removeTag("実食\n#ラーメン #唐揚げ ", "唐揚げ")).toBe("実食\n#ラーメン ");
  });

  it("散文中の改行は #タグ を含まないので触れない", () => {
    expect(removeTag("一行目\n二行目 #ラーメン ", "ラーメン")).toBe("一行目\n二行目 ");
  });

  it("全タグ消去で末尾が改行＋空白／タブなら散文だけに畳む（collapse 分岐）", () => {
    // 末尾のタグを外して末尾行が空白だけになった構成。改行＋前後の空白/タブをまとめて畳む。
    expect(removeTag("実食\n#ラーメン\n  ", "ラーメン")).toBe("実食"); // 改行+複数空白
    expect(removeTag("実食\n#ラーメン\n\t", "ラーメン")).toBe("実食"); // 改行+タブ
    expect(removeTag("実食 #ラーメン\n", "ラーメン")).toBe("実食"); // 行内タグ＋末尾改行
  });

  it("全タグ消去でタグ直後がタブ/空白だけでも散文だけに畳む（末尾空白を残さない）", () => {
    // タグを外すと末尾は改行＋空白/タブ。最後のタグなので畳んで散文だけに戻す。
    expect(removeTag("実食\n#ラーメン\t", "ラーメン")).toBe("実食");
    expect(removeTag("実食\n#ラーメン   ", "ラーメン")).toBe("実食");
  });

  it("兄弟が残るタグ行はタブ・複数空白が末尾でも改行を保ち末尾空白は1つに正規化", () => {
    // 兄弟（#ラーメン）が末尾行に残るので空タグ行ではない＝改行は畳まない。
    // 除去は #唐揚げ の直後のタブを1つ飲むので、残るのは #ラーメン の末尾スペース1つ。
    expect(removeTag("実食\n#ラーメン #唐揚げ\t", "唐揚げ")).toBe("実食\n#ラーメン ");
  });

  it("無ければそのまま・insertTag と往復で戻る", () => {
    expect(removeTag("#ラーメン ", "唐揚げ")).toBe("#ラーメン ");
    const added = insertTag("メモ", "ラーメン");
    expect(captionHasTag(removeTag(added, "ラーメン"), "ラーメン")).toBe(false);
  });
});

describe("captionHasTag", () => {
  it("独立した #タグ が含まれれば true（大小無視）", () => {
    expect(captionHasTag("今日は #二郎系 が届いた", "二郎系")).toBe(true);
    expect(captionHasTag("#Ramen 最高", "ramen")).toBe(true);
  });

  it("先頭 # 付き・内部空白入りの引数も正規化して判定する", () => {
    expect(captionHasTag("#我が家_の味 です", "#我が家 の味")).toBe(true);
  });

  it("部分一致（語の一部）では true にしない", () => {
    expect(captionHasTag("#二郎系ス", "二郎系")).toBe(false);
    expect(captionHasTag("a二郎系", "二郎系")).toBe(false);
  });

  it("含まれなければ false。空タグも false", () => {
    expect(captionHasTag("#ラーメン", "唐揚げ")).toBe(false);
    expect(captionHasTag("#ラーメン", "  ")).toBe(false);
  });

  it("insertTag と整合（入れた直後は true）", () => {
    const c = insertTag("メモ", "手羽先");
    expect(captionHasTag(c, "手羽先")).toBe(true);
  });
});

describe("insertTag", () => {
  it("空の本文には #タグ と末尾空白を入れる", () => {
    expect(insertTag("", "ラーメン")).toBe("#ラーメン ");
  });

  it("散文の末尾には空行（\\n\\n）で分けてタグ行を作る（#282）", () => {
    expect(insertTag("完食", "ラーメン")).toBe("完食\n\n#ラーメン ");
    expect(insertTag("実食", "ラーメン")).toBe("実食\n\n#ラーメン ");
  });

  it("散文が改行1つで終わっていれば改行を1つ足して空行にする（#282）", () => {
    expect(insertTag("完食\n", "ラーメン")).toBe("完食\n\n#ラーメン ");
  });

  it("散文が既に空行（\\n\\n）で終わっていれば改行を足さない（#282）", () => {
    expect(insertTag("完食\n\n", "ラーメン")).toBe("完食\n\n#ラーメン ");
  });

  it("末尾行が既にタグ行なら同じ行にスペース区切りで積む（空行は増やさない）", () => {
    expect(insertTag("実食\n\n#ラーメン ", "唐揚げ")).toBe("実食\n\n#ラーメン #唐揚げ ");
    expect(insertTag("#ラーメン", "唐揚げ")).toBe("#ラーメン #唐揚げ ");
  });

  it("タグ行が空白で終わっていれば二重空白にしない", () => {
    expect(insertTag("#ラーメン ", "唐揚げ")).toBe("#ラーメン #唐揚げ ");
  });

  it("散文に対しカテゴリ→属→品種の順で3連挿入すると1本のタグ行に積む（空行は1つだけ・#282）", () => {
    // ピッカーの品種選択（#カテゴリ→#属→#品種 の順で onPick 3回）に相当。
    // 1回目で散文と空行（\n\n）で分かれ、2・3回目は末尾タグ行へスペースで継続する（空行は増やさない）。
    let c = "我が家の味";
    c = insertTag(c, "ジャンクフード");
    expect(c).toBe("我が家の味\n\n#ジャンクフード ");
    c = insertTag(c, "ラーメン");
    expect(c).toBe("我が家の味\n\n#ジャンクフード #ラーメン ");
    c = insertTag(c, "二郎系");
    expect(c).toBe("我が家の味\n\n#ジャンクフード #ラーメン #二郎系 ");
  });

  it("品種選択の 属→品種 2連挿入で属は重複しない（#181 #属 #品種 を入れる根拠）", () => {
    // TagPicker.pick は onPick(属)→onPick(品種) の順で2回呼ぶ（#181）。本文側の insertTag が
    // 順に通る。属が本文に未在なら #属 が入り、続けて #品種 が同じタグ行に積まれる。
    let c = "今日の一品";
    c = insertTag(c, "唐揚げ");
    expect(c).toBe("今日の一品\n\n#唐揚げ ");
    c = insertTag(c, "ザンギ");
    expect(c).toBe("今日の一品\n\n#唐揚げ #ザンギ ");
  });

  it("属が既に本文にある状態で品種選択しても属を二重に足さない（#181 二重挿入防止）", () => {
    // 別の品種を選んで既に #唐揚げ がある所へ、再度 onPick(属)→onPick(品種) が来ても
    // 属は重複しない＝同属の2品種目を入れても #属 は1つ。
    const base = "#唐揚げ #ザンギ ";
    expect(insertTag(base, "唐揚げ")).toBe(base); // 属は据え置き（二重挿入防止）
    expect(insertTag(insertTag(base, "唐揚げ"), "手羽先")).toBe(
      "#唐揚げ #ザンギ #手羽先 ",
    );
  });

  it("文字種（英・かな・CJK）いずれの散文でも空行で分けてタグ行を作る（#282）", () => {
    expect(insertTag("cooking", "Ramen")).toBe("cooking\n\n#Ramen ");
    expect(insertTag("たべたよ", "うどん")).toBe("たべたよ\n\n#うどん ");
    expect(insertTag("完食", "ジャンクフード")).toBe("完食\n\n#ジャンクフード ");
  });

  it("タグ行がタブで終わっていても二重空白にせずそのまま継続する", () => {
    // 継続判定は /\s$/ なのでタブ末尾でも区切りを足さない（タブ＝既存の区切り扱い）。
    expect(insertTag("#ラーメン\t", "唐揚げ")).toBe("#ラーメン\t#唐揚げ ");
  });

  it("タグ内のスペースはアンダースコアにする", () => {
    expect(insertTag("", "Pad Thai")).toBe("#Pad_Thai ");
  });

  it("先頭 # は除去して付け直す", () => {
    expect(insertTag("", "#たこ焼き")).toBe("#たこ焼き ");
  });

  it("既にあるタグは二重に足さない（大小無視）", () => {
    expect(insertTag("#ラーメン ", "ラーメン")).toBe("#ラーメン ");
    expect(insertTag("my #Ramen here", "ramen")).toBe("my #Ramen here");
  });

  it("空タグは本文をそのまま返す", () => {
    expect(insertTag("x", "   ")).toBe("x");
  });
});

describe("detectHashtagQuery", () => {
  it("キャレット直前の #語 を検出する", () => {
    const text = "完食した #ラー";
    const result = detectHashtagQuery(text, text.length);
    expect(result).toEqual({ query: "ラー", start: text.indexOf("#") });
  });

  it("英字の #語 を検出する", () => {
    const text = "nice #ram";
    const result = detectHashtagQuery(text, text.length);
    expect(result).toEqual({ query: "ram", start: 5 });
  });

  it("先頭の # も検出する", () => {
    const text = "#ramen";
    const result = detectHashtagQuery(text, text.length);
    expect(result).toEqual({ query: "ramen", start: 0 });
  });

  it("# 直後（語が空）も query='' で検出する", () => {
    const text = "今日は #";
    const result = detectHashtagQuery(text, text.length);
    expect(result).toEqual({ query: "", start: text.indexOf("#") });
  });

  it("キャレットが語の途中なら、その時点までの query を返す", () => {
    const text = "#ramen です";
    // "#ra" の直後（index 3）にキャレットがある場合
    const result = detectHashtagQuery(text, 3);
    expect(result).toEqual({ query: "ra", start: 0 });
  });

  it("語中の # は検出しない（a#b は非該当）", () => {
    const text = "a#b";
    expect(detectHashtagQuery(text, text.length)).toBeNull();
  });

  it("# の後に空白が来たら（トークン外）検出しない", () => {
    const text = "#ramen ";
    expect(detectHashtagQuery(text, text.length)).toBeNull();
  });

  it("# が無ければ null", () => {
    const text = "ただの一言";
    expect(detectHashtagQuery(text, text.length)).toBeNull();
  });

  it("複数タグでもキャレット直前のものを返す", () => {
    const text = "#ラーメン #唐";
    const result = detectHashtagQuery(text, text.length);
    expect(result).toEqual({ query: "唐", start: text.lastIndexOf("#") });
  });
});

describe("filterHashtagCandidates", () => {
  const pool = ["ラーメン", "ラーメン二郎", "唐揚げ", "Ramen", "ramyeon", "自炊"];

  it("前方一致でフィルタする", () => {
    expect(filterHashtagCandidates(pool, "ラーメン")).toEqual(["ラーメン", "ラーメン二郎"]);
  });

  it("大小文字を無視して照合し、表示は元の綴り", () => {
    expect(filterHashtagCandidates(pool, "ram")).toEqual(["Ramen", "ramyeon"]);
  });

  it("query が空なら全件（重複除去後）を limit まで返す", () => {
    const result = filterHashtagCandidates(["a", "b", "c"], "");
    expect(result).toEqual(["a", "b", "c"]);
  });

  it("大小違いの重複を除去する（最初の綴りを採用）", () => {
    const result = filterHashtagCandidates(["Aga", "aga", "AGA"], "ag");
    expect(result).toEqual(["Aga"]);
  });

  it("limit を超えない", () => {
    const big = Array.from({ length: 50 }, (_, i) => `tag${i}`);
    expect(filterHashtagCandidates(big, "tag", 8)).toHaveLength(8);
  });

  it("一致しなければ空配列", () => {
    expect(filterHashtagCandidates(pool, "xyz")).toEqual([]);
  });
});
