// discover（みんなの植物）の絞り込みロジック（#239: 品種タグで絞るだけ）の純粋関数。
// relay 呼び出しはしない（取得は client.ts の fetchDiscoverFiltered の責務）。
//
// 狙い: discover を「どの品種（タグ）で絞るか」だけにする。多軸（誰の × いつ × 並び）は撤去し、
// 母集団は常に新着順。フィルタはタグ群のみを持ち、URL ⇄ filter の相互変換と、
// 取得後のクライアント側 AND 絞り込み（タグ・画像のみ）を純粋関数で提供する。
//
// URL 互換:
// - `?tags=トマト,実生`（カンマ区切り）。
// - 旧 `?tag=` は parseFilter が tags に合流する（後方互換）。旧 `?q=` は無視（applyFilterToParams が削除）。

import { normalizeTag } from "./discover.ts";
// 純粋 lib なので React フックを束ねる index.ts でなく t.ts/locale.ts から直接引く（#147）。
import { t } from "../i18n/t.ts";
import { DEFAULT_LOCALE, type Locale } from "../i18n/locale.ts";
import { normalizeTagForBody } from "../image/hashtag-complete.ts";
import type { FeedPost } from "./parse.ts";

/**
 * タグ名から discover の絞り込み URL（`/discover?tags=…`）を作る。
 * 本文と同じ正規化（normalizeTagForBody＝内部空白→`_`）をかけてタグ値を揃える。
 */
export function discoverTagHref(tag: string): string {
  return discoverTagsHref([tag]);
}

/**
 * 複数タグの discover 絞り込み URL（`/discover?tags=t1,t2`・AND）を作る。
 * 各タグを本文同形（`normalizeTagForBody`＝内部空白→`_`）に正規化し、空は捨て、`,` 区切りで繋ぐ。
 * parseFilter は `,` 区切りで読み戻す（区切りの `,` はリテラルのまま・各タグ値だけ URL エンコード）。
 */
export function discoverTagsHref(tags: string[]): string {
  const q = tags
    .map((t) => normalizeTagForBody(t))
    .filter((t) => t !== "")
    .map((t) => encodeURIComponent(t))
    .join(",");
  return `/discover?tags=${q}`;
}

/**
 * 絞り込みの状態。tags が空なら無制約＝既定表示（t:ummma の全投稿）。
 * tags は正規化済み（先頭 # 除去・trim）タグ群。軸間 AND・軸内は別名 OR。
 */
export interface DiscoverFilter {
  tags: string[];
}

/** 既定（無制約）フィルタ。t:ummma の既定表示に対応する。 */
export const EMPTY_FILTER: DiscoverFilter = {
  tags: [],
};

/** tags 配列に t（大小無視）が既にあるか。 */
function hasTag(tags: string[], t: string): boolean {
  const needle = t.toLowerCase();
  return tags.some((x) => x.toLowerCase() === needle);
}

/**
 * カンマ区切りのタグ列を正規化して配列にする。
 * 各要素を normalizeTag（trim・先頭 # 除去）し、空は捨て、大小無視で重複排除（最初を残す）。
 */
export function parseTagList(raw: string | null): string[] {
  if (raw === null || raw === "") return [];
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const tag = normalizeTag(part);
    if (tag !== "" && !hasTag(out, tag)) out.push(tag);
  }
  return out;
}

/**
 * URLSearchParams を DiscoverFilter に解く（マウント・popstate 共用）。
 * - `tags`（カンマ区切り）を読む。
 * - 旧 `?tag=` は tags に合流する（後方互換）。
 */
export function parseFilter(params: URLSearchParams): DiscoverFilter {
  const tags = parseTagList(params.get("tags"));
  for (const t of parseTagList(params.get("tag"))) {
    if (!hasTag(tags, t)) tags.push(t); // 旧 ?tag= を合流
  }
  return { tags };
}

