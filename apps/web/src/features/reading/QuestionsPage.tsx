// あとで調べるの画面（/reading/questions。specs/reading/002-kindle-search の US3・research R6・見本の5）。
// ? の印のマーカーを、調べていないものを先に並べる。「調べる」は、選んだ先（ChatGPT・Claude・Google）を、調べる文の入った状態で新しいタブで開く。
// PaletKit から外の AI へは何も送らない（利用者のブラウザが開く URL に入るだけ。AD-20）。URL が長すぎるときは、開かずにコピーに切りかえる。
// 調べる先の選び方は、この端末の localStorage に覚える（使えなければ ChatGPT）。分かったことを書くと「調べ終えたもの」に移る。
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  READING_MARKER_LIMITS,
  RESEARCH_TARGETS,
  RESEARCH_TARGET_KEYS,
  buildResearchPrompt,
  countChars,
  researchUrl,
} from "@workspace/contracts/reading";
import type { QuestionItem, ResearchTarget } from "@workspace/contracts/reading";
import { Badge } from "@workspace/ui/components/badge";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { ButtonRow } from "@workspace/ui/components/button-row";
import { ChoiceChips } from "@workspace/ui/components/choice-chips";
import { Disclosure } from "@workspace/ui/components/disclosure";
import { Field } from "@workspace/ui/components/field";
import { ResponseMessage } from "@workspace/ui/components/response-message";
import { Textarea } from "@workspace/ui/components/textarea";
import { useState } from "react";
import type * as React from "react";
import { errorMessage } from "../../lib/api.ts";
import { Page } from "../../lib/page.tsx";
import { SessionGate } from "../account/index.ts";
import { updateMarker } from "./api.ts";
import { READING_QUERY_KEYS, useQuestions } from "./queries.ts";
import { LoadError, Loading } from "./states.tsx";

/** 調べる先を覚える localStorage の鍵。 */
export const RESEARCH_TARGET_STORAGE_KEY = "kanaeru.reading.research-target";

/**
 * 覚えた調べる先を読む（読めない・知らない値なら ChatGPT）。
 * @returns 調べる先
 */
export function readResearchTarget(): ResearchTarget {
  try {
    const value = window.localStorage.getItem(RESEARCH_TARGET_STORAGE_KEY);
    return RESEARCH_TARGET_KEYS.find((key) => key === value) ?? "chatgpt";
  } catch {
    return "chatgpt";
  }
}

/**
 * 調べる先を覚える（書けなければ覚えない）。
 * @param target 調べる先
 */
function writeResearchTarget(target: ResearchTarget): void {
  try {
    window.localStorage.setItem(RESEARCH_TARGET_STORAGE_KEY, target);
  } catch {
    // localStorage が使えない（プライベートの画面など）なら、覚えない
  }
}

/** 調べる先の選択肢。 */
const TARGET_OPTIONS = RESEARCH_TARGET_KEYS.map((key) => ({
  value: key,
  label: RESEARCH_TARGETS[key].label,
}));

/**
 * 1件の調べる文。
 * @param item あとで調べるの1件
 * @returns 調べる文
 */
function promptOf(item: QuestionItem): string {
  return buildResearchPrompt({
    title: item.book.title,
    chapter: item.marker.chapter,
    text: item.marker.text,
    comment: item.marker.comment,
    want: item.book.want,
  });
}

/** 1件が受け取るもの。 */
type QuestionCardProps = {
  /** あとで調べるの1件 */
  item: QuestionItem;
  /** 調べる先 */
  target: ResearchTarget;
};

/**
 * あとで調べるの1件（本・章・コメント・調べる・分かったことを書く）。
 * @param props 1件（item）・調べる先（target）
 * @returns 要素
 */
