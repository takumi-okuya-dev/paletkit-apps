// 説明の材料の画面の作り方（/reading/books/$bookId/explanation の search params。specs/reading/004-explain-try/research.md R10）。
// ai は頼む文 → 貼る → 確かめる、manual は自分で書く（確かめるの段から）、edit は今の材料を直す。道に載るのは決まった英字だけ。
// routes.ts から読むので、約束（zod を含む）を読まない。

/** 作り方。 */
export const EXPLANATION_MODES = ["ai", "manual", "edit"] as const;

/** 作り方の型。 */
export type ExplanationMode = (typeof EXPLANATION_MODES)[number];

/** 説明の材料の画面の search params。 */
export type ExplanationSearch = {
  /** 作り方（なければ ai） */
  mode?: ExplanationMode;
};

/**
 * 道の search params を作り方にする（知らない値は無視して ai）。
 * @param search 道の search params
 * @returns 作り方
 */
export function parseExplanationSearch(search: Record<string, unknown>): ExplanationSearch {
  const mode = EXPLANATION_MODES.find((value) => value === search.mode);
  return mode ? { mode } : {};
}
