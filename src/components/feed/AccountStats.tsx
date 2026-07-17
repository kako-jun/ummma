import { useMemo } from "react";
import type { FeedPost } from "../../lib/feed/parse.ts";
import { computeAccountStats } from "../../lib/feed/stats.ts";
import ActivityHeatmap from "./ActivityHeatmap.tsx";
import { useT, useLocale } from "../../lib/i18n/index.ts";

interface Props {
  /** そのアカウントの t:ummma 投稿（fetchMyPosts(pubkey)・自分/他人共通）。 */
  posts: FeedPost[];
  /** 見出しの主語（自分=「あなた」/ 他人=表示名）。既定「このアカウント」。 */
  subjectName?: string;
}

/**
 * アカウントの活動スタッツ節。`/me`（自分）と `/u?npub=`（他人）で共有する。
 * すべて t:ummma 投稿からのクライアント集計＝backendless・新たな身バレ無し（公開投稿を数えるだけ）。
 *
 * 残すのは**事実のスタッツだけ**（投稿数・写真枚数）。hanoba の育てた品種一覧・居住日数・市民レベル・
 * 緑の総面積は植物固有／脱ゲーム化と衝突する仕組みだったため撤去した（docs/spec.md のコア製品規律
 * ＝平均・順位・総合点をデータモデルに持たせない）。
 */
export default function AccountStats({ posts, subjectName }: Props) {
  const locale = useLocale();
  const t = useT(locale);
  const stats = useMemo(() => computeAccountStats(posts), [posts]);
  const subject = subjectName ?? t("stats.subject.default");

  return (
    <section className="glass rounded-2xl p-5 flex flex-col gap-4" aria-label={t("stats.activity.heading", { subject })}>
      <h2 className="font-display text-lg font-bold text-ha-green-deep">{t("stats.activity.heading", { subject })}</h2>

      <dl className="grid grid-cols-2 gap-3">
        <Stat label={t("stats.posts.label")} value={stats.postCount} unit={t("stats.posts.unit")} />
        <Stat label={t("stats.photos.label")} value={stats.photoCount} unit={t("stats.photos.unit")} />
      </dl>

      {/* 撮影の草。投稿の頻度/継続を日別ヒートマップ＋連続記録で静かに。 */}
      <ActivityHeatmap posts={posts} />
    </section>
  );
}

/** 1つの数値スタッツ（値・単位）。 */
function Stat({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-white/5 px-3 py-2.5">
      <dt className="text-xs text-ha-ink/55">{label}</dt>
      {/* 数値は右寄せ＝桁が揃い、複数並べたとき視線が右端でそろう。 */}
      <dd className="text-right font-display text-2xl font-extrabold text-ha-green-deep tabular-nums">
        {/* 1000超でも読めるよう3桁区切り。 */}
        {value.toLocaleString("en-US")}
        <span className="ml-0.5 text-sm font-semibold text-ha-ink/55">{unit}</span>
      </dd>
    </div>
  );
}
