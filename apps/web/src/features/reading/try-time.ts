// やってみることの予定の日時を、日本時間の日付と時刻の2つの欄で扱う（specs/reading/004-explain-try/research.md R7）。
// 端末の時間帯に頼らない（datetime-local は端末の時間帯で読むので使わない）。日本時間の日時は共通の jstDateTime で作る。
// 0時〜8時は DB が止まっていて画面が開けないので、選んだら知らせる（選ぶことは止めない。PRD FR-R24）。
import { NIGHT_STOP_END_HOUR_JST, jstDateTime } from "@workspace/contracts/core";

/** 日本時間の日付と時刻の欄の値。 */
export type JstInputs = {
  /** 日付（YYYY-MM-DD） */
  date: string;
  /** 時刻（HH:mm） */
  time: string;
};

/**
 * 時刻を、日本時間の日付と時刻の欄の値にする。
 * @param instant 時刻（ISO 8601 か Date）
 * @returns 日付と時刻
 */
export function toJstInputs(instant: string | Date): JstInputs {
  const [date = "", time = ""] = jstDateTime(instant).split(" ");
  return { date, time };
}

/**
 * 日本時間の日付と時刻の欄の値を、時差つきの ISO 8601 にする。
 * @param inputs 日付と時刻
 * @returns `YYYY-MM-DDTHH:mm:00+09:00`。形が違えば undefined
 */
export function fromJstInputs(inputs: JstInputs): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(inputs.date) || !/^\d{2}:\d{2}(:\d{2})?$/u.test(inputs.time)) {
    return undefined;
  }
  const value = `${inputs.date}T${inputs.time.slice(0, 5)}:00+09:00`;
  return Number.isNaN(Date.parse(value)) ? undefined : value;
}

/**
 * 夜の停止（0時〜8時）の時刻か。
 * @param time 時刻（HH:mm）
 * @returns 0時〜8時なら true
 */
export function isNightTime(time: string): boolean {
  if (!/^\d{2}:\d{2}/u.test(time)) return false;
  return Number(time.slice(0, 2)) < NIGHT_STOP_END_HOUR_JST;
}
