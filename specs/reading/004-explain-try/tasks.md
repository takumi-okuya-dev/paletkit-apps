# Tasks: 読書記録の説明の材料・やってみることとカレンダー・思い出す（reading-004）

**Input**: [spec.md](./spec.md)・[plan.md](./plan.md)・[research.md](./research.md)・[data-model.md](./data-model.md)・[contracts/reading.md](./contracts/reading.md)・[quickstart.md](./quickstart.md)

テストを先に書き、落ちるのを見てから作る。`[P]` は、ほかと違うファイルで、同時に進められる作業。

## Phase 0: 前提

- [x] T001 DB の変更の PR がほかに開いていないこと（AD-17）と、develop の最新の番号が 0028 であることを確かめる（人物メモは 0030 から使うと決めた）

## Phase 1: 表と約束（PR `feature/reading-004-pr1-explain-try-db`）

- [x] T002 [P] 約束：`packages/contracts/src/reading/limits.ts` に `READING_EXPLANATION_LIMITS`（heading 200・pointText 1,000・quote 200・location 50・example 2,000・tryIdea 200・pointsMin 3・pointsMax 5・tryIdeasMin 1・tryIdeasMax 3・answer 30,000・prompt 12,000・quoteAsk 100）と `READING_TRY_LIMITS`（text 200・note 500・openPerBook 3）を足し、`limits.test.ts`
- [x] T003 [P] 約束：`options.ts` に `READING_TRY_RESULTS = ["done", "not_yet", "dropped"]`・`READING_TRY_RESULT_LABELS`（やった・まだ・やめた）・`READING_EXPLANATION_ORIGINS = ["ai", "manual"]`。`errors.ts` に `AI_RESPONSE_INVALID`（code `AI_RESPONSE_INVALID`・422・「AI の答えを読み取れませんでした。下の理由を見て、AI に直してもらうか、貼り直してください。」）と `TRY_LIMIT`（code `READING_TRY_LIMIT`・422・「結果を待つやってみることは、1冊に3つまでです。先にどれかの結果を残すか、消してください。」）。テスト
- [x] T004 [P] 約束：`explanation.ts` に `ExplanationPoint`（text 1〜1,000字・quote と location は空・null を null にする）・`ExplanationDraft`（heading・points 3〜5・example・tryIdeas 1〜3）・`ExplanationInput`（Draft ＋ origin）・`Explanation`（Input ＋ createdAt・updatedAt）・`ExplanationParseInput`（answer 1〜30,000字）。字は `countChars` で数え、前後の空白を除く。`explanation.test.ts`（数と字数の境目・空白だけは通らない）
- [x] T005 [P] 約束：`try.ts` に `TryCreateInput`（text 1〜200字・scheduledAt は時差つきの ISO 8601）・`TryUpdateInput`（text・scheduledAt・result〈3つのどれか。null は通らない〉・resultNote〈`""`・null で消す。1〜500字〉。どれか1つは要る）・`Try`・`defaultTryTime(now)`（今日〈日本時間〉の14日後の 12:00 日本時間。日付は共通の `jstDate` で出す）。テスト（`RememberResult` は `Marker` に `remindedAt` を足す pr2 で `remember.ts` に置く）（`defaultTryTime` は日本時間の 23:59・0:00 の境目、UTC の日付がずれる時刻）
- [x] T006 [P] 約束：`explanation-prompt.ts` に `buildExplanationPrompt`（research R4。コメントか分かったことのあるものを先に選び位置の順・12,000字の手前まで・`{ prompt, included, total }`・0件でも作れる・頼む文に決まりと答えの形の見本を入れる）・`parseExplanationAnswer`（research R3。```json の枠 → ``` の枠 → 最初の `{` から最後の `}`・読めなければ `answer` の誤り・zod の誤りを `points.1.text` の形の path に）・`quoteInMarkers`（`normalizeForSearch` でそろえて含むか。消したマーカーは見ない）・`explanationToText`。`index.ts` から出す。`explanation-prompt.test.ts`（前置きつき・枠なし・枠2つ・壊れた JSON・要点2個・知らない鍵・長い本で included < total・引用のそろえ〈全角半角・カタカナひらがな〉）
- [x] T007 結合のテストを先に書く：`apps/api/src/modules/reading/schema.test.ts` に、`reading_explanation`（1冊に1つ・持ち主の違う本に付けられない・points は配列で3〜5・try_ideas は1〜3・origin は2つ・字数の CHECK・本を消すと消える）と `reading_try`（結果は3つと null・結果と結果の日時は組・一言は結果があるときだけ・字数・本を消すと消える）と `reading_marker.reminded_at` を足す。約束の値と CHECK の見張りに新しい上限と選択肢を足す
- [x] T008 `apps/api/src/modules/reading/schema.ts` に `readingExplanation`・`readingTry`（data-model.md のとおり。複合の外部キー `reading_explanation_book_fk`・`reading_try_book_fk` は CASCADE）と `readingMarker.remindedAt` を足す
- [x] T009 `pnpm db:generate --name reading_explanation_try` を流し、できた SQL（0029）を読む（表を2つ作り列を1つ足すだけで、データを書きかえないこと）。`pnpm db:migrate`・`pnpm db:check`
- [x] T010 [P] 文書：`docs/apps/reading.md` の表に2つの表と列を足す
- [x] T011 `pnpm check` を流し、結果を PR に書く。DB の変更の PR なので、ラベル `run-ci` を付ける

