// 本棚の画面：窓口の並びのまま並ぶ・状態と買う予定・買ったの印・書影がなければ仮の表紙・空のときの案内・主のボタン「取りこむ」。
// reading-003：状態と買ったかの絞りこみ（冊数・合わせて絞る・合う本がないときの戻り道）。
// reading-002：探す（言葉は本文で送り URL に出さない・本ごとの結果・当たった所・押すと本の画面のそのマーカーへ・やめると本棚に戻る）。
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../lib/testing.tsx";
import type { BookSummary } from "@workspace/contracts/reading";
import { useState } from "react";
import { ShelfPage } from "./ShelfPage.tsx";
import type { ShelfFilter } from "./shelf-filter.ts";
import { BOOK, BOOK_ID, SUMMARY, stubReadingApi } from "./test-api.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * 本棚を出す（絞りこみは画面の中で持ち、変えた絞りこみを覚える。道とのつなぎは ShelfRoute と E2E で確かめる）。
 * @param initial 最初の絞りこみ
 * @returns 変えた絞りこみ（新しい順に後ろへ）
 */
function renderShelf(initial: ShelfFilter = {}): ShelfFilter[] {
  const changes: ShelfFilter[] = [];
  function Harness() {
    const [filter, setFilter] = useState(initial);
    return (
      <ShelfPage
        filter={filter}
        onFilterChange={(next) => {
          changes.push(next);
          setFilter(next);
        }}
      />
    );
  }
  renderWithRouter(<Harness />);
  return changes;
}

/**
 * 見本の本棚の1冊。
 * @param n 番号
 * @param extra 変える欄
 * @returns 本棚の1冊
 */
function summary(n: number, extra: Partial<BookSummary>): BookSummary {
  return { ...SUMMARY, id: `0193a1b2-0000-7000-8000-${String(n).padStart(12, "0")}`, ...extra };
}

/** 5つの状態の本が1冊ずつ（1冊は買う予定・1冊は買った）。並びは窓口の並び。 */
const FIVE = [
  summary(901, { title: "途中の見本" }),
  summary(902, { title: "これからの見本", status: "to_read", purchaseStatus: "bought" }),
  summary(903, { title: "気になる見本", status: "interested", purchaseStatus: "planned" }),
  summary(904, { title: "読んだ見本", status: "finished" }),
  summary(905, { title: "やめた見本", status: "dropped" }),
];

