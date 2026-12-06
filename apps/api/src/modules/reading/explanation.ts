// 読書記録の説明の材料の読み書き（specs/reading/004-explain-try/data-model.md・research.md R1・R2）。窓口（routes.ts）だけが呼ぶ。
// 材料は本に1つ。残すと置きかえる（置きかえる前の確かめは画面）。中身はログに渡さない。
import type {
  Explanation,
  ExplanationInput,
  ReadingExplanationOrigin,
} from "@workspace/contracts/reading";
import { eq, sql } from "drizzle-orm";
import type { Executor } from "../../kernel/db.ts";
import type { OwnedBook } from "./access.ts";
import { readingExplanation } from "./schema.ts";

/**
 * 材料の行を、返す形にする。
 * @param row 材料の行
 * @returns 説明の材料
 */
function toExplanation(row: typeof readingExplanation.$inferSelect): Explanation {
  return {
    heading: row.heading,
    points: row.points.map((point) => ({
      text: point.text,
      quote: point.quote ?? null,
      location: point.location ?? null,
    })),
    example: row.example,
    tryIdeas: row.tryIdeas,
    origin: row.origin as ReadingExplanationOrigin,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * 本の説明の材料を読む。
 * @param db DB
 * @param bookId 持ち主を確かめた本の ID
 * @returns 説明の材料（なければ null）
 */
export async function explanationOf(db: Executor, bookId: string): Promise<Explanation | null> {
  const [row] = await db
    .select()
    .from(readingExplanation)
    .where(eq(readingExplanation.bookId, bookId));
  return row ? toExplanation(row) : null;
}

/**
 * 説明の材料を残す（なければ作り、あれば置きかえる）。
 * @param db DB（トランザクション。本の行を押さえたもの）
 * @param book 持ち主を確かめた本
 * @param input 材料
 * @returns 残した説明の材料
 */
export async function saveExplanation(
  db: Executor,
  book: OwnedBook,
  input: ExplanationInput,
): Promise<Explanation> {
  const values = {
    heading: input.heading,
    points: input.points,
    example: input.example,
    tryIdeas: input.tryIdeas,
    origin: input.origin,
  };
  const [row] = await db
    .insert(readingExplanation)
    .values({ bookId: book.id, ownerAccountId: book.ownerAccountId, ...values })
    .onConflictDoUpdate({
      target: readingExplanation.bookId,
      set: { ...values, updatedAt: sql`now()` },
    })
    .returning();
  if (!row) throw new Error("説明の材料を残せませんでした。");
  return toExplanation(row);
}

/**
 * 説明の材料を消す（なくてもよい）。
 * @param db DB
 * @param book 持ち主を確かめた本
 */
export async function deleteExplanation(db: Executor, book: OwnedBook): Promise<void> {
  await db.delete(readingExplanation).where(eq(readingExplanation.bookId, book.id));
}