## Phase 2: 窓口の土台（PR `feature/reading-004-pr2-explain-try` の始め）

- [x] T012 約束：`marker.ts` の `Book` に `explanation`（`Explanation` か null）と `tries`（`Try[]`）、`Marker` に `remindedAt`（null か時刻）を足す。`repository.ts` の `bookOf`・`toMarker` に足す（tries は `scheduled_at`・`created_at` の順）。画面のテストの見本（`test-api.ts`）にも足す

## Phase 3: User Story 1 - AI で説明の材料を作る (Priority: P1) 🎯 MVP

- [x] T013 [P] [US1] 結合のテストを先に書く：`apps/api/src/modules/reading/explain-try.test.ts`（parse：決めた形は 200 で下書き・残さない・要点2個は 422 `AI_RESPONSE_INVALID` で `fields` に `points`・JSON なしは `answer`・30,000字こえは 400・ほかの人の本は 404。PUT：作る・置きかえる・`origin`・本の答えに出る。DELETE：消す・ないときも 204）
- [x] T014 [US1] API：`explanation.ts`（読む・残す〈`insert … on conflict (book_id) do update`〉・消す）と `routes.ts` に3つの道（`POST /books/{bookId}/explanation/parse`・`PUT`・`DELETE /books/{bookId}/explanation`）。parse は `parseExplanationAnswer` が誤りなら `new AppError(READING_ERRORS.AI_RESPONSE_INVALID, { fields })`
- [x] T015 [P] [US1] 画面のテストを先に書く：`ExplanationPage.test.tsx`（頼む文とコピー・「120件のうち80件」・貼って読み取ると欄に広がる・自分のマーカーにない引用に印・422 の理由が日本語で出て貼った文が残る・残すと本の画面へ）
- [x] T016 [US1] 画面：`paths.ts`・`routes.ts` に `/reading/books/$bookId/explanation`。`api.ts`・`queries.ts` に3つの窓口。`ExplanationPage.tsx`（段 1 頼む文〈`buildExplanationPrompt`・コピー〉→ 段 2 貼る〈`Textarea`・「読み取る」〉→ 段 3 確かめる〈見出し・要点3〜5〈足す・消す〉・例・候補1〜3の欄。`quoteInMarkers` の印〉→「残す」）。fields の path を「要点2の説明」の形に言いかえる

## Phase 4: User Story 2 - 自分で書く・直す・作り直す・コピー (Priority: P1)

- [x] T017 [P] [US2] 画面のテストを先に書く：`ExplanationPage.test.tsx`（「自分で書く」は段3から・`origin: "manual"`・材料のある本は今の中身が入った段3から・AI で作り直すと残す前に置きかえの確かめ）・`ExplanationSummary.test.tsx`（見出しと要点の頭・開くと全部・コピーで `explanationToText` の文・消すの確かめ）
- [x] T018 [US2] 画面：`ExplanationSummary.tsx`（本の画面の上。なければ「説明の材料を作る」「自分で書く」の入口）と `ExplanationPage.tsx` の直す・置きかえの確かめ（`ConfirmDialog` か今の確かめの部品）

## Phase 5: User Story 3 - やってみることとカレンダー (Priority: P1)

- [x] T019 [P] [US3] 結合のテストを先に書く：`apps/api/src/modules/reading/explain-try.test.ts`（足す・結果を待つものが3つで4つ目は 422 `READING_TRY_LIMIT`・`not_yet` は待つ数に入る・`done`・`dropped` は入らない・直す・結果を入れると `resultAt`・結果のない一言は 400・null の結果は 400・消す・ほかの人のものは 404・本の答えに予定の順で出る）
- [x] T020 [US3] API：`tries.ts`（足すときに本の行を `FOR UPDATE` で押さえて数える・直す・消す）と `access.ts` に `requireOwnedTry`、`routes.ts` に3つの道（`POST /books/{bookId}/tries`・`PATCH`・`DELETE /tries/{tryId}`）
- [x] T021 [P] [US3] 画面のテストを先に書く：`try-time.test.ts`（日本時間の欄 ⇄ ISO・0時〜8時の判定）・`links.test.ts`（LIFF ID があればミニアプリの URL・なければ源＋道）・`TrySection.test.tsx`（足すと2週間後の12時が入っている・候補の「やってみることにする」・カレンダーのリンクの題・日時・説明・30分・新しいタブ・4つ目は足せない案内・夜の時刻の知らせ・直す・消すの確かめ）
- [x] T022 [US3] 画面：`try-time.ts`・`links.ts`（`rememberPageUrl`）・`TrySection.tsx`（結果を待つもの〈結果のボタンつき〉と閉じた「結果を残したもの」・足す欄・カレンダーのリンク〈`googleCalendarUrl`〉）。`api.ts`・`queries.ts` に3つの窓口。`ExplanationSummary.tsx` の候補に「やってみることにする」

