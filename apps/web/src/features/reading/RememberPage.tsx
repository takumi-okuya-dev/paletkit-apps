// 思い出す画面（/reading/books/$bookId/remember。specs/reading/004-explain-try の US4・research R9・PRD FR-R26〜FR-R28）。
// カレンダーの予定のリンクから開く。開いたときに1回だけ窓口を呼び、大事なマーカーとコメントを5つまで出す（呼ぶと「見せた」になるので、
// React の二重の呼び出しでは呼ばない）。やってみることは本の問い合わせから出し、その場で「やった・まだ・やめた」を残せる。
// 催促・連続の日数・ノルマ・開かなかった日を責める言葉は出さない。
import { Link, getRouteApi } from "@tanstack/react-router";
import type { RememberResult } from "@workspace/contracts/reading";
import { useEffect, useRef, useState } from "react";
import { Page } from "../../lib/page.tsx";
import { SessionGate } from "../account/index.ts";
import { rememberBook } from "./api.ts";
import { useBook } from "./queries.ts";
import { LoadError, Loading } from "./states.tsx";
import { TrySection } from "./TrySection.tsx";

/**
 * 思い出す画面の中身（ログインしているとき）。
 * @param props 本の ID（bookId）
 * @param props.bookId 本の ID
 * @returns 要素
 */
function Remember({ bookId }: { bookId: string }) {
  const [result, setResult] = useState<RememberResult>();
  const [error, setError] = useState<unknown>();
  const started = useRef(false);
  const book = useBook(bookId);

  /** 思い出す中身を読む（呼ぶと出したマーカーが「見せた」になる）。 */
  const load = () => {
    setError(undefined);
    rememberBook(bookId).then(setResult, setError);
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // 開いたときに1回だけ呼ぶ（呼ぶと「見せた」になるので、二重に呼ばない）
    load();
  }, []);

  if (error !== undefined) return <LoadError error={error} onRetry={load} />;
  if (!result || book.isPending) return <Loading />;
  if (book.isError) return <LoadError error={book.error} onRetry={() => void book.refetch()} />;

  return (
    <Page title={`思い出す：${result.book.title}`} lead={result.book.author ?? undefined}>
      {result.book.want ? (
        <p className="max-w-form text-m break-words">
          <span className="text-text-sub">分かりたいこと：</span>
          {result.book.want}
        </p>
      ) : null}
      <section
        aria-labelledby="reading-remember-markers"
        className="flex max-w-form flex-col gap-xxs"
      >
        <h2 id="reading-remember-markers" className="text-m font-bold">
          読み返すマーカー
        </h2>
        {result.markers.length === 0 ? (
          <p className="text-m text-text-sub">まだマーカーがありません。</p>
        ) : (
          <ul className="flex flex-col gap-xxs">
            {result.markers.map((marker) => (
              <li
                key={marker.id}
                className="flex flex-col gap-x3s rounded-md border border-border bg-surface p-xs"
              >
                {marker.chapter || marker.page !== null ? (
                  <p className="text-s text-text-sub">
                    {[marker.chapter, marker.page !== null ? `p.${marker.page}` : null]
                      .filter(Boolean)
                      .join(" ")}
                  </p>
                ) : null}
                {marker.text !== "" ? (
                  <blockquote className="rounded-sm bg-surface-sunken px-xs py-xxs text-s break-words">
                    {marker.text}
                  </blockquote>
                ) : null}
                {marker.comment ? <p className="text-m break-words">{marker.comment}</p> : null}
              </li>
            ))}
          </ul>
        )}
        {result.totalMarkers > result.markers.length ? (
          <p className="text-s text-text-sub">
            マーカー {result.totalMarkers}件のうち {result.markers.length}
            件を出しています。次に開くと、ほかのものが先に出ます。
          </p>
        ) : null}
      </section>
      <TrySection book={{ id: book.data.id, title: book.data.title }} tries={book.data.tries} />
      <Link
        to="/reading/books/$bookId"
        params={{ bookId }}
        className="text-m text-text-link underline"
      >
        本の画面を開く
      </Link>
    </Page>
  );
}

/**
 * 思い出す画面。
 * @param props 本の ID（bookId）
 * @param props.bookId 本の ID
 * @returns 画面の要素
 */
export function RememberPage({ bookId }: { bookId: string }) {
  return (
    <SessionGate>
      {/* 本が変わったら読み直す（同じ部品を使い回すと、前の本の中身が残る） */}
      <Remember key={bookId} bookId={bookId} />
    </SessionGate>
  );
}

const routeApi = getRouteApi("/reading/books/$bookId/remember");

/**
 * 思い出す画面の道の部品（道の bookId を渡す）。
 * @returns 画面の要素
 */
export function RememberRoute() {
  const { bookId } = routeApi.useParams();
  return <RememberPage bookId={bookId} />;
}
