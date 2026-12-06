// やってみること（specs/reading/004-explain-try の US3〜US5・research R6〜R8・PRD FR-R24・FR-R27・FR-R28）。本の画面と思い出す画面で使う。
// 結果を待つもの（結果なしか「まだ」）は、カレンダーに入れる・結果を残す（やった・まだ・やめた）・直す・消す。結果を残したものは閉じた欄に並べる。
// 「まだ」は予定の日時を今日の2週間後の12時に入れ直し、次の予定をカレンダーに入れ直せるようにする。催促・連続の日数は出さない。
// 書いたら本の問い合わせを読み直す（やってみることは本の答えに入っている）。文と一言はログに出さない。
import { useQueryClient } from "@tanstack/react-query";
import { jstDateTime } from "@workspace/contracts/core";
import {
  READING_TRY_LIMITS,
  READING_TRY_RESULTS,
  READING_TRY_RESULT_LABELS,
  countChars,
  defaultTryTime,
  isOpenTry,
} from "@workspace/contracts/reading";
import type { ReadingTryResult, Try } from "@workspace/contracts/reading";
import { Badge } from "@workspace/ui/components/badge";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { ButtonRow } from "@workspace/ui/components/button-row";
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog";
import { Disclosure } from "@workspace/ui/components/disclosure";
import { Field } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { ResponseMessage } from "@workspace/ui/components/response-message";
import { useState } from "react";
import type * as React from "react";
import { errorMessage } from "../../lib/api.ts";
import { createTry, deleteTry, updateTry } from "./api.ts";
import { tryCalendarUrl } from "./links.ts";
import { READING_QUERY_KEYS } from "./queries.ts";
import { fromJstInputs, isNightTime, toJstInputs } from "./try-time.ts";
import type { JstInputs } from "./try-time.ts";

/** やってみることの本（ID と書名）。 */
type TryBook = { id: string; title: string };

/** 夜の時刻を選んだときの知らせ。 */
const NIGHT_NOTICE = "0時〜8時は夜間で止まっていて、その時刻には読書記録が開けません。";

/**
 * 日本時間の日付と時刻の欄（予定の日時）。
 * @param props 値（value）・変えたとき（onChange）
 * @param props.value 日付と時刻
 * @param props.onChange 変えたとき
 * @returns 要素
 */
function ScheduleFields({
  value,
  onChange,
}: {
  value: JstInputs;
  onChange: (next: JstInputs) => void;
}) {
  return (
    <div className="flex flex-col gap-x3s">
      <div className="flex flex-wrap gap-xxs">
        <Field label="予定の日（日本時間）">
          <Input
            type="date"
            value={value.date}
            onChange={(event) => onChange({ ...value, date: event.target.value })}
          />
        </Field>
        <Field label="時刻">
          <Input
            type="time"
            value={value.time}
            onChange={(event) => onChange({ ...value, time: event.target.value })}
          />
        </Field>
      </div>
      {isNightTime(value.time) ? <p className="text-s text-text-sub">{NIGHT_NOTICE}</p> : null}
    </div>
  );
}

/**
 * やってみることの文の誤り（空・上限）。
 * @param text 文（前後の空白を除いたもの）
 * @returns 誤りの文（なければ undefined）
 */
function textError(text: string): string | undefined {
  if (text === "") return "やってみることを入れてください。";
  if (countChars(text) > READING_TRY_LIMITS.text) {
    return `やってみることは${READING_TRY_LIMITS.text}字までにしてください。`;
  }
  return undefined;
}

/**
 * カレンダーに入れるリンク。
 * @param props やってみること（item）・本（book）・言葉（label）
 * @param props.item やってみること
 * @param props.book 本
 * @param props.label リンクの言葉
 * @returns 要素
 */
function CalendarLink({
  item,
  book,
  label = "Google カレンダーに入れる",
}: {
  item: Pick<Try, "text" | "scheduledAt">;
  book: TryBook;
  label?: string;
}) {
  return (
    <a
      href={tryCalendarUrl(item, book)}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({ size: "small" })}
    >
      {label}
      <span className="sr-only">（新しいタブで開きます）</span>
    </a>
  );
}

