// 投稿の種別・任意メタ・提供ラベルをチップで並べる共有 UI（hanoba の FudaList に代わる UMMMA! 版）。
// PostDetail（拡大モーダル）と PostCard（タイムラインのカード右端）で同じ見た目・同じ挙動を使う。
//
// hanoba の札（FudaList）は学名を discover 絞り込みへリンクする植物固有の仕組みだったため、
// UMMMA! では投稿種別（つくった/店で食べた/買って食べた/飲んだ）・任意メタ（都道府県・ジャンル・
// 店名・商品名・価格）・提供/PR/広告ラベルを表示する静的なチップに置き換える（Issue #1）。
// 価格は表示のみ＝評価点として使わない（順位付けに使わない・docs/spec.md）。

import type { FeedPost } from "../../lib/feed/parse.ts";
import { isPostType, type PostType } from "../../lib/taste/postType.ts";
import { parseGenreTokens } from "../../lib/taste/genre.ts";
import { useT, useLocale } from "../../lib/i18n/index.ts";
import type { MessageKey } from "../../lib/i18n/index.ts";

const POST_TYPE_KEY: Record<PostType, MessageKey> = {
  made: "postType.made",
  eat_out: "postType.eatOut",
  bought: "postType.bought",
  drink: "postType.drink",
};

const LABEL_KEY = {
  provided: "label.provided",
  pr: "label.pr",
  ad: "label.ad",
} as const;

interface Props {
  post: Pick<FeedPost, "postType" | "meta" | "label">;
}

export default function PostMetaChips({ post }: Props) {
  const t = useT(useLocale());
  const postType = post.postType ?? null;
  const meta = post.meta ?? {};
  const label = post.label ?? null;
  const genreTokens = parseGenreTokens(meta.genre ?? "");

  const hasAnything =
    (postType !== null && isPostType(postType)) ||
    label !== null ||
    meta.prefecture !== undefined ||
    genreTokens.length > 0 ||
    meta.shop !== undefined ||
    meta.product !== undefined ||
    meta.price !== undefined;
  if (!hasAnything) return null;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {postType !== null && isPostType(postType) && (
        <li>
          <span className="inline-block rounded-[2px] bg-ha-green/80 px-2.5 py-1 text-sm font-medium text-ha-white">
            {t(POST_TYPE_KEY[postType])}
          </span>
        </li>
      )}
      {label !== null && (
        <li>
          <span className="inline-block rounded-[2px] bg-ha-pink px-2.5 py-1 text-sm font-semibold text-ha-white">
            {t(LABEL_KEY[label])}
          </span>
        </li>
      )}
      {meta.prefecture !== undefined && (
        <li>
          <span className="glass inline-block rounded-[2px] px-2.5 py-1 text-sm text-ha-ink">{meta.prefecture}</span>
        </li>
      )}
      {genreTokens.map((tag) => (
        <li key={tag}>
          <span className="glass inline-block rounded-[2px] px-2.5 py-1 text-sm text-ha-ink">#{tag}</span>
        </li>
      ))}
      {meta.shop !== undefined && (
        <li>
          <span className="glass inline-block rounded-[2px] px-2.5 py-1 text-sm text-ha-ink">{meta.shop}</span>
        </li>
      )}
      {meta.product !== undefined && (
        <li>
          <span className="glass inline-block rounded-[2px] px-2.5 py-1 text-sm text-ha-ink">{meta.product}</span>
        </li>
      )}
      {meta.price !== undefined && (
        <li>
          <span className="glass inline-block rounded-[2px] px-2.5 py-1 text-sm text-ha-ink">{meta.price}</span>
        </li>
      )}
    </ul>
  );
}
