// 説明の材料を作る・直す画面（/reading/books/$bookId/explanation。specs/reading/004-explain-try の US1・US2・research R2〜R5・R10）。
// AI の貼る形（AD-20 の段階1）：頼む文をコピー → AI の答え（JSON のコードの枠）を貼って「読み取る」→ 欄に広げて確かめ、直してから残す。
// 読み取りは窓口が確かめる（形が違えば 422 AI_RESPONSE_INVALID と、どこが違うか）。貼った文は消さない。PaletKit から外の AI へは何も送らない。
// 自分で書く（mode=manual）・直す（mode=edit）は、確かめるの段から始める。材料のある本で AI で作り直すと、残す前に置きかえを確かめる。
import { useQueryClient } from "@tanstack/react-query";
import { Link, getRouteApi, useNavigate } from "@tanstack/react-router";
import {
  ExplanationInput,
  READING_EXPLANATION_LIMITS as LIMITS,
  buildExplanationPrompt,
  quoteInMarkers,
} from "@workspace/contracts/reading";
import type {
  Book,
  ExplanationDraft,
  ReadingExplanationOrigin,
} from "@workspace/contracts/reading";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { ButtonRow } from "@workspace/ui/components/button-row";
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog";
import { Disclosure } from "@workspace/ui/components/disclosure";
import { Field } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { ResponseMessage } from "@workspace/ui/components/response-message";
import { Textarea } from "@workspace/ui/components/textarea";
import { useState } from "react";
import type * as React from "react";
import { ApiError, errorMessage } from "../../lib/api.ts";
import { Page } from "../../lib/page.tsx";
import { SessionGate } from "../account/index.ts";
import { parseExplanation, saveExplanation } from "./api.ts";
import { copyText } from "./clipboard.ts";
import type { ExplanationMode } from "./explanation-mode.ts";
import { QUOTE_NOT_FOUND_LABEL } from "./ExplanationSummary.tsx";
import { READING_QUERY_KEYS, useBook } from "./queries.ts";
import { LoadError, Loading } from "./states.tsx";

/** 欄の中の要点（空の引用と位置は空の文字で持つ）。 */
type PointForm = { text: string; quote: string; location: string };

/** 確かめる段の欄の値。 */
type DraftForm = {
  heading: string;
  points: PointForm[];
  example: string;
  tryIdeas: string[];
};

/** 誤りの1つ（どこか・直し方）。 */
type Problem = { label: string; message: string };

/**
 * 下書き（窓口の答え・今の材料）を、欄の値にする。
 * @param draft 下書き
 * @returns 欄の値
 */
function toForm(draft: ExplanationDraft): DraftForm {
  return {
    heading: draft.heading,
    points: draft.points.map((point) => ({
      text: point.text,
      quote: point.quote ?? "",
      location: point.location ?? "",
    })),
    example: draft.example,
    tryIdeas: [...draft.tryIdeas],
  };
}

/**
 * 空の欄（自分で書くときの始め。要点は下限の数だけ）。
 * @param want 分かりたいこと（見出しに入れておく）
 * @returns 欄の値
 */
function emptyForm(want: string | null): DraftForm {
  return {
    heading: want ?? "",
    points: Array.from({ length: LIMITS.pointsMin }, () => ({ text: "", quote: "", location: "" })),
    example: "",
    tryIdeas: [""],
  };
}

/**
 * 誤りの場所（points.1.text など）を、画面の言葉にする（要点2の説明など）。
 * @param path 場所
 * @returns 画面の言葉（貼った文そのものなら空）
 */
export function problemLabel(path: string): string {
  const [head, index, field] = path.split(".");
  const n = index !== undefined && /^\d+$/u.test(index) ? Number(index) + 1 : undefined;
  if (head === "heading") return "見出し";
  if (head === "example") return "話すときの例";
  if (head === "tryIdeas") return n ? `やってみることの候補${n}` : "やってみることの候補";
  if (head === "points") {
    if (!n) return "要点";
    const names: Record<string, string> = { text: "説明", quote: "引用", location: "位置" };
    return `要点${n}${field && names[field] ? `の${names[field]}` : ""}`;
  }
  return "";
}

