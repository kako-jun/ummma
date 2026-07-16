import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nip19 } from "nostr-tools";
import type { FeedPost, Profile } from "../../lib/feed/parse.ts";

// relay 取得はモック境界で止める。UserProfile は fetchMyPosts/fetchMyProfileResilient で
// 対象の公開投稿とプロフィールを引く。投稿一覧の PostGrid 依存（いいね/コメント/著者）も空で塞ぐ。
// nip19 は本物（npub → hex の decode 経路をそのまま検証するため）。
const fetchMyPosts = vi.fn();
const fetchMyProfileResilient = vi.fn();

vi.mock("../../lib/nostr/client.ts", () => ({
  fetchMyPosts: (...args: unknown[]) => fetchMyPosts(...args),
  fetchMyProfileResilient: (...args: unknown[]) => fetchMyProfileResilient(...args),
  // PostGrid のカード集計（#276 / #462・統合バッチ）と著者プロフィール（#35）はこの検証では空 Map。
  fetchEngagementCountsBatch: () => Promise.resolve({ reactions: new Map(), comments: new Map() }),
  fetchProfiles: () => Promise.resolve(new Map()),
  fetchReactionState: () => Promise.resolve({ count: 0, myReactionId: undefined }),
  fetchReplies: () => Promise.resolve([]),
}));

import UserProfile from "./UserProfile.tsx";

const PUBKEY = "a".repeat(64);
const NPUB = nip19.npubEncode(PUBKEY);

function makePost(overrides: Partial<FeedPost> & { id: string }): FeedPost {
  return {
    pubkey: PUBKEY,
    createdAt: Math.floor(Date.now() / 1000),
    caption: "植物",
    imageUrls: ["https://image.nostr.build/x.jpg"],
    imageUrl: "https://image.nostr.build/x.jpg",
    hashtags: [],
    shotDates: [],    ...overrides,
  };
}

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return { name: null, picture: null, about: null, websites: [], ...overrides };
}

