// 読書記録の「探す」と「あとで調べる」の窓口の結合のテスト（本物の PostgreSQL・specs/reading/002-kindle-search/contracts/reading.md）：
// 探す（かな・全角・大文字・本ごと・本の中の順・1冊20件と全体100件・ほかの人の記録に当たらない・消したマーカーに当たらない・空は 400）・
// あとで調べる（並び・分かったことを入れると調べた時刻・空で両方消える・取りこみ直しで消えない・まとめると空なら元の値・ほかの人は 404）。
// 書名とマーカーの文は、どれも架空のもの。
import "@hono/zod-openapi";
import type { Marker, QuestionList, SearchResult } from "@workspace/contracts/reading";
import { beforeEach, describe, expect, it } from "vitest";
import { loginAs } from "../../../test/helpers/account.ts";
import { buildApp, testConfig } from "../../../test/helpers/app.ts";
import type { TestApp } from "../../../test/helpers/app.ts";
import { truncateAllTables, useTestDatabase } from "../../../test/helpers/db.ts";
import { call } from "../../../test/helpers/event.ts";
import {
  READING_API,
  READING_BOOKS,
  createBook,
  importMarkers,
  importResult,
  sampleMarker,
  showReadingApp,
} from "../../../test/helpers/reading.ts";
import { SEARCH_LIMITS } from "./search.ts";

const database = useTestDatabase();

/** ログインした人（クッキーと account の ID）。 */
type Login = Awaited<ReturnType<typeof loginAs>>;

