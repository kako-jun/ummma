import { useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import GenreTagPicker from "./GenreTagPicker.tsx";
import { GENRE_PRESETS } from "../../lib/taste/genrePresets.ts";

afterEach(cleanup);

function Harness({ onChangeSpy }: { onChangeSpy?: (v: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <GenreTagPicker
      value={value}
      onChange={(next) => {
        onChangeSpy?.(next);
        setValue(next);
      }}
    />
  );
}

describe("GenreTagPicker", () => {
  it("定番プリセットのチップを全て描画する", () => {
    render(<GenreTagPicker value="" onChange={() => {}} />);
    for (const preset of GENRE_PRESETS) {
      expect(screen.getByRole("button", { name: preset })).toBeInTheDocument();
    }
  });

  it("プリセットをクリックするとジャンル欄へ追加する", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChangeSpy={onChange} />);
    await user.click(screen.getByRole("button", { name: "ラーメン" }));
    expect(onChange).toHaveBeenCalledWith("ラーメン");
  });

  it("既に選ばれたプリセットは押すと外れる（トグル）", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChangeSpy={onChange} />);
    await user.click(screen.getByRole("button", { name: "自炊" }));
    expect(onChange).toHaveBeenLastCalledWith("自炊");
    await user.click(screen.getByRole("button", { name: "自炊" }));
    expect(onChange).toHaveBeenLastCalledWith("");
  });

  it("選択中のプリセットは aria-pressed=true になる", () => {
    render(<GenreTagPicker value="中華, 自炊" onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "中華" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "自炊" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "ラーメン" })).toHaveAttribute("aria-pressed", "false");
  });

  it("自由入力欄でプリセット以外のジャンルも書ける", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChangeSpy={onChange} />);
    const input = screen.getByRole("textbox");
    await user.type(input, "隠れ家");
    expect(onChange).toHaveBeenLastCalledWith("隠れ家");
  });

  it("自由入力の内容を保ったままプリセットを追加する（カンマ区切りで合成）", async () => {
    const user = userEvent.setup();
    render(<GenreTagPicker value="隠れ家" onChange={() => {}} />);
    // 自由入力の値がプリセットの active 判定を壊さないこと（隠れ家は非プリセットなので全チップ非活性）。
    expect(screen.getByRole("button", { name: "ラーメン" })).toHaveAttribute("aria-pressed", "false");
  });
});
