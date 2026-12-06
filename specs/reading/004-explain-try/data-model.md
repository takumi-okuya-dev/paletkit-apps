# Data Model: 読書記録の説明の材料・やってみること・思い出す（reading-004）

DB の変更は1つ（`apps/api/drizzle/0029_reading_explanation_try.sql`。番号は作るときの develop の次）。今の記録は書きかえない。字数は `char_length`（コードポイント）で数え、約束の `READING_EXPLANATION_LIMITS`・`READING_TRY_LIMITS` と同じ値を CHECK に文字で書く（`schema.test.ts` が食い違いを見張る）。

## reading_explanation（新しい表。説明の材料。本に1つ）

| 列 | 型 | 決まり |
|---|---|---|
| `id` | uuid | 主キー（`uuidv7()`） |
| `book_id` | uuid not null | 本。`unique(book_id)`（1冊に1つ） |
| `owner_account_id` | uuid not null | 持ち主。`account(id)` を CASCADE で指す |
| `heading` | text not null | 見出し。1〜200字 |
| `points` | jsonb not null | 要点の配列。`jsonb_typeof = 'array'`・`jsonb_array_length` 3〜5・`octet_length(points::text) <= 32768`。中身（`{ text, quote, location }`）は約束で確かめる |
| `example` | text not null | 話すときの例。1〜2,000字 |
| `try_ideas` | text[] not null | やってみることの候補。`cardinality` 1〜3（中身の字数は約束で止める） |
| `origin` | text not null | 作った形。`ai`・`manual`（最後に残したときの形） |
| `created_at`・`updated_at` | timestamptz | 土台の `timestamps()` |

- 外部キー `(book_id, owner_account_id)` → `reading_book(id, owner_account_id)`・CASCADE（`reading_explanation_book_fk`。持ち主の違う本に付けさせない）。
- 索引：`unique(book_id)`・`owner_account_id`。

**要点の1つ（約束の `ExplanationPoint`）**：`text`（1〜1,000字）・`quote`（null か 1〜200字）・`location`（null か 1〜50字）。

## reading_try（新しい表。やってみること）

| 列 | 型 | 決まり |
|---|---|---|
| `id` | uuid | 主キー |
| `book_id` | uuid not null | 本 |
| `owner_account_id` | uuid not null | 持ち主。CASCADE |
| `text` | text not null | やってみること。1〜200字 |
| `scheduled_at` | timestamptz not null | 予定の日時 |
| `result` | text | 結果。null（まだ残していない）・`done`（やった）・`not_yet`（まだ）・`dropped`（やめた） |
| `result_note` | text | 結果の一言。null か 1〜500字 |
| `result_at` | timestamptz | 結果を残した日時 |
| `created_at`・`updated_at` | timestamptz | 土台の `timestamps()` |

- 外部キー `(book_id, owner_account_id)` → `reading_book(id, owner_account_id)`・CASCADE（`reading_try_book_fk`）。
- CHECK：`(result is null) = (result_at is null)`（`reading_try_result_check`）・`result_note is null or result is not null`（`reading_try_note_check`）。
- 索引：`(book_id, scheduled_at)`・`owner_account_id`。
- **結果を待つ**：`result is null or result = 'not_yet'`。1冊に3つまで（足すときに API が本の行を押さえて数える。DB では止めない。まとめたときはこえてよい）。

## reading_marker（列を1つ足す）

| 列 | 型 | 決まり |
|---|---|---|
| `reminded_at` | timestamptz | 最後に思い出す画面で見せた時刻。null は見せていない。取りこみ直しで変えない |

- 索引は足さない（1冊のマーカーを本の索引 `(book_id, deleted_at, position)` で読んでから並べる。1冊は5,000件まで）。

## 状態の動き（やってみることの結果）

```text
（足す）→ 結果なし ──「やった」──→ done（結果を残したもの）
             │  └────「やめた」──→ dropped（結果を残したもの）
             └──「まだ」──→ not_yet（結果を待つ。予定の日時を入れ直す）──「やった」「やめた」「まだ」→ …
```

- `done`・`dropped` から結果なし・`not_yet` には戻さない（一言と文は直せる）。

## 約束（packages/contracts/src/reading/）に足すもの

| 名前 | 中身 |
|---|---|
| `READING_EXPLANATION_LIMITS` | heading 200・pointText 1,000・quote 200・location 50・example 2,000・tryIdea 200・points 3〜5・tryIdeas 1〜3・answer 30,000・prompt 12,000・quoteAsk 100 |
| `READING_TRY_LIMITS` | text 200・note 500・openPerBook 3 |
| `READING_TRY_RESULTS`・`READING_TRY_RESULT_LABELS` | `done`（やった）・`not_yet`（まだ）・`dropped`（やめた） |
| `READING_EXPLANATION_ORIGINS` | `ai`・`manual` |
| `READING_ERRORS.AI_RESPONSE_INVALID`・`READING_ERRORS.TRY_LIMIT` | `422`。文言は [contracts/reading.md](./contracts/reading.md) |
| `ExplanationPoint`・`ExplanationInput`・`Explanation`・`ExplanationParseInput` | 形は [contracts/reading.md](./contracts/reading.md) |
| `TryCreateInput`・`TryUpdateInput`・`Try` | 同上 |
| `RememberResult` | 同上 |
| `buildExplanationPrompt`・`parseExplanationAnswer`・`quoteInMarkers`・`explanationToText`・`defaultTryTime` | 関数（research R3〜R5・R7） |
| `Book`（足す） | `explanation: Explanation \| null`・`tries: Try[]` |
