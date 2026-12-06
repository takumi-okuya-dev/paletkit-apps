// 説明の材料の AI の作業：頼む文の組み立て・答えの読み取り・引用の照らし合わせ・コピーの文。
import { describe, expect, it } from "vitest";
import {
  READING_EXPLANATION_LIMITS,
  buildExplanationPrompt,
  explanationToText,
  parseExplanationAnswer,
  quoteInMarkers,
} from "./index.ts";
import type { ExplanationPromptMarker } from "./index.ts";

/** 本。 */
const book = { title: "見本の本", author: "見本 太郎", want: "結論から話すコツ" };

/**
 * マーカーを作る。
 * @param position 並びの番号
 * @param extra 変える欄
 * @returns マーカー
 */
function marker(
  position: number,
  extra: Partial<ExplanationPromptMarker> = {},
): ExplanationPromptMarker {
  return {
    chapter: "第1章",
    page: position,
    location: null,
    position,
    text: `マーカー${position}`,
    comment: null,
    learned: null,
    ...extra,
  };
}

/** 決めた形の答え。 */
const answerJson = JSON.stringify({
  heading: "結論から話す",
  points: [
    { text: "要点1", quote: "マーカー1", location: "p.1" },
    { text: "要点2", quote: null, location: null },
    { text: "要点3" },
  ],
  example: "朝の会議で",
  tryIdeas: ["朝の会議で結論から話す"],
});

describe("頼む文の組み立て", () => {
  it("決まり・答えの形・本・マーカーを入れる", () => {
    const { prompt, included, total } = buildExplanationPrompt({
      book,
      markers: [marker(2, { comment: "大事", learned: "分かった" }), marker(1)],
    });
    expect(included).toBe(2);
    expect(total).toBe(2);
    expect(prompt).toContain("本の要約にはしないでください");
    expect(prompt).toContain("```json");
    expect(prompt).toContain("『見本の本』（見本 太郎）");
    expect(prompt).toContain("この本で分かりたいこと：結論から話すコツ");
    expect(prompt).toContain(`${READING_EXPLANATION_LIMITS.quoteAsk}字まで`);
    // 本の中の位置の順に並ぶ
    expect(prompt.indexOf("「マーカー1」")).toBeLessThan(prompt.indexOf("「マーカー2」"));
    expect(prompt).toContain(
      "- [第1章 p.2] 「マーカー2」 私のメモ：大事 調べて分かったこと：分かった",
    );
  });

  it("改行は空白にして、1つのマーカーを1行に収める", () => {
    const { prompt } = buildExplanationPrompt({
      book,
      markers: [marker(1, { text: "一行目\n二行目", comment: "メモ\r\nの続き" })],
    });
    expect(prompt).toContain("- [第1章 p.1] 「一行目 二行目」 私のメモ：メモ の続き");
  });

  it("ページがなければ位置を書く", () => {
    const { prompt } = buildExplanationPrompt({
      book,
      markers: [marker(1, { chapter: null, page: null, location: 1234 })],
    });
    expect(prompt).toContain("- [位置 1234] 「マーカー1」");
  });

  it("マーカーが0件でも作れる", () => {
    const result = buildExplanationPrompt({ book: { ...book, want: null }, markers: [] });
    expect(result).toMatchObject({ included: 0, total: 0 });
    expect(result.prompt).toContain("マーカー：まだありません。");
  });

  it("長い本は上限の手前まで入れ、コメントのあるものを先に選ぶ", () => {
    const long = "あ".repeat(900);
    const markers = Array.from({ length: 30 }, (_, index) =>
      marker(index + 1, { text: long, comment: index === 29 ? "最後だけメモ" : null }),
    );
    const { prompt, included, total } = buildExplanationPrompt({ book, markers });
    expect(total).toBe(30);
    expect(included).toBeLessThan(30);
    expect(included).toBeGreaterThan(0);
    expect(prompt.length).toBeLessThanOrEqual(READING_EXPLANATION_LIMITS.prompt);
    expect(prompt).toContain("最後だけメモ");
  });
});

describe("答えの読み取り", () => {
  it("```json の枠と前後の説明の文があっても読む", () => {
    const result = parseExplanationAnswer(
      `答えです。\n\`\`\`json\n${answerJson}\n\`\`\`\nどうぞ。`,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.draft.heading).toBe("結論から話す");
      expect(result.draft.points[2]).toEqual({ text: "要点3", quote: null, location: null });
    }
  });

  it("枠がなくても、名前のない枠でも読む", () => {
    expect(parseExplanationAnswer(answerJson).ok).toBe(true);
    expect(parseExplanationAnswer(`\`\`\`\n${answerJson}\n\`\`\``).ok).toBe(true);
  });

  it("知らない鍵は無視する", () => {
    const withExtra = JSON.stringify({ ...JSON.parse(answerJson), note: "おまけ" });
    const result = parseExplanationAnswer(withExtra);
    expect(result.ok && "note" in result.draft).toBe(false);
  });

  it("JSON がない・壊れている・配列だけなら answer の誤り", () => {
    for (const answer of ["ごめんなさい、作れません。", '{"heading": "途中', "[1, 2]"]) {
      const result = parseExplanationAnswer(answer);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.fields[0]?.path).toBe("answer");
    }
  });

  it("形が違えば、JSON の中の場所と直し方を返す", () => {
    const broken = JSON.stringify({
      heading: "見出し",
      points: [{ text: "要点1" }, { text: "" }],
      example: "例",
      tryIdeas: ["候補"],
    });
    const result = parseExplanationAnswer(broken);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fields).toEqual(
        expect.arrayContaining([
          { path: "points", message: "要点は3〜5個です。" },
          { path: "points.1.text", message: "要点の説明を入れてください。" },
        ]),
      );
    }
  });
});

describe("引用の照らし合わせ", () => {
  const markers = [{ text: "コードは書くより読まれる時間のほうが長い。" }, { text: "ﾃｽﾄを先に" }];

  it("マーカーの文の一部なら含まれる（空白・全角半角・カタカナひらがな・かぎかっこを気にしない）", () => {
    expect(quoteInMarkers("読まれる時間のほうが長い", markers)).toBe(true);
    expect(quoteInMarkers("「コードは書くより 読まれる」", markers)).toBe(true);
    expect(quoteInMarkers("てすとを先に", markers)).toBe(true);
    expect(quoteInMarkers("…読まれる時間", markers)).toBe(true);
    expect(quoteInMarkers("読まれる時間...", markers)).toBe(true);
    expect(quoteInMarkers("", markers)).toBe(true);
  });

  it("どのマーカーにもなければ含まれない", () => {
    expect(quoteInMarkers("書いていない文", markers)).toBe(false);
    expect(quoteInMarkers("読まれる", [])).toBe(false);
  });
});

describe("コピーの文", () => {
  it("見出し・本・要点（引用と位置）・話すときの例を並べる", () => {
    const text = explanationToText(
      {
        heading: "結論から話す",
        points: [
          { text: "要点1", quote: "引用1", location: "p.1" },
          { text: "要点2", quote: "引用2", location: null },
          { text: "要点3", quote: null, location: null },
        ],
        example: "朝の会議で",
      },
      { title: "見本の本", author: null },
    );
    expect(text).toBe(
      [
        "結論から話す",
        "『見本の本』より",
        "",
        "要点",
        "1. 要点1\n   「引用1」（p.1）",
        "2. 要点2\n   「引用2」",
        "3. 要点3",
        "",
        "話すときの例",
        "朝の会議で",
      ].join("\n"),
    );
  });
});
