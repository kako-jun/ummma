// discover（みんなの記録）のタグ絞り込みチップ（hanoba の VarietyFilter に代わる UMMMA! 版）。
//
// hanoba は品種カタログのドリルダウン＋検索だったが、UMMMA! に制御語彙のカタログは無いので、
// 定番ジャンルのプリセットチップ＋自由入力の1行だけのシンプルな絞り込みにする（Issue #1 スコープ）。
// 選択タグは上部にチップで常時見せる（× で外す）。選んだタグは AND で、選んだ瞬間に
// DiscoverGrid が新着順で再取得する（検索ボタン無し・ライブ）。
//
// タグは投稿本文と**同じ正規化**（`normalizeTagForBody`＝内部空白→`_`）で保存する（#239 由来の規約）。

import Icon from "../ui/Icon.tsx";
import { GENRE_PRESETS } from "../../lib/taste/genrePresets.ts";
import { normalizeTagForBody } from "../../lib/image/hashtag-complete.ts";
import { ClearableInput } from "../ui/ClearableInput.tsx";
import { useT, useLocale } from "../../lib/i18n/index.ts";
import { useState } from "react";

interface Props {
  /** 現在の絞り込みタグ（AND）。 */
  tags: string[];
  onChange: (next: string[]) => void;
}

export default function GenreFilter({ tags, onChange }: Props) {
  const t = useT(useLocale());
  const [query, setQuery] = useState("");
  const has = (tag: string) => tags.some((x) => x.toLowerCase() === tag.toLowerCase());

  function add(raw: string) {
    const tag = normalizeTagForBody(raw);
    if (tag !== "" && !has(tag)) onChange([...tags, tag]);
  }
  function remove(tag: string) {
    onChange(tags.filter((tg) => tg !== tag));
  }
  function toggle(tag: string) {
    if (has(tag)) remove(tag);
    else add(tag);
  }
  function addFreeform() {
    if (query.trim() === "") return;
    add(query);
    setQuery("");
  }

  return (
    <div className="flex flex-col gap-3">
      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex h-9 items-center gap-1 rounded-full bg-ha-green px-3 text-sm font-medium text-ha-white"
            >
              #{tag}
              <button
                type="button"
                aria-label={t("filter.remove.aria", { tag })}
                onClick={() => remove(tag)}
                className="-mr-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-ha-white/80 hover:text-ha-white"
              >
                <Icon name="close" className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("genre.presets.aria")}>
        {GENRE_PRESETS.map((preset) => {
          const active = has(preset);
          return (
            <button
              key={preset}
              type="button"
              onClick={() => toggle(preset)}
              aria-pressed={active}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                active
                  ? "border border-ha-green bg-ha-green text-ha-white"
                  : "glass text-ha-ink hover:border-ha-green/50 hover:text-ha-green-deep"
              }`}
            >
              {preset}
            </button>
          );
        })}
      </div>
      <ClearableInput
        value={query}
        onValueChange={setQuery}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addFreeform();
          }
        }}
        placeholder={t("genre.filter.placeholder")}
        aria-label={t("genre.filter.aria")}
        className="rounded-full bg-white/10 border border-white/15 pl-3.5 py-2.5 text-sm text-ha-ink placeholder:text-ha-ink/40 focus:outline-none focus:ring-2 focus:ring-ha-green/30"
      />
    </div>
  );
}
