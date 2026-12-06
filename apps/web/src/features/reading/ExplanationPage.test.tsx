// 説明の材料を作る・直す画面：頼む文とコピー・入れたマーカーの数・貼って読み取ると欄に広がる・自分のマーカーにない引用の印・
// 422 の理由が日本語で出て貼った文が残る・残すと PUT・自分で書く・直す・置きかえの確かめ・誤りの場所の言いかえ。文はどれも架空のもの。
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Book, Explanation } from "@workspace/contracts/reading";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../lib/testing.tsx";
import { ExplanationPage, problemLabel } from "./ExplanationPage.tsx";
import { BOOK, BOOK_ID, stubReadingApi } from "./test-api.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** 決めた形の中身。 */
const DRAFT = {
  heading: "通信の仕組みを話す",
  points: [
    { text: "要点1の説明", quote: "見本のマーカーの文 A", location: "p.38" },
    { text: "要点2の説明", quote: "本にない文", location: null },
    { text: "要点3の説明", quote: null, location: null },
  ],
  example: "朝の会議で",
  tryIdeas: ["朝の会議で結論から話す"],
};

/** 今の材料。 */
const EXISTING: Explanation = {
  ...DRAFT,
  origin: "ai",
  createdAt: "2026-12-06T03:00:00.000Z",
  updatedAt: "2026-12-06T03:00:00.000Z",
};

/**
 * 本と材料の窓口に答える。
 * @param book 本
 * @param parse 読み取りの答え（なければ決めた形）
 * @returns 送られた要求
 */
function stub(book: Book = BOOK, parse?: () => Response) {
  return stubReadingApi((request) => {
    if (request.method === "GET" && request.path === `/api/v1/reading/books/${BOOK_ID}`)
      return Response.json(book);
    if (request.path.endsWith("/explanation/parse")) return parse ? parse() : Response.json(DRAFT);
    if (request.method === "PUT")
      return Response.json({ ...EXISTING, ...(request.body as object) });
    return undefined;
  });
}