describe("本棚の画面", () => {
  it("最初は「すべて」で、窓口の並びのまま本が並ぶ。行に状態と、買う予定・買ったの印が出る", async () => {
    stubReadingApi((request) =>
      request.path === "/api/v1/reading/books" ? Response.json({ items: FIVE }) : undefined,
    );
    renderShelf();
    expect(await screen.findByRole("heading", { name: "すべての本（5冊）" })).toBeVisible();
    expect(
      within(screen.getByRole("radiogroup", { name: "状態で絞る" })).getByRole("radio", {
        name: "すべて（5）",
      }),
    ).toBeChecked();
    expect(
      screen.getAllByRole("listitem").map((item) => item.getAttribute("aria-labelledby")),
    ).toEqual(FIVE.map((book) => `reading-book-${book.id}`));
    const first = screen.getByRole("listitem", { name: "途中の見本" });
    expect(within(first).getByText("読んでいる途中・GoodNotes・マーカー 2")).toBeVisible();
    expect(within(first).getByTestId("placeholder-cover")).toBeInTheDocument();
    const planned = screen.getByRole("listitem", { name: "気になる見本" });
    expect(within(planned).getByText("買う予定")).toBeVisible();
    expect(
      within(screen.getByRole("listitem", { name: "これからの見本" })).getByText("買った"),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "取りこむ" })).toHaveAttribute(
      "href",
      "/reading/import",
    );
    expect(screen.getByRole("link", { name: "本を足す" })).toHaveAttribute(
      "href",
      "/reading/books/new",
    );
  });

  it("状態で絞ると、その状態の本だけ。冊数は状態ごと。買ったかと合わせて絞れる", async () => {
    stubReadingApi((request) =>
      request.path === "/api/v1/reading/books" ? Response.json({ items: FIVE }) : undefined,
    );
    const user = userEvent.setup();
    const changes = renderShelf();
    await user.click(await screen.findByRole("radio", { name: "これから読む（1）" }));
    expect(changes.at(-1)).toEqual({ status: "to_read" });
    expect(screen.getByRole("heading", { name: "これから読むの本（1冊）" })).toBeVisible();
    expect(screen.getByRole("listitem", { name: "これからの見本" })).toBeVisible();
    expect(screen.queryByRole("listitem", { name: "途中の見本" })).toBeNull();
    // 状態で絞っているとき、買ったかの冊数はその中で数える
    expect(screen.getByRole("radio", { name: "買った（1）" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "買う予定（0）" })).toBeVisible();
    await user.click(
      within(screen.getByRole("radiogroup", { name: "状態で絞る" })).getByRole("radio", {
        name: "すべて（5）",
      }),
    );
    expect(changes.at(-1)).toEqual({});
    await user.click(screen.getByRole("radio", { name: "買う予定（1）" }));
    expect(changes.at(-1)).toEqual({ purchase: "planned" });
    expect(screen.getByRole("heading", { name: "買う予定の本（1冊）" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "気になる（1）" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "読んでいる途中（0）" })).toBeVisible();
  });

  it("絞りこみに合う本がなければ、そう出して「すべての本を見る」で戻れる", async () => {
    stubReadingApi((request) =>
      request.path === "/api/v1/reading/books" ? Response.json({ items: FIVE }) : undefined,
    );
    const user = userEvent.setup();
    const changes = renderShelf({ status: "reading", purchase: "bought" });
    expect(await screen.findByText("この絞りこみの本はありません。")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "読んでいる途中・買ったの本（0冊）" }),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "すべての本を見る" }));
    expect(changes.at(-1)).toEqual({});
    expect(screen.getByRole("heading", { name: "すべての本（5冊）" })).toBeVisible();
  });

  it("本がないときは、最初にすることを出す", async () => {
    stubReadingApi(() => Response.json({ items: [] }));
    renderShelf();
    expect(await screen.findByText(/まだ本がありません/)).toBeVisible();
  });

  it("探すと、本ごとの結果と当たった所を出し、押すと本の画面のそのマーカーへ。言葉は URL に出さない", async () => {
    const markerId = BOOK.markers[0]?.id ?? "";
    const sent = stubReadingApi((request) => {
      if (request.path === "/api/v1/reading/books") return Response.json({ items: [SUMMARY] });
      if (request.method === "POST" && request.path === "/api/v1/reading/search") {
        return Response.json({
          books: [
            {
              book: { id: BOOK_ID, title: "見本のネットワーク入門" },
              hits: [
                {
                  markerId: null,
                  field: "title",
                  before: "見本の",
                  hit: "ネットワーク",
                  after: "入門",
                },
                { markerId, field: "text", before: "前の文", hit: "ねっとわーく", after: "後の文" },
              ],
            },
          ],
          truncated: false,
        });
      }
      return undefined;
    });
    const user = userEvent.setup();
    renderShelf();
    await user.type(await screen.findByRole("searchbox", { name: "探す言葉" }), "ねっとわーく");
    await user.click(screen.getByRole("button", { name: "探す" }));
    expect(await screen.findByRole("heading", { name: "探した結果（1冊・2件）" })).toBeVisible();
    expect(sent.find((request) => request.path === "/api/v1/reading/search")?.body).toEqual({
      query: "ねっとわーく",
    });
    expect(sent.every((request) => !request.path.includes("ねっとわーく"))).toBe(true);
    const hit = screen.getByRole("link", { name: /マーカー：前の文ねっとわーく後の文/ });
    expect(hit).toHaveAttribute("href", `/reading/books/${BOOK_ID}#marker-${markerId}`);
    expect(screen.queryByRole("heading", { name: /すべての本/ })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "状態で絞る" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "やめる" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: /すべての本/ })).toBeVisible());
  });

  it("見つからないときは、別の言葉を促す", async () => {
    stubReadingApi((request) => {
      if (request.path === "/api/v1/reading/books") return Response.json({ items: [SUMMARY] });
      if (request.path === "/api/v1/reading/search")
        return Response.json({ books: [], truncated: false });
      return undefined;
    });
    const user = userEvent.setup();
    renderShelf();
    await user.type(await screen.findByRole("searchbox", { name: "探す言葉" }), "見本");
    await user.click(screen.getByRole("button", { name: "探す" }));
    expect(await screen.findByText(/見つかりませんでした/)).toBeVisible();
  });
});
