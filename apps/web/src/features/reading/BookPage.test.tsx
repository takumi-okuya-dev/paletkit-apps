// 本の画面：分かりたいこと・章ごとに本の中の順・コメントを直す（? で印）・印の付け外し・マーカーを消す前に確かめる・本の設定。
// reading-002：マーカーのある章と章ごとの数（押すとその章へ）・分かったこと・道のハッシュのマーカーへ移る。
// reading-003：買う所（買ったかどうか・リンクを貼る・開く先のドメインと新しいタブ・https でないリンクの知らせ）・取りこみで読んでいる途中にした知らせ・マーカーがないときの案内。
// reading-004：上の並び（説明の材料 → やってみること → 買う所）・材料の頭と全部・引用の印・コピー・候補をやってみることにする・材料がないときの入口。
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../lib/testing.tsx";
import { BookPage, chapterCounts, groupByChapter, hostOf } from "./BookPage.tsx";
import { clearStartedReading, noteStartedReading } from "./import-session.ts";
import { BOOK, BOOK_ID, SUMMARY, stubReadingApi } from "./test-api.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.location.hash = "";
  clearStartedReading();
});

/** 架空の買う所のリンク。 */
const SHOP_URL = "https://shop.example.com/books/0000000000?ref=someone";

/**
 * 本（変えた欄つき）と本棚に答え、本を直す要求を受ける。
 * @param book 本
 * @returns 送られた要求
 */
function stubBook(book: typeof BOOK) {
  return stubReadingApi((request) => {
    if (request.method === "GET" && request.path === `/api/v1/reading/books/${BOOK_ID}`)
      return Response.json(book);
    if (request.method === "GET" && request.path === "/api/v1/reading/books")
      return Response.json({ items: [SUMMARY] });
    if (request.method === "PATCH") return Response.json({ ...book, ...(request.body as object) });
    return undefined;
  });
}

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
    // 章のまとまり（aria-label のあるもの。「買う所」は見出しで名前を付けている）
    const sections = screen
      .getAllByRole("region")
      .filter((section) => section.hasAttribute("aria-label"));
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

  it("買ったかどうかを選ぶと送る。リンクがなければ「リンクを貼る」", async () => {
    const sent = stubBook(BOOK);
    const user = userEvent.setup();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    const section = await screen.findByRole("region", { name: "買う所" });
    const group = within(section).getByRole("radiogroup", { name: "買ったか" });
    expect(within(group).getByRole("radio", { name: "なし" })).toBeChecked();
    expect(within(section).queryByRole("link")).toBeNull();
    await user.click(within(group).getByRole("radio", { name: "買う予定" }));
    await waitFor(() => {
      expect(sent.find((request) => request.method === "PATCH")).toMatchObject({
        path: `/api/v1/reading/books/${BOOK_ID}`,
        body: { purchaseStatus: "planned" },
      });
    });
    expect(within(section).getByRole("button", { name: "リンクを貼る" })).toBeVisible();
  });

  it("リンクを貼って保存すると送る。https でなければ送らずに知らせる", async () => {
    const sent = stubBook(BOOK);
    const user = userEvent.setup();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    const section = await screen.findByRole("region", { name: "買う所" });
    await user.click(within(section).getByRole("button", { name: "リンクを貼る" }));
    const field = within(section).getByRole("textbox", { name: "買う所のリンク" });
    await user.type(field, "http://shop.example.com/");
    await user.click(within(section).getByRole("button", { name: "保存" }));
    expect(
      within(section).getByText("買う所は https:// で始まる URL を貼ってください。"),
    ).toBeVisible();
    expect(sent.filter((request) => request.method === "PATCH")).toEqual([]);
    await user.clear(field);
    await user.type(field, `  ${SHOP_URL}  `);
    await user.click(within(section).getByRole("button", { name: "保存" }));
    await waitFor(() => {
      expect(sent.find((request) => request.method === "PATCH")?.body).toEqual({
        purchaseUrl: SHOP_URL,
      });
    });
  });

  it("リンクがあれば、開く先のドメインつきで新しいタブで開く。買ったなら「買った所を開く」。リンクは書きかえない", async () => {
    stubBook({ ...BOOK, purchaseStatus: "planned", purchaseUrl: SHOP_URL });
    const { unmount } = renderWithRouter(<BookPage bookId={BOOK_ID} />);
    const open = await screen.findByRole("link", { name: /買う所を開く（shop\.example\.com）/ });
    expect(open).toHaveAttribute("href", SHOP_URL);
    expect(open).toHaveAttribute("target", "_blank");
    expect(open).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("button", { name: "リンクを直す" })).toBeVisible();
    unmount();
    vi.unstubAllGlobals();
    stubBook({ ...BOOK, purchaseStatus: "bought", purchaseUrl: SHOP_URL });
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    expect(await screen.findByRole("link", { name: /買った所を開く/ })).toHaveAttribute(
      "href",
      SHOP_URL,
    );
  });

  it("開く先のドメインは URL から取り出す（読めなければ null）", () => {
    expect(hostOf(SHOP_URL)).toBe("shop.example.com");
    expect(hostOf("見本")).toBeNull();
  });

  it("取りこみで読んでいる途中にした本は、1回だけ知らせる", async () => {
    stubBook(BOOK);
    noteStartedReading(BOOK_ID);
    const { unmount } = renderWithRouter(<BookPage bookId={BOOK_ID} />);
    expect(
      await screen.findByText("マーカーを取りこんだので、状態を「読んでいる途中」にしました。"),
    ).toBeVisible();
    unmount();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    await screen.findByRole("heading", { name: "見本のネットワーク入門" });
    expect(screen.queryByText(/状態を「読んでいる途中」にしました/)).toBeNull();
  });

  it("マーカーがなければ、読み始めたら取りこめることと「取りこむ」を出す", async () => {
    stubBook({ ...BOOK, status: "interested", markers: [], markerCount: 0 });
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    expect(
      await screen.findByText("まだマーカーがありません。読み始めたら取りこめます。"),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "取りこむ" })).toHaveAttribute(
      "href",
      "/reading/import",
    );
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

