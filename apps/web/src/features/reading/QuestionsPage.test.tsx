// あとで調べるの画面：調べていないものが先・調べる先の選び方を端末に覚える（localStorage が使えなくても動く）・「調べる」のリンクの URL と新しいタブ・
// 長いときはコピー・URL に入る知らせ・分かったことを書いて「調べた」・閉じた「調べ終えたもの」・空のときの案内。書名とマーカーの文は架空のもの。
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { QuestionItem } from "@workspace/contracts/reading";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../lib/testing.tsx";
import {
  QuestionsPage,
  RESEARCH_TARGET_STORAGE_KEY,
  readResearchTarget,
} from "./QuestionsPage.tsx";
import { BOOK, BOOK_ID, stubReadingApi } from "./test-api.ts";

const [MARKER_A, MARKER_B] = BOOK.markers as [
  (typeof BOOK.markers)[number],
  (typeof BOOK.markers)[number],
];

/** 調べていない1件。 */
const OPEN: QuestionItem = {
  marker: { ...MARKER_A, comment: "? 見本の分からないこと", question: true },
  book: { id: BOOK_ID, title: "見本のネットワーク入門", want: "仕組みを説明できるようになる" },
};

/** 調べ終えた1件。 */
const DONE: QuestionItem = {
  marker: {
    ...MARKER_B,
    comment: "? 見本の調べたこと",
    question: true,
    learned: "見本の分かったこと",
    researchedAt: "2026-11-28T10:00:00.000Z",
  },
  book: OPEN.book,
};

/**
 * 一覧と直す要求に答える。
 * @param items 一覧
 * @returns 送られた要求
 */
function stub(items: QuestionItem[] = [OPEN, DONE]) {
  return stubReadingApi((request) => {
    if (request.method === "GET" && request.path === "/api/v1/reading/questions")
      return Response.json({ items });
    if (request.method === "PATCH")
      return Response.json({ ...MARKER_A, ...(request.body as object) });
    return undefined;
  });
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("あとで調べるの画面", () => {
  it("調べていないものが並び、「調べる」は選んだ先を文の入った状態で新しいタブで開く。調べ終えたものは閉じている", async () => {
    stub();
    renderWithRouter(<QuestionsPage />);
    const card = await screen.findByRole("listitem", {
      name: "見本のネットワーク入門・2章 見本の通信",
    });
    expect(within(card).getByText("見本の分からないこと")).toBeVisible();
    const open = within(card).getByRole("link", { name: /ChatGPT で調べる/ });
    expect(open).toHaveAttribute("target", "_blank");
    expect(open).toHaveAttribute("rel", "noopener noreferrer");
    const href = open.getAttribute("href") ?? "";
    expect(href.startsWith("https://chatgpt.com/?q=")).toBe(true);
    const prompt = decodeURIComponent(href.slice("https://chatgpt.com/?q=".length));
    expect(prompt).toContain("見本のネットワーク入門");
    expect(prompt).toContain("見本のマーカーの文 A");
    expect(prompt).toContain("見本の分からないこと");
    expect(screen.getByText(/URL に入ります/)).toBeVisible();
    expect(screen.getByText("調べ終えたもの（1件）")).toBeVisible();
    expect(screen.getByText("見本の分かったこと")).not.toBeVisible();
  });

  it("調べる先の選び方を端末に覚え、次に開いたときも使う", async () => {
    stub();
    const user = userEvent.setup();
    const { unmount } = renderWithRouter(<QuestionsPage />);
    await user.click(await screen.findByRole("radio", { name: "Claude" }));
    expect(window.localStorage.getItem(RESEARCH_TARGET_STORAGE_KEY)).toBe("claude");
    expect(screen.getAllByRole("link", { name: /Claude で調べる/ })[0]).toHaveAttribute(
      "href",
      expect.stringMatching(/^https:\/\/claude\.ai\/new\?q=/),
    );
    unmount();
    renderWithRouter(<QuestionsPage />);
    expect(await screen.findByRole("radio", { name: "Claude" })).toBeChecked();
  });

  it("localStorage が使えなくても ChatGPT で動く", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("使えません");
    });
    expect(readResearchTarget()).toBe("chatgpt");
  });

  it("文が長いときは開かずにコピーする", async () => {
    stub([{ ...OPEN, marker: { ...OPEN.marker, text: "長".repeat(1500) } }]);
    // user-event は、setup で端末のクリップボードを差しかえる（書いた文を readText で読める）
    const user = userEvent.setup();
    renderWithRouter(<QuestionsPage />);
    await user.click(await screen.findByRole("button", { name: "調べる文をコピー" }));
    expect(await screen.findByText(/コピーしました。ChatGPT を開いて貼ってください/)).toBeVisible();
    expect(await navigator.clipboard.readText()).toContain("長長長");
  });

  it("分かったことを書いて「調べた」を押すと、分かったことを送る", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<QuestionsPage />);
    const card = await screen.findByRole("listitem", {
      name: "見本のネットワーク入門・2章 見本の通信",
    });
    await user.click(within(card).getByRole("button", { name: "分かったことを書く" }));
    await user.type(within(card).getByRole("textbox", { name: "分かったこと" }), "見本の答え");
    await user.click(within(card).getByRole("button", { name: "調べた" }));
    await waitFor(() => {
      expect(sent.find((request) => request.method === "PATCH")).toMatchObject({
        path: `/api/v1/reading/markers/${MARKER_A.id}`,
        body: { learned: "見本の答え" },
      });
    });
  });

  it("1件もないときは、印の付け方を案内する", async () => {
    stub([]);
    renderWithRouter(<QuestionsPage />);
    expect(await screen.findByText(/まだありません。コメントの先頭に「\?」を書くか/)).toBeVisible();
  });
});