/**
 * 誤りの一覧。
 * @param props 誤り（problems）
 * @param props.problems 誤り
 * @returns 要素
 */
function Problems({ problems }: { problems: Problem[] }) {
  if (problems.length === 0) return null;
  return (
    <ul role="alert" className="flex list-disc flex-col gap-x3s pl-m text-s text-danger-text">
      {problems.map((problem, index) => (
        <li key={index}>
          {problem.label ? `${problem.label}：${problem.message}` : problem.message}
        </li>
      ))}
    </ul>
  );
}

/**
 * 頼む文と、貼り戻す欄（AI の貼る形の段1と段2）。
 * @param props 本（book）・貼った文（answer。貼り直すときも残すため、親が持つ）・読み取れたとき（onParsed）
 * @param props.book 本
 * @param props.answer 貼った文
 * @param props.onAnswerChange 貼った文を変えたとき
 * @param props.onParsed 読み取った下書きを受ける
 * @returns 要素
 */
function AskAndPaste({
  book,
  answer,
  onAnswerChange,
  onParsed,
}: {
  book: Book;
  answer: string;
  onAnswerChange: (answer: string) => void;
  onParsed: (draft: ExplanationDraft) => void;
}) {
  const [pending, setPending] = useState(false);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string }>();
  const { prompt, included, total } = buildExplanationPrompt({ book, markers: book.markers });

  /** 頼む文をコピーする。 */
  const copy = async () => {
    const copied = await copyText(prompt);
    setNotice(
      copied
        ? {
            tone: "success",
            text: "コピーしました。ChatGPT・Claude などに貼って、答えを待ってください。",
          }
        : {
            tone: "danger",
            text: "コピーできませんでした。下の「頼む文を見る」から選んでコピーしてください。",
          },
    );
  };

  /**
   * 貼った答えを読み取る。
   * @param event 送る出来事
   */
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    if (answer.trim() === "") {
      setProblems([{ label: "", message: "AI の答えを貼ってください。" }]);
      return;
    }
    setPending(true);
    setProblems([]);
    try {
      onParsed(await parseExplanation(book.id, answer));
    } catch (caught) {
      if (caught instanceof ApiError && caught.fields.length > 0) {
        setProblems(
          caught.fields.map((field) => ({
            label: problemLabel(field.path),
            message: field.message,
          })),
        );
      } else {
        setProblems([{ label: "", message: `読み取れませんでした。${errorMessage(caught)}` }]);
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex max-w-form flex-col gap-s">
      <section aria-labelledby="reading-ask" className="flex flex-col gap-xxs">
        <h2 id="reading-ask" className="text-m font-bold">
          1. 頼む文をコピーして、AI に貼る
        </h2>
        <p className="text-s text-text-sub">
          {total === 0
            ? "マーカーがないので、書名と分かりたいことだけで頼みます（材料は薄くなります）。"
            : included < total
              ? `マーカー ${total}件のうち ${included}件を入れました（コメントのあるものを先に選んでいます）。`
              : `マーカー ${total}件を入れました。`}
          頼む文は、あなたがコピーして貼るだけです。PaletKit からは送りません。
        </p>
        <ButtonRow>
          <Button variant="primary" onClick={() => void copy()}>
            頼む文をコピー
          </Button>
        </ButtonRow>
        {notice ? <ResponseMessage tone={notice.tone}>{notice.text}</ResponseMessage> : null}
        <Disclosure summary="頼む文を見る">
          <Textarea readOnly rows={10} value={prompt} aria-label="頼む文" />
        </Disclosure>
      </section>
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        aria-labelledby="reading-paste"
        className="flex flex-col gap-xxs"
      >
        <h2 id="reading-paste" className="text-m font-bold">
          2. AI の答えを貼る
        </h2>
        <Field
          label="AI の答え"
          description="AI の答えのコードの枠を、枠ごとコピーして貼ってください（前後の説明の文があってもかまいません）。"
        >
          <Textarea
            rows={8}
            value={answer}
            onChange={(event) => onAnswerChange(event.target.value)}
          />
        </Field>
        <Problems problems={problems} />
        <ButtonRow>
          <Button type="submit" variant="primary" disabled={pending}>
            読み取る
          </Button>
        </ButtonRow>
      </form>
    </div>
  );
}

