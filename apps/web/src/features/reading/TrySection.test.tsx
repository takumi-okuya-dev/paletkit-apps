// やってみること：足すと2週間後の12時が入っている・カレンダーのリンク・結果（やった・まだ・やめた）と一言・「まだ」で次の予定・
// 3つで足せない案内・夜の時刻の知らせ・直す・消す前の確かめ・結果を残したもの。文はどれも架空のもの。
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Try } from "@workspace/contracts/reading";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../lib/testing.tsx";
import { BOOK_ID, stubReadingApi } from "./test-api.ts";
import { TrySection } from "./TrySection.tsx";

/** 見本の本。 */
const BOOK = { id: BOOK_ID, title: "見本のネットワーク入門" };

/**
 * やってみることを作る。
 * @param n 番号
 * @param extra 変える欄
 * @returns やってみること
 */
function item(n: number, extra: Partial<Try> = {}): Try {
  return {
    id: `0193a1b2-0000-7000-8000-00000000050${n}`,
    bookId: BOOK_ID,
    text: `やってみること${n}`,
    scheduledAt: "2026-12-20T03:00:00.000Z",
    result: null,
    resultNote: null,
    resultAt: null,
    createdAt: "2026-12-06T03:00:00.000Z",
    ...extra,
  };
}

/**
 * やってみることの窓口に答える。
 * @returns 送られた要求
 */
function stub() {
  return stubReadingApi((request) => {
    if (request.method === "POST") return Response.json(item(9), { status: 201 });
    if (request.method === "PATCH")
      return Response.json({ ...item(1), ...(request.body as object) });
    if (request.method === "DELETE") return new Response(null, { status: 204 });
    return undefined;
  });
}

beforeEach(() => {
  // 日本時間 2026-12-06 15:00（Date だけを止める。userEvent の待ちは止めない）
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-06T06:00:00Z") });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("やってみること", () => {
  it("足す欄には、今日の2週間後の12時が入っていて、送ると時差つきの日時を送る", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<TrySection book={BOOK} tries={[]} />);
    await user.click(await screen.findByRole("button", { name: "やってみることを足す" }));
    expect(screen.getByLabelText("予定の日（日本時間）")).toHaveValue("2026-12-20");
    expect(screen.getByLabelText("時刻")).toHaveValue("12:00");
    await user.type(
      screen.getByRole("textbox", { name: /やってみること/ }),
      "朝の会議で結論から話す",
    );
    await user.click(screen.getByRole("button", { name: "足す" }));
    expect(sent.find((request) => request.method === "POST")).toEqual({
      method: "POST",
      path: `/api/v1/reading/books/${BOOK_ID}/tries`,
      body: { text: "朝の会議で結論から話す", scheduledAt: "2026-12-20T12:00:00+09:00" },
    });
  });

  it("空の文は送らず、夜の時刻は知らせる", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<TrySection book={BOOK} tries={[]} />);
    await user.click(await screen.findByRole("button", { name: "やってみることを足す" }));
    const time = screen.getByLabelText("時刻");
    await user.clear(time);
    await user.type(time, "07:00");
    expect(screen.getByText(/0時〜8時は夜間で止まっていて/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "足す" }));
    expect(screen.getByText("やってみることを入れてください。")).toBeVisible();
    expect(sent.filter((request) => request.method === "POST")).toEqual([]);
  });

  it("カレンダーに入れるリンクは、新しいタブで Google カレンダーの追加の画面を開く", async () => {
    stub();
    renderWithRouter(<TrySection book={BOOK} tries={[item(1)]} />);
    const link = await screen.findByRole("link", { name: /Google カレンダーに入れる/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const url = new URL(link.getAttribute("href") ?? "");
    expect(url.searchParams.get("text")).toBe("やってみる：やってみること1");
    expect(url.searchParams.get("details")).toContain(`/reading/books/${BOOK_ID}/remember`);
  });

  it("「やった」と一言を残す", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<TrySection book={BOOK} tries={[item(1)]} />);
    const group = await screen.findByRole("group", { name: "結果を残す" });
    await user.click(within(group).getByRole("button", { name: "やった" }));
    await user.type(
      screen.getByRole("textbox", { name: "一言（なくてもよい）" }),
      "会議が短くなった",
    );
    await user.click(screen.getByRole("button", { name: "残す" }));
    expect(sent.find((request) => request.method === "PATCH")?.body).toEqual({
      result: "done",
      resultNote: "会議が短くなった",
    });
  });

  it("「まだ」は次の予定（今日の2週間後の12時）を入れ直し、次の予定をカレンダーに入れられる", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(
      <TrySection book={BOOK} tries={[item(1, { scheduledAt: "2026-12-01T03:00:00.000Z" })]} />,
    );
    const group = await screen.findByRole("group", { name: "結果を残す" });
    await user.click(within(group).getByRole("button", { name: "まだ" }));
    expect(screen.getByLabelText("予定の日（日本時間）")).toHaveValue("2026-12-20");
    await user.click(screen.getByRole("button", { name: "残す" }));
    expect(sent.find((request) => request.method === "PATCH")?.body).toEqual({
      result: "not_yet",
      resultNote: null,
      scheduledAt: "2026-12-20T12:00:00+09:00",
    });
    expect(await screen.findByText(/次の予定を入れました/)).toBeVisible();
    expect(screen.getByRole("link", { name: /次の予定を入れる/ })).toBeVisible();
  });

  it("結果を待つものが3つなら足せず、案内を出す。結果を残したものは閉じた欄に並ぶ", async () => {
    stub();
    renderWithRouter(
      <TrySection
        book={BOOK}
        tries={[
          item(1),
          item(2, { result: "not_yet" }),
          item(3),
          item(4, { result: "done", resultNote: "できた", resultAt: "2026-12-05T03:00:00.000Z" }),
        ]}
      />,
    );
    expect(await screen.findByText(/1冊に3つまでです/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "やってみることを足す" })).toBeNull();
    expect(screen.getByText("結果を残したもの（1）")).toBeVisible();
  });

  it("消す前に確かめる", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<TrySection book={BOOK} tries={[item(1)]} />);
    await user.click(await screen.findByRole("button", { name: "消す" }));
    const dialog = await screen.findByRole("alertdialog", { name: "やってみることを消しますか" });
    await user.click(within(dialog).getByRole("button", { name: "消す" }));
    expect(sent.find((request) => request.method === "DELETE")?.path).toBe(
      `/api/v1/reading/tries/${item(1).id}`,
    );
  });

  it("直すと、文と予定の日時を送る", async () => {
    const sent = stub();
    const user = userEvent.setup();
    renderWithRouter(<TrySection book={BOOK} tries={[item(1)]} />);
    await user.click(await screen.findByRole("button", { name: "直す" }));
    const text = screen.getByRole("textbox", { name: "やってみること" });
    await user.clear(text);
    await user.type(text, "直した文");
    await user.click(screen.getByRole("button", { name: "保存" }));
    expect(sent.find((request) => request.method === "PATCH")?.body).toEqual({
      text: "直した文",
      scheduledAt: "2026-12-20T12:00:00+09:00",
    });
  });
});
