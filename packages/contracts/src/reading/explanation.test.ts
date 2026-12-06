// 説明の材料の形と、やってみることの形・予定の既定の日時。
import { describe, expect, it } from "vitest";
import {
  ExplanationDraft,
  ExplanationInput,
  ExplanationParseInput,
  READING_ERRORS,
  READING_EXPLANATION_ORIGINS,
  READING_TRY_RESULTS,
  READING_TRY_RESULT_LABELS,
  TryCreateInput,
  TryUpdateInput,
  defaultTryTime,
  isOpenTry,
} from "./index.ts";

/** 決めた形の中身。 */
const draft = {
  heading: "結論から話す",
  points: [
    { text: "要点1", quote: "引用", location: "p.12" },
    { text: "要点2" },
    { text: "要点3", quote: null, location: "" },
  ],
  example: "朝の会議で",
  tryIdeas: ["朝の会議で結論から話す"],
};

describe("説明の材料の形", () => {
  it("決めた形を読み、引用と位置の空・省略は null にする", () => {
    const result = ExplanationDraft.parse(draft);
    expect(result.points).toEqual([
      { text: "要点1", quote: "引用", location: "p.12" },
      { text: "要点2", quote: null, location: null },
      { text: "要点3", quote: null, location: null },
    ]);
  });

  it("前後の空白を除き、空白だけの見出しは通らない", () => {
    expect(ExplanationDraft.parse({ ...draft, heading: "  見出し  " }).heading).toBe("見出し");
    expect(ExplanationDraft.safeParse({ ...draft, heading: "   " }).success).toBe(false);
  });

  it("要点は3〜5個、候補は1〜3個", () => {
    const point = { text: "要点" };
    expect(ExplanationDraft.safeParse({ ...draft, points: [point, point] }).success).toBe(false);
    expect(ExplanationDraft.safeParse({ ...draft, points: Array(5).fill(point) }).success).toBe(
      true,
    );
    expect(ExplanationDraft.safeParse({ ...draft, points: Array(6).fill(point) }).success).toBe(
      false,
    );
    expect(ExplanationDraft.safeParse({ ...draft, tryIdeas: [] }).success).toBe(false);
    expect(ExplanationDraft.safeParse({ ...draft, tryIdeas: ["a", "b", "c", "d"] }).success).toBe(
      false,
    );
  });

  it("字の上限はコードポイントで数える（境目）", () => {
    expect(ExplanationDraft.safeParse({ ...draft, heading: "📚".repeat(200) }).success).toBe(true);
    expect(ExplanationDraft.safeParse({ ...draft, heading: "あ".repeat(201) }).success).toBe(false);
    const longQuote = { text: "要点", quote: "あ".repeat(201) };
    expect(
      ExplanationDraft.safeParse({ ...draft, points: [longQuote, ...draft.points] }).success,
    ).toBe(false);
    expect(ExplanationDraft.safeParse({ ...draft, example: "あ".repeat(2_001) }).success).toBe(
      false,
    );
  });

  it("残す入力は作った形が要り、知らない欄は通らない", () => {
    expect(ExplanationInput.safeParse({ ...draft, origin: "ai" }).success).toBe(true);
    expect(ExplanationInput.safeParse(draft).success).toBe(false);
    expect(ExplanationInput.safeParse({ ...draft, origin: "ai", extra: 1 }).success).toBe(false);
    expect(READING_EXPLANATION_ORIGINS).toEqual(["ai", "manual"]);
  });

  it("貼る文は1〜30,000字（コードポイントで数える）", () => {
    expect(ExplanationParseInput.safeParse({ answer: "" }).success).toBe(false);
    expect(ExplanationParseInput.safeParse({ answer: "📚".repeat(30_000) }).success).toBe(true);
    expect(ExplanationParseInput.safeParse({ answer: "a".repeat(30_001) }).success).toBe(false);
  });

  it("型の誤りは日本語で返し、NUL の字は止める", () => {
    const wrongLocation = ExplanationDraft.safeParse({
      ...draft,
      points: [{ text: "要点", location: 38 }, ...draft.points.slice(1)],
    });
    expect(wrongLocation.error?.issues[0]?.message).toBe("位置は文字で書いてください。");
    const plainPoints = ExplanationDraft.safeParse({ ...draft, points: ["a", "b", "c"] });
    expect(plainPoints.error?.issues[0]?.message).toBe(
      "要点は「説明・引用・位置」の組で書いてください。",
    );
    const nul = ExplanationDraft.safeParse({
      ...draft,
      points: [{ text: "要点\u0000" }, ...draft.points.slice(1)],
    });
    expect(nul.error?.issues[0]?.message).toBe("要点の説明に使えない字が入っています。");
  });

  it("AI の答えの誤りは 422 の AI_RESPONSE_INVALID", () => {
    expect(READING_ERRORS.AI_RESPONSE_INVALID).toMatchObject({
      code: "AI_RESPONSE_INVALID",
      status: 422,
    });
    expect(READING_ERRORS.TRY_LIMIT).toMatchObject({ code: "READING_TRY_LIMIT", status: 422 });
  });
});

