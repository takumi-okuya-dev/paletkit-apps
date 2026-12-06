// 読書記録のやってみることの読み書き（specs/reading/004-explain-try/data-model.md・research.md R6）。窓口（routes.ts）だけが呼ぶ。
// 結果を待つもの（結果なしか not_yet）は1冊に3つまで。足すときに本の行を押さえてから数える（同時に足しても4つにならない）。
// 結果を入れると結果を残した時刻を今にする。結果を消す道（null に戻す）は作らない。文と一言はログに渡さない。
import { READING_ERRORS, READING_TRY_LIMITS } from "@workspace/contracts/reading";
import type {
  ReadingTryResult,
  Try,
  TryCreateInput,
  TryUpdateInput,
} from "@workspace/contracts/reading";
import { and, asc, count, eq, isNull, or, sql } from "drizzle-orm";
import type { PgUpdateSetSource } from "drizzle-orm/pg-core";
import type { Executor } from "../../kernel/db.ts";
import { AppError } from "../../kernel/errors.ts";
import type { OwnedBook, OwnedTry } from "./access.ts";
import { readingTry } from "./schema.ts";

/**
 * やってみることの行を、返す形にする。
 * @param row やってみることの行
 * @returns やってみること
 */
export function toTry(row: OwnedTry): Try {
  return {
    id: row.id,
    bookId: row.bookId,
    text: row.text,
    scheduledAt: row.scheduledAt.toISOString(),
    result: row.result as ReadingTryResult | null,
    resultNote: row.resultNote,
    resultAt: row.resultAt ? row.resultAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * 本のやってみることを、予定の日時の順に読む。
 * @param db DB
 * @param bookId 持ち主を確かめた本の ID
 * @returns やってみること
 */
export async function triesOf(db: Executor, bookId: string): Promise<Try[]> {
  const rows = await db
    .select()
    .from(readingTry)
    .where(eq(readingTry.bookId, bookId))
    .orderBy(asc(readingTry.scheduledAt), asc(readingTry.createdAt));
  return rows.map(toTry);
}

/**
 * やってみることを足す（結果を待つものが3つあれば断る）。
 * @param db DB（トランザクション。本の行を押さえたもの）
 * @param book 持ち主を確かめ、行を押さえた本
 * @param input 文と予定の日時
 * @returns 足したやってみること
 * @throws {AppError} 結果を待つものが3つある（READING_TRY_LIMIT）
 */
export async function insertTry(
  db: Executor,
  book: OwnedBook,
  input: TryCreateInput,
): Promise<Try> {
  const [open] = await db
    .select({ n: count() })
    .from(readingTry)
    .where(
      and(
        eq(readingTry.bookId, book.id),
        or(isNull(readingTry.result), eq(readingTry.result, "not_yet")),
      ),
    );
  if ((open?.n ?? 0) >= READING_TRY_LIMITS.openPerBook) {
    throw new AppError(READING_ERRORS.TRY_LIMIT);
  }
  const [row] = await db
    .insert(readingTry)
    .values({
      bookId: book.id,
      ownerAccountId: book.ownerAccountId,
      text: input.text,
      scheduledAt: new Date(input.scheduledAt),
    })
    .returning();
  if (!row) throw new Error("やってみることを足せませんでした。");
  return toTry(row);
}

/**
 * やってみることを直す（送った欄だけ）。
 * @param db DB（トランザクション。行を押さえたもの）
 * @param current 持ち主を確かめ、行を押さえたやってみること
 * @param input 直す欄
 * @returns 直したやってみること
 * @throws {AppError} 結果のないものに一言を入れようとした（INVALID_INPUT）
 */
export async function updateTry(
  db: Executor,
  current: OwnedTry,
  input: TryUpdateInput,
): Promise<Try> {
  const nextResult = input.result ?? current.result;
  if (typeof input.resultNote === "string" && nextResult === null) {
    throw new AppError("INVALID_INPUT", {
      fields: [{ path: "resultNote", message: "結果を選んでから、一言を書いてください。" }],
    });
  }
  const values: PgUpdateSetSource<typeof readingTry> = {};
  if (input.text !== undefined) values.text = input.text;
  if (input.scheduledAt !== undefined) values.scheduledAt = new Date(input.scheduledAt);
  if (input.result !== undefined) {
    values.result = input.result;
    values.resultAt = sql`now()`;
  }
  if (input.resultNote !== undefined) values.resultNote = input.resultNote;
  const [row] = await db
    .update(readingTry)
    .set(values)
    .where(eq(readingTry.id, current.id))
    .returning();
  if (!row) throw new AppError(READING_ERRORS.NOT_FOUND);
  return toTry(row);
}

/**
 * やってみることを消す。
 * @param db DB
 * @param current 持ち主を確かめたやってみること
 */
export async function deleteTry(db: Executor, current: OwnedTry): Promise<void> {
  await db.delete(readingTry).where(eq(readingTry.id, current.id));
}
