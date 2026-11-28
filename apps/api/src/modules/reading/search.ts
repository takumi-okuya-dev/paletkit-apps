// 読書記録の「探す」と「あとで調べる」の読み出し（specs/reading/002-kindle-search/research.md R5・R6）。窓口（routes.ts）だけが呼ぶ。
// 探すは、持ち主の本と消していないマーカーを DB から読み、API でそろえ方（findMatches）で当たりを確かめる。
// DB の lower() の部分一致は、全角と半角・カタカナとひらがなの違いを取りこぼすので使わない（1人の記録は数千件までなので、全部読んでも重くない。
// 数が増えたら、そろえた形の列を足す）。当たった所の前後の文は、もとの文の中の位置で作る。探す言葉はログに出さない。
import { findMatches } from "@workspace/contracts/reading";
import type {
  QuestionItem,
  ReadingSearchField,
  SearchBookResult,
  SearchHit,
  SearchResult,
} from "@workspace/contracts/reading";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import type { Executor } from "../../kernel/db.ts";
import { toMarker } from "./repository.ts";
import { readingBook, readingMarker } from "./schema.ts";

/** 当たった所の前後に出す字数（コードポイント）。 */
export const SNIPPET_CONTEXT = 20;

/** 結果の上限（1冊・全体。research R5）。 */
export const SEARCH_LIMITS = { perBook: 20, total: 100 } as const;

/** 本棚の並び（読んでいる本が上・最後に取りこんだ順・作った順。repository.ts の listBooks と同じ）。 */
const SHELF_ORDER = [
  sql`case when ${readingBook.status} = 'reading' then 0 else 1 end`,
  sql`${readingBook.lastImportedAt} desc nulls last`,
  desc(readingBook.createdAt),
] as const;

/**
 * 1つの欄の、最初に当たった所（当たらなければ undefined）。字はコードポイントで数え、絵文字を割らない。
 * @param markerId マーカー（本の欄なら null）
 * @param field 欄
 * @param original もとの文（なければ null）
 * @param query 探す言葉
 * @returns 当たった所
 */
function firstHit(
  markerId: string | null,
  field: ReadingSearchField,
  original: string | null,
  query: string,
): SearchHit | undefined {
  if (!original) return undefined;
  const [range] = findMatches(original, query);
  if (!range) return undefined;
  return {
    markerId,
    field,
    before: [...original.slice(0, range.start)].slice(-SNIPPET_CONTEXT).join(""),
    hit: original.slice(range.start, range.end),
    after: [...original.slice(range.end)].slice(0, SNIPPET_CONTEXT).join(""),
  };
}

/**
 * すべての本をまたいで探す（持ち主の本と、消していないマーカーだけ）。
 * 1冊の中は、書名・分かりたいことが先、そのあとマーカーを本の中の順に。1つのマーカーは、文・コメント・分かったことの順で最初に当たった欄を1つ出す。
 * @param db DB
 * @param ownerAccountId 持ち主
 * @param query 探す言葉（前後の空白を除いたもの）
 * @returns 本ごとの結果（本棚の順。1冊20件・全体100件まで）
 */
export async function searchMarkers(
  db: Executor,
  ownerAccountId: string,
  query: string,
): Promise<SearchResult> {
  const books = await db
    .select({ id: readingBook.id, title: readingBook.title, want: readingBook.want })
    .from(readingBook)
    .where(eq(readingBook.ownerAccountId, ownerAccountId))
    .orderBy(...SHELF_ORDER);
  const markers = await db
    .select({
      id: readingMarker.id,
      bookId: readingMarker.bookId,
      text: readingMarker.text,
      comment: readingMarker.comment,
      learned: readingMarker.learned,
    })
    .from(readingMarker)
    .where(and(eq(readingMarker.ownerAccountId, ownerAccountId), isNull(readingMarker.deletedAt)))
    .orderBy(asc(readingMarker.bookId), asc(readingMarker.position), asc(readingMarker.id));
  const markersOf = new Map<string, typeof markers>();
  for (const marker of markers) {
    const list = markersOf.get(marker.bookId) ?? [];
    list.push(marker);
    markersOf.set(marker.bookId, list);
  }

  const results: SearchBookResult[] = [];
  let total = 0;
  let truncated = false;
  for (const book of books) {
    const hits: SearchHit[] = [];
    // 当たりは1つずつ確かめ、上限をこえる当たりが1つ見つかったら、その本の残りは確かめない（全体の上限なら、残りの本も）
    const candidates: (() => SearchHit | undefined)[] = [
      () => firstHit(null, "title", book.title, query),
      () => firstHit(null, "want", book.want, query),
      ...(markersOf.get(book.id) ?? []).map(
        (marker) => () =>
          firstHit(marker.id, "text", marker.text, query) ??
          firstHit(marker.id, "comment", marker.comment, query) ??
          firstHit(marker.id, "learned", marker.learned, query),
      ),
    ];
    for (const check of candidates) {
      const hit = check();
      if (!hit) continue;
      if (hits.length >= SEARCH_LIMITS.perBook || total >= SEARCH_LIMITS.total) {
        truncated = true;
        break;
      }
      hits.push(hit);
      total += 1;
    }
    if (hits.length > 0) results.push({ book: { id: book.id, title: book.title }, hits });
    if (truncated && total >= SEARCH_LIMITS.total) break;
  }
  return { books: results, truncated };
}

/**
 * あとで調べるの一覧（? の印のある、消していないマーカー。調べていないものが先）。
 * 調べていないものは本棚の順・本の中の順、調べたものは調べた時刻の新しい順。
 * @param db DB
 * @param ownerAccountId 持ち主
 * @returns マーカーと本
 */
export async function listQuestions(db: Executor, ownerAccountId: string): Promise<QuestionItem[]> {
  const rows = await db
    .select({
      marker: readingMarker,
      book: { id: readingBook.id, title: readingBook.title, want: readingBook.want },
    })
    .from(readingMarker)
    .innerJoin(readingBook, eq(readingBook.id, readingMarker.bookId))
    .where(
      and(
        eq(readingMarker.ownerAccountId, ownerAccountId),
        eq(readingMarker.question, true),
        isNull(readingMarker.deletedAt),
      ),
    )
    .orderBy(
      sql`${readingMarker.researchedAt} is not null`,
      sql`${readingMarker.researchedAt} desc nulls first`,
      ...SHELF_ORDER,
      asc(readingBook.id),
      asc(readingMarker.position),
      asc(readingMarker.id),
    );
  return rows.map((row) => ({ marker: toMarker(row.marker), book: row.book }));
}
