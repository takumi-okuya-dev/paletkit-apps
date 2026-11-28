// 本の画面：分かりたいこと・章ごとに本の中の順・コメントを直す（? で印）・印の付け外し・マーカーを消す前に確かめる・本の設定。
// reading-002：マーカーのある章と章ごとの数（押すとその章へ）・分かったこと・道のハッシュのマーカーへ移る。
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../lib/testing.tsx";
import { BookPage, chapterCounts, groupByChapter } from "./BookPage.tsx";
import { BOOK, BOOK_ID, SUMMARY, stubReadingApi } from "./test-api.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.location.hash = "";
});

/**
 * 本と本棚に答え、書く要求を受ける。
 * @returns 送られた要求
 */
function stub() {
  return stubReadingApi((request) => {
    if (request.method === "GET" && request.path === `/api/v1/reading/books/${BOOK_ID}`)
      return Response.json(BOOK);
    if (request.method === "GET" && request.path === "/api/v1/reading/books")
      return Response.json({ items: [SUMMARY] });
    if (request.method === "PATCH" && request.path.startsWith("/api/v1/reading/markers/")) {
      return Response.json({ ...BOOK.markers[0], ...(request.body as object) });
    }
    if (request.method === "DELETE") return new Response(null, { status: 204 });
    if (request.method === "PATCH") return Response.json(BOOK);
    return undefined;
  });
}

describe("本の画面", () => {
  it("分かりたいことと、章ごとのマーカーを本の中の順に出す", async () => {
    stub();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    expect(await screen.findByRole("heading", { name: "見本のネットワーク入門" })).toBeVisible();
    expect(screen.getByText("仕組みを説明できるようになる")).toBeVisible();
    const sections = screen.getAllByRole("region");
    expect(sections.map((section) => section.getAttribute("aria-label"))).toEqual([
      "2章 見本の通信",
      "3章 見本の窓口",
    ]);
    expect(within(sections[0] as HTMLElement).getByText("見本のマーカーの文 A")).toBeVisible();
    expect(within(sections[0] as HTMLElement).getByText("p.38")).toBeVisible();
  });

  it("コメントを ? で始めて保存すると、印も付ける", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    await user.click(await screen.findByRole("button", { name: "コメントを書く" }));
    await user.type(screen.getByRole("textbox", { name: "コメント" }), "? 調べる");
    await user.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => {
      expect(sent.find((request) => request.method === "PATCH")?.body).toEqual({
        comment: "? 調べる",
        question: true,
      });
    });
  });

  it("コメントを変えずに保存しても送らない", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    await user.click(await screen.findByRole("button", { name: "コメントを直す" }));
    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(screen.queryByRole("textbox", { name: "コメント" })).toBeNull();
    expect(sent.filter((request) => request.method === "PATCH")).toEqual([]);
  });

  it("マーカーを消す前に確かめる", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    await user.click((await screen.findAllByRole("button", { name: "消す" }))[0] as HTMLElement);
    const dialog = await screen.findByRole("alertdialog", { name: "マーカーを消しますか" });
    expect(within(dialog).getByText(/取りこみ直しても、戻りません/)).toBeVisible();
    await user.click(within(dialog).getByRole("button", { name: "消す" }));
    await waitFor(() => {
      expect(sent.find((request) => request.method === "DELETE")?.path).toBe(
        `/api/v1/reading/markers/${BOOK.markers[0]?.id}`,
      );
    });
  });

  it("マーカーのある章と数を出し、押すとその章の見出しへ移る。分かったことを出す", async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const [a, b] = BOOK.markers as [(typeof BOOK.markers)[number], (typeof BOOK.markers)[number]];
    stubReadingApi((request) =>
      request.path === `/api/v1/reading/books/${BOOK_ID}`
        ? Response.json({
            ...BOOK,
            markers: [
              a,
              { ...b, learned: "見本の分かったこと", researchedAt: "2026-11-28T10:00:00.000Z" },
            ],
          })
        : undefined,
    );
    const user = userEvent.setup();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    expect(await screen.findByText("見本の分かったこと")).toBeVisible();
    await user.click(screen.getByText("マーカーのある章（2）"));
    await user.click(screen.getByRole("button", { name: "3章 見本の窓口" }));
    const heading = screen.getByRole("heading", { name: /^3章 見本の窓口/ });
    expect(heading).toHaveFocus();
    expect(scroll).toHaveBeenCalled();
  });

  it("道のハッシュ #marker-<id> があれば、そのマーカーへ移る", async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const target = BOOK.markers[1]?.id ?? "";
    window.location.hash = `#marker-${target}`;
    stub();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    await screen.findByText("見本のマーカーの文 B");
    await waitFor(() => expect(document.getElementById(`marker-${target}`)).toHaveFocus());
    expect(scroll).toHaveBeenCalledWith({ block: "start" });
  });

  it("章ごとの数は、離れて出てきた同じ章を1つに数える", () => {
    const [a, b] = BOOK.markers as [(typeof BOOK.markers)[number], (typeof BOOK.markers)[number]];
    expect(chapterCounts([a, b, { ...a, id: "x" }, { ...b, id: "y", chapter: null }])).toEqual([
      { name: "2章 見本の通信", count: 2 },
      { name: "3章 見本の窓口", count: 1 },
      { name: null, count: 1 },
    ]);
  });

  it("章のまとまりは、離れて出てきた同じ章を別にする", () => {
    const [a, b] = BOOK.markers as [(typeof BOOK.markers)[number], (typeof BOOK.markers)[number]];
    const groups = groupByChapter([a, b, { ...a, id: "x" }]);
    expect(groups.map((group) => group.name)).toEqual([
      "2章 見本の通信",
      "3章 見本の窓口",
      "2章 見本の通信",
    ]);
  });
});