describe("読書記録の探す・あとで調べる", () => {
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
   * 探す。
   * @param query 探す言葉
   * @param cookie クッキー（なければ持ち主）
   * @returns 結果
   */
  async function search(query: string, cookie = owner.cookie): Promise<SearchResult> {
    const response = await call(app, cookie, `${READING_API}/search`, "POST", { query });
    expect(response.status).toBe(200);
    return (await response.json()) as SearchResult;
  }

  /**
   * あとで調べるの一覧を読む。
   * @param cookie クッキー（なければ持ち主）
   * @returns 一覧
   */
  async function questions(cookie = owner.cookie): Promise<QuestionList> {
    const response = await call(app, cookie, `${READING_API}/questions`);
    expect(response.status).toBe(200);
    return (await response.json()) as QuestionList;
  }

  /**
   * 本のマーカーを読む。
   * @param bookId 本
   * @returns マーカー
   */
  async function markersOf(bookId: string): Promise<Marker[]> {
    const response = await call(app, owner.cookie, `${READING_BOOKS}/${bookId}`);
    return ((await response.json()) as { markers: Marker[] }).markers;
  }

  /**
   * マーカーを直す。
   * @param markerId マーカー
   * @param input 直す欄
   * @param cookie クッキー（なければ持ち主）
   * @returns 応答
   */
  async function patchMarker(
    markerId: string,
    input: Record<string, unknown>,
    cookie = owner.cookie,
  ): Promise<Response> {
    return call(app, cookie, `${READING_API}/markers/${markerId}`, "PATCH", input);
  }

  describe("探す", () => {
    it("かな・全角・大文字の違いを見ずに当たり、当たった所はもとの文のまま前後つきで返す", async () => {
      const book = await createBook(app, owner.cookie, {
        title: "見本のネットワーク入門",
        want: "ＴＣＰの仕組みを知る",
      });
      await importResult(
        await importMarkers(app, owner.cookie, book.id, [
          sampleMarker(1, { text: "ネットワークの層は七つある" }),
          sampleMarker(2, { text: "見本の文", comment: "ＴＣＰ と UDP の違い" }),
          sampleMarker(3, { text: "関係のない文" }),
        ]),
      );
      const kana = await search("ねっとわーく");
      expect(kana.books).toHaveLength(1);
      expect(kana.books[0]?.hits.map((hit) => hit.field)).toEqual(["title", "text"]);
      expect(kana.books[0]?.hits[1]).toMatchObject({
        before: "",
        hit: "ネットワーク",
        after: "の層は七つある",
      });
      const width = await search("tcp");
      expect(width.books[0]?.hits.map((hit) => [hit.field, hit.hit])).toEqual([
        ["want", "ＴＣＰ"],
        ["comment", "ＴＣＰ"],
      ]);
      const markers = await markersOf(book.id);
      expect(width.books[0]?.hits[1]?.markerId).toBe(markers[1]?.id);
      expect((await search("見つからない言葉")).books).toEqual([]);
    });

    it("分かったことにも当たり、消したマーカーとほかの人の記録には当たらない", async () => {
      const book = await createBook(app, owner.cookie, { title: "見本の本" });
      await importResult(
        await importMarkers(app, owner.cookie, book.id, [
          sampleMarker(1, { text: "文1", comment: "? 調べる" }),
          sampleMarker(2, { text: "合言葉の入った文" }),
        ]),
      );
      const [first, second] = await markersOf(book.id);
      expect((await patchMarker(first?.id ?? "", { learned: "合言葉の意味" })).status).toBe(200);
      expect(
        (await call(app, owner.cookie, `${READING_API}/markers/${second?.id}`, "DELETE")).status,
      ).toBe(204);
      const othersBook = await createBook(app, other.cookie, { title: "合言葉の本" });
      await importResult(
        await importMarkers(app, other.cookie, othersBook.id, [
          sampleMarker(1, { text: "合言葉" }),
        ]),
      );
      const result = await search("合言葉");
      expect(result.books).toHaveLength(1);
      expect(result.books[0]?.hits).toEqual([
        { markerId: first?.id, field: "learned", before: "", hit: "合言葉", after: "の意味" },
      ]);
    });

    it("1冊20件・全体100件まで。こえたら truncated", async () => {
      const many = Array.from({ length: SEARCH_LIMITS.perBook + 1 }, (_, i) =>
        sampleMarker(i + 1, { text: `見本の共通の言葉 ${i + 1}` }),
      );
      const ids: string[] = [];
      for (let n = 0; n < 6; n += 1) {
        const book = await createBook(app, owner.cookie, { title: `本 ${n + 1}` });
        ids.push(book.id);
        await importResult(await importMarkers(app, owner.cookie, book.id, many));
      }
      const result = await search("共通の言葉");
      expect(result.truncated).toBe(true);
      expect(result.books.every((entry) => entry.hits.length <= SEARCH_LIMITS.perBook)).toBe(true);
      expect(result.books.reduce((sum, entry) => sum + entry.hits.length, 0)).toBe(
        SEARCH_LIMITS.total,
      );
      const one = await search("共通の言葉 21");
      expect(one.truncated).toBe(false);
      expect(one.books).toHaveLength(6);
    });

    it("空の言葉・101字は 400。ログインしていなければ 401", async () => {
      expect(
        (await call(app, owner.cookie, `${READING_API}/search`, "POST", { query: " " })).status,
      ).toBe(400);
      expect(
        (
          await call(app, owner.cookie, `${READING_API}/search`, "POST", {
            query: "あ".repeat(101),
          })
        ).status,
      ).toBe(400);
      expect((await call(app, "", `${READING_API}/search`, "POST", { query: "見本" })).status).toBe(
        401,
      );
    });
  });

  describe("あとで調べる", () => {
    it("? の印のマーカーを、調べていないものを先に、本の書名と分かりたいことつきで並べる", async () => {
      const book = await createBook(app, owner.cookie, {
        title: "見本の本",
        want: "見本の分かりたいこと",
      });
      await importResult(
        await importMarkers(app, owner.cookie, book.id, [
          sampleMarker(1, { comment: "? 1つめ", question: true }),
          sampleMarker(2, { comment: "? 2つめ", question: true }),
          sampleMarker(3, { comment: "ふつうのコメント" }),
        ]),
      );
      const [first, second] = await markersOf(book.id);
      const before = await questions();
      expect(before.items.map((item) => item.marker.id)).toEqual([first?.id, second?.id]);
      expect(before.items[0]?.book).toEqual({
        id: book.id,
        title: "見本の本",
        want: "見本の分かりたいこと",
      });
      await patchMarker(first?.id ?? "", { learned: "分かったこと" });
      const after = await questions();
      expect(after.items.map((item) => item.marker.id)).toEqual([second?.id, first?.id]);
      expect((await questions(other.cookie)).items).toEqual([]);
    });

    it("分かったことを入れると調べた時刻が入り、空にすると両方消える。ほかの人のマーカーは 404", async () => {
      const book = await createBook(app, owner.cookie);
      await importResult(
        await importMarkers(app, owner.cookie, book.id, [
          sampleMarker(1, { comment: "? 調べる", question: true }),
        ]),
      );
      const [marker] = await markersOf(book.id);
      const saved = (await (
        await patchMarker(marker?.id ?? "", { learned: "  分かった  " })
      ).json()) as Marker;
      expect(saved.learned).toBe("分かった");
      expect(saved.researchedAt).not.toBeNull();
      expect((await patchMarker(marker?.id ?? "", { learned: "分".repeat(2001) })).status).toBe(
        400,
      );
      expect(
        (await patchMarker(marker?.id ?? "", { learned: "のぞき見" }, other.cookie)).status,
      ).toBe(404);
      const cleared = (await (
        await patchMarker(marker?.id ?? "", { learned: "" })
      ).json()) as Marker;
      expect(cleared).toMatchObject({ learned: null, researchedAt: null });
    });

    it("取りこみ直しても分かったことは消えない。まとめると、まとめ先が空なら元の値を使う", async () => {
      const from = await createBook(app, owner.cookie, { title: "見本の本（1冊目）" });
      const into = await createBook(app, owner.cookie, { title: "見本の本（2冊目）" });
      const marker = sampleMarker(1, { comment: "? 調べる", question: true });
      await importResult(await importMarkers(app, owner.cookie, from.id, [marker]));
      await importResult(await importMarkers(app, owner.cookie, into.id, [marker]));
      const [fromMarker] = await markersOf(from.id);
      await patchMarker(fromMarker?.id ?? "", { learned: "元の本で分かったこと" });
      await importResult(await importMarkers(app, owner.cookie, from.id, [marker]));
      expect((await markersOf(from.id))[0]?.learned).toBe("元の本で分かったこと");
      const merged = await call(app, owner.cookie, `${READING_BOOKS}/${from.id}/merge`, "POST", {
        intoBookId: into.id,
      });
      expect(merged.status).toBe(200);
      const [kept] = await markersOf(into.id);
      expect(kept?.learned).toBe("元の本で分かったこと");
      expect(kept?.researchedAt).not.toBeNull();
    });
  });
});
