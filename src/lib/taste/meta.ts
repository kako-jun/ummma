// 任意メタ（都道府県・ジャンル・店名・商品名・価格）の型（定義・不変）。UMMMA! 固有の味覚ログ層（taste/）。
//
// 価格は任意メタであって評価点ではない（順位付けの入力に使わない・docs/spec.md「コアの製品規律」）。
// ジャンルは自由入力の文字列（プリセットのチップ＋自由入力を合成した値をそのまま持つ・
// タグ入力 UI は src/components/composer/GenreTagPicker.tsx が担う。データモデルはここの単純な
// 文字列のまま変えない）。

export interface PostMeta {
  /** 都道府県（自由入力）。 */
  prefecture?: string;
  /** ジャンル（自由入力。プリセットのチップ＋自由入力語をカンマ区切りで持つ）。 */
  genre?: string;
  /** 店名（自由入力）。 */
  shop?: string;
  /** 商品名（自由入力）。 */
  product?: string;
  /** 価格（自由入力の文字列。評価点として使わない）。 */
  price?: string;
}

/** 提供／PR／広告の明示ラベル（収益化の透明性・docs/spec.md「収益化（提供・PR の明示）」）。 */
export const SPONSOR_LABELS = ["provided", "pr", "ad"] as const;

export type SponsorLabel = (typeof SPONSOR_LABELS)[number];

/** 任意の値が明示ラベルかを判定する（Nostr タグ由来の文字列の検証用）。 */
export function isSponsorLabel(value: unknown): value is SponsorLabel {
  return typeof value === "string" && (SPONSOR_LABELS as readonly string[]).includes(value);
}