/** 結果を待つ1件の、開いている欄。 */
type Mode = { kind: "view" } | { kind: "result"; result: ReadingTryResult } | { kind: "edit" };

/**
 * 結果を待つやってみることの1件。
 * @param props やってみること（item）・本（book）
 * @param props.item やってみること
 * @param props.book 本
 * @returns 要素
 */
function OpenTry({ item, book }: { item: Try; book: TryBook }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>({ kind: "view" });
  const [note, setNote] = useState("");
  const [schedule, setSchedule] = useState<JstInputs>(() => toJstInputs(item.scheduledAt));
  const [text, setText] = useState(item.text);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [rescheduled, setRescheduled] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string>();
  const titleId = `reading-try-${item.id}`;

  /**
   * 書いて、本を読み直す。
   * @param run 書く処理
   * @param failure 失敗したときの頭の文
   * @param after 書けたあと
   */
  const write = async (run: () => Promise<unknown>, failure: string, after?: () => void) => {
    if (pending) return;
    setPending(true);
    setError(undefined);
    try {
      await run();
      await queryClient.invalidateQueries({ queryKey: READING_QUERY_KEYS.book(book.id) });
      after?.();
    } catch (caught) {
      setError(`${failure}${errorMessage(caught)}`);
    } finally {
      setPending(false);
    }
  };

  /**
   * 結果を選ぶ（「まだ」なら次の予定を2週間後の12時に入れておく）。
   * @param result 結果
   */
  const chooseResult = (result: ReadingTryResult) => {
    setNote("");
    setError(undefined);
    setRescheduled(false);
    if (result === "not_yet") setSchedule(toJstInputs(defaultTryTime(new Date())));
    setMode({ kind: "result", result });
  };

  /**
   * 結果を残す。
   * @param event 送る出来事
   */
  const submitResult = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode.kind !== "result") return;
    const trimmed = note.trim();
    if (countChars(trimmed) > READING_TRY_LIMITS.note) {
      setError(`一言は${READING_TRY_LIMITS.note}字までにしてください。`);
      return;
    }
    const scheduledAt = mode.result === "not_yet" ? fromJstInputs(schedule) : undefined;
    if (mode.result === "not_yet" && !scheduledAt) {
      setError("次の予定の日と時刻を入れてください。");
      return;
    }
    void write(
      () =>
        updateTry(item.id, {
          result: mode.result,
          resultNote: trimmed === "" ? null : trimmed,
          ...(scheduledAt ? { scheduledAt } : {}),
        }),
      "残せませんでした。",
      () => {
        setRescheduled(mode.result === "not_yet");
        setMode({ kind: "view" });
      },
    );
  };

  /**
   * 文と予定の日時を直す。
   * @param event 送る出来事
   */
  const submitEdit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = text.trim();
    const invalid = textError(trimmed);
    const scheduledAt = fromJstInputs(schedule);
    if (invalid || !scheduledAt) {
      setError(invalid ?? "予定の日と時刻を入れてください。");
      return;
    }
    void write(
      () => updateTry(item.id, { text: trimmed, scheduledAt }),
      "直せませんでした。",
      () => setMode({ kind: "view" }),
    );
  };

  /** 消す（誤りは確かめの画面にだけ出す）。 */
  const remove = async () => {
    if (pending) return;
    setPending(true);
    setDeleteError(undefined);
    try {
      await deleteTry(item.id);
      await queryClient.invalidateQueries({ queryKey: READING_QUERY_KEYS.book(book.id) });
      setConfirmDelete(false);
    } catch (caught) {
      setDeleteError(`消せませんでした。${errorMessage(caught)}`);
    } finally {
      setPending(false);
    }
  };

  return (
    <li
      aria-labelledby={titleId}
      className="flex flex-col gap-xxs rounded-md border border-border bg-surface p-xs"
    >
      <p id={titleId} className="text-m font-bold break-words">
        {item.text}
      </p>
      <p className="text-s text-text-sub">
        予定：{jstDateTime(item.scheduledAt)}
        {item.result === "not_yet" ? (
          <Badge className="ml-x3s">{READING_TRY_RESULT_LABELS.not_yet}</Badge>
        ) : null}
      </p>
      {item.resultNote ? <p className="text-s break-words">{item.resultNote}</p> : null}
      {rescheduled ? (
        <ResponseMessage tone="success">
          次の予定を入れました。カレンダーにも入れておくと、その日に思い出せます。
        </ResponseMessage>
      ) : null}
      {mode.kind === "view" ? (
        <>
          <div className="flex flex-wrap gap-xxs">
            <CalendarLink
              item={item}
              book={book}
              label={rescheduled ? "次の予定を入れる" : "Google カレンダーに入れる"}
            />
          </div>
          <div role="group" aria-label="結果を残す" className="flex flex-wrap gap-xxs">
            {READING_TRY_RESULTS.map((result) => (
              <Button key={result} size="small" onClick={() => chooseResult(result)}>
                {READING_TRY_RESULT_LABELS[result]}
              </Button>
            ))}
          </div>
          <ButtonRow>
            <Button
              size="small"
              variant="text"
              onClick={() => {
                setText(item.text);
                setSchedule(toJstInputs(item.scheduledAt));
                setError(undefined);
                setMode({ kind: "edit" });
              }}
            >
              直す
            </Button>
            <Button
              size="small"
              variant="text"
              onClick={() => {
                setDeleteError(undefined);
                setConfirmDelete(true);
              }}
            >
              消す
            </Button>
          </ButtonRow>
        </>
      ) : null}
      {mode.kind === "result" ? (
        <form noValidate onSubmit={submitResult} className="flex flex-col gap-xxs">
          <p className="text-m">結果：{READING_TRY_RESULT_LABELS[mode.result]}</p>
          <Field label="一言（なくてもよい）" error={error}>
            <Input value={note} onChange={(event) => setNote(event.target.value)} />
          </Field>
          {mode.result === "not_yet" ? (
            <ScheduleFields value={schedule} onChange={setSchedule} />
          ) : null}
          <ButtonRow>
            <Button size="small" onClick={() => setMode({ kind: "view" })} disabled={pending}>
              やめる
            </Button>
            <Button size="small" type="submit" variant="primary" disabled={pending}>
              残す
            </Button>
          </ButtonRow>
        </form>
      ) : null}
      {mode.kind === "edit" ? (
        <form noValidate onSubmit={submitEdit} className="flex flex-col gap-xxs">
          <Field label="やってみること" error={error}>
            <Input value={text} onChange={(event) => setText(event.target.value)} />
          </Field>
          <ScheduleFields value={schedule} onChange={setSchedule} />
          <ButtonRow>
            <Button size="small" onClick={() => setMode({ kind: "view" })} disabled={pending}>
              やめる
            </Button>
            <Button size="small" type="submit" variant="primary" disabled={pending}>
              保存
            </Button>
          </ButtonRow>
        </form>
      ) : null}
      {error && mode.kind === "view" ? (
        <ResponseMessage tone="danger">{error}</ResponseMessage>
      ) : null}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="やってみることを消しますか"
        confirmLabel="消す"
        pending={pending}
        error={deleteError}
        onConfirm={() => void remove()}
      >
        「{item.text}」を消します。元に戻せません。
      </ConfirmDialog>
    </li>
  );
}

