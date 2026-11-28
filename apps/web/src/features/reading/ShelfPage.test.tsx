// 本棚の画面：読んでいる本が並ぶ・読み終えた本は閉じている・書影がなければ仮の表紙・空のときの案内・主のボタン「取りこむ」。
// reading-002：探す（言葉は本文で送り URL に出さない・本ごとの結果・当たった所・押すと本の画面のそのマーカーへ・やめると本棚に戻る）。
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../lib/testing.tsx";
import { ShelfPage } from "./ShelfPage.tsx";
import { BOOK, BOOK_ID, SUMMARY, stubReadingApi } from "./test-api.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("本棚の画面", () => {
  it("読んでいる本と気になる本が並び、読んだ本は閉じた「読んだ本」の中にある", async () => {
    stubReadingApi((request) =>
      request.path === "/api/v1/reading/books"
        ? Response.json({
            items: [
              SUMMARY,
              {
                ...SUMMARY,
                id: "0193a1b2-0000-7000-8000-000000000399",
                title: "読んだ見本",
                status: "finished",
              },
              {
                ...SUMMARY,
                id: "0193a1b2-0000-7000-8000-000000000398",
                title: "気になる見本",
                status: "interested",
              },
            ],
          })
        : undefined,
    );
    renderWithRouter(<ShelfPage />);
    const item = await screen.findByRole("listitem", { name: "見本のネットワーク入門" });
    expect(within(item).getByText("GoodNotes・マーカー 2")).toBeVisible();
    expect(within(item).getByTestId("placeholder-cover")).toBeInTheDocument();
    expect(screen.getByText("読んでいる本（2冊）")).toBeVisible();
    expect(screen.getByRole("listitem", { name: "気になる見本" })).toBeVisible();
    expect(screen.getByText("読んだ本（1冊）")).toBeVisible();
    expect(screen.getByRole("link", { name: "読んだ見本" })).not.toBeVisible();
    expect(screen.getByRole("link", { name: "取りこむ" })).toHaveAttribute(
      "href",
      "/reading/import",
    );
    expect(screen.getByRole("link", { name: "本を足す" })).toHaveAttribute(
      "href",
      "/reading/books/new",
    );
  });

  it("本がないときは、最初にすることを出す", async () => {
    stubReadingApi(() => Response.json({ items: [] }));
    renderWithRouter(<ShelfPage />);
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
    renderWithRouter(<ShelfPage />);
    await user.type(await screen.findByRole("searchbox", { name: "探す言葉" }), "ねっとわーく");
    await user.click(screen.getByRole("button", { name: "探す" }));
    expect(await screen.findByRole("heading", { name: "探した結果（1冊・2件）" })).toBeVisible();
    expect(sent.find((request) => request.path === "/api/v1/reading/search")?.body).toEqual({
      query: "ねっとわーく",
    });
    expect(sent.every((request) => !request.path.includes("ねっとわーく"))).toBe(true);
    const hit = screen.getByRole("link", { name: /マーカー：前の文ねっとわーく後の文/ });
    expect(hit).toHaveAttribute("href", `/reading/books/${BOOK_ID}#marker-${markerId}`);
    expect(screen.queryByRole("heading", { name: /読んでいる本/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "やめる" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: /読んでいる本/ })).toBeVisible(),
    );
  });

  it("見つからないときは、別の言葉を促す", async () => {
    stubReadingApi((request) => {
      if (request.path === "/api/v1/reading/books") return Response.json({ items: [SUMMARY] });
      if (request.path === "/api/v1/reading/search")
        return Response.json({ books: [], truncated: false });
      return undefined;
    });
    const user = userEvent.setup();
    renderWithRouter(<ShelfPage />);
    await user.type(await screen.findByRole("searchbox", { name: "探す言葉" }), "見本");
    await user.click(screen.getByRole("button", { name: "探す" }));
    expect(await screen.findByText(/見つかりませんでした/)).toBeVisible();
  });
});