function QuestionCard({ item, target }: QuestionCardProps) {
  const queryClient = useQueryClient();
  const { marker, book } = item;
  const [writing, setWriting] = useState(false);
  const [learned, setLearned] = useState(marker.learned ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string }>();
  const prompt = promptOf(item);
  const url = researchUrl(target, prompt);
  const label = RESEARCH_TARGETS[target].label;

  /** 調べる文をコピーする（URL が長すぎるとき）。 */
  const copy = async () => {
    try {
      // クリップボードが使えない画面（http・アプリの中の画面など）では navigator.clipboard がない
      if (!("clipboard" in navigator)) throw new Error("クリップボードが使えません。");
      await navigator.clipboard.writeText(prompt);
      setNotice({ tone: "success", text: `コピーしました。${label} を開いて貼ってください。` });
    } catch {
      setNotice({
        tone: "danger",
        text: "コピーできませんでした。この画面ではコピーが使えません。",
      });
    }
  };

  /**
   * 分かったことを保存する（空なら消して、調べていないものに戻す）。
   * @param event 送る出来事
   */
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const trimmed = learned.trim();
    if (countChars(trimmed) > READING_MARKER_LIMITS.learned) {
      setError(`分かったことは${READING_MARKER_LIMITS.learned}字までにしてください。`);
      return;
    }
    if ((trimmed === "" ? null : trimmed) === marker.learned) {
      setWriting(false);
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      await updateMarker(marker.id, { learned: trimmed === "" ? null : trimmed });
      await queryClient.invalidateQueries({ queryKey: READING_QUERY_KEYS.all });
      setWriting(false);
    } catch (caught) {
      setError(`保存できませんでした。${errorMessage(caught)}`);
    } finally {
      setPending(false);
    }
  };

  const titleId = `reading-question-${marker.id}`;
  return (
    <li
      aria-labelledby={titleId}
      className="flex flex-col gap-xxs rounded-md border border-border bg-surface p-xs"
    >
      <Link
        id={titleId}
        to="/reading/books/$bookId"
        params={{ bookId: book.id }}
        hash={`marker-${marker.id}`}
        className="text-s break-words text-text-link underline"
      >
        {book.title}
        {marker.chapter ? `・${marker.chapter}` : ""}
      </Link>
      {marker.comment ? (
        <p className="text-m break-words">
          <Badge className="mr-x3s">?</Badge>
          {marker.comment.replace(/^[?？]\s*/u, "")}
        </p>
      ) : null}
      {marker.text !== "" ? (
        <blockquote className="rounded-sm bg-surface-sunken px-xs py-xxs text-s break-words">
          {marker.text}
        </blockquote>
      ) : null}
      {marker.learned && !writing ? (
        <p className="rounded-sm border-l-2 border-primary pl-xxs text-m break-words">
          <span className="text-text-sub">分かったこと：</span>
          {marker.learned}
        </p>
      ) : null}
      {writing ? (
        <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-xxs">
          <Field
            label="分かったこと"
            description="一言で残します。空にして保存すると、調べていないものに戻ります。"
            error={error}
          >
            <Textarea rows={3} value={learned} onChange={(e) => setLearned(e.target.value)} />
          </Field>
          <ButtonRow>
            <Button size="small" onClick={() => setWriting(false)} disabled={pending}>
              やめる
            </Button>
            <Button size="small" type="submit" variant="primary" disabled={pending}>
              {marker.learned ? "保存" : "調べた"}
            </Button>
          </ButtonRow>
        </form>
      ) : (
        <div className="flex flex-wrap gap-xxs">
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "small" })}
            >
              {label} で調べる
              <span className="sr-only">（新しいタブで開きます）</span>
            </a>
          ) : (
            <Button size="small" onClick={() => void copy()}>
              調べる文をコピー
            </Button>
          )}
          <Button
            size="small"
            onClick={() => {
              // 開くたびに今の分かったことから始める
              setLearned(marker.learned ?? "");
              setError(undefined);
              setWriting(true);
            }}
          >
            {marker.learned ? "分かったことを直す" : "分かったことを書く"}
          </Button>
        </div>
      )}
      {!url && !writing ? (
        <p className="text-s text-text-sub">
          文が長いので、開かずにコピーします。{label} を開いて貼ってください。
        </p>
      ) : null}
      {notice ? <ResponseMessage tone={notice.tone}>{notice.text}</ResponseMessage> : null}
    </li>
  );
}

/**
 * あとで調べるの中身（ログインしているとき）。
 * @returns 画面の要素
 */
function Questions() {
  const query = useQuestions();
  const [target, setTarget] = useState<ResearchTarget>(readResearchTarget);
  const items = query.data?.items ?? [];
  const open = items.filter((item) => item.marker.researchedAt === null);
  const done = items.filter((item) => item.marker.researchedAt !== null);

  return (
    <Page
      title="あとで調べる"
      lead={
        query.isSuccess
          ? `コメントの先頭に「?」を書いたもの・印を付けたもの（${open.length}件）`
          : undefined
      }
    >
      {query.isPending ? <Loading /> : null}
      {query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : null}
      {query.isSuccess && items.length === 0 ? (
        <p className="text-m text-text-sub">
          まだありません。コメントの先頭に「?」を書くか、本の画面で「あとで調べる」を押すと、ここに並びます。
        </p>
      ) : null}
      {query.isSuccess && items.length > 0 ? (
        <>
          <ChoiceChips
            label="調べる先"
            description="「調べる」を押すと、本の文とメモの入った状態で新しいタブが開きます（文は開く先の URL に入ります。PaletKit からは送りません）。"
            options={TARGET_OPTIONS}
            value={target}
            onValueChange={(value) => {
              setTarget(value);
              writeResearchTarget(value);
            }}
          />
          {open.length === 0 ? (
            <p className="text-m text-text-sub">調べていないものはありません。</p>
          ) : (
            <ul className="flex flex-col gap-xs">
              {open.map((item) => (
                <QuestionCard key={item.marker.id} item={item} target={target} />
              ))}
            </ul>
          )}
          {done.length > 0 ? (
            <Disclosure summary={`調べ終えたもの（${done.length}件）`}>
              <ul className="flex flex-col gap-xs">
                {done.map((item) => (
                  <QuestionCard key={item.marker.id} item={item} target={target} />
                ))}
              </ul>
            </Disclosure>
          ) : null}
        </>
      ) : null}
    </Page>
  );
}

/**
 * あとで調べるの画面。
 * @returns 画面の要素
 */
export function QuestionsPage() {
  return (
    <SessionGate>
      <Questions />
    </SessionGate>
  );
}
