// 思い出す画面の窓口の答え（specs/reading/004-explain-try/contracts/reading.md・research.md R9・PRD FR-R26・FR-R27）。ふつうの zod で書く。
import { z } from "zod";
import { Marker } from "./marker.ts";
import { Try } from "./try.ts";

/** 思い出す画面に出すマーカーの数（research R9）。 */
export const REMEMBER_MARKER_COUNT = 5;

/** 思い出す画面の中身。 */
export const RememberResult = z.object({
  /** 本（書名・著者・分かりたいこと） */
  book: z.object({
    /** 本の ID */
    id: z.uuid(),
    /** 書名 */
    title: z.string(),
    /** 著者 */
    author: z.string().nullable(),
    /** 分かりたいこと */
    want: z.string().nullable(),
  }),
  /** 出すマーカー（5つまで。remindedAt は今回より前に見せた時刻） */
  markers: z.array(Marker),
  /** 消していないマーカーの数 */
  totalMarkers: z.number().int(),
  /** やってみること（予定の日時の順） */
  tries: z.array(Try),
});

/** 思い出す画面の中身の型。 */
export type RememberResult = z.infer<typeof RememberResult>;