/** 確かめる段が受け取るもの。 */
type ReviewProps = {
  /** 本 */
  book: Book;
  /** 始めの値 */
  initial: DraftForm;
  /** 残すときの作った形 */
  origin: ReadingExplanationOrigin;
  /** 残す前に置きかえを確かめるか */
  confirmReplace: boolean;
  /** 前の段に戻る（なければ出さない） */
  onBack?: () => void;
};

/**
 * 確かめる段（欄に広げて直し、残す）。
 * @param props 本・始めの値・作った形・置きかえの確かめ・戻る
 * @returns 要素
 */
function Review({ book, initial, origin, confirmReplace, onBack }: ReviewProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState<DraftForm>(initial);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saveError, setSaveError] = useState<string>();

  /**
   * 要点の1つを直す。
   * @param index 何番目か
   * @param patch 直す欄
   */
  const setPoint = (index: number, patch: Partial<PointForm>) => {
    setForm((current) => ({
      ...current,
      points: current.points.map((point, i) => (i === index ? { ...point, ...patch } : point)),
    }));
  };

  /**
   * 候補の1つを直す。
   * @param index 何番目か
   * @param value 文
   */
  const setIdea = (index: number, value: string) => {
    setForm((current) => ({
      ...current,
      tryIdeas: current.tryIdeas.map((idea, i) => (i === index ? value : idea)),
    }));
  };

  /**
   * 欄を確かめる。誤りは欄のそば（Field の error）と、上のまとめの一覧に出す。
   * @returns 残す入力（誤りがあれば undefined）
   */
  const validate = (): ExplanationInput | undefined => {
    const parsed = ExplanationInput.safeParse({ ...form, origin });
    if (parsed.success) {
      setProblems([]);
      setFieldErrors({});
      return parsed.data;
    }
    const byPath: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.map(String).join(".");
      byPath[path] ??= issue.message;
    }
    setFieldErrors(byPath);
    setProblems(
      parsed.error.issues.map((issue) => ({
        label: problemLabel(issue.path.map(String).join(".")),
        message: issue.message,
      })),
    );
    return undefined;
  };

  /**
   * 残して、本の画面へ移る。
   * @param input 確かめた入力
   */
  const persist = async (input: ExplanationInput) => {
    setPending(true);
    setSaveError(undefined);
    try {
      await saveExplanation(book.id, input);
      await queryClient.invalidateQueries({ queryKey: READING_QUERY_KEYS.book(book.id) });
      await navigate({ to: "/reading/books/$bookId", params: { bookId: book.id } });
    } catch (caught) {
      const message = `残せませんでした。${errorMessage(caught)}`;
      setSaveError(message);
      if (!confirmReplace) setProblems([{ label: "", message }]);
    } finally {
      setPending(false);
    }
  };

  /**
   * 送る（欄を確かめてから、要れば置きかえを確かめる）。
   * @param event 送る出来事
   */
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const input = validate();
    if (!input) return;
    if (confirmReplace) {
      setSaveError(undefined);
      setConfirming(true);
    } else {
      void persist(input);
    }
  };

  return (
    <form noValidate onSubmit={submit} className="flex max-w-form flex-col gap-s">
      <h2 className="text-m font-bold">{onBack ? "3. 確かめて残す" : "説明の材料"}</h2>
      <Field label="見出し" description="分かりたいことに答える一文" error={fieldErrors.heading}>
        <Input
          value={form.heading}
          onChange={(event) => setForm({ ...form, heading: event.target.value })}
        />
      </Field>
      <fieldset className="flex flex-col gap-xs">
        <legend className="text-m font-bold">
          要点（{LIMITS.pointsMin}〜{LIMITS.pointsMax}個）
        </legend>
        {fieldErrors.points ? (
          <p className="text-s text-danger-text">{fieldErrors.points}</p>
        ) : null}
        {form.points.map((point, index) => (
          <div
            key={index}
            className="flex flex-col gap-x3s rounded-md border border-border bg-surface p-xs"
          >
            <Field
              label={`要点${index + 1}の説明`}
              description="自分の言葉で"
              error={fieldErrors[`points.${index}.text`]}
            >
              <Textarea
                rows={3}
                value={point.text}
                onChange={(event) => setPoint(index, { text: event.target.value })}
              />
            </Field>
            <Field
              label={`要点${index + 1}の引用（なくてもよい）`}
              error={fieldErrors[`points.${index}.quote`]}
            >
              <Input
                value={point.quote}
                onChange={(event) => setPoint(index, { quote: event.target.value })}
              />
            </Field>
            {point.quote.trim() !== "" && !quoteInMarkers(point.quote, book.markers) ? (
              <p className="text-s">
                <Badge>{QUOTE_NOT_FOUND_LABEL}</Badge>
                <span className="ml-x3s text-text-sub">本の文と同じか、確かめてください。</span>
              </p>
            ) : null}
            <Field
              label={`要点${index + 1}の位置（なくてもよい）`}
              error={fieldErrors[`points.${index}.location`]}
            >
              <Input
                value={point.location}
                onChange={(event) => setPoint(index, { location: event.target.value })}
              />
            </Field>
            {form.points.length > LIMITS.pointsMin ? (
              <ButtonRow>
                <Button
                  size="small"
                  variant="text"
                  onClick={() =>
                    setForm({ ...form, points: form.points.filter((_, i) => i !== index) })
                  }
                >
                  要点{index + 1}を外す
                </Button>
              </ButtonRow>
            ) : null}
          </div>
        ))}
        {form.points.length < LIMITS.pointsMax ? (
          <ButtonRow>
            <Button
              size="small"
              onClick={() =>
                setForm({
                  ...form,
                  points: [...form.points, { text: "", quote: "", location: "" }],
                })
              }
            >
              要点を足す
            </Button>
          </ButtonRow>
        ) : null}
      </fieldset>
      <Field label="話すときの例" error={fieldErrors.example}>
        <Textarea
          rows={4}
          value={form.example}
          onChange={(event) => setForm({ ...form, example: event.target.value })}
        />
      </Field>
      <fieldset className="flex flex-col gap-xxs">
        <legend className="text-m font-bold">
          やってみることの候補（{LIMITS.tryIdeasMin}〜{LIMITS.tryIdeasMax}個）
        </legend>
        {fieldErrors.tryIdeas ? (
          <p className="text-s text-danger-text">{fieldErrors.tryIdeas}</p>
        ) : null}
        {form.tryIdeas.map((idea, index) => (
          <div key={index} className="flex items-end gap-xxs">
            <Field label={`候補${index + 1}`} error={fieldErrors[`tryIdeas.${index}`]}>
              <Input value={idea} onChange={(event) => setIdea(index, event.target.value)} />
            </Field>
            {form.tryIdeas.length > LIMITS.tryIdeasMin ? (
              <Button
                size="small"
                variant="text"
                onClick={() =>
                  setForm({ ...form, tryIdeas: form.tryIdeas.filter((_, i) => i !== index) })
                }
              >
                外す
              </Button>
            ) : null}
          </div>
        ))}
        {form.tryIdeas.length < LIMITS.tryIdeasMax ? (
          <ButtonRow>
            <Button
              size="small"
              onClick={() => setForm({ ...form, tryIdeas: [...form.tryIdeas, ""] })}
            >
              候補を足す
            </Button>
          </ButtonRow>
        ) : null}
      </fieldset>
      <Problems problems={problems} />
      <ButtonRow>
        {onBack ? (
          <Button onClick={onBack} disabled={pending}>
            貼り直す
          </Button>
        ) : null}
        <Button type="submit" variant="primary" disabled={pending}>
          残す
        </Button>
      </ButtonRow>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="今の説明の材料を置きかえますか"
        confirmLabel="置きかえる"
        danger={false}
        pending={pending}
        error={saveError}
        onConfirm={() => {
          const input = validate();
          if (input) void persist(input);
          else setConfirming(false);
        }}
      >
        この本の今の説明の材料を、新しい中身に置きかえます。前の中身には戻せません。
      </ConfirmDialog>
    </form>
  );
}

