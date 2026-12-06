// 思い出す画面に出すものを選び、出したマーカーを「見せた」にする（specs/reading/004-explain-try/research.md R9・PRD FR-R26）。
// 選び方：消していないマーカーを、コメントのあるもの → 前に見せたのが古いもの（見せていないものが先）→ 本の中の位置の順に5つ。
// 同じ日（日本時間）に開き直したときは、見せた時刻を変えない（1日に1回として数える）。中身はログに渡さない。
import { REMEMBER_MARKER_COUNT } from "@workspace/contracts/reading";
import type { RememberResult } from "@workspace/contracts/reading";
import { and, asc, count, eq, inArray, isNull, or, sql } from "drizzle-orm";
import type { Executor } from "../../kernel/db.ts";
import type { OwnedBook } from "./access.ts";
import { toMarker } from "./repository.ts";
import { readingMarker } from "./schema.ts";
import { triesOf } from "./tries.ts";

/**
 * 思い出す画面の中身を選び、出したマーカーの見せた時刻を今にする。
 * @param db DB（トランザクション。本の行を押さえたもの）
 * @param book 持ち主を確かめた本
 * @returns 思い出す画面の中身（マーカーの remindedAt は今回より前に見せた時刻）
 */
export async function rememberBook(db: Executor, book: OwnedBook): Promise<RememberResult> {
  const live = and(eq(readingMarker.bookId, book.id), isNull(readingMarker.deletedAt));
  const chosen = await db
    .select()
    .from(readingMarker)
    .where(live)
    .orderBy(
      sql`(${readingMarker.comment} is null)`,
      sql`${readingMarker.remindedAt} asc nulls first`,
      asc(readingMarker.position),
      asc(readingMarker.createdAt),
    )
    .limit(REMEMBER_MARKER_COUNT);
  const [total] = await db.select({ n: count() }).from(readingMarker).where(live);
  if (chosen.length > 0) {
    const today = sql`(now() at time zone 'Asia/Tokyo')::date`;
    await db
      .update(readingMarker)
      .set({ remindedAt: sql`now()` })
      .where(
        and(
          inArray(
            readingMarker.id,
            chosen.map((row) => row.id),
          ),
          or(
            isNull(readingMarker.remindedAt),
            sql`(${readingMarker.remindedAt} at time zone 'Asia/Tokyo')::date <> ${today}`,
          ),
        ),
      );
  }
  return {
    book: { id: book.id, title: book.title, author: book.author, want: book.want },
    markers: chosen.map(toMarker),
    totalMarkers: total?.n ?? 0,
    tries: await triesOf(db, book.id),
  };
}
