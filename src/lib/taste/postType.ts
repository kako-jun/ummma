// 投稿種別（定義・不変）。UMMMA! 固有の味覚ログ層（taste/・docs/architecture.md）。
// hanoba の品種／成長ステージに代わる、UMMMA! の食べ物記録種別。
// 規律（dev-doctrine 規律2）: これは「定義」であって、味本文・反応などの「データ」とは別レイヤに保つ。

/** 投稿種別。順序は docs/spec.md の記載順（「買って食べた」「飲んだ」が特に強い領域）。 */
export const POST_TYPES = ["made", "eat_out", "bought", "drink"] as const;

export type PostType = (typeof POST_TYPES)[number];

/** 任意の値が投稿種別かを判定する（Nostr タグ由来の文字列の検証用）。 */
export function isPostType(value: unknown): value is PostType {
  return typeof value === "string" && (POST_TYPES as readonly string[]).includes(value);
}
