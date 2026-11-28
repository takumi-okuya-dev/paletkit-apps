// 本棚の絞りこみの道：知らない値は無視する・約束の選択肢と並びが同じ。
import { READING_BOOK_STATUSES, READING_PURCHASE_STATUSES } from "@workspace/contracts/reading";
import { describe, expect, it } from "vitest";
import { SHELF_PURCHASES, SHELF_STATUSES, parseShelfSearch } from "./shelf-filter.ts";

describe("本棚の絞りこみの道", () => {
  it("状態と買ったかの決まった値だけを読み、知らない値は無視する", () => {
    expect(parseShelfSearch({ status: "to_read", purchase: "planned" })).toEqual({
      status: "to_read",
      purchase: "planned",
    });
    expect(parseShelfSearch({ status: "unread", purchase: "none", q: "見本" })).toEqual({});
    expect(parseShelfSearch({})).toEqual({});
  });

  it("約束の選択肢と同じ並び（買ったかは「なし」を除く）", () => {
    expect(SHELF_STATUSES).toEqual(READING_BOOK_STATUSES);
    expect(SHELF_PURCHASES).toEqual(READING_PURCHASE_STATUSES.filter((value) => value !== "none"));
  });
});
