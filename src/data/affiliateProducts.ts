// UMMMA! アフィリエイト（道具棚）データ層。UI 層は `src/components/AffiliateGrid.astro`。
//
// hanoba の商品データ（ハイドロ・液体肥料等の園芸品）は植物固有かつ kako-jun の実際の
// Amazon アソシエイト選定品だったため、UMMMA!（食べ物）向けの選定に置き換えるまで
// 一旦空にする（フォーク直後に無関係の園芸用品広告を出さないため・Issue #1）。
// 差し替えは kako-jun が食べ物関連の実商品を選定してからこのファイルに追加する。
//
// **差し替えはこのファイルだけ編集すれば済む**。スロット全体を一時的に消すなら
// `AFFILIATE_ENABLED = false` にする。

export interface AffiliateProduct {
  /** 商品ページへの amzn.to 短縮 URL（Associates ダッシュボードで生成・tag 焼き込み済み）。 */
  url: string;
  /** Amazon 商品の正式タイトル（短縮可）。 */
  title: string;
  /** Amazon CDN の商品メイン画像 URL。 */
  imageUrl: string;
  /** kako-jun が商品ごとに書く一言コメント（実際の使用感）。 */
  caption: string;
}

/** スロット全体の ON/OFF。false にすると道具棚は一切描画されない。 */
export const AFFILIATE_ENABLED = false;

export const AFFILIATE_PRODUCTS: AffiliateProduct[] = [];
