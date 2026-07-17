// タグ関連の純粋関数。
//
// 確定済みの契約（hanoba DESIGN §6 を継承・plantstr 相互運用タグは削除）:
//   自動付与タグは [["t","mypace"],["t","ummma"],["client","ummma"]]（この順序）。
//   コミュニティ・ハッシュタグの自動付与であって、本文の # を t タグ化するルールではない。
//   本文の #ハッシュタグは依然 t タグ化しない（別軸のルール・独自化禁止）。
//   集約（読み取り）の二段構え検索は #3/#4 の責務でここには無い（書き込み側だけ）。

import { CLIENT_NAME, TAG_MYPACE, TAG_UMMMA } from "./constants.ts";

/**
 * 全投稿に自動付与するタグを返す。
 * 厳密にこの順序: [["t","mypace"],["t","ummma"],["client","ummma"]]。
 * 本文の # は一切含めない。
 */
export function buildAutoTags(): string[][] {
  return [
    ["t", TAG_MYPACE],
    ["t", TAG_UMMMA],
    ["client", CLIENT_NAME],
  ];
}

/**
 * 本文中の #ハッシュタグを抽出する（読み取り用＝#3/#4 のナビ・補完用）。
 * 抽出のみで t タグ化はしない。
 *
 * - 先頭または空白・引用記号（>）の直後の `#` に続く語を拾う
 * - 文字種: 英数・`_`・ラテン拡張・ひらがな・カタカナ・CJK
 * - 大小文字はそのまま保持
 * - 出現順を保ち、重複は除去する
 *
 * 正規表現は mypace 同等。
 */
export function extractHashtags(content: string): string[] {
  const re = /(^|[\s>])#([a-zA-Z0-9_À-ſ぀-ゟ゠-ヿ一-龯]+)/g;
  const seen = new Set<string>();
  const result: string[] = [];
  for (const match of content.matchAll(re)) {
    const tag = match[2];
    if (tag === undefined) continue;
    if (seen.has(tag)) continue;
    seen.add(tag);
    result.push(tag);
  }
  return result;
}

/**
 * 本文から #ハッシュタグ部分だけを取り除いた「読む本文」を返す（表示用・#34/#40）。
 * タグはフィードカードの別UI（右の縦列）に並べるため、本文テキストからは消す。
 *
 * - extractHashtags と同じ規則で `#タグ` を除去（先頭の区切り文字 `\s`/`>` は残す）。
 * - 除去で生じた行内の連続スペースは 1 つに、行頭行末スペースは除去。
 * - 空行（段落区切り）は**空行2つ**まで残し、前後を trim（parsePost の caption 整形に合わせる・#428）。
 */
export function stripHashtags(content: string): string {
  const re = /(^|[\s>])#([a-zA-Z0-9_À-ſ぀-ゟ゠-ヿ一-龯]+)/g;
  return content
    .replace(re, (_full, lead: string) => lead)
    // 除去で生じた連続スペース（全角 U+3000 含む）を 1 つに、行頭行末の空白も除く。
    .replace(/[ \t　]{2,}/g, " ")
    .replace(/[ \t　]*\n[ \t　]*/g, "\n")
    // 空行（段落区切り）は**空行2つ**まで残す（parsePost と同じ上限・#428）。過剰な連続改行
    // （4つ以上）だけ空行2つに抑える。kako-jun「空行2つ以上入れたら実際に空行2つぶん空ける」。
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}
