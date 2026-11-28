# Tasks: 読書記録の本の状態（5つ）・本棚の絞りこみ・買ったかどうかと買う所のリンク（reading-003）

**Input**: [spec.md](./spec.md)・[plan.md](./plan.md)・[research.md](./research.md)・[data-model.md](./data-model.md)・[contracts/reading.md](./contracts/reading.md)・[quickstart.md](./quickstart.md)

テストを先に書き、落ちるのを見てから作る。`[P]` は、ほかと違うファイルで、同時に進められる作業。

## Phase 0: 前提

- [ ] T001 reading-002 の pr1（#184）が `develop` に入ったことを確かめる。DB の変更の PR はほかに開いていないことを確かめる（AD-17）。pr2 は reading-002 の pr2（#185）が入ってから始める

## Phase 1: 状態を広げ、列を足す（PR `feature/reading-003-pr1-status-purchase`）

- [x] T002 [P] 約束：`packages/contracts/src/reading/options.ts` の `READING_BOOK_STATUSES` を `["reading", "to_read", "interested", "finished", "dropped"]`、`READING_BOOK_STATUS_LABELS` を「読んでいる途中・これから読む・気になる・読んだ・やめた」にする。`READING_PURCHASE_STATUSES = ["none", "planned", "bought"]` と `READING_PURCHASE_STATUS_LABELS`（なし・買う予定・買った）を足し、`index.ts` から出す。テストを直す
- [x] T003 [P] 約束：`packages/contracts/src/reading/limits.ts` に `READING_BOOK_LIMITS.purchaseUrl = 2_000` を足し、`limits.test.ts` を直す
- [x] T004 結合のテストを先に書く：`apps/api/src/modules/reading/schema.test.ts` に、状態は5つだけ（`'reading', 'to_read', 'interested', 'finished', 'dropped'`）・`purchase_status` は `'none', 'planned', 'bought'` で既定 `none`・`purchase_url` は null か「`https://` で始まる 2,000字まで」を足す。約束の選択肢と CHECK の並びの見張りに `READING_PURCHASE_STATUSES` を足す
- [x] T005 `apps/api/src/modules/reading/schema.ts` の `readingBook`：`reading_book_status_check` を5つに広げ、`purchaseStatus`（text not null default `'none'`・CHECK `reading_book_purchase_status_check`）と `purchaseUrl`（text・CHECK `reading_book_purchase_url_check`：`left(purchase_url, 8) = 'https://' and char_length(purchase_url) <= 2000`）を足す。列の説明のコメントを直す
- [x] T006 `pnpm db:generate --name reading_status_purchase` を流し、できた SQL を読む（CHECK の置きかえと列を足すだけで、データを書きかえないこと）。`pnpm db:migrate`・`pnpm db:check`
- [x] T007 [P] 画面の言葉が変わったテストを直す（`BookPage.test.tsx` など「読んでいる」「読み終えた」を見ているもの）。本棚（`ShelfPage.tsx`）は、読んだ・やめた以外の本を「読んでいる本」に出すだけにする（research R1。絞りこみは pr2）
- [x] T008 [P] 文書：`docs/apps/reading.md` の表に状態の5つと2つの列を足す
- [x] T009 `pnpm check` を流し、結果を PR に書く。DB の変更の PR なので、ラベル `run-ci` を付ける

## Phase 2: 約束の入力と答え（PR `feature/reading-003-pr2-shelf-purchase` の始め）

