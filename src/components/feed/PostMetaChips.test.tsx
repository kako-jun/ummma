import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PostMetaChips from "./PostMetaChips.tsx";

afterEach(cleanup);

describe("PostMetaChips", () => {
  it("何も無ければ何も描画しない", () => {
    const { container } = render(<PostMetaChips post={{ postType: null, meta: {}, label: null }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("投稿種別のラベルを表示する", () => {
    render(<PostMetaChips post={{ postType: "eat_out", meta: {}, label: null }} />);
    expect(screen.getByText("店で食べた")).toBeInTheDocument();
  });

  it("任意メタ（都道府県・ジャンル・店名・商品名・価格）を表示する", () => {
    render(
      <PostMetaChips
        post={{
          postType: "bought",
          meta: { prefecture: "石川県", genre: "ラーメン, 自炊", shop: "〇〇商店", product: "期間限定", price: "398円" },
          label: null,
        }}
      />,
    );
    expect(screen.getByText("石川県")).toBeInTheDocument();
    expect(screen.getByText("#ラーメン")).toBeInTheDocument();
    expect(screen.getByText("#自炊")).toBeInTheDocument();
    expect(screen.getByText("〇〇商店")).toBeInTheDocument();
    expect(screen.getByText("期間限定")).toBeInTheDocument();
    expect(screen.getByText("398円")).toBeInTheDocument();
  });

  it("提供／PR／広告の明示ラベルを表示する", () => {
    render(<PostMetaChips post={{ postType: "made", meta: {}, label: "pr" }} />);
    expect(screen.getByText("PR")).toBeInTheDocument();
  });

  it("post_type が不正（他クライアント由来等）でも壊れない", () => {
    const { container } = render(
      // @ts-expect-error 不正値を渡すテスト
      <PostMetaChips post={{ postType: "unknown", meta: {}, label: null }} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
