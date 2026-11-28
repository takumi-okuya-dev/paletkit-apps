// 探す入力・あとで調べるの入力の形：言葉の長さ（コードポイント）と空・分かったことの空は消す扱い。
import { describe, expect, it } from "vitest";
import { MarkerUpdateInput, READING_MARKER_LIMITS, SearchInput } from "./index.ts";

describe("探す入力", () => {
  it("前後の空白を除いて1〜100字（絵文字も1字）", () => {
    expect(SearchInput.parse({ query: "  ネットワーク  " })).toEqual({ query: "ネットワーク" });
    expect(SearchInput.safeParse({ query: "📚".repeat(100) }).success).toBe(true);
    expect(SearchInput.safeParse({ query: "📚".repeat(101) }).success).toBe(false);
    expect(SearchInput.safeParse({ query: "   " }).success).toBe(false);
    expect(SearchInput.safeParse({ query: "a", extra: 1 }).success).toBe(false);
  });
});

describe("分かったことを直す入力", () => {
  it("空は null（消す）、上限は2,000字", () => {
    expect(MarkerUpdateInput.parse({ learned: "  " })).toEqual({ learned: null });
    expect(MarkerUpdateInput.parse({ learned: null })).toEqual({ learned: null });
    expect(MarkerUpdateInput.parse({})).toEqual({});
    const max = "📚".repeat(READING_MARKER_LIMITS.learned);
    expect(MarkerUpdateInput.parse({ learned: max })).toEqual({ learned: max });
    expect(MarkerUpdateInput.safeParse({ learned: `${max}あ` }).success).toBe(false);
  });
});