- [ ] T010 [P] 約束：`packages/contracts/src/reading/book.ts` に `PurchaseUrlInput`（前後の空白を除き空は null。`new URL()` で読めて `protocol === "https:"`・`hostname` がある・`username`・`password` がない・2,000字まで。知らせは「買う所は https:// で始まる URL を貼ってください。」）・`BookCreateInput.status`（なくてよい）・`BookUpdateInput.purchaseStatus`・`purchaseUrl`・`BookSummary.purchaseStatus`・`Book.purchaseStatus`・`purchaseUrl` を足す。`book.test.ts`（`https://` は通る・`http://`・`javascript:`・`data:`・ユーザー名入り・URL でない文・2,001字は通らない・空は null）
- [ ] T011 [P] 約束：`packages/contracts/src/reading/marker.ts` の `MarkerImportResult` に `startedReading`（boolean）を足し、テストを直す
- [ ] T012 API の答えの形：`apps/api/src/modules/reading/repository.ts` の `toSummary` と本の答え（`bookOf`）に買ったかどうかとリンクを足す。`test-api.ts`（画面のテストの見本）にも足す

## Phase 3: User Story 1 - 本の状態を5つから選ぶ (Priority: P1) 🎯 MVP

- [ ] T013 [P] [US1] 結合のテストを先に書く：`apps/api/src/modules/reading/routes.test.ts` に、5つのどれにも直せる・知らない状態は 400・ほかの人の本は 404・前からある `finished` の本が `finished` のまま返る
- [ ] T014 [US1] 画面：`BookPage.tsx` の状態の選択肢が5つ出ること（約束の言葉で出る）を `BookPage.test.tsx` で確かめる。「読んだ」「やめた」の本の表示を確かめる

## Phase 4: User Story 2 - マーカーのない「気になる」「これから読む」本を足す (Priority: P1)

- [ ] T015 [P] [US2] 結合のテストを先に書く：状態を選んで足す（`interested` で足すとマーカー0件の `interested`・選ばなければ `reading`）・`to_read` の本に取りこむと `reading` になり `startedReading: true`、2つめの束は `false`・`finished` の本に取りこんでも `finished` のまま `startedReading: false`
- [ ] T016 [US2] `repository.ts`：`insertBook` が `status` を受ける（なければ `reading`）。`importMarkers` の本の行を新しくする所で `status = case when status in ('to_read', 'interested') then 'reading' else status end` にし、変えたかを `startedReading` で返す（research R4）
- [ ] T017 [P] [US2] 画面のテストを先に書く：`AddBookPage.test.tsx`（状態の選択肢・最初は読んでいる途中・「気になる」を選んで足すと `status: "interested"` を送る）・`ConfirmImportPage.test.tsx`（束のどれかが `startedReading: true` なら、本の画面で知らせるよう `import-session.ts` に覚える）・`BookPage.test.tsx`（覚えていれば「マーカーを取りこんだので、状態を「読んでいる途中」にしました。」を1回だけ）・`BookPage.test.tsx`（マーカーがないとき「まだマーカーがありません。読み始めたら取りこめます。」と「取りこむ」）
- [ ] T018 [US2] 画面：`AddBookPage.tsx` に状態の ChoiceChips（5つ・最初は `reading`）。`ConfirmImportPage.tsx` で覚え、`BookPage.tsx` で1回だけ知らせる。`BookPage.tsx` のマーカーがないときの案内

## Phase 5: User Story 3 - 本棚を状態で絞りこむ (Priority: P1)

- [ ] T019 [P] [US3] 結合のテストを先に書く：`GET /books` の並び（`reading` → `to_read` → `interested` → `finished` → `dropped`、同じ状態の中は最後に取りこんだ時刻の新しい順・ない本は後ろ・そのあと足した時刻の新しい順）
- [ ] T020 [US3] `repository.ts` の `listBooks` の並びを research R5 にする（`array_position` か `case` で状態の並び）
- [ ] T021 [P] [US3] 画面のテストを先に書く：`ShelfPage.test.tsx`（最初は「すべて」で状態の並び・状態ごとの冊数・選ぶとその状態だけ・道に `?status=to_read` が入る・知らない値の道は「すべて」・0冊の状態は案内と「すべてを見る」・探しているあいだは絞りこみを出さない・本ごとに状態の言葉が出る）
- [ ] T022 [US3] 画面：`routes.ts` の `readingShelfRoute` に `validateSearch`（`status` は `READING_BOOK_STATUSES` のどれか、`purchase` は `planned`・`bought` のどれか、ほかは undefined）。`ShelfPage.tsx` の「読み終えた本」「やめた本」の Disclosure をやめ、状態の ChoiceChips（すべて＋5つ・冊数つき）で絞る。選ぶと `navigate({ search, replace: true })`。行に状態の言葉を出す。ファイルの頭のコメントを直す（探す言葉は今のとおり道に載せない・絞りこみの決まった値だけ載せる）

