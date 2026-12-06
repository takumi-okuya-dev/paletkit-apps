// 本の画面の上の説明の材料（specs/reading/004-explain-try の US2・US3・US5・PRD FR-R15・FR-R22〜FR-R25）。
// あれば見出しと要点の頭を出し、開くと全部（引用と位置・話すときの例・やってみることの候補）を出す。コピー・直す・作り直す・消す。
// 候補の「やってみることにする」で、その文のやってみること（予定は今日の2週間後の12時）を足す。なければ作る入口を出す。
// 引用が自分のマーカーにないときは印を出す（AI が本の文を作っていないかを見分けるため。research R5）。
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  defaultTryTime,
  explanationToText,
  isOpenTry,
  quoteInMarkers,
  READING_TRY_LIMITS,
} from "@workspace/contracts/reading";
import type { Book, Explanation } from "@workspace/contracts/reading";
import { Badge } from "@workspace/ui/components/badge";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { ButtonRow } from "@workspace/ui/components/button-row";
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog";
import { Disclosure } from "@workspace/ui/components/disclosure";
import { ResponseMessage } from "@workspace/ui/components/response-message";
import { useState } from "react";
import { errorMessage } from "../../lib/api.ts";
import { createTry, deleteExplanation } from "./api.ts";
import { copyText } from "./clipboard.ts";
import { READING_QUERY_KEYS } from "./queries.ts";

/** 要点の頭として出す字数。 */
const POINT_HEAD_CHARS = 40;

/** 自分のマーカーにない引用の印の言葉。 */
export const QUOTE_NOT_FOUND_LABEL = "自分のマーカーに見つからない引用";

/**
 * 文の頭（長ければ切って「…」）。
 * @param text 文
 * @returns 頭
 */
function headOf(text: string): string {
  const chars = [...text];
  return chars.length > POINT_HEAD_CHARS ? `${chars.slice(0, POINT_HEAD_CHARS).join("")}…` : text;
}

/**
 * 要点の一覧（引用と位置つき）。本の画面と、説明の材料の画面の確かめで使う。
 * @param props 要点（points）・マーカー（markers。引用の照らし合わせ）
 * @param props.points 要点
 * @param props.markers 消していないマーカー
 * @returns 要素
 */
