// アカウントの活動スタッツの純粋集計。すべて t:ummma 投稿からのクライアント集計＝backendless。
//
// 自分も他人も**公開投稿を数えるだけ**（新たな身バレ無し）。「読むたびに数える」方式。
//
// スコアに見える集計（平均・順位・総合点）は持たない（docs/spec.md のコア製品規律）。
// hanoba の「育てた品種」「居住日数」「市民レベル」は植物固有／脱ゲーム化と衝突する仕組みだった
// ため撤去し、事実のスタッツ（投稿数・写真枚数）だけを残す。

import type { FeedPost } from "./parse.ts";

/** アカウントの活動スタッツ（自分／他人共通）。 */
export interface AccountStats {
  /** 投稿数（t:ummma）。 */
  postCount: number;
  /** 写真枚数（全投稿の imageUrls 合計）。 */
  photoCount: number;
}

/**
 * アカウントの活動スタッツを投稿群から組む純関数。
 * @param posts そのアカウントの t:ummma 投稿（fetchMyPosts(pubkey)・他人にも流用可）
 */
export function computeAccountStats(posts: FeedPost[]): AccountStats {
  return {
    postCount: posts.length,
    photoCount: posts.reduce((sum, p) => sum + p.imageUrls.length, 0),
  };
}
