// やってみることのカレンダーの予定と、思い出す画面のリンク。
import { describe, expect, it } from "vitest";
import { rememberPageUrl, tryCalendarUrl } from "./links.ts";

/** 見本の本。 */
const BOOK = { id: "0193a1b2-0000-7000-8000-000000000301", title: "見本のネットワーク入門" };

describe("思い出す画面とカレンダーのリンク", () => {
  it("LIFF ID があればミニアプリの URL、なければ画面の源＋道", () => {
    expect(rememberPageUrl(BOOK.id, "1234567890-AbCdEf", "https://example.test")).toBe(
      `https://miniapp.line.me/1234567890-AbCdEf/reading/books/${BOOK.id}/remember`,
    );
    expect(rememberPageUrl(BOOK.id, "", "https://example.test")).toBe(
      `https://example.test/reading/books/${BOOK.id}/remember`,
    );
  });

  it("カレンダーの予定は、題・予定の日時から30分・説明に書名と思い出す画面のリンク", () => {
    const url = new URL(
      tryCalendarUrl(
        { text: "朝の会議で結論から話す", scheduledAt: "2026-12-20T03:00:00.000Z" },
        BOOK,
        "https://example.test/remember",
      ),
    );
    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("text")).toBe("やってみる：朝の会議で結論から話す");
    expect(url.searchParams.get("dates")).toBe("20261220T030000Z/20261220T033000Z");
    expect(url.searchParams.get("details")).toBe(
      "『見本のネットワーク入門』\n\n思い出す：https://example.test/remember",
    );
  });
});
