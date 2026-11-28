// 本棚の絞りこみ（/reading の search params。specs/reading/003-shelf-purchase/research.md R5）。
// 道に載せるのは、状態と買ったかの決まった英字だけ（個人の情報は載らない）。探す言葉は載せない（reading-002）。
// routes.ts から読むので、約束（zod を含む）を読まずに値を持つ。約束の並びと同じかは shelf-filter.test.ts が見張る。

/** 状態の値（約束の READING_BOOK_STATUSES と同じ並び）。 */
export const SHELF_STATUSES = ["reading", "to_read", "interested", "finished", "dropped"] as const;

/** 買ったかで絞る値（「なし」では絞らない）。 */
export const SHELF_PURCHASES = ["planned", "bought"] as const;

/** 本棚の絞りこみ（どちらもなければ「すべて」）。 */
export type ShelfFilter = {
  /** 状態 */
  status?: (typeof SHELF_STATUSES)[number];
  /** 買ったか */
  purchase?: (typeof SHELF_PURCHASES)[number];
};

/**
 * 道の search params を絞りこみにする（知らない値は無視して「すべて」）。
 * @param search 道の search params
 * @returns 絞りこみ
 */
export function parseShelfSearch(search: Record<string, unknown>): ShelfFilter {
  const status = SHELF_STATUSES.find((value) => value === search.status);
  const purchase = SHELF_PURCHASES.find((value) => value === search.purchase);
  return { ...(status ? { status } : {}), ...(purchase ? { purchase } : {}) };
}
