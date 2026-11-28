// 読書記録の本の状態と買う所の窓口の結合のテスト（本物の PostgreSQL・specs/reading/003-shelf-purchase/contracts/reading.md）：
// 状態を選んで足す・5つのどれにも直せる・本棚の並び（状態の並び → 最後に取りこんだ順 → 足した順）・
// これから読む・気になるの本に取りこむと読んでいる途中になる・買ったかどうかとリンクを別々に直す・まとめるときの引き継ぎ・ほかの人は 404。
// 書名とリンクは、どれも架空のもの。
import "@hono/zod-openapi";
import type { Book, BookList } from "@workspace/contracts/reading";
import { beforeEach, describe, expect, it } from "vitest";
import { loginAs } from "../../../test/helpers/account.ts";
import { buildApp, testConfig } from "../../../test/helpers/app.ts";
import type { TestApp } from "../../../test/helpers/app.ts";
import { truncateAllTables, useTestDatabase } from "../../../test/helpers/db.ts";
import { call } from "../../../test/helpers/event.ts";
import {
  READING_BOOKS,
  createBook,
  importMarkers,
  importResult,
  sampleMarker,
  showReadingApp,
} from "../../../test/helpers/reading.ts";

const database = useTestDatabase();

/** 架空の買う所のリンク。 */
const SHOP_URL = "https://shop.example.com/books/0000000000?ref=someone";

/** ログインした人（クッキーと account の ID）。 */
type Login = Awaited<ReturnType<typeof loginAs>>;