/**
 * やってみることを足す欄（予定の日時は今日の2週間後の12時を入れておく）。
 * @param props 本（book）・足せるか（full なら足せない）
 * @param props.book 本
 * @param props.full 結果を待つものが上限まであるか
 * @returns 要素
 */
function AddTry({ book, full }: { book: TryBook; full: boolean }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [schedule, setSchedule] = useState<JstInputs>(() =>
    toJstInputs(defaultTryTime(new Date())),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  if (full) {
    return (
      <p className="text-s text-text-sub">
        結果を待つやってみることは、1冊に{READING_TRY_LIMITS.openPerBook}
        つまでです。どれかの結果を残すか消すと、足せます。
      </p>
    );
  }
  if (!open) {
    return (
      <ButtonRow>
        <Button
          onClick={() => {
            setText("");
            setSchedule(toJstInputs(defaultTryTime(new Date())));
            setError(undefined);
            setOpen(true);
          }}
        >
          やってみることを足す
        </Button>
      </ButtonRow>
    );
  }

  /**
   * 足す。
   * @param event 送る出来事
   */
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const trimmed = text.trim();
    const invalid = textError(trimmed);
    const scheduledAt = fromJstInputs(schedule);
    if (invalid || !scheduledAt) {
      setError(invalid ?? "予定の日と時刻を入れてください。");
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      await createTry(book.id, { text: trimmed, scheduledAt });
      await queryClient.invalidateQueries({ queryKey: READING_QUERY_KEYS.book(book.id) });
      setOpen(false);
    } catch (caught) {
      setError(`足せませんでした。${errorMessage(caught)}`);
    } finally {
      setPending(false);
    }
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-xxs">
      <Field
        label="やってみること"
        description="明日から試せる小さな行動を1つ。予定の日にカレンダーで知らせます。"
        error={error}
      >
        <Input value={text} onChange={(event) => setText(event.target.value)} />
      </Field>
      <ScheduleFields value={schedule} onChange={setSchedule} />
      <ButtonRow>
        <Button onClick={() => setOpen(false)} disabled={pending}>
          やめる
        </Button>
        <Button type="submit" variant="primary" disabled={pending}>
          足す
        </Button>
      </ButtonRow>
    </form>
  );
}

