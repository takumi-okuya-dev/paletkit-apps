// 説明の材料の AI の作業（specs/reading/004-explain-try/research.md R3〜R5・PRD FR-R22・AD-20）。zod の形は explanation.ts。
// 頼む文の組み立て・貼り戻した答えの読み取り・引用の照らし合わせ・コピーの文を、ここ1か所に置く（画面と API が同じものを使う）。
// 頼む文はコピーするだけで、PaletKit から外の AI へは何も送らない（AD-20 の段階1）。
// 頼む文には「自分の言葉が主・本の要約にしない・引用は短く出典つき」を入れる（PRD 5章 著作権）。
import { ExplanationDraft } from "./explanation.ts";
import type { Explanation } from "./explanation.ts";
import { READING_EXPLANATION_LIMITS as LIMITS } from "./limits.ts";
import { normalizeForSearch } from "./search.ts";

/** 頼む文に入れる本。 */
export type ExplanationPromptBook = {
  /** 書名 */
  title: string;
  /** 著者 */
  author: string | null;
  /** 分かりたいこと */
  want: string | null;
};

/** 頼む文に入れるマーカー（消していないもの）。 */
export type ExplanationPromptMarker = {
  /** 章の名前 */
  chapter: string | null;
  /** ページ */
  page: number | null;
  /** 位置（Kindle） */
  location: number | null;
  /** 本の中の並びの番号 */
  position: number;
  /** マーカーの文 */
  text: string;
  /** コメント */
  comment: string | null;
  /** 分かったこと */
  learned: string | null;
};

/** 組み立てた頼む文。 */
export type ExplanationPrompt = {
  /** 頼む文 */
  prompt: string;
  /** 入れたマーカーの数 */
  included: number;
  /** マーカーの数（全体） */
  total: number;
};

/** 読み取りの誤り（画面の欄の場所と、直し方の文）。 */
export type ExplanationAnswerError = {
  /** 場所（answer は貼った文そのもの。ほかは JSON の中の場所〈points.1.text など〉） */
  path: string;
  /** 直し方の文 */
  message: string;
};

/** 読み取りの結果。 */
export type ExplanationAnswerResult =
  { ok: true; draft: ExplanationDraft } | { ok: false; fields: ExplanationAnswerError[] };

/** 答えの形の見本（頼む文に入れる）。 */
const ANSWER_SAMPLE = `\`\`\`json
{
  "heading": "見出し（分かりたいことに答える一文）",
  "points": [
    { "text": "要点を自分の言葉で説明した文", "quote": "マーカーの文からの短い引用（なければ null）", "location": "引用の位置（例：第2章 p.38。なければ null）" }
  ],
  "example": "人に話すときの例",
  "tryIdeas": ["明日から試せる小さな行動"]
}
\`\`\``;

/**
 * マーカーの位置の文（章・ページか位置）。
 * @param marker マーカー
 * @returns 位置の文（なければ空）
 */
function placeOf(marker: ExplanationPromptMarker): string {
  const parts = [
    ...(marker.chapter ? [marker.chapter] : []),
    ...(marker.page !== null ? [`p.${marker.page}`] : []),
    ...(marker.page === null && marker.location !== null ? [`位置 ${marker.location}`] : []),
  ];
  return parts.join(" ");
}

/**
 * マーカーを頼む文の1行にする。
 * @param marker マーカー
 * @returns 1行
 */
function markerLine(marker: ExplanationPromptMarker): string {
  const place = placeOf(marker);
  // 改行は空白にする（1つのマーカーを1行に収め、位置との組を崩さない）
  const flat = (value: string) => value.replace(/\s*\n\s*/gu, " ");
  const parts = [
    ...(place ? [`[${flat(place)}]`] : []),
    ...(marker.text ? [`「${flat(marker.text)}」`] : []),
    ...(marker.comment ? [`私のメモ：${flat(marker.comment)}`] : []),
    ...(marker.learned ? [`調べて分かったこと：${flat(marker.learned)}`] : []),
  ];
  return `- ${parts.join(" ")}`;
}

/**
 * 頼む文の頭（役目・決まり・答えの形・本）。
 * @param book 本
 * @returns 頭の文
 */
function promptHead(book: ExplanationPromptBook): string {
  return [
    "あなたは、本を読んだ私が人に話すための「説明の材料」を作る手伝いをします。",
    "下の私のマーカー（本の中で線を引いた文）とメモから、材料を作ってください。",
    "",
    "決まり：",
    "- 私のメモと考えを主にし、私の言葉で説明してください。本の要約にはしないでください。",
    `- 引用は1つの要点に0〜1つまで、${LIMITS.quoteAsk}字までの短いものにし、下のマーカーの文からだけ選び、位置を書いてください。`,
    `- 要点は${LIMITS.pointsMin}〜${LIMITS.pointsMax}個、やってみることの候補は${LIMITS.tryIdeasMin}〜${LIMITS.tryIdeasMax}個にしてください。`,
    "- 答えは、下の形の JSON を1つのコードの枠（```json）に入れて返してください。枠の外には何も書かないでください。",
    "",
    "答えの形：",
    ANSWER_SAMPLE,
    "",
    `本：『${book.title}』${book.author ? `（${book.author}）` : ""}`,
    `この本で分かりたいこと：${book.want ?? "（書いていません。マーカーとメモから考えてください）"}`,
  ].join("\n");
}

