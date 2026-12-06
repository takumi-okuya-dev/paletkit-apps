// 読書記録（reading）の領域のエラーの code と文言（zod を読まない）。
// 文言に利用者の値（書名・マーカーの文・コメント・検索の言葉）と、外の API の URL を入れない（PRD 5章）。
// ほかの人の記録は、あると知らせず NOT_FOUND にする（AD-32）。

/** 領域のエラー（code・状態の番号・文言）。API は AppError にそのまま渡す。 */
export const READING_ERRORS = {
  /** 本・マーカーがない（消した・ID が違う・ほかの使う人のもの） */
  NOT_FOUND: {
    code: "READING_NOT_FOUND",
    status: 404,
    message:
      "本かマーカーが見つかりません。消したか、リンクが違うかもしれません。本棚から開き直してください。",
  },
  /** 書誌の検索の相手が止まっている・遅い・答えの形が違う（AD-33） */
  CATALOG_UNAVAILABLE: {
    code: "READING_CATALOG_UNAVAILABLE",
    status: 502,
    message: "今は本を探せません。少し待ってもう一度探すか、書名と著者を手で書いてください。",
  },
  /** 同じ本どうしをまとめようとした */
  SAME_BOOK: {
    code: "READING_SAME_BOOK",
    status: 422,
    message: "同じ本にはまとめられません。まとめる先に、ほかの本を選んでください。",
  },
  /**
   * 貼り戻した AI の答えが決めた形でない（AD-20 の段階1。どこが違うかは fields に入れる）。
   * code は AD-20 で決めた名前。土台の code には足さず、読書記録の中に持つ（reading-004 の research R2）。
   */
  AI_RESPONSE_INVALID: {
    code: "AI_RESPONSE_INVALID",
    status: 422,
    message:
      "AI の答えを読み取れませんでした。下の理由を見て、AI に直してもらうか、貼り直してください。",
  },
  /** 結果を待つやってみることが、1冊にもう3つある（reading-004 の research R6） */
  TRY_LIMIT: {
    code: "READING_TRY_LIMIT",
    status: 422,
    message:
      "結果を待つやってみることは、1冊に3つまでです。先にどれかの結果を残すか、消してください。",
  },
} as const;
