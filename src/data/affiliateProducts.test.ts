import { describe, expect, it } from "vitest";
import { AFFILIATE_ENABLED, AFFILIATE_PRODUCTS } from "./affiliateProducts.ts";

describe("affiliateProducts", () => {
  it("AFFILIATE_ENABLED は boolean", () => {
    expect(typeof AFFILIATE_ENABLED).toBe("boolean");
  });

  it("フォーク直後は選定前で 0 件（食べ物向けの選定待ち）", () => {
    expect(AFFILIATE_PRODUCTS.length).toBe(0);
  });

  // 商品を追加したら、各商品のデータ契約（title/caption 非空・amzn.to 短縮リンク・Amazon CDN 画像）を
  // 検証する it.each をここに復活させる（hanoba 時代の契約テストは 0 件ガード追加のため撤去した）。
});
