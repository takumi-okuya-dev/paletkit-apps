// 読書記録のやってみることの形（specs/reading/004-explain-try/contracts/reading.md・research.md R6・R7）。ふつうの zod で書く。
// 予定の日時は時差つきの ISO 8601 で受ける（画面は日本時間の日付と時刻の欄から作る）。結果を消す道（null に戻す）は作らない。
import { z } from "zod";
import { jstDate } from "../core/index.ts";
import { optionalText, textField } from "./fields.ts";
import { READING_TRY_LIMITS } from "./limits.ts";
import { READING_TRY_RESULTS } from "./options.ts";

/** 予定の日時の既定までの日数（PRD FR-R24：2週間後）。 */
export const TRY_DEFAULT_DAYS = 14;

/** 予定の日時の既定の時刻（日本時間の時。PRD FR-R24：夜の停止の外の12時）。 */
export const TRY_DEFAULT_HOUR_JST = 12;

/** 予定の日時（時差つきの ISO 8601）。 */
const ScheduledAt = z.iso.datetime({
  offset: true,
  error: "予定の日時を入れてください。",
});

/** やってみることを足す入力。 */
export const TryCreateInput = z.strictObject({
  /** やってみること */
  text: textField("やってみること", READING_TRY_LIMITS.text),
  /** 予定の日時 */
  scheduledAt: ScheduledAt,
});

/** やってみることを足す入力の型。 */
export type TryCreateInput = z.infer<typeof TryCreateInput>;

/** やってみることを直す入力（送った欄だけ。1つは要る）。 */
export const TryUpdateInput = z
  .strictObject({
    /** やってみること */
    text: textField("やってみること", READING_TRY_LIMITS.text).optional(),
    /** 予定の日時 */
    scheduledAt: ScheduledAt.optional(),
    /** 結果（入れると結果を残した時刻が今になる。null は送れない） */
    result: z.enum(READING_TRY_RESULTS, { error: "結果を選んでください。" }).optional(),
    /** 結果の一言（空か null で消す。結果があるときだけ） */
    resultNote: optionalText("結果の一言", READING_TRY_LIMITS.note),
  })
  .refine((input) => Object.values(input).some((value) => value !== undefined), {
    error: "直す欄がありません。",
  });

/** やってみることを直す入力の型。 */
export type TryUpdateInput = z.infer<typeof TryUpdateInput>;

/** やってみること（窓口の答え）。 */
export const Try = z.object({
  /** やってみることの ID */
  id: z.uuid(),
  /** 本の ID */
  bookId: z.uuid(),
  /** やってみること */
  text: z.string(),
  /** 予定の日時（ISO 8601） */
  scheduledAt: z.string(),
  /** 結果（null はまだ残していない） */
  result: z.enum(READING_TRY_RESULTS).nullable(),
  /** 結果の一言 */
  resultNote: z.string().nullable(),
  /** 結果を残した時刻（ISO 8601） */
  resultAt: z.string().nullable(),
  /** 足した時刻（ISO 8601） */
  createdAt: z.string(),
});

/** やってみることの型。 */
export type Try = z.infer<typeof Try>;

/**
 * 結果を待つやってみることか（結果なしか「まだ」）。1冊に3つまで（READING_TRY_LIMITS.openPerBook）。
 * @param item やってみること（結果だけ見る）
 * @returns 結果を待つなら true
 */
export function isOpenTry(item: Pick<Try, "result">): boolean {
  return item.result === null || item.result === "not_yet";
}

/**
 * 予定の日時の既定（今日〈日本時間〉の14日後の 12:00 日本時間。research R7）。
 * @param now 今
 * @returns 予定の日時
 */
export function defaultTryTime(now: Date): Date {
  const hour = String(TRY_DEFAULT_HOUR_JST).padStart(2, "0");
  const time = new Date(`${jstDate(now)}T${hour}:00:00+09:00`);
  time.setUTCDate(time.getUTCDate() + TRY_DEFAULT_DAYS);
  return time;
}
