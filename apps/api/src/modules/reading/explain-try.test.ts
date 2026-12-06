// 読書記録の説明の材料・やってみること・思い出すの窓口の結合のテスト（本物の PostgreSQL・specs/reading/004-explain-try/contracts/reading.md）：
// 貼り戻した答えの読み取り（残さない・422 AI_RESPONSE_INVALID）・材料を残す・置きかえる・消す・やってみることの上限と結果・
// 思い出すの選び方と見せた時刻・まとめるときの引き継ぎ・持ち主だけ。書名・マーカー・材料の文は、どれも架空のもの。
import "@hono/zod-openapi";
import type {
  Book,
  BookMergeResult,
  Explanation,
  ExplanationDraft,
  RememberResult,
  Try,
} from "@workspace/contracts/reading";
import { beforeEach, describe, expect, it } from "vitest";
import { loginAs } from "../../../test/helpers/account.ts";
import { buildApp, testConfig } from "../../../test/helpers/app.ts";
import type { TestApp } from "../../../test/helpers/app.ts";
import { truncateAllTables, useTestDatabase } from "../../../test/helpers/db.ts";
import { call } from "../../../test/helpers/event.ts";
import type { ErrorBody } from "../../../test/helpers/event.ts";
import {
  READING_API,
  READING_BOOKS,
  createBook,
  importMarkers,
  importResult,
  sampleMarker,
  showReadingApp,
} from "../../../test/helpers/reading.ts";

const database = useTestDatabase();

/** ログインした人（クッキーと account の ID）。 */
type Login = Awaited<ReturnType<typeof loginAs>>;

/** 決めた形の材料の中身。 */
const draft = {
  heading: "結論から話す",
  points: [
    { text: "要点1", quote: "見本のマーカーの文 1", location: "p.1" },
    { text: "要点2", quote: null, location: null },
    { text: "要点3", quote: null, location: null },
  ],
  example: "朝の会議で",
  tryIdeas: ["朝の会議で結論から話す"],
};

/** 予定の日時（日本時間 2026-12-20 12:00）。 */
const SCHEDULED = "2026-12-20T12:00:00+09:00";