describe("本の画面の上（reading-004）", () => {
  /** 見本の材料。 */
  const EXPLANATION = {
    heading: "通信の仕組みを話す",
    points: [
      { text: "要点1の説明", quote: "見本のマーカーの文 A", location: "p.38" },
      { text: "要点2の説明", quote: "本にない文", location: null },
      { text: "要点3の説明", quote: null, location: null },
    ],
    example: "朝の会議で",
    tryIdeas: ["朝の会議で結論から話す"],
    origin: "ai" as const,
    createdAt: "2026-12-06T03:00:00.000Z",
    updatedAt: "2026-12-06T03:00:00.000Z",
  };

  /**
   * 材料のある本に答え、やってみることを足す要求を受ける。
   * @returns 送られた要求
   */
  function stubWithExplanation() {
    return stubReadingApi((request) => {
      if (request.method === "GET" && request.path === `/api/v1/reading/books/${BOOK_ID}`)
        return Response.json({ ...BOOK, explanation: EXPLANATION });
      if (request.method === "GET" && request.path === "/api/v1/reading/books")
        return Response.json({ items: [SUMMARY] });
      if (request.method === "POST" && request.path.endsWith("/tries")) {
        return Response.json(
          {
            id: "0193a1b2-0000-7000-8000-000000000501",
            bookId: BOOK_ID,
            text: "朝の会議で結論から話す",
            scheduledAt: "2026-12-20T03:00:00.000Z",
            result: null,
            resultNote: null,
            resultAt: null,
            createdAt: "2026-12-06T03:00:00.000Z",
          },
          { status: 201 },
        );
      }
      return undefined;
    });
  }

  it("説明の材料・やってみること・買う所の順に並び、思い出す画面へのリンクがある", async () => {
    stub();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    await screen.findByRole("heading", { name: "説明の材料" });
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(headings.slice(0, 3)).toEqual(["説明の材料", "やってみること", "買う所"]);
    expect(screen.getByRole("link", { name: "説明の材料を作る" })).toHaveAttribute(
      "href",
      `/reading/books/${BOOK_ID}/explanation`,
    );
    expect(screen.getByRole("link", { name: "自分で書く" })).toHaveAttribute(
      "href",
      `/reading/books/${BOOK_ID}/explanation?mode=manual`,
    );
    expect(screen.getByRole("link", { name: /思い出す画面を開く/ })).toHaveAttribute(
      "href",
      `/reading/books/${BOOK_ID}/remember`,
    );
  });

  it("材料は見出しと要点の頭を出し、開くと引用と印・話すときの例・候補が出る。コピーできる", async () => {
    stubWithExplanation();
    const user = userEvent.setup();
    renderWithRouter(<BookPage bookId={BOOK_ID} />);
    expect(await screen.findByText("通信の仕組みを話す")).toBeVisible();
    expect(screen.getAllByText("要点1の説明")[0]).toBeVisible();
    await user.click(screen.getByText(/全部を見る/));
    expect(screen.getAllByText("自分のマーカーに見つからない引用")).toHaveLength(1);
    expect(screen.getByText("朝の会議で")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "コピー" }));
    expect(await screen.findByText("説明の材料をコピーしました。")).toBeVisible();
    expect(await navigator.clipboard.readText()).toContain("通信の仕組みを話す");
  });

  it("候補の「やってみることにする」で、2週間後の12時のやってみることを足す", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-06T06:00:00Z") });
    try {
      const sent = stubWithExplanation();
      const user = userEvent.setup();
      renderWithRouter(<BookPage bookId={BOOK_ID} />);
      await user.click(await screen.findByText(/全部を見る/));
      await user.click(screen.getByRole("button", { name: "やってみることにする" }));
      await waitFor(() =>
        expect(sent.find((request) => request.method === "POST")?.body).toEqual({
          text: "朝の会議で結論から話す",
          scheduledAt: "2026-12-20T03:00:00.000Z",
        }),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
