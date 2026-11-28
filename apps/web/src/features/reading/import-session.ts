// 取りこみの画面（/reading/import）から確かめの画面（/reading/import/confirm）へ、読み取った中身を渡す置き場（画面の中だけ）。
// マーカーの文は、道・search params・sessionStorage・localStorage に入れない（PRD 5章）。読み直したら消える（確かめの画面は取りこみの画面へ戻す）。
import type { ImportedMarker } from "./import/goodnotes.ts";
import type { ReadingMarkerSource } from "@workspace/contracts/reading";

/** 読み取った中身。 */
export type ImportDraft = {
  /** どこから取りこむか */
  source: ReadingMarkerSource;
  /** 読み取ったファイルの名前（貼り付けは null。入れる本の候補を出すのに使う） */
  fileName: string | null;
  /** 書き出しに入っていた書名（Kindle の書き出しだけ。入れる本の候補と、新しく登録するときの書名に使う） */
  bookTitle: string | null;
  /** 読み取ったマーカー */
  markers: ImportedMarker[];
  /** 入れる本（先に選んであれば） */
  bookId: string | null;
  /** 上限をこえて読まなかった行（貼り付けだけ） */
  skippedLines: number[];
  /** 文が長すぎて入れないマーカーの数（ファイルだけ） */
  skippedCount: number;
  /** 「…」で終わるマーカーの数（出版社の上限で切れたかもしれないもの。Kindle の書き出しだけ。reading-002 の research R4） */
  truncatedCount: number;
};

let draft: ImportDraft | undefined;

/**
 * 読み取った中身を置く。
 * @param next 中身
 */
export function setImportDraft(next: ImportDraft): void {
  draft = next;
}

/**
 * 読み取った中身を読む。
 * @returns 中身（なければ undefined）
 */
export function getImportDraft(): ImportDraft | undefined {
  return draft;
}

/** 読み取った中身を消す（入れ終えたとき・やめたとき）。 */
export function clearImportDraft(): void {
  draft = undefined;
}

/** 取りこみで状態を読んでいる途中に変えた本（本の画面で1回だけ知らせる。reading-003 の research R4）。 */
let startedReadingBookId: string | undefined;

/**
 * 取りこみで、本の状態を読んでいる途中に変えたことを覚える。
 * @param bookId 本
 */
export function noteStartedReading(bookId: string): void {
  startedReadingBookId = bookId;
}

/**
 * 本の状態を読んでいる途中に変えたばかりか（消さずに読む）。
 * @param bookId 本
 * @returns 変えたばかりなら true
 */
export function peekStartedReading(bookId: string): boolean {
  return startedReadingBookId === bookId;
}

/** 読んでいる途中に変えた知らせを消す（本の画面で出したあと）。 */
export function clearStartedReading(): void {
  startedReadingBookId = undefined;
}
