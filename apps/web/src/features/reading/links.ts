// やってみることのカレンダーの予定と、思い出す画面のリンク（specs/reading/004-explain-try/research.md R8・PRD 6章）。
// 思い出す画面のリンクは、LIFF ID（組み立てのときに埋めた __LIFF_ID__）があれば LINE ミニアプリの URL、ない手元・E2E だけ画面の源＋道
// （booking の links.ts と同じ形。ほかの領域のファイルは読まない）。カレンダーは Google の追加の画面を開くだけ（API は使わない）。
import { googleCalendarUrl, miniAppPermalink } from "@workspace/contracts/core";
import type { Try } from "@workspace/contracts/reading";

/** 組み立てのときに埋めた LIFF ID（空なら LINE につながない手元・テスト）。 */
const BUILT_LIFF_ID = __LIFF_ID__.trim();

/** カレンダーの予定の長さ（ミリ秒。research R8：30分）。 */
const TRY_EVENT_MS = 30 * 60 * 1000;

/**
 * 思い出す画面の道。
 * @param bookId 本の ID
 * @returns `/reading/books/{bookId}/remember`
 */
export function rememberPath(bookId: string): string {
  return `/reading/books/${encodeURIComponent(bookId)}/remember`;
}

/**
 * 思い出す画面の URL（カレンダーの予定の説明に入れる）。
 * @param bookId 本の ID
 * @param liffId LIFF ID（既定は組み立てのときに埋めた値）
 * @param origin 画面の源（LIFF ID がないときだけ使う。既定は今の画面の源）
 * @returns ミニアプリの URL（LIFF ID がなければ画面の源＋道）
 */
export function rememberPageUrl(
  bookId: string,
  liffId: string = BUILT_LIFF_ID,
  origin: string = window.location.origin,
): string {
  const path = rememberPath(bookId);
  return liffId !== "" ? miniAppPermalink(liffId, path) : `${origin}${path}`;
}

/**
 * やってみることを Google カレンダーに入れる画面の URL。
 * @param item やってみること（文と予定の日時）
 * @param book 本（ID と書名）
 * @param rememberUrl 思い出す画面の URL（既定は rememberPageUrl）
 * @returns Google カレンダーの追加の画面の URL
 */
export function tryCalendarUrl(
  item: Pick<Try, "text" | "scheduledAt">,
  book: { id: string; title: string },
  rememberUrl: string = rememberPageUrl(book.id),
): string {
  const startsAt = new Date(item.scheduledAt);
  return googleCalendarUrl({
    title: `やってみる：${item.text}`,
    startsAt,
    endsAt: new Date(startsAt.getTime() + TRY_EVENT_MS),
    details: `『${book.title}』\n\n思い出す：${rememberUrl}`,
  });
}
