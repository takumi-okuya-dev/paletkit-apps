// 思い出す画面：開くと1回だけ窓口を呼ぶ・マーカーとコメント・やってみることに結果を残す・マーカーがない案内・本の画面へ戻る道・
// 催促の言葉がない。文はどれも架空のもの。
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { RememberResult, Try } from "@workspace/contracts/reading";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../lib/testing.tsx";
import { RememberPage } from "./RememberPage.tsx";
import { BOOK, BOOK_ID, stubReadingApi } from "./test-api.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** 見本のやってみること。 */
const TRY: Try = {
  id: "0193a1b2-0000-7000-8000-000000000501",
  bookId: BOOK_ID,
  text: "朝の会議で結論から話す",
  scheduledAt: "2026-12-20T03:00:00.000Z",
  result: null,
  resultNote: null,
  resultAt: null,
  createdAt: "2026-12-06T03:00:00.000Z",
};

/**
 * 思い出すと本の窓口に答える。
 * @param result 思い出す画面の中身
 * @returns 送られた要求
 */
function stub(result: Partial<RememberResult> = {}) {
  return stubReadingApi((request) => {
    if (request.path === `/api/v1/reading/books/${BOOK_ID}/remember`) {
      return Response.json({
        book: { id: BOOK_ID, title: BOOK.title, author: BOOK.author, want: BOOK.want },
        markers: BOOK.markers,
        totalMarkers: 8,
        tries: [TRY],
        ...result,
      });
    }
    if (request.method === "GET" && request.path === `/api/v1/reading/books/${BOOK_ID}`)
      return Response.json({ ...BOOK, tries: [TRY] });
    if (request.method === "PATCH") return Response.json({ ...TRY, ...(request.body as object) });
    return undefined;
  });
}

describe("思い出す画面", () => {
  it("開くと1回だけ呼び、マーカーとコメントを出す", async () => {
    const sent = stub();
    renderWithRouter(
      <StrictMode>
        <RememberPage bookId={BOOK_ID} />
      </StrictMode>,
    );
    expect(
      await screen.findByRole("heading", { name: "思い出す：見本のネットワーク入門" }),
    ).toBeVisible();
    expect(screen.getByText("見本のマーカーの文 A")).toBeVisible();
    expect(screen.getByText("見本のコメント")).toBeVisible();
    expect(screen.getByText(/マーカー 8件のうち 2件を出しています/)).toBeVisible();
    expect(sent.filter((request) => request.path.endsWith("/remember"))).toHaveLength(1);
    expect(screen.getByRole("link", { name: "本の画面を開く" })).toBeVisible();
    expect(screen.queryByText(/連続|ノルマ|サボ/)).toBeNull();
  });

  it("やってみることに「やった」と一言を残す", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<RememberPage bookId={BOOK_ID} />);
    const group = await screen.findByRole("group", { name: "結果を残す" });
    await user.click(within(group).getByRole("button", { name: "やった" }));
    await user.type(screen.getByRole("textbox", { name: "一言（なくてもよい）" }), "できた");
    await user.click(screen.getByRole("button", { name: "残す" }));
    await waitFor(() =>
      expect(sent.find((request) => request.method === "PATCH")?.body).toEqual({
        result: "done",
        resultNote: "できた",
      }),
    );
  });

  it("マーカーがなければ、そう出す", async () => {
    stub({ markers: [], totalMarkers: 0 });
    renderWithRouter(<RememberPage bookId={BOOK_ID} />);
    expect(await screen.findByText("まだマーカーがありません。")).toBeVisible();
  });
});
