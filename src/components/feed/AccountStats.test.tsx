import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AccountStats from "./AccountStats.tsx";
import type { FeedPost } from "../../lib/feed/parse.ts";

const DAY = 86400;

// ActivityHeatmap は画像を使わないが、他の島テストと同じ流儀で Image をスタブしておく
// （late setState→act 警告の抑止・実害なし）。
beforeEach(() => {
  vi.stubGlobal(
    "Image",
    class {
      crossOrigin = "";
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {}
    },
  );
});

function makePost(overrides: Partial<FeedPost> & { id: string }): FeedPost {
  return {
    pubkey: "a".repeat(64),
    createdAt: Math.floor(Date.now() / 1000),
    caption: "",
    imageUrls: [],
    imageUrl: null,
    hashtags: [],
    shotDates: [],
    ...overrides,
  };
}

describe("AccountStats（活動スタッツ表示）", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("投稿数・写真枚数を出す", () => {
    const posts = [
      makePost({ id: "1", imageUrls: ["a.jpg", "b.jpg"], createdAt: Math.floor(Date.now() / 1000) - 3 * DAY }),
      makePost({ id: "2", imageUrls: ["c.jpg"], createdAt: Math.floor(Date.now() / 1000) - 1 * DAY }),
    ];
    render(<AccountStats posts={posts} subjectName="あなた" />);
    const section = screen.getByRole("region", { name: "あなたの活動" });
    expect(within(section).getByText("投稿").parentElement).toHaveTextContent("2件");
    expect(within(section).getByText("写真").parentElement).toHaveTextContent("3枚");
  });

  it("投稿0件は投稿0件・写真0枚", () => {
    render(<AccountStats posts={[]} subjectName="あなた" />);
    const section = screen.getByRole("region", { name: "あなたの活動" });
    expect(within(section).getByText("投稿").parentElement).toHaveTextContent("0件");
    expect(within(section).getByText("写真").parentElement).toHaveTextContent("0枚");
  });

  // hanoba の市民レベル・育てた品種一覧・緑の総面積は撤去済み（docs/spec.md のコア製品規律＝
  // 平均・順位・総合点・称号をデータモデルに持たせない）。ここに出ないことを回帰防止として固定する。
  it("市民レベル・称号・品種一覧など hanoba のゲーム化要素は一切出ない", () => {
    const posts = [makePost({ id: "1", imageUrls: ["a.jpg"], hashtags: ["ラーメン"] })];
    const { container } = render(<AccountStats posts={posts} subjectName="あなた" />);
    expect(screen.queryByText("市民")).not.toBeInTheDocument();
    expect(screen.queryByText("旅人")).not.toBeInTheDocument();
    expect(screen.queryByText("育てた品種")).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/L\d/);
  });

  it("見出しの主語は subjectName を使う（既定は stats.subject.default）", () => {
    render(<AccountStats posts={[]} />);
    expect(screen.getByRole("region", { name: "このアカウントの活動" })).toBeInTheDocument();
  });
});
