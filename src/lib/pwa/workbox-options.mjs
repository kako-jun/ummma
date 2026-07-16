/**
 * Workbox options shared by Astro config and regression tests.
 *
 * UMMMA! is a static multi-page app, not an SPA. The service worker should let
 * static page navigations resolve through the page-specific precache entry or
 * the network; it must never rewrite every missed navigation to the top page.
 */
export const ummmaWorkboxOptions = {
  // クエリ付きのナビゲーション（例: discover の絞り込み `/discover?tags=ラーメン`）が、precache 済みの
  // 各ページ HTML（`/discover/index.html` 等）に**マッチするよう、マッチ時に全クエリパラメータを
  // 無視する**（既定は utm_/fbclid のみ無視）。これが無いと `?tags=` 付き /discover が precache に
  // マッチせず、生成 SW の navigateFallback にすり替わり、discover が一切描画されない。
  // `?q=`（JSON-LD 検索）・旧 `?tag=`・`?p=`（投稿 deep-link）も同時に救済。
  ignoreURLParametersMatching: [/.*/],

  // Astro の静的出力は `/about` 等ページごとの HTML を持つ。
  // GenerateSW 既定の navigation fallback は未一致ナビゲーションを `/` へ束ねるため、
  // SW 有効時に他ページがトップ内容へすり替わる。UMMMA! では SPA fallback が
  // 不要なので無効化し、各静的ルート自身または network に解決させる。
  navigateFallback: null,
};
