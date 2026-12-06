// 読書記録の説明の材料の形（specs/reading/004-explain-try/contracts/reading.md・data-model.md）。ふつうの zod で書く（OpenAPI の名前は API の側で付ける）。
// 貼り戻した AI の答え（JSON）も、自分で書いた入力も、同じ ExplanationDraft で確かめる（AD-20：AI の作業の形は1か所）。
// 字はコードポイントで数え、前後の空白を除く。引用と位置は、空・空白だけ・null を「持たない」（null）として読む。
import { z } from "zod";
import { optionalText, textField } from "./fields.ts";
import { READING_EXPLANATION_LIMITS as LIMITS, countChars } from "./limits.ts";
import { READING_EXPLANATION_ORIGINS } from "./options.ts";

/** 要点の1つ（自分の言葉の説明・本の文の引用0〜1つ・その位置）。 */
export const ExplanationPoint = z.object(
  {
    /** 自分の言葉の説明 */
    text: textField("要点の説明", LIMITS.pointText),
    /** 本の文の引用（短く。なければ null） */
    quote: optionalText("引用", LIMITS.quote).transform((value) => value ?? null),
    /** 引用の位置（章・ページ・位置。なければ null） */
    location: optionalText("位置", LIMITS.location).transform((value) => value ?? null),
  },
  { error: "要点は「説明・引用・位置」の組で書いてください。" },
);

/** 要点の1つの型。 */
export type ExplanationPoint = z.infer<typeof ExplanationPoint>;

/** 説明の材料の中身（AI の答えを読み取った下書き・自分で書いた入力の共通の形。PRD FR-R22）。 */
export const ExplanationDraft = z.object(
  {
    /** 見出し（分かりたいこと） */
    heading: textField("見出し", LIMITS.heading),
    /** 要点（3〜5個） */
    points: z
      .array(ExplanationPoint, { error: "要点を入れてください。" })
      .min(LIMITS.pointsMin, { error: `要点は${LIMITS.pointsMin}〜${LIMITS.pointsMax}個です。` })
      .max(LIMITS.pointsMax, { error: `要点は${LIMITS.pointsMin}〜${LIMITS.pointsMax}個です。` }),
    /** 話すときの例 */
    example: textField("話すときの例", LIMITS.example),
    /** やってみることの候補（1〜3個） */
    tryIdeas: z
      .array(textField("やってみることの候補", LIMITS.tryIdea), {
        error: "やってみることの候補を入れてください。",
      })
      .min(LIMITS.tryIdeasMin, {
        error: `やってみることの候補は${LIMITS.tryIdeasMin}〜${LIMITS.tryIdeasMax}個です。`,
      })
      .max(LIMITS.tryIdeasMax, {
        error: `やってみることの候補は${LIMITS.tryIdeasMin}〜${LIMITS.tryIdeasMax}個です。`,
      }),
  },
  {
    error:
      "答えの形が違います。見出し・要点・話すときの例・やってみることの候補の組で返してもらってください。",
  },
);

/** 説明の材料の中身の型。 */
export type ExplanationDraft = z.infer<typeof ExplanationDraft>;

/** 説明の材料を残す入力（中身と、作った形）。 */
export const ExplanationInput = z.strictObject({
  ...ExplanationDraft.shape,
  /** 作った形（ai は貼る形、manual は自分で書いた） */
  origin: z.enum(READING_EXPLANATION_ORIGINS),
});

/** 説明の材料を残す入力の型。 */
export type ExplanationInput = z.infer<typeof ExplanationInput>;

/** 説明の材料（窓口の答え）。 */
export const Explanation = z.object({
  /** 見出し */
  heading: z.string(),
  /** 要点 */
  points: z.array(
    z.object({ text: z.string(), quote: z.string().nullable(), location: z.string().nullable() }),
  ),
  /** 話すときの例 */
  example: z.string(),
  /** やってみることの候補 */
  tryIdeas: z.array(z.string()),
  /** 作った形 */
  origin: z.enum(READING_EXPLANATION_ORIGINS),
  /** 作った時刻（ISO 8601） */
  createdAt: z.string(),
  /** 直した時刻（ISO 8601） */
  updatedAt: z.string(),
});

/** 説明の材料の型。 */
export type Explanation = z.infer<typeof Explanation>;

/** 貼り戻した AI の答えを読み取る入力。 */
export const ExplanationParseInput = z.strictObject({
  /** 貼り戻した文（前後に説明の文やコードの枠の印があってよい） */
  answer: z
    .string({ error: "AI の答えを貼ってください。" })
    .min(1, { error: "AI の答えを貼ってください。" })
    .refine((value) => countChars(value) <= LIMITS.answer, {
      error: `貼れるのは${LIMITS.answer.toLocaleString("ja-JP")}字までです。`,
    }),
});

/** 貼り戻した AI の答えを読み取る入力の型。 */
export type ExplanationParseInput = z.infer<typeof ExplanationParseInput>;
