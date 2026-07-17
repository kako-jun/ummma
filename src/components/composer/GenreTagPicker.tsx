// ジャンル欄（任意メタ・自由入力）のタグ入力 UI（Issue #1）。
//
// 定番タグ（ジャンクフード・自炊・外食 等）をプリセットのチップとして並べ、クリックで
// ジャンル欄（1本の文字列・カンマ区切り）へ足し引きする。それ以外は下の自由入力欄でそのまま拾う。
// データモデルは変更しない＝ジャンルは常に1本の文字列のまま（PostMeta.genre）。
//
// 全食品を網羅する入力補助コンポーネントは作らない（プリセットは定番の一握りだけ・spec.md 準拠）。

import { GENRE_PRESETS } from "../../lib/taste/genrePresets.ts";
import { addGenreToken, parseGenreTokens, removeGenreToken } from "../../lib/taste/genre.ts";
import { ClearableInput } from "../ui/ClearableInput.tsx";
import { useT, useLocale } from "../../lib/i18n/index.ts";

interface Props {
  /** ジャンル欄の現在値（カンマ区切りの自由入力文字列）。 */
  value: string;
  onChange: (value: string) => void;
}

export default function GenreTagPicker({ value, onChange }: Props) {
  const t = useT(useLocale());
  const tokens = parseGenreTokens(value);
  const has = (tag: string) => tokens.includes(tag);

  function toggle(tag: string) {
    onChange(has(tag) ? removeGenreToken(value, tag) : addGenreToken(value, tag));
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-ha-green-deep">{t("genre.heading")}</span>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("genre.presets.aria")}>
        {GENRE_PRESETS.map((tag) => {
          const active = has(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggle(tag)}
              aria-pressed={active}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                active
                  ? "border border-ha-green bg-ha-green text-ha-white"
                  : "glass text-ha-ink hover:border-ha-green/50 hover:text-ha-green-deep"
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>
      <ClearableInput
        value={value}
        onValueChange={onChange}
        placeholder={t("genre.input.placeholder")}
        aria-label={t("genre.input.aria")}
        className="rounded-full bg-white/10 border border-white/15 pl-3.5 py-2.5 text-sm text-ha-ink placeholder:text-ha-ink/40 focus:outline-none focus:ring-2 focus:ring-ha-green/30"
      />
    </div>
  );
}
