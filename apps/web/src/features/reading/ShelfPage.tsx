// 本棚の画面（/reading。US1・US6・FR-007。見本の1）。並びは窓口のとおり（状態の並び〈読んでいる途中が上〉・最後に取りこんだ順）。
// 上に状態と買ったかの絞りこみ（reading-003 の US3・US4・research R5）。絞りこみは道の search params（shelf-filter.ts）に入れ、
// 本の画面から戻っても同じ絞りこみで出す。本は全部を受けとり、画面で絞る。
// 主の操作は「取りこむ」（まとまりの終わりの ButtonRow。DESIGN.md のボタンの並べ方）。
// 上に探す欄（reading-002 の US2）。探す言葉は画面の状態だけに持つ（道・search params・sessionStorage に入れない。PRD 5章）。
import {
  READING_BOOK_STATUSES,
  READING_BOOK_STATUS_LABELS,
  READING_PURCHASE_STATUS_LABELS,
  READING_SEARCH_LIMITS,
  READING_SOURCE_LABELS,
  countChars,
} from "@workspace/contracts/reading";
import type { BookSummary, SearchResult } from "@workspace/contracts/reading";
import { Link, getRouteApi, useNavigate } from "@tanstack/react-router";
import { Badge } from "@workspace/ui/components/badge";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { ButtonRow } from "@workspace/ui/components/button-row";
import { ChoiceChips } from "@workspace/ui/components/choice-chips";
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
import { READING_ROUTE_PATTERNS } from "./paths.ts";
import { useBooks } from "./queries.ts";
import { SHELF_PURCHASES } from "./shelf-filter.ts";
import type { ShelfFilter } from "./shelf-filter.ts";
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
  const detail = [
    READING_BOOK_STATUS_LABELS[book.status],
    sources === "" ? null : sources,
    `マーカー ${book.markerCount}`,
  ]
    .filter(Boolean)
    .join("・");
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
        <span className="flex flex-wrap items-center gap-x3s text-s text-text-sub">
          {detail}
          {book.purchaseStatus === "none" ? null : (
            <Badge>{READING_PURCHASE_STATUS_LABELS[book.purchaseStatus]}</Badge>
          )}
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

/** 「すべて」の選択肢の値（道には載せない）。 */
const ALL = "all";

/**
 * 絞りこみに合う本か。
 * @param book 本
 * @param filter 絞りこみ
 * @returns 合えば true
 */
function matches(book: BookSummary, filter: ShelfFilter): boolean {
  return (
    (filter.status === undefined || book.status === filter.status) &&
    (filter.purchase === undefined || book.purchaseStatus === filter.purchase)
  );
}

/** 本棚の中身が受け取るもの。 */
type ShelfProps = {
  /** 絞りこみ */
  filter: ShelfFilter;
  /** 絞りこみを変えたとき */
  onFilterChange: (filter: ShelfFilter) => void;
};

/**
 * 本棚の中身（ログインしているとき）。
 * @param props 絞りこみ（filter）・変えたとき（onFilterChange）
 * @returns 画面の要素
 */
function Shelf({ filter, onFilterChange }: ShelfProps) {
  const query = useBooks();
  const [result, setResult] = useState<SearchResult>();
  const books = query.data?.items ?? [];
  const shown = books.filter((book) => matches(book, filter));
  // 冊数は、もう一方の絞りこみの中で数える
  const statusCount = (status: ShelfFilter["status"]) =>
    books.filter((book) => matches(book, { ...filter, status })).length;
  const purchaseCount = (purchase: ShelfFilter["purchase"]) =>
    books.filter((book) => matches(book, { ...filter, purchase })).length;
  const filtered = filter.status !== undefined || filter.purchase !== undefined;
  const heading = [
    filter.status ? READING_BOOK_STATUS_LABELS[filter.status] : null,
    filter.purchase ? READING_PURCHASE_STATUS_LABELS[filter.purchase] : null,
  ]
    .filter(Boolean)
    .join("・");
  return (
    <Page title="本棚">
      {books.length > 0 ? <SearchForm onResult={setResult} /> : null}
      {result ? <SearchResults result={result} /> : null}
      {query.isPending ? <Loading /> : null}
      {query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess && !result && books.length > 0 ? (
        <div className="flex flex-col gap-xs">
          <ChoiceChips
            label="状態で絞る"
            options={[
              { value: ALL, label: `すべて（${statusCount(undefined)}）` },
              ...READING_BOOK_STATUSES.map((status) => ({
                value: status,
                label: `${READING_BOOK_STATUS_LABELS[status]}（${statusCount(status)}）`,
              })),
            ]}
            value={filter.status ?? ALL}
            onValueChange={(value) => {
              const { status: _status, ...rest } = filter;
              onFilterChange(value === ALL ? rest : { ...rest, status: value });
            }}
          />
          <ChoiceChips
            label="買ったかで絞る"
            options={[
              { value: ALL, label: `すべて（${purchaseCount(undefined)}）` },
              ...SHELF_PURCHASES.map((purchase) => ({
                value: purchase,
                label: `${READING_PURCHASE_STATUS_LABELS[purchase]}（${purchaseCount(purchase)}）`,
              })),
            ]}
            value={filter.purchase ?? ALL}
            onValueChange={(value) => {
              const { purchase: _purchase, ...rest } = filter;
              onFilterChange(value === ALL ? rest : { ...rest, purchase: value });
            }}
          />
        </div>
      ) : null}
      {query.isSuccess && !result ? (
        <section aria-labelledby="reading-books" className="flex flex-col gap-xxs">
          <h2 id="reading-books" className="text-m font-bold">
            {heading === "" ? "すべての本" : `${heading}の本`}（{shown.length}冊）
          </h2>
          {books.length === 0 ? (
            <p className="text-m text-text-sub">
              まだ本がありません。GoodNotes や Kindle
              で書き出したファイルを取りこむか、本を足してください。
            </p>
          ) : shown.length === 0 ? (
            <div className="flex flex-wrap items-baseline gap-xxs">
              <p className="text-m text-text-sub">この絞りこみの本はありません。</p>
              {filtered ? (
                <Button size="small" variant="text" onClick={() => onFilterChange({})}>
                  すべての本を見る
                </Button>
              ) : null}
            </div>
          ) : (
            <BookItems books={shown} />
          )}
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
 * @param props 絞りこみ（filter）・変えたとき（onFilterChange）
 * @returns 画面の要素
 */
export function ShelfPage(props: ShelfProps) {
  return (
    <SessionGate>
      <Shelf {...props} />
    </SessionGate>
  );
}

const shelfRouteApi = getRouteApi(READING_ROUTE_PATTERNS.shelf);

/**
 * 本棚の道の部品（道の search params の絞りこみを渡す。変えたら道を置きかえる＝戻るで絞りこみを1つずつたどらない）。
 * @returns 画面の要素
 */
export function ShelfRoute() {
  const filter = shelfRouteApi.useSearch();
  const navigate = useNavigate();
  return (
    <ShelfPage
      filter={filter}
      onFilterChange={(next) =>
        void navigate({ to: READING_ROUTE_PATTERNS.shelf, search: next, replace: true })
      }
    />
  );
}
