// 本棚の「探す」の結果（specs/reading/002-kindle-search/contracts/reading.md・US2）。本ごとに、当たった所を前後の文つきで出す。
// マーカーに当たった所は、押すと本の画面のそのマーカーへ移る（道のハッシュ #marker-<id>。探す言葉は道に載せない）。
import { Link } from "@tanstack/react-router";
import type { ReadingSearchField, SearchHit, SearchResult } from "@workspace/contracts/reading";

/** 当たった欄の画面の言葉。 */
const FIELD_LABELS: Record<ReadingSearchField, string> = {
  text: "マーカー",
  comment: "コメント",
  learned: "分かったこと",
  title: "書名",
  want: "分かりたいこと",
};

/**
 * 当たった所の文（当たった言葉に印）。
 * @param props 当たった所（hit）
 * @param props.hit 当たった所
 * @returns 文の要素
 */
function HitText({ hit }: { hit: SearchHit }) {
  return (
    <>
      <span className="text-text-sub">{FIELD_LABELS[hit.field]}：</span>
      {hit.before}
      <mark className="rounded-sm bg-primary-subtle font-bold text-text">{hit.hit}</mark>
      {hit.after}
    </>
  );
}

/**
 * 探した結果。
 * @param props 結果（result）
 * @param props.result 結果
 * @returns 要素
 */
export function SearchResults({ result }: { result: SearchResult }) {
  const count = result.books.reduce((sum, entry) => sum + entry.hits.length, 0);
  return (
    <section aria-labelledby="reading-results" className="flex flex-col gap-xs">
      <h2 id="reading-results" className="text-l leading-tight font-bold">
        探した結果（{result.books.length}冊・{count}件）
      </h2>
      {result.truncated ? (
        <p className="text-m">
          1冊20件・全部で100件までを出しています。言葉を足して絞ってください。
        </p>
      ) : null}
      {result.books.length === 0 ? (
        <p className="text-m text-text-sub">見つかりませんでした。別の言葉で探してください。</p>
      ) : (
        <ul className="flex flex-col gap-xs">
          {result.books.map(({ book, hits }) => {
            const titleId = `reading-result-${book.id}`;
            return (
              <li
                key={book.id}
                aria-labelledby={titleId}
                className="flex flex-col gap-x3s rounded-md border border-border bg-surface p-xs"
              >
                <Link
                  id={titleId}
                  to="/reading/books/$bookId"
                  params={{ bookId: book.id }}
                  className="text-m font-bold break-words text-text-link underline"
                >
                  {book.title}
                </Link>
                <ul className="flex flex-col gap-x3s">
                  {hits.map((hit, index) => (
                    <li
                      key={`${hit.markerId ?? hit.field}-${index}`}
                      className="text-s break-words"
                    >
                      {hit.markerId ? (
                        <Link
                          to="/reading/books/$bookId"
                          params={{ bookId: book.id }}
                          hash={`marker-${hit.markerId}`}
                          className="text-text underline"
                        >
                          <HitText hit={hit} />
                        </Link>
                      ) : (
                        <HitText hit={hit} />
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
