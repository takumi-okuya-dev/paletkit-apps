// 読書記録の約束で使う文の欄の形（book.ts・explanation.ts・try.ts が使う）。字はコードポイントで数える（DB の char_length と同じ）。
import { z } from "zod";
import { countChars } from "./limits.ts";

/**
 * NUL の字（U+0000）がないか（PostgreSQL の text と jsonb は NUL を持てないので、貼った JSON の \u0000 を入口で止める）。
 * @param value 文
 * @returns NUL がなければ true
 */
function hasNoNul(value: string): boolean {
  return !value.includes("\u0000");
}

/**
 * 1字以上・上限までの文（前後の空白は除く）。
 * @param label 欄の名前（誤りの文に使う）
 * @param max 上限（字）
 * @returns zod の形
 */
export function textField(label: string, max: number) {
  return z
    .string({ error: `${label}を入れてください。` })
    .trim()
    .min(1, { error: `${label}を入れてください。` })
    .refine((value) => countChars(value) <= max, {
      error: `${label}は${max}字までにしてください。`,
    })
    .refine(hasNoNul, { error: `${label}に使えない字が入っています。` });
}

/**
 * 任意の文（空や空白だけなら持たない＝null）。
 * @param label 欄の名前
 * @param max 上限（字）
 * @returns zod の形
 */
export function optionalText(label: string, max: number) {
  return z
    .string({ error: `${label}は文字で書いてください。` })
    .trim()
    .refine((value) => countChars(value) <= max, {
      error: `${label}は${max}字までにしてください。`,
    })
    .refine(hasNoNul, { error: `${label}に使えない字が入っています。` })
    .transform((value) => (value === "" ? null : value))
    .nullish();
}
