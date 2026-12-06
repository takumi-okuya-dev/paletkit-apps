# Implementation Plan: 読書記録の説明の材料・やってみることとカレンダー・思い出す（reading-004）

**Branch**: `feature/reading-004-explain-try`（PRD の更新と仕様）・`feature/reading-004-pr1-explain-try-db`（DB の変更と約束）・`feature/reading-004-pr2-explain-try`（窓口と画面） | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: [spec.md](./spec.md)・[research.md](./research.md)・[data-model.md](./data-model.md)・[contracts/reading.md](./contracts/reading.md)・[quickstart.md](./quickstart.md)

## Summary

- **pr1**：表 `reading_explanation`・`reading_try` を足し、`reading_marker` に `reminded_at` を足す DB の変更（0029）。約束（contracts）の上限・選択肢・エラー・入力と答えの形・AI の作業の関数（頼む文の組み立て・答えの読み取り・引用の照らし合わせ・コピーの文・予定の既定の日時）。
- **pr2**：窓口（材料の読み取り・残す・消す、やってみることの足す・直す・消す、思い出す、本の答えに材料とやってみることを足す、まとめの引き継ぎ）。画面（本の画面の上のまとめ・説明の材料を作る画面・やってみることとカレンダー・思い出す画面）。E2E と地図の文書。

## Technical Context

**Language/Version**: TypeScript 6.0・Node.js 26

**Primary Dependencies**: 新しい依存はなし（zod・Hono・Drizzle・TanStack Router/Query・`@workspace/contracts/core` の `googleCalendarUrl`・`miniAppPermalink`・`jstDate`）。

**Storage**: PostgreSQL。表を2つ足し、列を1つ足す DB の変更を1つ（データは書きかえない）。

**Testing**: Vitest（約束の関数・API の結合・画面）と Playwright（材料を貼って残す → やってみること → 思い出すで結果を残す）。

**Target Platform**: iPhone の Safari と LINE の中のブラウザ（主）、PC のブラウザ。

**Constraints**:

- AD-20 の段階1：PaletKit から外の AI へ何も送らない。頼む文はコピーだけ。貼った答えは窓口で確かめ、利用者が見て直してから残す（R2）。
- AI の作業（頼む文・答えの形・確かめ）は reading の約束に1つだけ置く（AD-20）。
- `AI_RESPONSE_INVALID` は reading のエラーとして持つ（土台を触らない。R2）。
- 予定の日時は日本時間で決める（R7）。カレンダーは Google の追加の画面を開くだけ（R8）。
- 説明の材料・やってみること・一言・貼った文・頼む文はログに出さない。
- 共通のファイルは触らない（`apps.list.ts` の reading の行の `accountData` の文だけを直す。1行に1つの一覧で、自分の行）。

**Scale/Scope**: 最初は持ち主1人。1冊のマーカーは5,000件まで。頼む文は12,000字まで。

## Constitution Check

| 原則 | 確かめ |
|---|---|
| I. お金を預からない | 決済なし |
| II. 個人の情報は最小限 | 足すのは PRD 5章に挙げた材料・やってみること・見せた記録だけ。本人だけが見る。外の AI には本人が自分でコピーして貼るだけ（AD-20） |
| III. 気軽さ | 頼む文はコピー1回、答えは貼るだけ。予定の日時は入っていて押すだけでカレンダーに入る。催促・ノルマなし（FR-R28） |
| IV. 小さく始める | 材料は1冊に1つ。AI は貼る形だけ（自分のキーの形・MCP は作らない） |
| V. 運用費ゼロに近く | AI の利用料0。知らせはカレンダーに任せ、LINE の公式アカウントから送らない |
| 技術の制約 | 表は `reading_` の中だけ。ほかの領域のファイルを読まない（日本時間の入力の関数は reading の中に持つ。R7） |

違反なし（設計のあとに見直しても同じ）。

## Project Structure

```text
packages/contracts/src/reading/
  limits.ts             READING_EXPLANATION_LIMITS・READING_TRY_LIMITS（pr1）
  options.ts            READING_TRY_RESULTS（と言葉）・READING_EXPLANATION_ORIGINS（pr1）
  errors.ts             AI_RESPONSE_INVALID・TRY_LIMIT（pr1）
  explanation.ts        ExplanationPoint・ExplanationInput・Explanation・ExplanationDraft・ExplanationParseInput（pr1）
  explanation-prompt.ts buildExplanationPrompt・parseExplanationAnswer・quoteInMarkers・explanationToText（pr1）
  fields.ts             文の欄の形（book.ts から移した。NUL の字を止める）（pr1）
  try.ts                TryCreateInput・TryUpdateInput・Try・defaultTryTime（pr1）
  remember.ts           RememberResult（pr2。Marker の remindedAt と一緒に）
  marker.ts             Book に explanation・tries を足す・Marker の remindedAt（pr2。窓口と一緒に変える）
  *.test.ts
apps/api/src/modules/reading/
  schema.ts             2つの表と列（pr1）・schema.test.ts
  explanation.ts        材料の読み書き（pr2）
  tries.ts              やってみることの読み書きと上限（pr2）
  remember.ts           思い出すの選び方と見せた記録（pr2）
  repository.ts         bookOf に材料とやってみることを足す・mergeBooks の引き継ぎ（pr2）
  routes.ts             7つの道を足す（pr2）
  *.test.ts             explain-try.test.ts（材料・やってみること・思い出す・まとめ）・logging.test.ts に足す
apps/api/drizzle/       0029_reading_explanation_try.sql（pr1）
apps/web/src/features/reading/
  paths.ts・routes.ts   explanation・remember の道（pr2）
  api.ts・queries.ts    窓口を呼ぶ関数（pr2）
  links.ts              rememberPageUrl・tryCalendarUrl（pr2）
  clipboard.ts          文をクリップボードに写す（pr2）
  explanation-mode.ts   説明の材料の画面の ?mode=（ai・manual・edit）（pr2）
  try-time.ts           日本時間の日付と時刻の欄 ⇄ ISO（pr2）
  ExplanationSummary.tsx 本の画面の上の材料（pr2）
  ExplanationPage.tsx   作る・直す（頼む文 → 貼る → 確かめる）（pr2）
  TrySection.tsx        やってみること（足す・カレンダー・結果）（pr2。本の画面と思い出す画面で使う）
  RememberPage.tsx      思い出す（pr2）
  BookPage.tsx          上のまとめを並べる（pr2）
  *.test.tsx
e2e/tests/reading.spec.ts  （pr2 で足す）
docs/apps/reading.md       （pr1・pr2）
packages/contracts/src/core/apps.list.ts  reading の行の accountData（pr2）
```

## PR の分け方と順番

1. **このブランチ**（文書だけ）：PRD の更新・仕様・計画・作業の一覧。CI は流さない。
2. **pr1**（DB の変更と約束。`run-ci`）：develop に向けて同時に1本だけ（AD-17）。人物メモは 0030 から使う（2026-12-06 に人物メモのセッションと決めた）。
3. **pr2**（窓口と画面）：pr1 の上に積む。pr1 をマージしたら向き先を develop に直す（[development-flow.md](../../../docs/rules/development-flow.md) 4）。

## Complexity Tracking

違反がないので、空。