describe("説明の材料・やってみること・思い出すの窓口", () => {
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
   * 本を読む。
   * @param bookId 本の ID
   * @returns 本
   */
  async function readBook(bookId: string): Promise<Book> {
    const response = await call(app, owner.cookie, `${READING_BOOKS}/${bookId}`);
    expect(response.status).toBe(200);
    return (await response.json()) as Book;
  }

  /**
   * 応答のエラーの本文。
   * @param response 応答
   * @returns エラーの本文
   */
  async function errorOf(response: Response): Promise<ErrorBody["error"]> {
    return ((await response.json()) as ErrorBody).error;
  }

  /**
   * やってみることを足す。
   * @param bookId 本の ID
   * @param text 文
   * @param cookie クッキー（なければ持ち主）
   * @returns 応答
   */
  async function addTry(bookId: string, text = "朝の会議で結論から話す", cookie = owner.cookie) {
    return call(app, cookie, `${READING_BOOKS}/${bookId}/tries`, "POST", {
      text,
      scheduledAt: SCHEDULED,
    });
  }

  describe("説明の材料", () => {
    it("貼り戻した答えを読み取り、下書きを返す（残さない）", async () => {
      const book = await createBook(app, owner.cookie);
      const response = await call(
        app,
        owner.cookie,
        `${READING_BOOKS}/${book.id}/explanation/parse`,
        "POST",
        { answer: `答えです。\n\`\`\`json\n${JSON.stringify(draft)}\n\`\`\`` },
      );
      expect(response.status).toBe(200);
      expect((await response.json()) as ExplanationDraft).toEqual(draft);
      expect((await readBook(book.id)).explanation).toBeNull();
    });

    it("形が違えば 422 AI_RESPONSE_INVALID で、どこが違うかを fields に返す", async () => {
      const book = await createBook(app, owner.cookie);
      const parse = (answer: string) =>
        call(app, owner.cookie, `${READING_BOOKS}/${book.id}/explanation/parse`, "POST", {
          answer,
        });
      const short = await parse(JSON.stringify({ ...draft, points: draft.points.slice(0, 2) }));
      expect(short.status).toBe(422);
      const error = await errorOf(short);
      expect(error.code).toBe("AI_RESPONSE_INVALID");
      expect(error.fields).toEqual([{ path: "points", message: "要点は3〜5個です。" }]);
      const none = await errorOf(await parse("作れませんでした。"));
      expect(none.fields?.[0]?.path).toBe("answer");
      expect((await parse("")).status).toBe(400);
      expect((await parse("a".repeat(30_001))).status).toBe(400);
    });

    it("残す・置きかえる・本の答えに出る・消す（ないときも 204）", async () => {
      const book = await createBook(app, owner.cookie);
      const url = `${READING_BOOKS}/${book.id}/explanation`;
      const saved = await call(app, owner.cookie, url, "PUT", { ...draft, origin: "ai" });
      expect(saved.status).toBe(200);
      const first = (await saved.json()) as Explanation;
      expect(first).toMatchObject({ ...draft, origin: "ai" });
      const replaced = await call(app, owner.cookie, url, "PUT", {
        ...draft,
        heading: "直した見出し",
        origin: "manual",
      });
      expect(((await replaced.json()) as Explanation).heading).toBe("直した見出し");
      expect((await readBook(book.id)).explanation).toMatchObject({
        heading: "直した見出し",
        origin: "manual",
      });
      expect((await call(app, owner.cookie, url, "DELETE")).status).toBe(204);
      expect((await readBook(book.id)).explanation).toBeNull();
      expect((await call(app, owner.cookie, url, "DELETE")).status).toBe(204);
    });

    it("入力の誤りは 400、ほかの人の本は 404", async () => {
      const book = await createBook(app, owner.cookie);
      const theirs = await createBook(app, other.cookie);
      const url = `${READING_BOOKS}/${book.id}/explanation`;
      expect((await call(app, owner.cookie, url, "PUT", draft)).status).toBe(400);
      expect(
        (await call(app, owner.cookie, url, "PUT", { ...draft, origin: "ai", tryIdeas: [] }))
          .status,
      ).toBe(400);
      const theirsUrl = `${READING_BOOKS}/${theirs.id}/explanation`;
      expect(
        (await call(app, owner.cookie, theirsUrl, "PUT", { ...draft, origin: "ai" })).status,
      ).toBe(404);
      expect(
        (
          await call(app, owner.cookie, `${theirsUrl}/parse`, "POST", {
            answer: JSON.stringify(draft),
          })
        ).status,
      ).toBe(404);
      expect((await call(app, owner.cookie, theirsUrl, "DELETE")).status).toBe(404);
    });
  });

  describe("やってみること", () => {
    it("足すと本の答えに予定の日時の順で出る", async () => {
      const book = await createBook(app, owner.cookie);
      const later = await call(app, owner.cookie, `${READING_BOOKS}/${book.id}/tries`, "POST", {
        text: "あとの予定",
        scheduledAt: "2026-12-30T12:00:00+09:00",
      });
      expect(later.status).toBe(201);
      const created = (await (await addTry(book.id, "先の予定")).json()) as Try;
      expect(created).toMatchObject({
        bookId: book.id,
        text: "先の予定",
        scheduledAt: "2026-12-20T03:00:00.000Z",
        result: null,
        resultNote: null,
        resultAt: null,
      });
      expect((await readBook(book.id)).tries.map((item) => item.text)).toEqual([
        "先の予定",
        "あとの予定",
      ]);
    });

    it("結果を待つものは3つまで（「まだ」は数え、「やった」「やめた」は数えない）", async () => {
      const book = await createBook(app, owner.cookie);
      const ids: string[] = [];
      for (const n of [1, 2, 3]) {
        ids.push(((await (await addTry(book.id, `やってみること${n}`)).json()) as Try).id);
      }
      const fourth = await addTry(book.id, "4つ目");
      expect(fourth.status).toBe(422);
      expect((await errorOf(fourth)).code).toBe("READING_TRY_LIMIT");
      await call(app, owner.cookie, `${READING_API}/tries/${ids[0]}`, "PATCH", {
        result: "not_yet",
      });
      expect((await addTry(book.id, "まだは数える")).status).toBe(422);
      await call(app, owner.cookie, `${READING_API}/tries/${ids[1]}`, "PATCH", { result: "done" });
      expect((await addTry(book.id, "やったは数えない")).status).toBe(201);
    });

    it("結果を入れると結果の時刻が入り、一言を残せる。結果のない一言・null の結果は 400", async () => {
      const book = await createBook(app, owner.cookie);
      const created = (await (await addTry(book.id)).json()) as Try;
      const url = `${READING_API}/tries/${created.id}`;
      const noResult = await call(app, owner.cookie, url, "PATCH", { resultNote: "一言" });
      expect(noResult.status).toBe(400);
      expect((await errorOf(noResult)).fields?.[0]?.path).toBe("resultNote");
      expect((await call(app, owner.cookie, url, "PATCH", { result: null })).status).toBe(400);
      expect((await call(app, owner.cookie, url, "PATCH", {})).status).toBe(400);
      const done = await call(app, owner.cookie, url, "PATCH", {
        result: "done",
        resultNote: "  会議が短くなった  ",
      });
      expect(done.status).toBe(200);
      const updated = (await done.json()) as Try;
      expect(updated).toMatchObject({ result: "done", resultNote: "会議が短くなった" });
      expect(updated.resultAt).not.toBeNull();
      const cleared = (await (
        await call(app, owner.cookie, url, "PATCH", { resultNote: "" })
      ).json()) as Try;
      expect(cleared).toMatchObject({ result: "done", resultNote: null });
    });

    it("「まだ」で予定の日時を入れ直せる。文を直せる。消せる", async () => {
      const book = await createBook(app, owner.cookie);
      const created = (await (await addTry(book.id)).json()) as Try;
      const url = `${READING_API}/tries/${created.id}`;
      const again = (await (
        await call(app, owner.cookie, url, "PATCH", {
          result: "not_yet",
          scheduledAt: "2027-01-03T12:00:00+09:00",
          text: "直した文",
        })
      ).json()) as Try;
      expect(again).toMatchObject({
        result: "not_yet",
        scheduledAt: "2027-01-03T03:00:00.000Z",
        text: "直した文",
      });
      expect((await call(app, owner.cookie, url, "DELETE")).status).toBe(204);
      expect((await readBook(book.id)).tries).toEqual([]);
      expect((await call(app, owner.cookie, url, "DELETE")).status).toBe(404);
    });

    it("ほかの人の本・やってみることは 404", async () => {
      const theirs = await createBook(app, other.cookie);
      expect((await addTry(theirs.id)).status).toBe(404);
      const theirTry = (await (await addTry(theirs.id, "ほかの人", other.cookie)).json()) as Try;
      const url = `${READING_API}/tries/${theirTry.id}`;
      expect((await call(app, owner.cookie, url, "PATCH", { result: "done" })).status).toBe(404);
      expect((await call(app, owner.cookie, url, "DELETE")).status).toBe(404);
    });
  });

  describe("思い出す", () => {
    /**
     * 思い出す画面の中身を読む。
     * @param bookId 本の ID
     * @returns 中身
     */
    async function remember(bookId: string): Promise<RememberResult> {
      const response = await call(app, owner.cookie, `${READING_BOOKS}/${bookId}/remember`, "POST");
      expect(response.status).toBe(200);
      return (await response.json()) as RememberResult;
    }

    it("コメントのあるもの → 見せていないもの → 本の中の順に5つ。消したものは出さない", async () => {
      const book = await createBook(app, owner.cookie, { want: "見本の分かりたいこと" });
      await importResult(
        await importMarkers(
          app,
          owner.cookie,
          book.id,
          Array.from({ length: 8 }, (_, index) =>
            sampleMarker(index + 1, index >= 6 ? { comment: `メモ${index + 1}` } : {}),
          ),
        ),
      );
      const first = await remember(book.id);
      expect(first.book).toMatchObject({
        id: book.id,
        title: "見本の本",
        want: "見本の分かりたいこと",
      });
      expect(first.totalMarkers).toBe(8);
      expect(first.markers.map((marker) => marker.page)).toEqual([7, 8, 1, 2, 3]);
      expect(first.markers.every((marker) => marker.remindedAt === null)).toBe(true);
      // 見せたものは後ろに回る（同じ日でも、見せた時刻があるので）
      const second = await remember(book.id);
      expect(second.markers.map((marker) => marker.page)).toEqual([7, 8, 4, 5, 6]);
      const deleted = (await readBook(book.id)).markers.find((marker) => marker.page === 4);
      await call(app, owner.cookie, `${READING_API}/markers/${deleted?.id}`, "DELETE");
      const third = await remember(book.id);
      expect(third.totalMarkers).toBe(7);
      expect(third.markers.map((marker) => marker.page)).not.toContain(4);
    });

    it("同じ日（日本時間）の開き直しでは見せた時刻を変えず、前の日に見せたものは今にする", async () => {
      const book = await createBook(app, owner.cookie);
      await importResult(
        await importMarkers(app, owner.cookie, book.id, [sampleMarker(1, { comment: "メモ" })]),
      );
      await remember(book.id);
      const shown = (await readBook(book.id)).markers[0]?.remindedAt;
      expect(shown).not.toBeNull();
      await remember(book.id);
      expect((await readBook(book.id)).markers[0]?.remindedAt).toBe(shown);
      await database.pool.query(
        "UPDATE reading_marker SET reminded_at = now() - interval '2 days' WHERE book_id = $1",
        [book.id],
      );
      const before = (await readBook(book.id)).markers[0]?.remindedAt;
      const again = await remember(book.id);
      expect(again.markers[0]?.remindedAt).toBe(before);
      expect((await readBook(book.id)).markers[0]?.remindedAt).not.toBe(before);
    });

    it("マーカーがなくても、やってみることを返す。ほかの人の本は 404", async () => {
      const book = await createBook(app, owner.cookie);
      await addTry(book.id);
      const result = await remember(book.id);
      expect(result).toMatchObject({ markers: [], totalMarkers: 0 });
      expect(result.tries).toHaveLength(1);
      const theirs = await createBook(app, other.cookie);
      expect(
        (await call(app, owner.cookie, `${READING_BOOKS}/${theirs.id}/remember`, "POST")).status,
      ).toBe(404);
    });
  });

  describe("本をまとめる", () => {
    /**
     * 本をまとめる。
     * @param fromId まとめる元
     * @param intoId まとめ先
     * @returns まとめた結果
     */
    async function merge(fromId: string, intoId: string): Promise<BookMergeResult> {
      const response = await call(app, owner.cookie, `${READING_BOOKS}/${fromId}/merge`, "POST", {
        intoBookId: intoId,
      });
      expect(response.status).toBe(200);
      return (await response.json()) as BookMergeResult;
    }

    it("まとめ先に材料がなければ元の材料が移り、やってみることは全部移る（3つをこえてもよい）", async () => {
      const into = await createBook(app, owner.cookie, { title: "まとめ先" });
      const from = await createBook(app, owner.cookie, { title: "元" });
      await call(app, owner.cookie, `${READING_BOOKS}/${from.id}/explanation`, "PUT", {
        ...draft,
        origin: "ai",
      });
      for (const n of [1, 2]) await addTry(into.id, `先${n}`);
      for (const n of [1, 2]) await addTry(from.id, `元${n}`);
      const merged = await merge(from.id, into.id);
      expect(merged.book.explanation?.heading).toBe("結論から話す");
      expect(merged.book.tries).toHaveLength(4);
    });

    it("まとめ先に材料があれば、まとめ先のまま", async () => {
      const into = await createBook(app, owner.cookie, { title: "まとめ先" });
      const from = await createBook(app, owner.cookie, { title: "元" });
      await call(app, owner.cookie, `${READING_BOOKS}/${into.id}/explanation`, "PUT", {
        ...draft,
        heading: "まとめ先の材料",
        origin: "manual",
      });
      await call(app, owner.cookie, `${READING_BOOKS}/${from.id}/explanation`, "PUT", {
        ...draft,
        origin: "ai",
      });
      const merged = await merge(from.id, into.id);
      expect(merged.book.explanation?.heading).toBe("まとめ先の材料");
      const left = await database.pool.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM reading_explanation",
      );
      expect(left.rows[0]?.n).toBe(1);
    });

    it("マーカーの見せた時刻は新しいほうを残す", async () => {
      const into = await createBook(app, owner.cookie, { title: "まとめ先" });
      const from = await createBook(app, owner.cookie, { title: "元" });
      await importResult(await importMarkers(app, owner.cookie, into.id, [sampleMarker(1)]));
      await importResult(await importMarkers(app, owner.cookie, from.id, [sampleMarker(1)]));
      await database.pool.query(
        "UPDATE reading_marker SET reminded_at = '2026-12-01T00:00:00Z' WHERE book_id = $1",
        [into.id],
      );
      await database.pool.query(
        "UPDATE reading_marker SET reminded_at = '2026-12-05T00:00:00Z' WHERE book_id = $1",
        [from.id],
      );
      const merged = await merge(from.id, into.id);
      expect(merged.book.markers[0]?.remindedAt).toBe("2026-12-05T00:00:00.000Z");
    });
  });
});
