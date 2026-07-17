import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import PostCard from "./PostCard.tsx";
import type { FeedPost } from "../../lib/feed/parse.ts";
import { LocaleProvider } from "../../lib/i18n/index.ts";
import { nip19 } from "nostr-tools";

// jsdom はレイアウトしないため scrollHeight/clientHeight は常に 0。
// clip 判定（#50: scrollHeight > clientHeight）を検証するため両者をモックする。
function mockSizes(scroll: number, client: number) {
  const sh = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
  const ch = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => scroll });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => client });
  return () => {
    if (sh) Object.defineProperty(HTMLElement.prototype, "scrollHeight", sh);
    else delete (HTMLElement.prototype as unknown as { scrollHeight?: number }).scrollHeight;
    if (ch) Object.defineProperty(HTMLElement.prototype, "clientHeight", ch);
    else delete (HTMLElement.prototype as unknown as { clientHeight?: number }).clientHeight;
  };
}

function mockMutableSizes(scroll: number, client: number) {
  const sh = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
  const ch = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientHeight");
  let current = { scroll, client };
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => current.scroll });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => current.client });
  return {
    set(nextScroll: number, nextClient: number) {
      current = { scroll: nextScroll, client: nextClient };
    },
    restore() {
      if (sh) Object.defineProperty(HTMLElement.prototype, "scrollHeight", sh);
      else delete (HTMLElement.prototype as unknown as { scrollHeight?: number }).scrollHeight;
      if (ch) Object.defineProperty(HTMLElement.prototype, "clientHeight", ch);
      else delete (HTMLElement.prototype as unknown as { clientHeight?: number }).clientHeight;
    },
  };
}

function makePost(overrides: Partial<FeedPost> = {}): FeedPost {
  return {
    id: "id1",
    pubkey: "pk1",
    createdAt: 1000,
    caption: "完食した #ラーメン",
    imageUrls: ["https://example.com/a.jpg"],
    imageUrl: "https://example.com/a.jpg",
    hashtags: ["ラーメン"],
    shotDates: [],    ...overrides,
  };
}

const noop = () => {};

function makeMultiPhotoPost(overrides: Partial<FeedPost> = {}): FeedPost {
  return makePost({
    id: "multi1",
    caption: "実食記録 #ラーメン",
    imageUrls: ["https://example.com/one.jpg", "https://example.com/two.jpg"],
    imageUrl: "https://example.com/one.jpg",
    hashtags: ["ラーメン"],
    ...overrides,
  });
}

function photoTouchArea(img: HTMLElement): HTMLElement {
  return img.parentElement!.parentElement!.parentElement!;
}

function stubReducedMotion(reduce: boolean) {
  const original = Object.getOwnPropertyDescriptor(window, "matchMedia");
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) =>
      ({
        matches: reduce && query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  });
  return () => {
    if (original) Object.defineProperty(window, "matchMedia", original);
    else delete (window as unknown as { matchMedia?: Window["matchMedia"] }).matchMedia;
  };
}

