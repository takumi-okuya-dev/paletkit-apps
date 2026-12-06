// やってみることの予定の日時：日本時間の欄 ⇄ ISO・夜の時刻。
import { describe, expect, it } from "vitest";
import { fromJstInputs, isNightTime, toJstInputs } from "./try-time.ts";

describe("予定の日時の欄", () => {
  it("時刻を日本時間の日付と時刻にする（UTC の日付がずれても）", () => {
    expect(toJstInputs("2026-12-20T03:00:00.000Z")).toEqual({ date: "2026-12-20", time: "12:00" });
    expect(toJstInputs(new Date("2026-12-20T15:30:00Z"))).toEqual({
      date: "2026-12-21",
      time: "00:30",
    });
  });

  it("欄の値を時差つきの ISO 8601 にする。形が違えば undefined", () => {
    expect(fromJstInputs({ date: "2026-12-20", time: "12:00" })).toBe("2026-12-20T12:00:00+09:00");
    expect(fromJstInputs({ date: "2026-12-20", time: "12:00:30" })).toBe(
      "2026-12-20T12:00:00+09:00",
    );
    expect(fromJstInputs({ date: "", time: "12:00" })).toBeUndefined();
    expect(fromJstInputs({ date: "2026-12-20", time: "" })).toBeUndefined();
    expect(fromJstInputs({ date: "2026-13-40", time: "12:00" })).toBeUndefined();
  });

  it("0時〜8時は夜の時刻", () => {
    expect(isNightTime("00:00")).toBe(true);
    expect(isNightTime("07:59")).toBe(true);
    expect(isNightTime("08:00")).toBe(false);
    expect(isNightTime("23:30")).toBe(false);
    // 空（時刻を消したとき）は夜ではない
    expect(isNightTime("")).toBe(false);
  });
});