describe("読書記録の本の状態と買う所", () => {
  let app: TestApp;
  let owner: Login;
  let other: Login;

  beforeEach(async () => {
    await truncateAllTables(database);
    await showReadingApp(database);
    app = buildApp(database, testConfig());
    owner = await loginAs(app, { displayName: "使う人" });
    other = await loginAs(app, { displayName: "ほかの使う人" });
  });

  /**
   * 本を直す。
   * @param bookId 本
   * @param input 直す欄
   * @param cookie クッキー（なければ持ち主）
   * @returns 応答
   */
  async function patchBook(
    bookId: string,
    input: Record<string, unknown>,
    cookie = owner.cookie,
  ): Promise<Response> {
    return call(app, cookie, `${READING_BOOKS}/${bookId}`, "PATCH", input);
  }

  /**
   * 本を読む。
   * @param bookId 本
   * @returns 本
   */
  async function readBook(bookId: string): Promise<Book> {
    const response = await call(app, owner.cookie, `${READING_BOOKS}/${bookId}`);
    expect(response.status).toBe(200);
    return (await response.json()) as Book;
  }

  /**
   * 本棚を読む。
   * @returns 本棚の本
   */
  async function shelf(): Promise<BookList["items"]> {
    const response = await call(app, owner.cookie, READING_BOOKS);
    return ((await response.json()) as BookList).items;
  }

  describe("状態", () => {
    it("状態を選んで足せる（選ばなければ読んでいる途中）。マーカーがなくてよい。買ったかどうかは「なし」", async () => {
      const interested = await createBook(app, owner.cookie, {
        title: "気になる見本の本",
        status: "interested",
      });
      expect(interested).toMatchObject({
        status: "interested",
        markerCount: 0,
        purchaseStatus: "none",
        purchaseUrl: null,
      });
      expect((await createBook(app, owner.cookie)).status).toBe("reading");
      const bad = await call(app, owner.cookie, READING_BOOKS, "POST", {
        title: "見本の本",
        catalogSource: "manual",
        status: "unread",
      });
      expect(bad.status).toBe(400);
    });

    it("5つのどれにも直せる。知らない状態は 400。ほかの人の本は 404", async () => {
      const book = await createBook(app, owner.cookie);
      for (const status of ["to_read", "interested", "finished", "dropped", "reading"]) {
        expect((await patchBook(book.id, { status })).status).toBe(200);
        expect((await readBook(book.id)).status).toBe(status);
      }
      expect((await patchBook(book.id, { status: "unread" })).status).toBe(400);
      expect((await patchBook(book.id, { status: "finished" }, other.cookie)).status).toBe(404);
    });

    it("本棚は、状態の並び（読んでいる途中が上）、同じ状態の中は最後に取りこんだ順、そのあと足した順", async () => {
      const dropped = await createBook(app, owner.cookie, { title: "やめた", status: "dropped" });
      const finished = await createBook(app, owner.cookie, { title: "読んだ", status: "finished" });
      const interested = await createBook(app, owner.cookie, {
        title: "気になる",
        status: "interested",
      });
      const toRead = await createBook(app, owner.cookie, { title: "これから", status: "to_read" });
      const readingOld = await createBook(app, owner.cookie, { title: "途中・取りこみあり" });
      const readingNew = await createBook(app, owner.cookie, { title: "途中・取りこみなし" });
      await importResult(await importMarkers(app, owner.cookie, readingOld.id, [sampleMarker(1)]));
      expect((await shelf()).map((book) => book.id)).toEqual([
        readingOld.id,
        readingNew.id,
        toRead.id,
        interested.id,
        finished.id,
        dropped.id,
      ]);
    });

    it("これから読む・気になるの本に取りこむと、読んでいる途中になる（最初の束だけ startedReading）。読んだ本は変わらない", async () => {
      const toRead = await createBook(app, owner.cookie, { status: "to_read" });
      const first = await importResult(
        await importMarkers(app, owner.cookie, toRead.id, [sampleMarker(1)]),
      );
      expect(first.startedReading).toBe(true);
      expect((await readBook(toRead.id)).status).toBe("reading");
      const second = await importResult(
        await importMarkers(app, owner.cookie, toRead.id, [sampleMarker(2)]),
      );
      expect(second.startedReading).toBe(false);

      const interested = await createBook(app, owner.cookie, { status: "interested" });
      expect(
        (
          await importResult(
            await importMarkers(app, owner.cookie, interested.id, [sampleMarker(1)]),
          )
        ).startedReading,
      ).toBe(true);

      const finished = await createBook(app, owner.cookie, { status: "finished" });
      expect(
        (await importResult(await importMarkers(app, owner.cookie, finished.id, [sampleMarker(1)])))
          .startedReading,
      ).toBe(false);
      expect((await readBook(finished.id)).status).toBe("finished");
    });
  });

  describe("買ったかどうかと買う所のリンク", () => {
    it("買ったかどうかとリンクを別々に直せる。リンクは貼ったとおりに返す。空と null で消える（買ったかはそのまま）", async () => {
      const book = await createBook(app, owner.cookie);
      expect((await patchBook(book.id, { purchaseStatus: "planned" })).status).toBe(200);
      expect((await patchBook(book.id, { purchaseUrl: `  ${SHOP_URL}  ` })).status).toBe(200);
      expect(await readBook(book.id)).toMatchObject({
        purchaseStatus: "planned",
        purchaseUrl: SHOP_URL,
      });
      expect((await shelf())[0]?.purchaseStatus).toBe("planned");
      await patchBook(book.id, { purchaseStatus: "bought" });
      expect(await readBook(book.id)).toMatchObject({
        purchaseStatus: "bought",
        purchaseUrl: SHOP_URL,
      });
      await patchBook(book.id, { purchaseUrl: "" });
      expect(await readBook(book.id)).toMatchObject({
        purchaseStatus: "bought",
        purchaseUrl: null,
      });
      await patchBook(book.id, { purchaseUrl: SHOP_URL });
      await patchBook(book.id, { purchaseUrl: null });
      expect((await readBook(book.id)).purchaseUrl).toBeNull();
    });

    it("https:// でないリンク・知らない買ったかどうかは 400。ほかの人の本は 404", async () => {
      const book = await createBook(app, owner.cookie);
      for (const purchaseUrl of ["http://shop.example.com/", "javascript:alert(1)"]) {
        expect((await patchBook(book.id, { purchaseUrl })).status).toBe(400);
      }
      expect((await patchBook(book.id, { purchaseStatus: "ordered" })).status).toBe(400);
      expect((await patchBook(book.id, { purchaseUrl: SHOP_URL }, other.cookie)).status).toBe(404);
      expect((await readBook(book.id)).purchaseUrl).toBeNull();
    });

    it("まとめると、まとめ先の状態はそのまま。まとめ先が「なし」でリンクもなければ元の本の2つを使い、あればまとめ先のまま", async () => {
      const from = await createBook(app, owner.cookie, { title: "見本の本（1冊目）" });
      await patchBook(from.id, { purchaseStatus: "bought", purchaseUrl: SHOP_URL });
      const empty = await createBook(app, owner.cookie, {
        title: "見本の本（2冊目）",
        status: "to_read",
      });
      const merged = await call(app, owner.cookie, `${READING_BOOKS}/${from.id}/merge`, "POST", {
        intoBookId: empty.id,
      });
      expect(merged.status).toBe(200);
      expect(await readBook(empty.id)).toMatchObject({
        status: "to_read",
        purchaseStatus: "bought",
        purchaseUrl: SHOP_URL,
      });

      const from2 = await createBook(app, owner.cookie, { title: "見本の本（3冊目）" });
      await patchBook(from2.id, { purchaseStatus: "bought", purchaseUrl: SHOP_URL });
      const planned = await createBook(app, owner.cookie, { title: "見本の本（4冊目）" });
      await patchBook(planned.id, { purchaseStatus: "planned" });
      await call(app, owner.cookie, `${READING_BOOKS}/${from2.id}/merge`, "POST", {
        intoBookId: planned.id,
      });
      expect(await readBook(planned.id)).toMatchObject({
        purchaseStatus: "planned",
        purchaseUrl: null,
      });
    });
  });
});
