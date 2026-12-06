// 読書記録の選択肢（specs/reading/001-bookshelf-import/data-model.md）。DB の CHECK と同じ並び（食い違いは schema.test.ts が見張る）。

/**
 * 本の状態（PRD FR-R3。reading-003 で5つにした）。本棚の「すべて」と選択肢はこの並び。
 * reading・finished・dropped は前からある値で、画面の言葉だけを変えた（specs/reading/003-shelf-purchase/research.md R2）。
 */
export const READING_BOOK_STATUSES = [
  "reading",
  "to_read",
  "interested",
  "finished",
  "dropped",
] as const;

/** 本の状態。 */
export type ReadingBookStatus = (typeof READING_BOOK_STATUSES)[number];

/** 本の状態の画面の言葉。 */
export const READING_BOOK_STATUS_LABELS = {
  reading: "読んでいる途中",
  to_read: "これから読む",
  interested: "気になる",
  finished: "読んだ",
  dropped: "やめた",
} as const satisfies Record<ReadingBookStatus, string>;

/** 本を買ったかどうか（PRD FR-R50。状態とは別の軸）。 */
export const READING_PURCHASE_STATUSES = ["none", "planned", "bought"] as const;

/** 本を買ったかどうか。 */
export type ReadingPurchaseStatus = (typeof READING_PURCHASE_STATUSES)[number];

/** 買ったかどうかの画面の言葉。 */
export const READING_PURCHASE_STATUS_LABELS = {
  none: "なし",
  planned: "買う予定",
  bought: "買った",
} as const satisfies Record<ReadingPurchaseStatus, string>;

/** やってみることの結果（PRD FR-R27。結果なしは null。not_yet は結果を待つものに数える。reading-004 の research R6）。 */
export const READING_TRY_RESULTS = ["done", "not_yet", "dropped"] as const;

/** やってみることの結果。 */
export type ReadingTryResult = (typeof READING_TRY_RESULTS)[number];

/** やってみることの結果の画面の言葉。 */
export const READING_TRY_RESULT_LABELS = {
  done: "やった",
  not_yet: "まだ",
  dropped: "やめた",
} as const satisfies Record<ReadingTryResult, string>;

/** 説明の材料を作った形（最後に残したときの形。ai は AI の貼る形、manual は自分で書いた）。 */
export const READING_EXPLANATION_ORIGINS = ["ai", "manual"] as const;

/** 説明の材料を作った形。 */
export type ReadingExplanationOrigin = (typeof READING_EXPLANATION_ORIGINS)[number];

/** 本の読む場所（いくつでも。PRD FR-R3）。 */
export const READING_SOURCES = ["kindle", "goodnotes", "other"] as const;

/** 本の読む場所。 */
export type ReadingSource = (typeof READING_SOURCES)[number];

/** 読む場所の画面の言葉。 */
export const READING_SOURCE_LABELS = {
  kindle: "Kindle",
  goodnotes: "GoodNotes",
  other: "そのほか",
} as const satisfies Record<ReadingSource, string>;

/** マーカーをどこから取りこんだか（paste は貼り付け。本の読む場所では other になる）。 */
export const READING_MARKER_SOURCES = ["goodnotes", "kindle", "paste"] as const;

/** マーカーをどこから取りこんだか。 */
export type ReadingMarkerSource = (typeof READING_MARKER_SOURCES)[number];

/** 本の書誌の出どころ（作ったあと変えない。AD-33）。 */
export const READING_CATALOG_SOURCES = ["ndl", "openbd", "manual"] as const;

/** 本の書誌の出どころ。 */
export type ReadingCatalogSource = (typeof READING_CATALOG_SOURCES)[number];

/** 書影の URL の頭（openBD の書影の置き場所だけ。画面の CSP の img-src と同じ。AD-33） */
export const READING_COVER_URL_PREFIX = "https://cover.openbd.jp/";