describe("やってみることの形", () => {
  it("予定の日時は時差つきの ISO 8601 だけ", () => {
    const text = "朝の会議で結論から話す";
    expect(
      TryCreateInput.safeParse({ text, scheduledAt: "2026-12-20T12:00:00+09:00" }).success,
    ).toBe(true);
    expect(
      TryCreateInput.safeParse({ text, scheduledAt: "2026-12-20T03:00:00.000Z" }).success,
    ).toBe(true);
    expect(TryCreateInput.safeParse({ text, scheduledAt: "2026-12-20" }).success).toBe(false);
    expect(
      TryCreateInput.safeParse({ text: "あ".repeat(201), scheduledAt: "2026-12-20T03:00:00Z" })
        .success,
    ).toBe(false);
  });

  it("直す入力は1つは要り、結果に null は送れず、一言の空は null", () => {
    expect(TryUpdateInput.safeParse({}).success).toBe(false);
    expect(TryUpdateInput.safeParse({ result: null }).success).toBe(false);
    expect(TryUpdateInput.parse({ result: "done", resultNote: "" })).toEqual({
      result: "done",
      resultNote: null,
    });
    expect(TryUpdateInput.safeParse({ resultNote: "あ".repeat(501) }).success).toBe(false);
  });

  it("結果は3つで、結果なしと「まだ」は結果を待つ", () => {
    expect(READING_TRY_RESULTS).toEqual(["done", "not_yet", "dropped"]);
    expect(READING_TRY_RESULT_LABELS).toEqual({
      done: "やった",
      not_yet: "まだ",
      dropped: "やめた",
    });
    expect(isOpenTry({ result: null })).toBe(true);
    expect(isOpenTry({ result: "not_yet" })).toBe(true);
    expect(isOpenTry({ result: "done" })).toBe(false);
    expect(isOpenTry({ result: "dropped" })).toBe(false);
  });

  it("予定の既定は、今日（日本時間）の14日後の12時（日本時間）", () => {
    // 日本時間 2026-12-06 15:00
    expect(defaultTryTime(new Date("2026-12-06T06:00:00Z")).toISOString()).toBe(
      "2026-12-20T03:00:00.000Z",
    );
    // 日本時間 2026-12-06 23:59（UTC では同じ日の 14:59）
    expect(defaultTryTime(new Date("2026-12-06T14:59:00Z")).toISOString()).toBe(
      "2026-12-20T03:00:00.000Z",
    );
    // 日本時間 2026-12-07 00:00（UTC ではまだ 12-06）
    expect(defaultTryTime(new Date("2026-12-06T15:00:00Z")).toISOString()).toBe(
      "2026-12-21T03:00:00.000Z",
    );
    // 月をまたぐ
    expect(defaultTryTime(new Date("2026-12-25T01:00:00Z")).toISOString()).toBe(
      "2027-01-08T03:00:00.000Z",
    );
  });
});