/**
 * 説明の材料の画面の中身（本を読みこんだあと）。
 * @param props 本（book）・作り方（mode）
 * @param props.book 本
 * @param props.mode 作り方
 * @returns 要素
 */
function ExplanationBody({ book, mode }: { book: Book; mode: ExplanationMode }) {
  const existing = book.explanation;
  const editing = mode === "edit" && existing !== null;
  const [parsed, setParsed] = useState<DraftForm>();
  // 貼った文は「貼り直す」で戻っても残す（段の部品を付け直しても消えないよう、ここで持つ）
  const [answer, setAnswer] = useState("");

  const title = editing
    ? "説明の材料を直す"
    : mode === "manual"
      ? "説明の材料を自分で書く"
      : "説明の材料を作る";
  const back = (
    <Link
      to="/reading/books/$bookId"
      params={{ bookId: book.id }}
      className="text-m text-text-link underline"
    >
      本の画面に戻る
    </Link>
  );

  let body: React.ReactNode;
  if (editing) {
    body = (
      <Review
        book={book}
        initial={toForm(existing)}
        origin={existing.origin}
        confirmReplace={false}
      />
    );
  } else if (mode === "manual") {
    body = (
      <Review
        book={book}
        initial={emptyForm(book.want)}
        origin="manual"
        confirmReplace={existing !== null}
      />
    );
  } else if (parsed) {
    body = (
      <Review
        book={book}
        initial={parsed}
        origin="ai"
        confirmReplace={existing !== null}
        onBack={() => setParsed(undefined)}
      />
    );
  } else {
    body = (
      <AskAndPaste
        book={book}
        answer={answer}
        onAnswerChange={setAnswer}
        onParsed={(draft) => setParsed(toForm(draft))}
      />
    );
  }

  return (
    <Page title={title} lead={book.title}>
      {body}
      {back}
    </Page>
  );
}

