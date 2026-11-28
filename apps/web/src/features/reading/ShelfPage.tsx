// 本棚の画面（/reading。US1・US6・FR-007。見本の1）。読んでいる本を上に、最後に取りこんだ順。読んだ本・やめた本は閉じておく。
// 主の操作は「取りこむ」（まとまりの終わりの ButtonRow。DESIGN.md のボタンの並べ方）。
// 上に探す欄（reading-002 の US2）。探す言葉は画面の状態だけに持つ（道・search params・sessionStorage に入れない。PRD 5章）。
import {
  READING_SEARCH_LIMITS,
  READING_SOURCE_LABELS,
  countChars,
} from "@workspace/contracts/reading";
import type { BookSummary, SearchResult } from "@workspace/contracts/reading";
import { Link } from "@tanstack/react-router";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { ButtonRow } from "@workspace/ui/components/button-row";
import { Disclosure } from "@workspace/ui/components/disclosure";
import { Field } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { useRef, useState } from "react";
import type * as React from "react";
import { errorMessage } from "../../lib/api.ts";
import { Page } from "../../lib/page.tsx";
import { SessionGate } from "../account/index.ts";
import { Cover } from "./Cover.tsx";
import { searchReading } from "./api.ts";
import { SearchResults } from "./SearchResults.tsx";
import { useBooks } from "./queries.ts";
import { LoadError, Loading } from "./states.tsx";

/**
 * 本棚の1冊の1行。
 * @param props 本（book）
 * @param props.book 本
 * @returns 行の要素
 */
function BookRow({ book }: { book: BookSummary }) {
  const titleId = `reading-book-${book.id}`;
  const sources = book.sources.map((source) => READING_SOURCE_LABELS[source]).join("・");
  return (
    <li
      aria-labelledby={titleId}
      className="flex items-center gap-xs border-t border-border p-xs first:border-t-0"
    >
      <Cover title={book.title} coverUrl={book.coverUrl} />
      <div className="flex min-w-0 flex-col gap-x3s">
        <Link
          id={titleId}
          to="/reading/books/$bookId"
          params={{ bookId: book.id }}
          className="text-m font-bold break-words text-text-link underline"
        >
          {book.title}
        </Link>
        <span className="text-s text-text-sub">
          {sources ? `${sources}・` : ""}マーカー {book.markerCount}
        </span>
      </div>
    </li>
  );
}

/**
 * 本の一覧（白い面のまとまり）。
 * @param props 本の並び（books）
 * @param props.books 本の並び
 * @returns 一覧の要素
 */
function BookItems({ books }: { books: readonly BookSummary[] }) {
  return (
    <ul className="flex flex-col rounded-md border border-border bg-surface">
      {books.map((book) => (
        <BookRow key={book.id} book={book} />
      ))}
    </ul>
  );
}

/**
 * 探す欄と結果（結果があるあいだは、本棚の代わりに結果を出す）。
 * @param props 結果が変わったとき（onResult）
 * @param props.onResult 結果が変わったとき（やめたら undefined）
 * @returns 要素
 */
function SearchForm({ onResult }: { onResult: (result: SearchResult | undefined) => void }) {
  const [words, setWords] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string>();
  // いちばん新しい検索の番号（遅れて届いた前の答えで、新しい答えを上書きしない）
  const latest = useRef(0);

  /**
   * 探す。
   * @param event 送る出来事
   */
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (searching) return;
    const trimmed = words.trim();
    latest.current += 1;
    const ticket = latest.current;
    setError(undefined);
    if (trimmed === "") {
      onResult(undefined);
      return;
    }
    if (countChars(trimmed) > READING_SEARCH_LIMITS.query) {
      setError(`探す言葉は${READING_SEARCH_LIMITS.query}字までにしてください。`);
      return;
    }
    setSearching(true);
    try {
      const found = await searchReading(trimmed);
      if (ticket === latest.current) onResult(found);
    } catch (caught) {
      if (ticket === latest.current) setError(`探せませんでした。${errorMessage(caught)}`);
    } finally {
      if (ticket === latest.current) setSearching(false);
    }
  };

  /** やめて本棚に戻る（探している途中の答えも出さない）。 */
  const cancel = () => {
    latest.current += 1;
    setWords("");
    setSearching(false);
    setError(undefined);
    onResult(undefined);
  };

  return (
    <form
      role="search"
      aria-label="マーカーとコメントを探す"
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex max-w-form flex-col gap-xs"
    >
      <Field
        label="探す言葉"
        description="すべての本のマーカー・コメント・分かったこと・書名から探します。"
        error={error}
      >
        <Input
          type="search"
          autoComplete="off"
          value={words}
          onChange={(event) => setWords(event.target.value)}
        />
      </Field>
      <ButtonRow>
        {words !== "" || searching ? <Button onClick={cancel}>やめる</Button> : null}
        <Button type="submit" variant="primary" aria-disabled={searching || undefined}>
          {searching ? "探しています…" : "探す"}
        </Button>
      </ButtonRow>
    </form>
  );
}

/**
 * 本棚の中身（ログインしているとき）。
 * @returns 画面の要素
 */
function Shelf() {
  const query = useBooks();
  const [result, setResult] = useState<SearchResult>();
  const books = query.data?.items ?? [];
  // 「これから読む」「気になる」（reading-003 の DB の変更で足した状態）は、絞りこみができるまで読んでいる本と一緒に出す
  const reading = books.filter((book) => book.status !== "finished" && book.status !== "dropped");
  const finished = books.filter((book) => book.status === "finished");
  const dropped = books.filter((book) => book.status === "dropped");
  return (
    <Page title="本棚">
      {books.length > 0 ? <SearchForm onResult={setResult} /> : null}
      {result ? <SearchResults result={result} /> : null}
      {query.isPending ? <Loading /> : null}
      {query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess && !result ? (
        <section aria-labelledby="reading-now" className="flex flex-col gap-xxs">
          <h2 id="reading-now" className="text-m font-bold">
            読んでいる本（{reading.length}冊）
          </h2>
          {reading.length === 0 ? (
            <p className="text-m text-text-sub">
              {books.length === 0
                ? "まだ本がありません。GoodNotes で書き出した PDF を取りこむか、本を足してください。"
                : "読んでいる本はありません。"}
            </p>
          ) : (
            <BookItems books={reading} />
          )}
          {finished.length > 0 ? (
            <Disclosure summary={`読んだ本（${finished.length}冊）`}>
              <BookItems books={finished} />
            </Disclosure>
          ) : null}
          {dropped.length > 0 ? (
            <Disclosure summary={`やめた本（${dropped.length}冊）`}>
              <BookItems books={dropped} />
            </Disclosure>
          ) : null}
        </section>
      ) : null}
      <ButtonRow>
        <Link to="/reading/books/new" className={buttonVariants({ variant: "secondary" })}>
          本を足す
        </Link>
        <Link to="/reading/import" className={buttonVariants({ variant: "primary" })}>
          取りこむ
        </Link>
      </ButtonRow>
    </Page>
  );
}

/**
 * 本棚の画面。
 * @returns 画面の要素
 */
export function ShelfPage() {
  return (
    <SessionGate>
      <Shelf />
    </SessionGate>
  );
}
