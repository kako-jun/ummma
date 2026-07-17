import { useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import GenreFilter from "./GenreFilter.tsx";

afterEach(cleanup);

function Harness({ onChangeSpy }: { onChangeSpy?: (v: string[]) => void }) {
  const [tags, setTags] = useState<string[]>([]);
  return (
    <GenreFilter
      tags={tags}
      onChange={(next) => {
        onChangeSpy?.(next);
        setTags(next);
      }}
    />
  );
}

describe("GenreFilter", () => {
  it("未選択のプリセットチップをクリックすると正規化済みタグが onChange に渡る", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<GenreFilter tags={[]} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "ラーメン" }));
    expect(onChange).toHaveBeenCalledWith(["ラーメン"]);
  });

  it("選択済みのプリセットチップを再クリックすると外れる", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChangeSpy={onChange} />);
    const chip = screen.getByRole("button", { name: "ラーメン" });
    await user.click(chip);
    expect(onChange).toHaveBeenLastCalledWith(["ラーメン"]);
    await user.click(chip);
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("選択中タグ一覧にプリセット由来のタグも×ボタン付きで表示される", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "ラーメン" }));
    expect(screen.getByText("#ラーメン")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "「ラーメン」を外す" })).toBeInTheDocument();
  });

  // GenreFilter.has() は tags.some(x => x.toLowerCase() === tag.toLowerCase()) と大小無視で比較する
  // （実装済みの現行仕様）。既存タグと大文字小文字違いの自由入力を足そうとしても二重追加しない。
  it("大文字小文字違いの既存タグは同一とみなし、自由入力で足しても二重追加しない", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <GenreFilter
        tags={["Ramen"]}
        onChange={onChange}
      />,
    );
    const input = screen.getByRole("textbox", { name: "タグで絞り込み" });
    await user.type(input, "ramen{Enter}");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("空白のみの自由入力で Enter を押しても何も追加しない", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<GenreFilter tags={[]} onChange={onChange} />);
    const input = screen.getByRole("textbox", { name: "タグで絞り込み" });
    await user.type(input, "   {Enter}");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("プリセットの aria-pressed は現在の tags 配列と同期する（選択で true・解除で false）", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const chip = screen.getByRole("button", { name: "ラーメン" });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    await user.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
    await user.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "false");
  });
});