/**
 * 本を読みこむ。
 * @param props 本の ID（bookId）・作り方（mode）
 * @param props.bookId 本の ID
 * @param props.mode 作り方
 * @returns 要素
 */
function ExplanationLoader({ bookId, mode }: { bookId: string; mode: ExplanationMode }) {
  const query = useBook(bookId);
  if (query.isPending) return <Loading />;
  if (query.isError) return <LoadError error={query.error} onRetry={() => void query.refetch()} />;
  return <ExplanationBody book={query.data} mode={mode} />;
}

/**
 * 説明の材料の画面。
 * @param props 本の ID（bookId）・作り方（mode。なければ ai）
 * @param props.bookId 本の ID
 * @param props.mode 作り方
 * @returns 画面の要素
 */
export function ExplanationPage({
  bookId,
  mode = "ai",
}: {
  bookId: string;
  mode?: ExplanationMode;
}) {
  return (
    <SessionGate>
      <ExplanationLoader bookId={bookId} mode={mode} />
    </SessionGate>
  );
}

const routeApi = getRouteApi("/reading/books/$bookId/explanation");

/**
 * 説明の材料の画面の道の部品（道の bookId と作り方を渡す）。
 * @returns 画面の要素
 */
export function ExplanationRoute() {
  const { bookId } = routeApi.useParams();
  const { mode } = routeApi.useSearch();
  return <ExplanationPage bookId={bookId} mode={mode ?? "ai"} />;
}