export function PointList({
  points,
  markers,
}: {
  points: Explanation["points"];
  markers: Book["markers"];
}) {
  return (
    <ol className="flex list-decimal flex-col gap-xxs pl-m">
      {points.map((point, index) => (
        <li key={index} className="text-m break-words">
          {point.text}
          {point.quote ? (
            <blockquote className="mt-x3s rounded-sm bg-surface-sunken px-xs py-xxs text-s break-words">
              「{point.quote}」{point.location ? `（${point.location}）` : ""}
              {quoteInMarkers(point.quote, markers) ? null : (
                <Badge className="ml-x3s">{QUOTE_NOT_FOUND_LABEL}</Badge>
              )}
            </blockquote>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/**
 * 本の画面の上の説明の材料。
 * @param props 本（book）
 * @param props.book 本（材料・やってみること・マーカーつき）
 * @returns 要素
 */
export function ExplanationSummary({ book }: { book: Book }) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string }>();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const explanation = book.explanation;
  const openTries = book.tries.filter(isOpenTry).length;

  if (!explanation) {
    return (
      <section aria-labelledby="reading-explanation" className="flex max-w-form flex-col gap-xxs">
        <h2 id="reading-explanation" className="text-m font-bold">
          説明の材料
        </h2>
        <p className="text-m text-text-sub">
          人に話す前に、マーカーとメモから説明の材料を作れます。AI
          に頼む文をコピーして貼り戻すか、自分で書きます。
        </p>
        <div className="flex flex-wrap gap-xxs">
          <Link
            to="/reading/books/$bookId/explanation"
            params={{ bookId: book.id }}
            className={buttonVariants({ size: "small", variant: "primary" })}
          >
            説明の材料を作る
          </Link>
          <Link
            to="/reading/books/$bookId/explanation"
            params={{ bookId: book.id }}
            search={{ mode: "manual" }}
            className={buttonVariants({ size: "small" })}
          >
            自分で書く
          </Link>
        </div>
      </section>
    );
  }

  /** 材料をコピーする。 */
  const copy = async () => {
    const copied = await copyText(explanationToText(explanation, book));
    setNotice(
      copied
        ? { tone: "success", text: "説明の材料をコピーしました。" }
        : { tone: "danger", text: "コピーできませんでした。この画面ではコピーが使えません。" },
    );
  };

  /**
   * 候補を、やってみることにする（予定は今日の2週間後の12時）。
   * @param idea 候補の文
   */
  const addTry = async (idea: string) => {
    if (pending) return;
    setPending(true);
    setNotice(undefined);
    try {
      await createTry(book.id, {
        text: idea,
        scheduledAt: defaultTryTime(new Date()).toISOString(),
      });
      await queryClient.invalidateQueries({ queryKey: READING_QUERY_KEYS.book(book.id) });
      setNotice({
        tone: "success",
        text: "やってみることに足しました。下でカレンダーに入れられます。",
      });
    } catch (caught) {
      setNotice({ tone: "danger", text: `足せませんでした。${errorMessage(caught)}` });
    } finally {
      setPending(false);
    }
  };

  /** 材料を消す。 */
  const remove = async () => {
    if (pending) return;
    setPending(true);
    setDeleteError(undefined);
    try {
      await deleteExplanation(book.id);
      await queryClient.invalidateQueries({ queryKey: READING_QUERY_KEYS.book(book.id) });
      setConfirmDelete(false);
    } catch (caught) {
      setDeleteError(`消せませんでした。${errorMessage(caught)}`);
    } finally {
      setPending(false);
    }
  };

  return (
    <section aria-labelledby="reading-explanation" className="flex max-w-form flex-col gap-xxs">
      <h2 id="reading-explanation" className="text-m font-bold">
        説明の材料
      </h2>
      <p className="text-m font-bold break-words">{explanation.heading}</p>
      <ul className="flex list-disc flex-col gap-x3s pl-m text-m">
        {explanation.points.map((point, index) => (
          <li key={index} className="break-words">
            {headOf(point.text)}
          </li>
        ))}
      </ul>
      <Disclosure summary="全部を見る（引用・話すときの例・やってみることの候補）">
        <div className="flex flex-col gap-xs">
          <PointList points={explanation.points} markers={book.markers} />
          <div className="flex flex-col gap-x3s">
            <h3 className="text-s font-bold">話すときの例</h3>
            <p className="text-m break-words whitespace-pre-wrap">{explanation.example}</p>
          </div>
          <div className="flex flex-col gap-x3s">
            <h3 className="text-s font-bold">やってみることの候補</h3>
            <ul className="flex flex-col gap-xxs">
              {explanation.tryIdeas.map((idea) => (
                <li key={idea} className="flex flex-wrap items-center gap-xxs text-m">
                  <span className="break-words">{idea}</span>
                  <Button
                    size="small"
                    disabled={pending || openTries >= READING_TRY_LIMITS.openPerBook}
                    onClick={() => void addTry(idea)}
                  >
                    やってみることにする
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Disclosure>
      <div className="flex flex-wrap gap-xxs">
        <Button size="small" onClick={() => void copy()}>
          コピー
        </Button>
        <Link
          to="/reading/books/$bookId/explanation"
          params={{ bookId: book.id }}
          search={{ mode: "edit" }}
          className={buttonVariants({ size: "small" })}
        >
          直す
        </Link>
        <Link
          to="/reading/books/$bookId/explanation"
          params={{ bookId: book.id }}
          className={buttonVariants({ size: "small" })}
        >
          AI で作り直す
        </Link>
      </div>
      <ButtonRow>
        <Button size="small" variant="text" onClick={() => setConfirmDelete(true)}>
          説明の材料を消す
        </Button>
      </ButtonRow>
      {notice ? <ResponseMessage tone={notice.tone}>{notice.text}</ResponseMessage> : null}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="説明の材料を消しますか"
        confirmLabel="消す"
        pending={pending}
        error={deleteError}
        onConfirm={() => void remove()}
      >
        この本の説明の材料を消します。元に戻せません（やってみることは消えません）。
      </ConfirmDialog>
    </section>
  );
}
