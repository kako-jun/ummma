// 公開面に出す最小のビルド情報。
// 版数は他アプリと同じく SemVer ではなく JST のビルド年月日を表示する。
export const UMMMA_BUILD_DATE = __BUILD_DATE__;

// `https://api.nostalgic.llll-ll.com/visit?action=create` で発行済み（UMMMA! 専用・hanoba のカウンタとは別）。
// URL: https://ummma.llll-ll.com、token は kako-jun 統一値（リポジトリには置かない）。
export const NOSTALGIC_COUNTER_ID = "ummma-e91da8c1";
export const NOSTALGIC_COUNTER_ENABLED = !NOSTALGIC_COUNTER_ID.endsWith("PLACEHOLDER");