/**
 * 既存の URLSearchParams に filter を反映する（DiscoverGrid の URL 書き込み用）。
 * tags が空なら削除する。旧 `?tag=`・`?q=` も削除する（重複・レガシーを残さない）。
 * filter 以外のパラメータは触らない。
 */
export function applyFilterToParams(params: URLSearchParams, f: DiscoverFilter): void {
  params.delete("tag");
  params.delete("q");
  if (f.tags.length > 0) params.set("tags", f.tags.join(","));
  else params.delete("tags");
}

/** 既定（無制約）フィルタか＝「すべて」がアクティブで既定表示に戻る状態か。 */
export function isDefaultFilter(f: DiscoverFilter): boolean {
  return f.tags.length === 0;
}

/**
 * 2つのタグ集合が（順序・大小無視で）同じ絞り込みを表すか。tags は正規化済み（重複排除済み）前提。
 * `?p=`（投稿モーダル deep-link・#386）の開閉で popstate が来たとき、絞り込み（`?tags=`）が
 * 変わっていない＝再取得不要かを DiscoverGrid が判定するのに使う（#427：モーダルを閉じるたびに
 * 再検索してスクロールが先頭へ戻るバグの抑止）。
 */
export function sameTagSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a.map((t) => t.toLowerCase()));
  return b.every((t) => setA.has(t.toLowerCase()));
}

/** tags 配列に正規化タグを足した新配列を返す（既存・空は無変化）。 */
export function addTag(tags: string[], raw: string): string[] {
  const tag = normalizeTag(raw);
  if (tag === "" || hasTag(tags, tag)) return tags;
  return [...tags, tag];
}

/** tags 配列から指定タグ（大小無視）を除いた新配列を返す。 */
export function removeTag(tags: string[], raw: string): string[] {
  const needle = normalizeTag(raw).toLowerCase();
  return tags.filter((t) => t.toLowerCase() !== needle);
}

/**
 * フィルタタグの別名集合（小文字）を返す純粋関数。UMMMA! には hanoba のような制御語彙
 * （植物辞書・品種カタログ）が無いため、タグ自身（小文字化）だけを返す恒等写像。
 * client.ts の relay #t OR 取得と applyClientFilter の AND 照合で共用する。
 */
export function tagAliasValues(tag: string): string[] {
  return [tag.toLowerCase()];
}

/** applyClientFilter の入力。 */
export interface ClientFilterInput {
  tags: string[];
  /** タグ→別名集合（小文字）。既定は恒等（tag 自身のみ）。本番は tagAliasValues を渡す。 */
  resolveTagAliases?: (tag: string) => string[];
}

/**
 * 取得済み投稿にクライアント側の確定フィルタを当てる純粋関数。
 * リレーは #t を OR で・NIP-50 をゆるく返すため、ここで AND・画像のみを確定する。
 *
 * - 画像なし（imageUrl===null）は除外（写真 SNS）。
 * - tags は軸間 AND・軸内は別名集合の OR（投稿の hashtags にいずれか一致）。
 */
export function applyClientFilter(posts: FeedPost[], f: ClientFilterInput): FeedPost[] {
  const resolve = f.resolveTagAliases ?? ((t: string) => [t.toLowerCase()]);
  const tagSets = f.tags.map((t) => new Set(resolve(t)));

  return posts.filter((p) => {
    if (p.imageUrl === null) return false;
    if (tagSets.length > 0) {
      const hs = p.hashtags.map((h) => h.toLowerCase());
      for (const set of tagSets) {
        if (!hs.some((h) => set.has(h))) return false; // 軸間 AND
      }
    }
    return true;
  });
}

/**
 * フィルタを人間可読の短い要約にする（loading/empty 文言・共有テキスト用）。
 * 例: "トマト・実生"。タグが無ければ "みんなの植物"（i18n・#147・locale 既定 ja＝挙動不変）。
 */
export function filterSummary(f: DiscoverFilter, locale: Locale = DEFAULT_LOCALE): string {
  return f.tags.length > 0 ? f.tags.join("・") : t(locale, "nav.discover");
}