## Phase 6: User Story 4 - 思い出す画面 (Priority: P1)

- [x] T023 [P] [US4] 結合のテストを先に書く：`apps/api/src/modules/reading/explain-try.test.ts`（コメントのあるものが先・見せていないもの・古いものが先・5つまで・消したものは出さない・開き直すとほかのものが先・同じ日の開き直しで `reminded_at` を変えない〈時計を進めて確かめる〉・0件でもやってみることを返す・ほかの人の本は 404）
- [x] T024 [US4] API：`remember.ts`（research R9）と `routes.ts` に `POST /books/{bookId}/remember`
- [x] T025 [P] [US4] 画面のテストを先に書く：`RememberPage.test.tsx`（開くと1回だけ呼ぶ・マーカーとコメント・やってみることに「やった」と一言を残す・「まだ」で予定が入り直り「次の予定を入れる」・マーカーがない案内・本の画面へ戻る道・催促の言葉がない）
- [x] T026 [US4] 画面：`paths.ts`・`routes.ts` に `/reading/books/$bookId/remember`。`RememberPage.tsx`（`TrySection` を使う）

## Phase 7: User Story 5 - 本の画面の上 (Priority: P2)

- [x] T027 [P] [US5] 画面のテストを先に書く：`BookPage.test.tsx`（上の並び：表紙と分かりたいこと → 材料 → やってみること → 買う所 → 章・本の画面でその場で「やった」を残すと結果を残したものに移る・思い出す画面へのリンク）
- [x] T028 [US5] 画面：`BookPage.tsx` に `ExplanationSummary`・`TrySection` と思い出す画面へのリンクを並べる

## Phase 8: 本をまとめる・仕上げ

- [x] T029 [P] 結合のテストを先に書く：`explain-try.test.ts` のまとめに、まとめ先に材料がなければ元の材料が移る・あればまとめ先のまま（元は消える）・やってみることは全部移る（3つをこえてもよい）
- [x] T030 `repository.ts` の `mergeBooks` に材料とやってみることの引き継ぎ（research R11）
- [x] T031 [P] ログのテスト：`logging.test.ts` に、材料の中身・貼った文・やってみることの文・一言がログに出ないことを足す
- [x] T032 [P] `packages/contracts/src/core/apps.list.ts` の reading の行の `accountData` を「本・マーカーとコメント・説明の材料・やってみること」にする（自分の行だけ）
- [x] T033 [P] E2E：`e2e/tests/reading.spec.ts` に、頼む文をコピー → 決めた形の JSON を貼る → 確かめて残す → 候補からやってみることにする → カレンダーのリンクの中身 → 思い出す画面で「やった」を残す → 本の画面の結果を残したもの、の流れと axe を足す
- [x] T034 [P] 文書：`docs/apps/reading.md` に窓口・画面・AI の貼る形・思い出すの選び方を足す
- [x] T035 `/code-review` のあと `pnpm check` を流し、結果を PR に書く
- [ ] T036 持ち主の iPhone で、ChatGPT のアプリの答えを貼り戻せるか・Google カレンダーの予定のリンクから LINE の中で思い出す画面が開くかを確かめる

## Dependencies & Execution Order

- Phase 0 → Phase 1（pr1）→ Phase 2 → Phase 3〜7 → Phase 8。pr2 は pr1 の上に積む。
- US1 と US2 は `ExplanationPage.tsx` を共に触るので US1 を先に。US3 の `TrySection` は US4 の思い出す画面と US5 の本の画面で使うので、US3 を US4・US5 より先に。
- US5 は US1〜US4 の部品を本の画面に並べるだけ。

## Parallel Example

- Phase 1：T002〜T006 は同時に。T010 は T008 と同時に。
- Phase 3〜6：API のテスト（T013・T019・T023）と画面のテスト（T015・T021・T025）は先に同時に書ける。
- Phase 8：T031〜T034 は同時に。

## Implementation Strategy

1. MVP：Phase 1〜4（説明の材料を AI で作る・自分で書く）。人に話す材料が作れる。
2. US3・US4（やってみること・カレンダー・思い出す）を足す。成功の基準の「やってみた」が試せる。
3. US5 と仕上げのあと、pr2 を出す。
