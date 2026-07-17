// ジャンル欄（任意メタ・自由入力の文字列）を、プリセットのチップ UI と往復させるための純粋関数。
// データモデルは変更しない＝ジャンルは常に1本のカンマ区切り文字列のまま（Issue #1）。

/** カンマ区切り文字列をトークン配列にする。全角カンマ・読点も区切りとして許容し、空/重複は除く。 */
export function parseGenreTokens(value: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value.split(/[,、，]/)) {
    const token = raw.trim();
    if (token === "" || seen.has(token)) continue;
    seen.add(token);
    out.push(token);
  }
  return out;
}

/** トークン配列を「, 」区切りの1本の文字列に戻す。 */
export function joinGenreTokens(tokens: string[]): string {
  return tokens.join(", ");
}

/** トークン配列にタグを1つ足した新しい文字列を返す（重複は無視）。 */
export function addGenreToken(value: string, token: string): string {
  const trimmed = token.trim();
  if (trimmed === "") return value;
  const tokens = parseGenreTokens(value);
  if (tokens.includes(trimmed)) return value;
  return joinGenreTokens([...tokens, trimmed]);
}

/** トークン配列からタグを1つ外した新しい文字列を返す。 */
export function removeGenreToken(value: string, token: string): string {
  return joinGenreTokens(parseGenreTokens(value).filter((t) => t !== token));
}