describe("UserProfile（他人の公開プロフィール・#272 段階3）", () => {
  beforeEach(() => {
    fetchMyPosts.mockReset();
    fetchMyProfileResilient.mockReset();
    window.localStorage.clear();
    localStorage.setItem("ummma:lang", "ja"); // #147: clear 後も locale は ja 固定（テストは原典で検証）
    window.history.replaceState(null, "", "/u");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("npub 欠落は invalid（取得に行かず案内を出す）", async () => {
    render(<UserProfile />);
    expect(await screen.findByText(/プロフィールが見つかりませんでした/)).toBeInTheDocument();
    expect(fetchMyPosts).not.toHaveBeenCalled();
  });

  it("npub でない bech32（note）は invalid", async () => {
    const note = nip19.noteEncode("b".repeat(64));
    window.history.replaceState(null, "", "/u?npub=" + note);
    render(<UserProfile />);
    expect(await screen.findByText(/プロフィールが見つかりませんでした/)).toBeInTheDocument();
    expect(fetchMyPosts).not.toHaveBeenCalled();
  });

  it("?npub= を pubkey hex に直して取得し、名前と活動スタッツ（投稿/写真）を出す", async () => {
    fetchMyPosts.mockResolvedValue([
      makePost({ id: "1", imageUrls: ["a.jpg", "b.jpg"] }),
      makePost({ id: "2", imageUrls: ["c.jpg"] }),
    ]);
    fetchMyProfileResilient.mockResolvedValue(makeProfile({ name: "葉子" }));
    window.history.replaceState(null, "", "/u?npub=" + NPUB);
    render(<UserProfile />);

    // npub でなく decode 後の hex で取得する。
    await waitFor(() => expect(fetchMyPosts).toHaveBeenCalledWith(PUBKEY));
    // 見出し（プロフィール名）。
    expect(await screen.findByRole("heading", { level: 1, name: "葉子" })).toBeInTheDocument();
    // 活動スタッツ（投稿2件・写真3枚。市民レベル等の脱ゲーム化スタッツは持たない）。
    const section = await screen.findByRole("region", { name: "葉子の活動" });
    expect(within(section).getByText("投稿").parentElement).toHaveTextContent("2件");
    expect(within(section).getByText("写真").parentElement).toHaveTextContent("3枚");
  });

  it("プロフィール名が無い人は名無しさんを見出しにし、aria-label に npub の識別補助を残す", async () => {
    fetchMyPosts.mockResolvedValue([makePost({ id: "1" })]);
    fetchMyProfileResilient.mockResolvedValue(null);
    window.history.replaceState(null, "", "/u?npub=" + NPUB);
    render(<UserProfile />);

    await waitFor(() => expect(fetchMyPosts).toHaveBeenCalledWith(PUBKEY));
    const h1 = await screen.findByRole("heading", { level: 1 });
    expect(h1).toHaveTextContent("名無しさん");
    expect(h1.getAttribute("aria-label")).toMatch(/^名無しさん（npub1.*….*）$/);
    // hasName=false → 名無しさん。活動スタッツの見出し（region 名）にも名無しさんが出る。
    expect(await screen.findByRole("region", { name: "名無しさんの活動" })).toBeInTheDocument();
  });

  it("空白だけのプロフィール名も名無しさんとして扱う", async () => {
    fetchMyPosts.mockResolvedValue([]);
    fetchMyProfileResilient.mockResolvedValue(makeProfile({ name: " \t " }));
    window.history.replaceState(null, "", "/u?npub=" + NPUB);
    render(<UserProfile />);

    const h1 = await screen.findByRole("heading", { level: 1, name: /^名無しさん（npub1.*….*）$/ });
    expect(h1).toHaveTextContent("名無しさん");
    expect(h1).not.toHaveTextContent("npub");
    expect(await screen.findByRole("region", { name: "名無しさんの活動" })).toBeInTheDocument();
  });

  it("プロフィール遅延取得で名無しさんから trim 済み表示名へ遷移する", async () => {
    let resolveProfile!: (profile: Profile) => void;
    fetchMyPosts.mockResolvedValue([]);
    fetchMyProfileResilient.mockReturnValue(
      new Promise<Profile>((resolve) => {
        resolveProfile = resolve;
      }),
    );
    window.history.replaceState(null, "", "/u?npub=" + NPUB);
    render(<UserProfile />);

    expect(await screen.findByRole("heading", { level: 1, name: /^名無しさん（npub1.*….*）$/ })).toBeInTheDocument();
    resolveProfile(makeProfile({ name: "  葉子  " }));
    expect(await screen.findByRole("heading", { level: 1, name: "葉子" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1, name: /名無しさん/ })).not.toBeInTheDocument();
  });

  it("isLikelyMe はローカル名とプロフィール名を trim 後に比較する", async () => {
    localStorage.setItem("ummma:name", "  葉子 ");
    fetchMyPosts.mockResolvedValue([]);
    fetchMyProfileResilient.mockResolvedValue(makeProfile({ name: " 葉子  " }));
    window.history.replaceState(null, "", "/u?npub=" + NPUB);
    render(<UserProfile />);

    expect(await screen.findByRole("link", { name: /これはあなたの公開プロフィールです/ })).toHaveAttribute(
      "href",
      "/me",
    );
  });

  it("未名乗りプロフィールと空白ローカル名は isLikelyMe にしない", async () => {
    localStorage.setItem("ummma:name", "   ");
    fetchMyPosts.mockResolvedValue([]);
    fetchMyProfileResilient.mockResolvedValue(makeProfile({ name: " " }));
    window.history.replaceState(null, "", "/u?npub=" + NPUB);
    render(<UserProfile />);

    await screen.findByRole("heading", { level: 1, name: /^名無しさん（npub1.*….*）$/ });
    expect(screen.queryByRole("link", { name: /これはあなたの公開プロフィールです/ })).not.toBeInTheDocument();
  });

  it("取得失敗は error 状態（再試行ボタンを出す）", async () => {
    fetchMyPosts.mockRejectedValue(new Error("relay down"));
    fetchMyProfileResilient.mockResolvedValue(null);
    window.history.replaceState(null, "", "/u?npub=" + NPUB);
    render(<UserProfile />);
    expect(await screen.findByRole("button", { name: "再試行" })).toBeInTheDocument();
  });
});
