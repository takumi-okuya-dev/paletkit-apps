// 本の入力の形（reading-003）：買う所のリンクは https:// の URL だけ（javascript:・data:・http:・ユーザー名入り・URL でない文・長すぎは通さない）・
// 空は null（消す）・本を足すときの状態・本を直すときの買ったかどうか。
import { describe, expect, it } from "vitest";
import {
  BookCreateInput,
  BookUpdateInput,
  PurchaseUrlInput,
  READING_BOOK_LIMITS,
} from "./index.ts";

describe("買う所のリンク", () => {
  it("https:// の URL は、前後の空白を除いてそのまま受ける（書きかえない）", () => {
    const url = "https://www.example.com/dp/0000000000?tag=someone-22";
    expect(PurchaseUrlInput.parse(`  ${url}  `)).toBe(url);
  });

  it("空・空白だけ・null は null（消す）。送らなければ undefined（変えない）", () => {
    expect(PurchaseUrlInput.parse("")).toBeNull();
    expect(PurchaseUrlInput.parse("   ")).toBeNull();
    expect(PurchaseUrlInput.parse(null)).toBeNull();
    expect(PurchaseUrlInput.parse(undefined)).toBeUndefined();
  });

  it("https: 以外・ユーザー名入り・URL でない文は通さない", () => {
    for (const value of [
      "http://www.example.com/",
      "javascript:alert(1)",
      "data:text/html,<p>x</p>",
      "https://user:pass@www.example.com/",
      "https://user@www.example.com/",
      "www.example.com/dp/0000000000",
      // URL としては https: と読めるが、頭が小文字の「https://」でないもの（書きかえずに持つので通さない）
      "HTTPS://www.example.com/",
      "Https://www.example.com/",
      "https:/www.example.com/",
      "https:www.example.com/",
      "https:\\\\www.example.com/",
      "見本の本屋",
    ]) {
      const result = PurchaseUrlInput.safeParse(value);
      expect(result.success, value).toBe(false);
      expect(result.error?.issues[0]?.message).toBe(
        "買う所は https:// で始まる URL を貼ってください。",
      );
    }
  });

  it("2,000字まで", () => {
    const head = "https://www.example.com/";
    const max = head + "a".repeat(READING_BOOK_LIMITS.purchaseUrl - head.length);
    expect(PurchaseUrlInput.parse(max)).toBe(max);
    expect(PurchaseUrlInput.safeParse(`${max}a`).success).toBe(false);
  });
});

describe("本の入力の状態と買ったかどうか", () => {
  it("本を足すときは状態を選べる（なければ送らない）", () => {
    const base = { title: "見本の本", catalogSource: "manual" } as const;
    expect(BookCreateInput.parse({ ...base, status: "interested" }).status).toBe("interested");
    expect(BookCreateInput.parse(base).status).toBeUndefined();
    expect(BookCreateInput.safeParse({ ...base, status: "unread" }).success).toBe(false);
  });

  it("本を直すときは、買ったかどうかとリンクを別々に送れる", () => {
    expect(BookUpdateInput.parse({ purchaseStatus: "planned" })).toEqual({
      purchaseStatus: "planned",
    });
    expect(BookUpdateInput.parse({ purchaseUrl: "" })).toEqual({ purchaseUrl: null });
    expect(BookUpdateInput.safeParse({ purchaseStatus: "ordered" }).success).toBe(false);
  });
});