describe("PostCard", () => {
  afterEach(() => cleanup());

  it("投稿種別のチップをカードに出す", () => {
    const restore = mockSizes(0, 0);
    try {
      render(
        <PostCard
          post={makePost({ postType: "eat_out" })}
          index={0}
          now={2000}
          onOpen={noop}
          onSelectHashtag={noop}
        />,
      );
      expect(screen.getByText("店で食べた")).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  // #1 バグ回帰: チップ行の表示ゲートが postType/label/hashtags だけを見ており、任意メタ
  // （都道府県/ジャンル/店名/商品名/価格）単独ではチップ行ごと出なかった不具合（PostMetaChips 自体は
  // 正しく描画できるので、呼び出し元のゲート条件漏れが原因）。
  it("種別・ラベル・ハッシュタグが無くても任意メタだけでチップ行を出す（バグ回帰）", () => {
    const restore = mockSizes(0, 0);
    try {
      render(
        <PostCard
          post={makePost({ postType: null, label: null, hashtags: [], meta: { genre: "ラーメン" } })}
          index={0}
          now={2000}
          onOpen={noop}
          onSelectHashtag={noop}
        />,
      );
      expect(screen.getByText("#ラーメン")).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it("種別・ハッシュタグ・メタが無くてもラベルだけでチップを出す", () => {
    const restore = mockSizes(0, 0);
    try {
      render(
        <PostCard
          post={makePost({ postType: null, label: "pr", hashtags: [], meta: {} })}
          index={0}
          now={2000}
          onOpen={noop}
          onSelectHashtag={noop}
        />,
      );
      expect(screen.getByText("PR")).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it("本文からタグを除いて表示し、タグは別に出す", () => {
    const restore = mockSizes(0, 0); // clip なし
    try {
      render(<PostCard post={makePost()} index={0} now={2000} onOpen={noop} onSelectHashtag={noop} />);
      // 本文は #ラーメン を含まない（タグは右の列へ）。
      expect(screen.getByText("完食した")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "#ラーメン" })).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it("複数撮影日は表紙左下に撮影期間を 〜(U+301C) 区切りで出し、〜位置で改行できるよう分割する（#324/#397/#406）", () => {
    // photoShotDates が2日以上 → 「最古〜最新」を出す。長レンジの改行のため producer(shotDateRange) と同じ
    // SHOT_DATE_RANGE_SEP(=U+301C) で split/再挿入する。producer だけ別字にして consumer の split が外れる回帰
    // （#397 review）を、分割表示の有無で固定する。
    render(
      <PostCard
        post={makePost({ photoShotDates: ["2024-06-22", "2024-06-01"] })}
        index={0}
        now={2000}
        onOpen={noop}
        onSelectHashtag={noop}
      />,
    );
    // 分割は 〜(U+301C) で行われ [「2024-06-01」][「〜2024-06-22」] の2部品になる。split が外れると単一塊で
    // この2部品は現れず getByText が落ちる＝回帰検知。
    expect(screen.getByText("2024-06-01")).toBeInTheDocument();
    expect(screen.getByText("〜2024-06-22")).toBeInTheDocument();
  });

  it("収まりきる時は「続きを読む」を出さない", () => {
    const restore = mockSizes(100, 100); // scrollHeight == clientHeight ＝ clip なし
    try {
      render(<PostCard post={makePost()} index={0} now={2000} onOpen={noop} onSelectHashtag={noop} />);
      expect(screen.queryByRole("button", { name: "続きを読む" })).not.toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it("clip されている時は「続きを読む」を出し、押すと展開・再押下で畳む", async () => {
    const restore = mockSizes(1000, 200); // scrollHeight > clientHeight ＝ clip
    try {
      const user = userEvent.setup();
      render(
        <PostCard
          post={makePost({ caption: "とても長い実食ログ。".repeat(50) })}
          index={0}
          now={2000}
          onOpen={noop}
          onSelectHashtag={noop}
        />,
      );
      const more = screen.getByRole("button", { name: "続きを読む" });
      expect(more).toHaveAttribute("aria-expanded", "false");
      await user.click(more);
      expect(screen.getByRole("button", { name: "閉じる" })).toHaveAttribute("aria-expanded", "true");
      await user.click(screen.getByRole("button", { name: "閉じる" }));
      expect(screen.getByRole("button", { name: "続きを読む" })).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  describe("全文を読めたカードのいいね/コメント導線（#550）", () => {
    it("収まりきる短文カードでは いいね/コメント CTA を表示する", () => {
      const restore = mockSizes(100, 100);
      try {
        render(
          <PostCard
            post={makePost({ caption: "完食した #ラーメン" })}
            index={0}
            now={2000}
            onOpen={noop}
            onSelectHashtag={noop}
          />,
        );

        expect(screen.queryByRole("button", { name: "続きを読む" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "いいね" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "コメント" })).toBeInTheDocument();
      } finally {
        restore();
      }
    });

    it("自分がいいねしているカードは CTA を塗りハートと「いいね済み」で出す", () => {
      const restore = mockSizes(100, 100);
      try {
        render(
          <PostCard
            post={makePost({ caption: "完食した #ラーメン" })}
            index={0}
            now={2000}
            onOpen={noop}
            onSelectHashtag={noop}
            isLikedByMe
          />,
        );

        const button = screen.getByRole("button", { name: "いいね済み" });
        expect(button).toBeInTheDocument();
        expect(button.querySelector("svg")).toHaveClass("text-ha-yellow");
      } finally {
        restore();
      }
    });

    it("clip されている展開前は いいね/コメント CTA を表示しない", () => {
      const restore = mockSizes(1000, 200);
      try {
        render(
          <PostCard
            post={makePost({ caption: "とても長い実食ログ。".repeat(50) })}
            index={0}
            now={2000}
            onOpen={noop}
            onSelectHashtag={noop}
          />,
        );

        expect(screen.getByRole("button", { name: "続きを読む" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "いいね" })).toBeNull();
        expect(screen.queryByRole("button", { name: "コメント" })).toBeNull();
      } finally {
        restore();
      }
    });

    it("リサイズ後に全文が収まる場合は sticky な clip 状態を解除して CTA を戻す", async () => {
      const sizes = mockMutableSizes(1000, 200);
      try {
        render(
          <PostCard
            post={makePost({ caption: "とても長い実食ログ。".repeat(50) })}
            index={0}
            now={2000}
            onOpen={noop}
            onSelectHashtag={noop}
          />,
        );

        expect(screen.getByRole("button", { name: "続きを読む" })).toBeInTheDocument();
        sizes.set(100, 100);
        fireEvent(window, new Event("resize"));

        await waitFor(() => {
          expect(screen.queryByRole("button", { name: "続きを読む" })).not.toBeInTheDocument();
        });
        expect(screen.getByRole("button", { name: "いいね" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "コメント" })).toBeInTheDocument();
      } finally {
        sizes.restore();
      }
    });

    it("「続きを読む」で展開後は いいね/コメント CTA を表示する", async () => {
      const restore = mockSizes(1000, 200);
      try {
        const user = userEvent.setup();
        render(
          <PostCard
            post={makePost({ caption: "とても長い実食ログ。".repeat(50) })}
            index={0}
            now={2000}
            onOpen={noop}
            onSelectHashtag={noop}
          />,
        );

        await user.click(screen.getByRole("button", { name: "続きを読む" }));

        expect(screen.getByRole("button", { name: "いいね" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "コメント" })).toBeInTheDocument();
      } finally {
        restore();
      }
    });

    it("展開後の いいね クリックで現在の写真 index と focus target を渡し、カード本体 open は二重発火しない", async () => {
      const restore = mockSizes(1000, 200);
      try {
        const user = userEvent.setup();
        const onOpen = vi.fn();
        render(
          <PostCard
            post={makePost({ caption: "とても長い実食ログ。".repeat(50) })}
            index={0}
            now={2000}
            onOpen={onOpen}
            onSelectHashtag={noop}
          />,
        );

        await user.click(screen.getByRole("button", { name: "続きを読む" }));
        await user.click(screen.getByRole("button", { name: "いいね" }));

        expect(onOpen).toHaveBeenCalledTimes(1);
        expect(onOpen).toHaveBeenCalledWith(0, "like");
      } finally {
        restore();
      }
    });

    it("展開後の コメント クリックで現在の写真 index と focus target を渡し、カード本体 open は二重発火しない", async () => {
      const restore = mockSizes(1000, 200);
      try {
        const user = userEvent.setup();
        const onOpen = vi.fn();
        render(
          <PostCard
            post={makePost({ caption: "とても長い実食ログ。".repeat(50) })}
            index={0}
            now={2000}
            onOpen={onOpen}
            onSelectHashtag={noop}
          />,
        );

        await user.click(screen.getByRole("button", { name: "続きを読む" }));
        await user.click(screen.getByRole("button", { name: "コメント" }));

        expect(onOpen).toHaveBeenCalledTimes(1);
        expect(onOpen).toHaveBeenCalledWith(0, "comment");
      } finally {
        restore();
      }
    });

    it("複数写真の2枚目表示中に CTA を押すと photoIndex=1 を維持する", async () => {
      const restore = mockSizes(1000, 200);
      try {
        const user = userEvent.setup();
        const onOpen = vi.fn();
        render(
          <PostCard
            post={makeMultiPhotoPost({ caption: "とても長い実食記録。".repeat(50) })}
            index={0}
            now={2000}
            onOpen={onOpen}
            onSelectHashtag={noop}
          />,
        );

        await user.click(screen.getByRole("button", { name: "次の写真" }));
        await user.click(screen.getByRole("button", { name: "続きを読む" }));
        await user.click(screen.getByRole("button", { name: "いいね" }));

        expect(onOpen).toHaveBeenCalledTimes(1);
        expect(onOpen).toHaveBeenCalledWith(1, "like");
      } finally {
        restore();
      }
    });

    it("en ロケールでは CTA ラベルが Like / Comment になる", async () => {
      const restore = mockSizes(1000, 200);
      try {
        const user = userEvent.setup();
        render(
          <LocaleProvider value="en">
            <PostCard
              post={makePost({ caption: "A very long growing note. ".repeat(50) })}
              index={0}
              now={2000}
              onOpen={noop}
              onSelectHashtag={noop}
            />
          </LocaleProvider>,
        );

        await user.click(screen.getByRole("button", { name: "Read more" }));

        expect(screen.getByRole("button", { name: "Like" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Comment" })).toBeInTheDocument();
      } finally {
        restore();
      }
    });
  });

  it("写真タップで onOpen を呼び、表示中の写真 index を渡す（拡大）", async () => {
    const restore = mockSizes(0, 0);
    try {
      const user = userEvent.setup();
      const opened: Array<number | undefined> = [];
      render(
        <PostCard post={makePost()} index={0} now={2000} onOpen={(i) => opened.push(i)} onSelectHashtag={noop} />,
      );
      await user.click(screen.getByRole("button", { name: "完食した #ラーメン" }));
      expect(opened).toEqual([0]);
    } finally {
      restore();
    }
  });

  it("本文など非インタラクティブ領域クリックでも表示中の写真 index を渡す（#101/#522）", async () => {
    const restore = mockSizes(0, 0);
    try {
      const user = userEvent.setup();
      const opened: Array<number | undefined> = [];
      render(
        <PostCard post={makePost()} index={0} now={2000} onOpen={(i) => opened.push(i)} onSelectHashtag={noop} />,
      );
      // 写真でもタグでもない本文テキストをクリック → カード全体クリックで拡大。
      await user.click(screen.getByText("完食した"));
      expect(opened).toEqual([0]);
    } finally {
      restore();
    }
  });

  it("タグクリックは onSelectHashtag のみ・onOpen は呼ばない（stopPropagation・#101）", async () => {
    const restore = mockSizes(0, 0);
    try {
      const user = userEvent.setup();
      let opened = 0;
      const picked: string[] = [];
      render(
        <PostCard
          post={makePost()}
          index={0}
          now={2000}
          onOpen={() => (opened += 1)}
          onSelectHashtag={(t) => picked.push(t)}
        />,
      );
      await user.click(screen.getByRole("button", { name: "#ラーメン" }));
      expect(picked).toEqual(["ラーメン"]);
      expect(opened).toBe(0); // stopPropagation でカード拡大は発火しない
    } finally {
      restore();
    }
  });

  it("複数写真カードで「次の写真」を押すと画像/alt/ページ表示が進み、onOpen は呼ばない（#522）", async () => {
    const restore = mockSizes(0, 0);
    try {
      const user = userEvent.setup();
      let opened = 0;
      render(
        <PostCard
          post={makeMultiPhotoPost()}
          index={0}
          now={2000}
          onOpen={() => (opened += 1)}
          onSelectHashtag={noop}
        />,
      );
      expect(screen.getByRole("img", { name: "実食記録 #ラーメン 1枚目" })).toHaveAttribute(
        "src",
        "https://example.com/one.jpg",
      );
      expect(screen.getByText("1/2")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "次の写真" }));

      expect(screen.getByRole("img", { name: "実食記録 #ラーメン 2枚目" })).toHaveAttribute(
        "src",
        "https://example.com/two.jpg",
      );
      expect(screen.getByText("2/2")).toBeInTheDocument();
      expect(opened).toBe(0);
    } finally {
      restore();
    }
  });

  it("複数写真カードで2枚目を表示中に写真を押すと onOpen に現在 index を渡す（#522）", async () => {
    const restore = mockSizes(0, 0);
    try {
      const user = userEvent.setup();
      const opened: Array<number | undefined> = [];
      render(
        <PostCard
          post={makeMultiPhotoPost()}
          index={0}
          now={2000}
          onOpen={(i) => opened.push(i)}
          onSelectHashtag={noop}
        />,
      );

      await user.click(screen.getByRole("button", { name: "次の写真" }));
      await user.click(screen.getByRole("button", { name: "実食記録 #ラーメン" }));

      expect(opened).toEqual([1]);
    } finally {
      restore();
    }
  });

  it("複数写真カードで2枚目を表示中に本文側を押しても onOpen に現在 index を渡す（#522）", async () => {
    const restore = mockSizes(0, 0);
    try {
      const user = userEvent.setup();
      const opened: Array<number | undefined> = [];
      render(
        <PostCard
          post={makeMultiPhotoPost()}
          index={0}
          now={2000}
          onOpen={(i) => opened.push(i)}
          onSelectHashtag={noop}
        />,
      );

      await user.click(screen.getByRole("button", { name: "次の写真" }));
      await user.click(screen.getByText("実食記録"));

      expect(opened).toEqual([1]);
    } finally {
      restore();
    }
  });

  it("複数写真カードで「前の写真」を押すと先頭から末尾へ wrap する（#522）", async () => {
    const restore = mockSizes(0, 0);
    try {
      const user = userEvent.setup();
      render(<PostCard post={makeMultiPhotoPost()} index={0} now={2000} onOpen={noop} onSelectHashtag={noop} />);

      await user.click(screen.getByRole("button", { name: "前の写真" }));

      expect(screen.getByRole("img", { name: "実食記録 #ラーメン 2枚目" })).toHaveAttribute(
        "src",
        "https://example.com/two.jpg",
      );
      expect(screen.getByText("2/2")).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it("1枚では矢印・ページ表示を出さず、2枚以上でだけ出す（#522）", () => {
    const restore = mockSizes(0, 0);
    try {
      const { rerender } = render(<PostCard post={makePost()} index={0} now={2000} onOpen={noop} onSelectHashtag={noop} />);
      expect(screen.queryByRole("button", { name: "前の写真" })).toBeNull();
      expect(screen.queryByRole("button", { name: "次の写真" })).toBeNull();
      expect(screen.queryByText("1/1")).toBeNull();

      rerender(<PostCard post={makeMultiPhotoPost()} index={0} now={2000} onOpen={noop} onSelectHashtag={noop} />);

      expect(screen.getByRole("button", { name: "前の写真" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "次の写真" })).toBeInTheDocument();
      expect(screen.getByText("1/2")).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it("左スワイプで次、右スワイプで前に切り替わる（#522）", () => {
    const restore = mockSizes(0, 0);
    try {
      render(
        <PostCard
          post={makeMultiPhotoPost({
            imageUrls: ["https://example.com/one.jpg", "https://example.com/two.jpg", "https://example.com/three.jpg"],
          })}
          index={0}
          now={2000}
          onOpen={noop}
          onSelectHashtag={noop}
        />,
      );
      const area = photoTouchArea(screen.getByRole("img", { name: "実食記録 #ラーメン 1枚目" }));

      fireEvent.touchStart(area, { touches: [{ clientX: 200, clientY: 100 }] });
      fireEvent.touchEnd(area, { changedTouches: [{ clientX: 80, clientY: 105 }] });
      expect(screen.getByRole("img", { name: "実食記録 #ラーメン 2枚目" })).toHaveAttribute(
        "src",
        "https://example.com/two.jpg",
      );

      fireEvent.touchStart(area, { touches: [{ clientX: 80, clientY: 100 }] });
      fireEvent.touchEnd(area, { changedTouches: [{ clientX: 200, clientY: 95 }] });
      expect(screen.getByRole("img", { name: "実食記録 #ラーメン 1枚目" })).toHaveAttribute(
        "src",
        "https://example.com/one.jpg",
      );
    } finally {
      restore();
    }
  });

  it("複数写真の horizontal swipe は reduced-motion=false で move 中だけ blur が付き、touchEnd で消える（#522）", () => {
    const restoreSizes = mockSizes(0, 0);
    const restoreMotion = stubReducedMotion(false);
    try {
      render(<PostCard post={makeMultiPhotoPost()} index={0} now={2000} onOpen={noop} onSelectHashtag={noop} />);
      const img = screen.getByRole("img", { name: "実食記録 #ラーメン 1枚目" });
      const blurWrapper = img.parentElement!;
      const area = photoTouchArea(img);

      fireEvent.touchStart(area, { touches: [{ clientX: 200, clientY: 100 }] });
      fireEvent.touchMove(area, { touches: [{ clientX: 120, clientY: 105 }] });
      const m = blurWrapper.style.filter.match(/blur\(([\d.]+)px\)/);
      expect(m).not.toBeNull();
      expect(Number.parseFloat(m![1]!)).toBeGreaterThan(0);

      fireEvent.touchEnd(area, { changedTouches: [{ clientX: 120, clientY: 105 }] });
      expect(blurWrapper.style.filter).toBe("");
    } finally {
      restoreMotion();
      restoreSizes();
    }
  });

  it("swipe成立直後に合成 click 相当が来ても onOpen を呼ばない（#522）", () => {
    const restore = mockSizes(0, 0);
    try {
      let opened = 0;
      render(
        <PostCard
          post={makeMultiPhotoPost()}
          index={0}
          now={2000}
          onOpen={() => (opened += 1)}
          onSelectHashtag={noop}
        />,
      );
      const img = screen.getByRole("img", { name: "実食記録 #ラーメン 1枚目" });
      const button = screen.getByRole("button", { name: "実食記録 #ラーメン" });
      const area = photoTouchArea(img);

      fireEvent.touchStart(area, { touches: [{ clientX: 200, clientY: 100 }] });
      fireEvent.touchEnd(area, { changedTouches: [{ clientX: 80, clientY: 105 }] });
      fireEvent.click(button);

      expect(screen.getByRole("img", { name: "実食記録 #ラーメン 2枚目" })).toBeInTheDocument();
      expect(opened).toBe(0);
    } finally {
      restore();
    }
  });

  it("複数写真化後もタグクリックは onSelectHashtag のみ・onOpen は呼ばない（#522）", async () => {
    const restore = mockSizes(0, 0);
    try {
      const user = userEvent.setup();
      let opened = 0;
      const picked: string[] = [];
      render(
        <PostCard
          post={makeMultiPhotoPost()}
          index={0}
          now={2000}
          onOpen={() => (opened += 1)}
          onSelectHashtag={(t) => picked.push(t)}
        />,
      );

      await user.click(screen.getByRole("button", { name: "#ラーメン" }));

      expect(picked).toEqual(["ラーメン"]);
      expect(opened).toBe(0);
    } finally {
      restore();
    }
  });

  it("imageUrls=[] かつ imageUrl=null でも例外なく描画し、写真操作UIを出さない（#522）", () => {
    const restore = mockSizes(0, 0);
    try {
      render(
        <PostCard
          post={makePost({ imageUrls: [], imageUrl: null })}
          index={0}
          now={2000}
          onOpen={noop}
          onSelectHashtag={noop}
        />,
      );

      expect(screen.queryByRole("img")).toBeNull();
      expect(screen.queryByRole("button", { name: "前の写真" })).toBeNull();
      expect(screen.queryByRole("button", { name: "次の写真" })).toBeNull();
      expect(screen.queryByText(/\d+\/\d+/)).toBeNull();
      expect(screen.getByText("完食した")).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it("ハッシュタグは ja 正準のまま表示し、クリックで onSelectHashtag に渡る", async () => {
    const restore = mockSizes(0, 0);
    try {
      const user = userEvent.setup();
      const picked: string[] = [];
      render(
        <LocaleProvider value="en">
          <PostCard
            post={makePost({ hashtags: ["ジャンクフード"] })}
            index={0}
            now={2000}
            onOpen={noop}
            onSelectHashtag={(tg) => picked.push(tg)}
          />
        </LocaleProvider>,
      );
      await user.click(screen.getByRole("button", { name: "#ジャンクフード" }));
      expect(picked).toEqual(["ジャンクフード"]);
    } finally {
      restore();
    }
  });

  it("profile があれば著者名を出す（#35）", () => {
    const restore = mockSizes(0, 0);
    try {
      render(
        <PostCard
          post={makePost()}
          index={0}
          now={2000}
          onOpen={noop}
          onSelectHashtag={noop}
          profile={{ name: "カコ食いしん坊", picture: null, about: null, websites: [] }}
        />,
      );
      expect(screen.getByText("カコ食いしん坊")).toBeInTheDocument();
    } finally {
      restore();
    }
  });

  it("profile 未取得なら名無しさんにフォールバックし、リンクの識別補助には npub を残す（#531）", () => {
    const restore = mockSizes(0, 0);
    try {
      render(
        <PostCard
          post={makePost({ pubkey: "a".repeat(64) })}
          index={0}
          now={2000}
          onOpen={noop}
          onSelectHashtag={noop}
          profile={null}
        />,
      );
      const npub = nip19.npubEncode("a".repeat(64));
      const link = screen.getByRole("link", { name: /^名無しさん（npub1.*….*）のプロフィール$/ });
      expect(link).toHaveAttribute("href", `/u?npub=${npub}`);
      expect(link).toHaveTextContent("名無しさん");
      expect(link).not.toHaveTextContent("npub");
    } finally {
      restore();
    }
  });

  it("空白だけのプロフィール名も英語では Anonymous と表示する", () => {
    const restore = mockSizes(0, 0);
    try {
      render(
        <LocaleProvider value="en">
          <PostCard
            post={makePost({ pubkey: "b".repeat(64) })}
            index={0}
            now={2000}
            onOpen={noop}
            onSelectHashtag={noop}
            profile={{ name: " \t ", picture: null, about: null, websites: [] }}
          />
        </LocaleProvider>,
      );
      const link = screen.getByRole("link", { name: /^Anonymous's profile \(npub1.*….*\)$/ });
      expect(link).toHaveTextContent("Anonymous");
      expect(link).not.toHaveTextContent("npub");
    } finally {
      restore();
    }
  });

  it("プロフィール遅延取得で名無しさんから trim 済み表示名へ遷移する", () => {
    const restore = mockSizes(0, 0);
    try {
      const post = makePost({ pubkey: "c".repeat(64) });
      const props = { post, index: 0, now: 2000, onOpen: noop, onSelectHashtag: noop };
      const { rerender } = render(<PostCard {...props} profile={null} />);
      expect(screen.getByText("名無しさん")).toBeInTheDocument();

      rerender(
        <PostCard
          {...props}
          profile={{ name: "  みかん  ", picture: null, about: null, websites: [] }}
        />,
      );
      expect(screen.queryByText("名無しさん")).not.toBeInTheDocument();
      expect(screen.getByRole("link", { name: "みかん のプロフィール" })).toHaveTextContent("みかん");
    } finally {
      restore();
    }
  });

  // いいね数・コメント数の表示（#276）。カードは 1 以上のときだけ控えめに添え、
  // 0 / undefined はその要素ごと描画しない（hidden/style でなく DOM の有無で判定）。
  describe("いいね/コメント数（#276・カードは0非表示）", () => {
    function renderCard(props: { reactionCount?: number; commentCount?: number; isLikedByMe?: boolean }) {
      return render(
        <PostCard
          post={makePost()}
          index={0}
          now={2000}
          onOpen={noop}
          onSelectHashtag={noop}
          {...props}
        />,
      );
    }

    it("reactionCount=5 のときいいね要素が出て「5」を表示する", () => {
      const restore = mockSizes(0, 0);
      try {
        renderCard({ reactionCount: 5 });
        const like = screen.getByLabelText("いいね 5");
        expect(like).toBeInTheDocument();
        expect(like.querySelector("svg")).toHaveClass("text-ha-orange");
        // 数字「5」は いいね要素の中に出る。
        expect(within(like).getByText("5")).toBeInTheDocument();
      } finally {
        restore();
      }
    });

    it("自分がいいねしている reactionCount は塗りハートで表示する", () => {
      const restore = mockSizes(0, 0);
      try {
        renderCard({ reactionCount: 5, isLikedByMe: true });
        const like = screen.getByLabelText("いいね 5");
        expect(like.querySelector("svg")).toHaveClass("text-ha-yellow");
      } finally {
        restore();
      }
    });

    it("commentCount=3 のときコメント要素が出て「3」を表示する", () => {
      const restore = mockSizes(0, 0);
      try {
        renderCard({ commentCount: 3 });
        const comment = screen.getByLabelText("コメント 3");
        expect(comment).toBeInTheDocument();
        expect(within(comment).getByText("3")).toBeInTheDocument();
      } finally {
        restore();
      }
    });

    it("reactionCount=0 のときいいね要素は DOM に存在しない（要素の有無で判定）", () => {
      const restore = mockSizes(0, 0);
      try {
        renderCard({ reactionCount: 0 });
        // hidden/style でなく、要素そのものが描画されていないことを確認する。
        expect(screen.queryByLabelText(/^いいね/)).toBeNull();
      } finally {
        restore();
      }
    });

    it("commentCount=0 のときコメント要素は DOM に存在しない", () => {
      const restore = mockSizes(0, 0);
      try {
        renderCard({ commentCount: 0 });
        expect(screen.queryByLabelText(/^コメント/)).toBeNull();
      } finally {
        restore();
      }
    });

    it("どちらも渡さない（undefined）ときは いいね/コメント要素とも存在しない", () => {
      const restore = mockSizes(0, 0);
      try {
        renderCard({});
        expect(screen.queryByLabelText(/^いいね/)).toBeNull();
        expect(screen.queryByLabelText(/^コメント/)).toBeNull();
      } finally {
        restore();
      }
    });

    it("reactionCount=2・commentCount=0 ではいいねだけ出てコメントは出ない（片方0の出し分け）", () => {
      const restore = mockSizes(0, 0);
      try {
        renderCard({ reactionCount: 2, commentCount: 0 });
        expect(screen.getByLabelText("いいね 2")).toBeInTheDocument();
        expect(screen.queryByLabelText(/^コメント/)).toBeNull();
      } finally {
        restore();
      }
    });
  });
});
