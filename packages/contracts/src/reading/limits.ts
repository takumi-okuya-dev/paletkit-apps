// 読書記録の欄の長さと数の上限（specs/reading/001-bookshelf-import〜004-explain-try の data-model.md・research.md）。
// DB の CHECK（apps/api/src/modules/reading/schema.ts）と同じ値。食い違いは schema.test.ts が見張る。
// 取りこみの件数・束・ファイルの大きさは、窓口と画面だけが使う（DB には CHECK を書かない）。
// 字はコードポイントで数える（絵文字も1字。DB の char_length と同じ）。

/** 本の欄の上限（字）。 */
export const READING_BOOK_LIMITS = {
  /** 書名（1字以上） */
  title: 300,
  /** 著者 */
  author: 300,
  /** 分かりたいこと（1字以上。空なら持たない） */
  want: 500,
  /** 買う所のリンク（https:// で始まる URL。空なら持たない。reading-003） */
  purchaseUrl: 2_000,
} as const;

/** マーカーの欄の上限（字）。 */
export const READING_MARKER_LIMITS = {
  /** 章の名前（1字以上） */
  chapter: 200,
  /** マーカーの文（0字はコメントだけのもの） */
  text: 4_000,
  /** コメント（1字以上。空なら持たない） */
  comment: 4_000,
  /** 分かったこと（1字以上。空なら持たない。reading-002） */
  learned: 2_000,
} as const;

/** 説明の材料の上限（字と数。reading-004 の research R12）。 */
export const READING_EXPLANATION_LIMITS = {
  /** 見出し（1字以上） */
  heading: 200,
  /** 要点の説明（1字以上） */
  pointText: 1_000,
  /** 要点の引用（1字以上。空なら持たない） */
  quote: 200,
  /** 要点の位置（1字以上。空なら持たない） */
  location: 50,
  /** 話すときの例（1字以上） */
  example: 2_000,
  /** やってみることの候補（1字以上） */
  tryIdea: 200,
  /** 要点の数（下限） */
  pointsMin: 3,
  /** 要点の数（上限） */
  pointsMax: 5,
  /** 候補の数（下限） */
  tryIdeasMin: 1,
  /** 候補の数（上限） */
  tryIdeasMax: 3,
  /** 要点の JSON 全体の大きさ（バイト。DB の CHECK だけが使う） */
  pointsBytes: 32_768,
  /** 貼り戻す AI の答え（1字以上。窓口の本文の上限 100KB に、日本語〈1字3バイト〉で収まる字数） */
  answer: 30_000,
  /** 頼む文の長さ（これをこえる手前までマーカーを入れる。research R4） */
  prompt: 12_000,
  /** 頼む文で AI に頼む引用の長さ（自分で写すときの余りを残し、quote より短くする） */
  quoteAsk: 100,
} as const;

/** やってみることの上限（字と数。reading-004 の research R6・R12）。 */
export const READING_TRY_LIMITS = {
  /** やってみること（1字以上） */
  text: 200,
  /** 結果の一言（1字以上。空なら持たない） */
  note: 500,
  /** 結果を待つもの（結果なしか「まだ」）の1冊の数。足すときだけ見る */
  openPerBook: 3,
} as const;

/** 探す言葉の上限（字。reading-002 の research R5）。 */
export const READING_SEARCH_LIMITS = {
  /** 探す言葉（1字以上） */
  query: 100,
} as const;

/** 取りこみの上限（PRD 4.2・research R7）。 */
export const READING_IMPORT_LIMITS = {
  /** 1回の取りこみのマーカーの数 */
  markersPerImport: 5_000,
  /** 1つの束のマーカーの数 */
  markersPerBatch: 500,
  /** 1つの束の本文の大きさ（バイト。API の本文の上限 100KB に余白を取る） */
  batchBytes: 90 * 1024,
  /** 端末で読むファイルの大きさ（バイト） */
  fileBytes: 300 * 1024 * 1024,
} as const;

/**
 * 字の数（コードポイントで数える。絵文字も1字。DB の char_length と同じ）。
 * @param value 文字
 * @returns 字の数
 */
export function countChars(value: string): number {
  return [...value].length;
}