## Phase 6: User Story 4 - 買ったかどうかと買う所のリンクを残す (Priority: P2)

- [ ] T023 [P] [US4] 結合のテストを先に書く：買ったかとリンクを別々に直せる・`""` と `null` でリンクが消える（買ったかはそのまま）・`http://` は 400・ほかの人の本は 404・本をまとめると、まとめ先が「なし」でリンクもなければ元の本の2つを使い、まとめ先にあればまとめ先のまま（research R7）
- [ ] T024 [US4] `repository.ts`：`updateBook` が `purchaseStatus`・`purchaseUrl` を直す。`mergeBooks` が R7 のとおり引き継ぐ
- [ ] T025 [P] [US4] 画面のテストを先に書く：`BookPage.test.tsx`（「買う所」のまとまり：買ったかの選択肢・リンクの欄と保存・保存すると `purchaseUrl` を送る・`http://` は欄の下に知らせ・リンクがあれば「買う所を開く（ドメイン）」が `target="_blank"`・`rel="noopener noreferrer"`・貼ったとおりの `href`・買ったなら「買った所を開く」）・`ShelfPage.test.tsx`（買ったかの絞りこみ・状態と合わせる・道に `?purchase=planned`・行に「買う予定」「買った」の Badge）
- [ ] T026 [US4] 画面：`BookPage.tsx` に「買う所」のまとまり（ChoiceChips・Field と Input・保存の Button・開くリンクは `buttonVariants`・ドメインは `new URL(url).hostname`）。`ShelfPage.tsx` に買ったかの ChoiceChips と行の Badge

## Phase 7: 仕上げ

- [ ] T027 [P] ログのテスト：`apps/api/src/modules/reading/logging.test.ts` に、本を直すときの `purchaseUrl` がログに出ないことを足す
- [ ] T028 [P] E2E：`e2e/tests/reading.spec.ts` に、気になるの本を足す → 本棚の「気になる」に出る → 本の画面で買う予定とリンクを入れる → 本棚の「買う予定」に出る → 本を開いて戻ると同じ絞りこみ、の流れと axe を足す
- [ ] T029 [P] 文書：`docs/apps/reading.md` に状態・本棚の絞りこみ（道の search params）・買う所・取りこみで状態が変わること・まとめるときの引き継ぎを足す
- [ ] T030 `pnpm check` を流し、結果を PR に書く
- [ ] T031 持ち主の iPhone で、本棚の絞りこみと「買う所を開く」（新しいタブで開き、戻ると本の画面のまま）を確かめる

## Dependencies & Execution Order

- Phase 0 → Phase 1（pr1）→ Phase 2 → Phase 3〜6 → Phase 7。pr1 は #184 のあと、pr2 は pr1 と #185 のあと。
- US1 は Phase 2 のあとすぐ確かめられる（画面の言葉は pr1 で変わる）。US2・US3・US4 は互いに関係しないが、US3 と US4 はどちらも `ShelfPage.tsx` を触るので、US3 を先にする。

## Parallel Example

- Phase 1：T002・T003 は同時に。T007・T008 は T005 と同時に。
- Phase 2：T010・T011 は同時に。
- Phase 3〜6：それぞれのテスト（T013・T015・T017・T019・T021・T023・T025）は先に同時に書ける。

## Implementation Strategy

1. MVP：Phase 1〜4（状態の5つと、気になる本を足す）。読みたい本リストの代わりが使える。
2. US3（本棚の絞りこみ）を足す。
3. US4（買う所）と仕上げのあと、pr2 を出す。
