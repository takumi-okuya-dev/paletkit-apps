// 読書記録の「探す」の入出力の形（specs/reading/002-kindle-search/contracts/reading.md・research R5）。
// 探す言葉は URL に載せず、POST の本文で受ける。言葉はログとエラーの文に入れない。
import { z } from "zod";
import { READING_SEARCH_LIMITS, countChars } from "./limits.ts";

/** 探す入力。 */
export const SearchInput = z.strictObject({
  /** 探す言葉（前後の空白を除いて1〜100字） */
  query: z
    .string()
    .trim()
    .min(1, { error: "探す言葉を入れてください。" })
    .refine((value) => countChars(value) <= READING_SEARCH_LIMITS.query, {
      error: `探す言葉は${READING_SEARCH_LIMITS.query}字までにしてください。`,
    }),
});

/** 探す入力の型。 */
export type SearchInput = z.infer<typeof SearchInput>;

/** 当たった欄（text：マーカーの文・comment：コメント・learned：分かったこと・title：書名・want：分かりたいこと）。 */
export const READING_SEARCH_FIELDS = ["text", "comment", "learned", "title", "want"] as const;

/** 当たった欄の型。 */
export type ReadingSearchField = (typeof READING_SEARCH_FIELDS)[number];

/** 当たった所（前後の文つき。1つのマーカーか本につき1つ）。 */
export const SearchHit = z.object({
  /** 当たったマーカー（書名・分かりたいことに当たったときは null） */
  markerId: z.uuid().nullable(),
  /** 当たった欄 */
  field: z.enum(READING_SEARCH_FIELDS),
  /** 当たった所の前の文 */
  before: z.string(),
  /** 当たった所（もとの文のまま） */
  hit: z.string(),
  /** 当たった所の後の文 */
  after: z.string(),
});

/** 当たった所の型。 */
export type SearchHit = z.infer<typeof SearchHit>;

/** 1冊の結果。 */
export const SearchBookResult = z.object({
  /** 本 */
  book: z.object({ id: z.uuid(), title: z.string() }),
  /** 当たった所（書名・分かりたいことが先、そのあとマーカーを本の中の順に。1冊20件まで） */
  hits: z.array(SearchHit),
});

/** 1冊の結果の型。 */
export type SearchBookResult = z.infer<typeof SearchBookResult>;

/** 探した結果。 */
export const SearchResult = z.object({
  /** 本ごとの結果（本棚の順） */
  books: z.array(SearchBookResult),
  /** 上限（1冊20件・全体100件）で出しきれなかったものがある */
  truncated: z.boolean(),
});

/** 探した結果の型。 */
export type SearchResult = z.infer<typeof SearchResult>;