/**
 * 結果を残したやってみることの1件。
 * @param props やってみること（item）
 * @param props.item やってみること
 * @returns 要素
 */
function DoneTry({ item }: { item: Try }) {
  return (
    <li className="flex flex-col gap-x3s border-b border-border py-xxs">
      <p className="text-m break-words">
        {item.result ? (
          <Badge className="mr-x3s">{READING_TRY_RESULT_LABELS[item.result]}</Badge>
        ) : null}
        {item.text}
      </p>
      {item.resultNote ? <p className="text-s break-words">{item.resultNote}</p> : null}
      {item.resultAt ? (
        <p className="text-s text-text-sub">{jstDateTime(item.resultAt)} に残した</p>
      ) : null}
    </li>
  );
}

/** やってみることの欄が受け取るもの。 */
type TrySectionProps = {
  /** 本（ID と書名） */
  book: TryBook;
  /** やってみること（予定の日時の順） */
  tries: readonly Try[];
};

/**
 * やってみることの欄（結果を待つもの・足す・結果を残したもの）。
 * @param props 本（book）・やってみること（tries）
 * @returns 要素
 */
export function TrySection({ book, tries }: TrySectionProps) {
  const open = tries.filter(isOpenTry);
  const done = tries.filter((item) => !isOpenTry(item));
  return (
    <section aria-labelledby="reading-tries" className="flex max-w-form flex-col gap-xxs">
      <h2 id="reading-tries" className="text-m font-bold">
        やってみること
      </h2>
      {open.length > 0 ? (
        <ul className="flex flex-col gap-xxs">
          {open.map((item) => (
            <OpenTry key={item.id} item={item} book={book} />
          ))}
        </ul>
      ) : null}
      <AddTry book={book} full={open.length >= READING_TRY_LIMITS.openPerBook} />
      {done.length > 0 ? (
        <Disclosure summary={`結果を残したもの（${done.length}）`}>
          <ul className="flex flex-col">
            {done.map((item) => (
              <DoneTry key={item.id} item={item} />
            ))}
          </ul>
        </Disclosure>
      ) : null}
    </section>
  );
}
