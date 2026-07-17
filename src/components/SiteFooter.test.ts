import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { t } from "../lib/i18n/t.ts";

const footerSrc = readFileSync(join(import.meta.dirname, "SiteFooter.astro"), "utf8");
const layoutSrc = readFileSync(join(import.meta.dirname, "..", "layouts", "MainLayout.astro"), "utf8");
const internalNavSrc = footerSrc.slice(footerSrc.indexOf("<nav"), footerSrc.indexOf("</nav>") + "</nav>".length);
const internalHrefs = [...internalNavSrc.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
const externalArraySrc = footerSrc.slice(footerSrc.indexOf("const external = ["), footerSrc.indexOf("];", footerSrc.indexOf("const external = [")));
const externalHrefs = [...externalArraySrc.matchAll(/href: "([^"]+)"/g)].map((match) => match[1]);
const shellKeysSrc = layoutSrc.slice(layoutSrc.indexOf("const shellKeys"), layoutSrc.indexOf("];", layoutSrc.indexOf("const shellKeys")));

describe("フッタ・窓口ナビ", () => {
  it("/vote へのフィードバックリンクが存在する", () => {
    expect(footerSrc).toContain('href="/vote"');
    expect(footerSrc).toContain('data-i18n="nav.vote"');
  });

  it("MainLayout の shellKeys に nav.vote が含まれる（言語 swap 対象からの漏れ防止）", () => {
    expect(shellKeysSrc).toContain('"nav.vote"');
  });

  it("hanoba の市政窓口（gazette/ranking）は残っていない", () => {
    expect(footerSrc).not.toContain('href="/gazette"');
    expect(footerSrc).not.toContain('href="/ranking"');
  });
});

describe("フッタ導線順", () => {
  it("内部ナビ href は指定した DOM 順で並ぶ", () => {
    expect(internalHrefs).toEqual(["/about", "/vote", "/discover", "/me", "/compose"]);
  });

  it("さがすとあなたの記録は隣接する", () => {
    expect(internalHrefs.indexOf("/me") - internalHrefs.indexOf("/discover")).toBe(1);
  });

  it("内部ナビ href は重複しない", () => {
    expect(new Set(internalHrefs).size).toBe(internalHrefs.length);
  });

  it("外部リンクは mypace、GitHub の順を維持する", () => {
    expect(externalHrefs).toEqual(["https://mypace.llll-ll.com", "https://github.com/kako-jun/ummma"]);
  });

  it("mypace と GitHub は内部 nav の外に置く", () => {
    expect(internalNavSrc).not.toMatch(/mypace\.llll-ll\.com|github\.com/);
  });

  it("mobile/desktop は単一 nav の同じ DOM 順を使い、CSS order で並べ替えない", () => {
    expect(footerSrc.match(/<nav\b/g)).toHaveLength(1);
    expect(internalNavSrc).not.toMatch(/(?:^|\s)(?:sm:|md:|lg:)?order-/);
  });
});

describe("フッタ公開情報", () => {
  it("Nostalgic Counter はフッタに小さく置き、実IDを使う", () => {
    expect(footerSrc).toContain("<nostalgic-counter");
    expect(footerSrc).toContain("NOSTALGIC_COUNTER_ID");
    expect(footerSrc).toContain("訪問者");
  });

  it("version 表記を出す", () => {
    expect(footerSrc).toContain("UMMMA_BUILD_DATE");
    expect(footerSrc).toContain("v{UMMMA_BUILD_DATE}");
  });

  it("GitHub Sponsors はフッタ外部リンクに混ぜない", () => {
    expect(footerSrc).not.toContain("github.com/sponsors");
  });
});

describe("フッタナビの aria", () => {
  it.each([
    ["ja", "フッターナビゲーション"],
    ["en", "Footer navigation"],
    ["es", "Navegación del pie de página"],
    ["zh", "页脚导航"],
  ] as const)("%s は footer.nav.aria の専用訳を持つ", (locale, expected) => {
    expect(t(locale, "footer.nav.aria")).toBe(expected);
  });

  it("nav は初期 aria-label と言語差し替え属性を持つ", () => {
    expect(internalNavSrc).toContain('aria-label={t(locale, "footer.nav.aria")}');
    expect(internalNavSrc).toContain('data-i18n-aria="footer.nav.aria"');
  });

  it("MainLayout shellKeys は footer.nav.aria を含む", () => {
    expect(shellKeysSrc).toContain('"footer.nav.aria"');
  });
});
