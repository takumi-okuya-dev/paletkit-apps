// 読書記録の「あとで調べる」の一覧の形（specs/reading/002-kindle-search/contracts/reading.md・research R6）。
import { z } from "zod";
import { Marker } from "./marker.ts";

/** あとで調べるの1件（マーカーと、調べる文に入れる本の書名・分かりたいこと）。 */
export const QuestionItem = z.object({
  /** マーカー */
  marker: Marker,
  /** 本 */
  book: z.object({ id: z.uuid(), title: z.string(), want: z.string().nullable() }),
});

/** あとで調べるの1件の型。 */
export type QuestionItem = z.infer<typeof QuestionItem>;

/** あとで調べるの一覧（調べていないものが先）。 */
export const QuestionList = z.object({ items: z.array(QuestionItem) });

/** あとで調べるの一覧の型。 */
export type QuestionList = z.infer<typeof QuestionList>;