/**
 * 説明の材料の頼む文を組み立てる（research R4）。
 * コメントか分かったことのあるマーカーを先に選び、頼む文が上限をこえない分だけ入れ、本の中の位置の順に並べる。
 * @param input 本とマーカー（消していないもの）
 * @param input.book 本
 * @param input.markers マーカー
 * @returns 頼む文と、入れた数・全体の数
 */
export function buildExplanationPrompt(input: {
  book: ExplanationPromptBook;
  markers: readonly ExplanationPromptMarker[];
}): ExplanationPrompt {
  const head = promptHead(input.book);
  const total = input.markers.length;
  if (total === 0) {
    return { prompt: `${head}\n\nマーカー：まだありません。`, included: 0, total };
  }
  const byPosition = [...input.markers].sort((a, b) => a.position - b.position);
  const noted = (marker: ExplanationPromptMarker) => Boolean(marker.comment || marker.learned);
  const priority = [...byPosition.filter(noted), ...byPosition.filter((m) => !noted(m))];
  const label = "\n\nマーカーとメモ（本の中の順）：";
  let length = head.length + label.length;
  const chosen = new Set<ExplanationPromptMarker>();
  for (const marker of priority) {
    const lineLength = markerLine(marker).length + 1;
    if (length + lineLength > LIMITS.prompt) continue;
    chosen.add(marker);
    length += lineLength;
  }
  const lines = byPosition.filter((marker) => chosen.has(marker)).map(markerLine);
  return { prompt: [head + label, ...lines].join("\n"), included: lines.length, total };
}

/**
 * 貼った文から JSON の候補を取り出す（```json の枠 → ``` の枠 → 最初の { から最後の } まで。research R3）。
 * @param answer 貼った文
 * @returns 候補（先のものから試す）
 */
function jsonCandidates(answer: string): string[] {
  const candidates: string[] = [];
  const fencedJson = /```json[^\n]*\n([\s\S]*?)```/iu.exec(answer);
  if (fencedJson?.[1]) candidates.push(fencedJson[1]);
  const fenced = /```[^\n]*\n([\s\S]*?)```/u.exec(answer);
  if (fenced?.[1]) candidates.push(fenced[1]);
  const start = answer.indexOf("{");
  const end = answer.lastIndexOf("}");
  if (start !== -1 && end > start) candidates.push(answer.slice(start, end + 1));
  return candidates;
}

/**
 * 貼り戻した AI の答えを読み取って確かめる（research R3。残さない。AD-20）。
 * @param answer 貼った文（前後に説明の文やコードの枠の印があってよい）
 * @returns 下書きか、どこが違うか
 */
export function parseExplanationAnswer(answer: string): ExplanationAnswerResult {
  let parsed: unknown;
  let found = false;
  for (const candidate of jsonCandidates(answer)) {
    try {
      parsed = JSON.parse(candidate);
      found = true;
      break;
    } catch {
      // 次の候補を試す
    }
  }
  if (!found || typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      fields: [
        {
          path: "answer",
          message:
            "AI の答えの中に、読める JSON が見つかりません。AI の答えのコードの枠を、枠ごとコピーして貼ってください。",
        },
      ],
    };
  }
  const result = ExplanationDraft.safeParse(parsed);
  if (result.success) return { ok: true, draft: result.data };
  return {
    ok: false,
    fields: result.error.issues.map((issue) => ({
      path: issue.path.length > 0 ? issue.path.map(String).join(".") : "answer",
      message: issue.message,
    })),
  };
}

/** 引用の前後に付きやすい印（かぎかっこ・引用符・三点リーダー・空白）。 */
const QUOTE_EDGE = /^[「『"“'‘…\s]+|[」』"”'’…\s]+$/gu;

/**
 * 照らし合わせのために文をそろえる（前後のかぎかっこ・引用符・三点リーダーを除いてから、探すと同じそろえ方にし、空白を除く）。
 * そろえ方の NFKC は「…」を「...」に変えるので、印は先に除き、そろえたあとに残った前後の「.」も除く。
 * @param value 文
 * @returns そろえた文
 */
function normalizeQuote(value: string): string {
  return normalizeForSearch(value.replace(QUOTE_EDGE, ""))
    .replace(/\s+/gu, "")
    .replace(/^\.+|\.+$/gu, "");
}

/**
 * 引用が、自分のマーカーの文のどれかに含まれるか（research R5。含まれなくても残せる。画面が印を出す）。
 * @param quote 引用
 * @param markers 消していないマーカー（文だけ見る）
 * @returns 含まれるなら true（引用が空なら true）
 */
export function quoteInMarkers(quote: string, markers: readonly { text: string }[]): boolean {
  const target = normalizeQuote(quote);
  if (target === "") return true;
  return markers.some((marker) => normalizeQuote(marker.text).includes(target));
}

/**
 * 説明の材料をコピーする文にする（PRD FR-R25）。
 * @param explanation 説明の材料（中身）
 * @param book 本（書名と著者）
 * @returns コピーする文
 */
export function explanationToText(
  explanation: Pick<Explanation, "heading" | "points" | "example">,
  book: Pick<ExplanationPromptBook, "title" | "author">,
): string {
  const points = explanation.points.map((point, index) => {
    const quote = point.quote
      ? `\n   「${point.quote}」${point.location ? `（${point.location}）` : ""}`
      : "";
    return `${index + 1}. ${point.text}${quote}`;
  });
  return [
    explanation.heading,
    `『${book.title}』${book.author ? `（${book.author}）` : ""}より`,
    "",
    "要点",
    ...points,
    "",
    "話すときの例",
    explanation.example,
  ].join("\n");
}