describe("説明の材料を作る画面", () => {
  it("頼む文をコピーでき、入れたマーカーの数が出る", async () => {
    stub();
    const user = userEvent.setup();
    renderWithRouter(<ExplanationPage bookId={BOOK_ID} />);
    expect(await screen.findByText(/マーカー 2件を入れました/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "頼む文をコピー" }));
    expect(await screen.findByText(/コピーしました/)).toBeVisible();
    const copied = await navigator.clipboard.readText();
    expect(copied).toContain("『見本のネットワーク入門』");
    expect(copied).toContain("```json");
    expect(copied).toContain("「見本のマーカーの文 A」");
  });

  it("貼って読み取ると欄に広がり、自分のマーカーにない引用に印が出る。残すと PUT して本の画面へ", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<ExplanationPage bookId={BOOK_ID} />);
    await user.click(await screen.findByRole("textbox", { name: /AI の答え/ }));
    await user.paste(JSON.stringify(DRAFT));
    await user.click(screen.getByRole("button", { name: "読み取る" }));
    expect(await screen.findByRole("heading", { name: "3. 確かめて残す" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "見出し" })).toHaveValue("通信の仕組みを話す");
    expect(screen.getAllByText("自分のマーカーに見つからない引用")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "残す" }));
    await waitFor(() =>
      expect(sent.find((request) => request.method === "PUT")?.body).toEqual({
        ...DRAFT,
        origin: "ai",
      }),
    );
    // 本の画面へ移る（テストの道では、ほかの道は何も出さない）
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "3. 確かめて残す" })).toBeNull(),
    );
  });

  it("形が違えば、どこが違うかを日本語で出し、貼った文は残る", async () => {
    stub(BOOK, () =>
      Response.json(
        {
          error: {
            code: "AI_RESPONSE_INVALID",
            message: "AI の答えを読み取れませんでした。",
            requestId: "r",
            fields: [
              { path: "points", message: "要点は3〜5個です。" },
              { path: "points.1.text", message: "要点の説明を入れてください。" },
            ],
          },
        },
        { status: 422 },
      ),
    );
    const user = userEvent.setup();
    renderWithRouter(<ExplanationPage bookId={BOOK_ID} />);
    const answer = await screen.findByRole("textbox", { name: /AI の答え/ });
    await user.click(answer);
    await user.paste('{"heading":"見出し"}');
    await user.click(screen.getByRole("button", { name: "読み取る" }));
    expect(await screen.findByText("要点：要点は3〜5個です。")).toBeVisible();
    expect(screen.getByText("要点2の説明：要点の説明を入れてください。")).toBeVisible();
    expect(answer).toHaveValue('{"heading":"見出し"}');
  });

  it("自分で書くは確かめるの段から始まり、足りない欄は送らずに知らせる", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<ExplanationPage bookId={BOOK_ID} mode="manual" />);
    expect(await screen.findByRole("heading", { name: "説明の材料を自分で書く" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "見出し" })).toHaveValue(
      "仕組みを説明できるようになる",
    );
    await user.click(screen.getByRole("button", { name: "残す" }));
    expect(screen.getByText("要点1の説明：要点の説明を入れてください。")).toBeVisible();
    expect(sent.filter((request) => request.method === "PUT")).toEqual([]);
  });

  it("材料のある本を AI で作り直すと、残す前に置きかえを確かめる", async () => {
    const sent = stub({ ...BOOK, explanation: EXISTING });
    const user = userEvent.setup();
    renderWithRouter(<ExplanationPage bookId={BOOK_ID} />);
    await user.click(await screen.findByRole("textbox", { name: /AI の答え/ }));
    await user.paste(JSON.stringify(DRAFT));
    await user.click(screen.getByRole("button", { name: "読み取る" }));
    await user.click(await screen.findByRole("button", { name: "残す" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "今の説明の材料を置きかえますか",
    });
    expect(sent.filter((request) => request.method === "PUT")).toEqual([]);
    await user.click(within(dialog).getByRole("button", { name: "置きかえる" }));
    await waitFor(() => expect(sent.filter((request) => request.method === "PUT")).toHaveLength(1));
  });

  it("直すは今の中身が入った欄から始まり、作った形はそのまま", async () => {
    const sent = stub({ ...BOOK, explanation: EXISTING });
    const user = userEvent.setup();
    renderWithRouter(<ExplanationPage bookId={BOOK_ID} mode="edit" />);
    const heading = await screen.findByRole("textbox", { name: "見出し" });
    expect(heading).toHaveValue("通信の仕組みを話す");
    await user.clear(heading);
    await user.type(heading, "直した見出し");
    await user.click(screen.getByRole("button", { name: "残す" }));
    await waitFor(() =>
      expect(sent.find((request) => request.method === "PUT")?.body).toMatchObject({
        heading: "直した見出し",
        origin: "ai",
      }),
    );
  });

  it("「貼り直す」で戻っても、貼った文は残る", async () => {
    stub();
    const user = userEvent.setup();
    renderWithRouter(<ExplanationPage bookId={BOOK_ID} />);
    await user.click(await screen.findByRole("textbox", { name: /AI の答え/ }));
    await user.paste(JSON.stringify(DRAFT));
    await user.click(screen.getByRole("button", { name: "読み取る" }));
    await user.click(await screen.findByRole("button", { name: "貼り直す" }));
    expect(screen.getByRole("textbox", { name: /AI の答え/ })).toHaveValue(JSON.stringify(DRAFT));
  });

  it("材料のある本で欄が足りなければ、置きかえの確かめより先に、欄のそばに誤りを出す", async () => {
    const sent = stub({ ...BOOK, explanation: EXISTING });
    const user = userEvent.setup();
    renderWithRouter(<ExplanationPage bookId={BOOK_ID} mode="manual" />);
    await user.click(await screen.findByRole("button", { name: "残す" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("textbox", { name: "要点1の説明" })).toHaveAccessibleDescription(
      /要点の説明を入れてください。/,
    );
    expect(sent.filter((request) => request.method === "PUT")).toEqual([]);
  });

  it("誤りの場所を画面の言葉にする", () => {
    expect(problemLabel("heading")).toBe("見出し");
    expect(problemLabel("points")).toBe("要点");
    expect(problemLabel("points.0.quote")).toBe("要点1の引用");
    expect(problemLabel("points.4")).toBe("要点5");
    expect(problemLabel("tryIdeas.2")).toBe("やってみることの候補3");
    expect(problemLabel("example")).toBe("話すときの例");
    expect(problemLabel("answer")).toBe("");
  });
});
