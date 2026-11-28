# Research: 読書記録の本の状態（5つ）・本棚の絞りこみ・買ったかどうかと買う所のリンク（reading-003）

持ち主が決めたことは [spec.md](./spec.md) の Clarifications。ここは作り方の決めごと。

## R1 PR の分け方

- **Decision**：pr1 は DB の変更と約束（contracts）だけ。pr2 は窓口と画面。pr1 は reading-002 の pr1（#184）が `develop` に入ってから出す。pr2 は reading-002 の pr2（#185）の本棚の画面（探す欄）の上に作るので、#185 が入ってから出す。
- **Rationale**：DB の変更は `develop` に向けて同時に1本だけ（AD-17）。本棚の画面は #185 で大きく変わっているので、その上に作らないとぶつかる。
- **pr1 だけが出ているあいだ**：本の画面で「これから読む」「気になる」を選べる。本棚から消えないよう、pr1 で本棚の「読んでいる本」に、読んだ・やめた以外の本をすべて出す（絞りこみは pr2）。
- **Alternatives considered**：1本の PR にまとめる → DB の変更が大きい PR の中に埋もれ、#184 と同時に開けない。

## R2 状態の値と画面の言葉

- **Decision**：内部の値は `reading`（読んでいる途中）・`to_read`（これから読む）・`interested`（気になる）・`finished`（読んだ）・`dropped`（やめた）。`READING_BOOK_STATUSES` はこの並び（本棚の「すべて」の並びと選択肢の並び）。今の3つの値は変えず、`READING_BOOK_STATUS_LABELS` の言葉だけを変える。
- **Rationale**：今の記録を書きかえずに引き継げる（SC-003）。DB の変更は CHECK を広げるだけで済む。
- **Alternatives considered**：値も新しい名前にする（`in_progress`・`read` など）→ データを書きかえる DB の変更が要り、前の版のアプリと食い違う。得るものがない。

## R3 本を足すときの状態

- **Decision**：`BookCreateInput.status` を足す（なくてよい。なければ `reading`）。本を足す画面に状態の ChoiceChips（5つ・最初は読んでいる途中）を置く。
- **Rationale**：今の流れ（足してすぐ取りこむ）を変えない。気になる本は1回押して選ぶだけ（SC-001）。
- **Alternatives considered**：既定を「これから読む」にする → 取りこみのために足す人が毎回変える手間になる。

## R4 取りこみで状態を変える

- **Decision**：`importMarkers` が本の行を新しくするとき、状態が `to_read`・`interested` なら `reading` にする。答え（`MarkerImportResult`）に `startedReading`（この束で変えたか）を足す。確かめの画面は、束の答えのどれかが `true` なら、入れ終えて移る本の画面に「マーカーを取りこんだので、状態を「読んでいる途中」にしました。」を1回だけ出す（確かめの画面は入れ終えるとすぐ本の画面へ移るので、知らせは本の画面に出す。渡すのは画面の中の置き場 `import-session.ts`）。
- **Rationale**：マーカーがあるのは読み始めた本（FR-004）。束は何回かに分かれるので、最初の束だけが `true` になる。束ごとの答えを足し合わせる今の作りに乗る。
- **Alternatives considered**：画面が取りこみのあとに状態を直す要求を送る → 要求が増え、途中で止まると食い違う。

## R5 本棚の並びと絞りこみ

- **Decision**：
  - 窓口の本棚（`GET /books`）は、状態の並び（R2 の並び）→ 最後に取りこんだ時刻の新しい順（ない本は後ろ）→ 足した時刻の新しい順で返す。絞りこみの窓口は足さない。
  - 画面は全部を受けとり、状態と買ったかで絞る。冊数は状態ごとに数える（買ったかで絞っているときは、その中の冊数）。
  - 道の search params は `status`（`READING_BOOK_STATUSES` のどれか）と `purchase`（`planned`・`bought`）。知らない値は無視して「すべて」にする（`validateSearch`）。選ぶと `navigate({ search, replace: true })`（戻るで絞りこみを1つずつたどらない）。
  - 探しているあいだ（reading-002 の結果を出しているあいだ）は、絞りこみを出さない。
- **Rationale**：1人の本は数百冊までなので、全部を送っても軽い。冊数を出すにも全部が要る。道に入れると本の画面から戻ったときに同じ絞りこみで出る（FR-008）。値は決まった英字だけなので、個人の情報は道に載らない。
- **Alternatives considered**：
  - 窓口に `?status=` を足す → 冊数のために別の窓口が要り、要求も増える。
  - 端末の localStorage に覚える → ほかの人の画面と食い違い、「すべて」に戻ったことが分かりにくい。

## R6 買ったかどうかとリンク

- **Decision**：
  - `purchase_status`（`none`・`planned`・`bought`。既定 `none`）と `purchase_url`（null か `https://` で始まる 2,000字まで）を `reading_book` に足す。2つは別々に直せる（リンクだけ・買ったかだけ）。
  - 入力（`PurchaseUrlInput`）：前後の空白を除き、空なら null。`new URL()` で読めて、`protocol` が `https:`、`hostname` があり、`username`・`password` がないこと。2,000字まで。DB の CHECK は頭の `https://` と長さだけを見る（最後の守り）。
  - 画面は `new URL(url).hostname` を「開く先」として出す。リンクは `<a href target="_blank" rel="noopener noreferrer">`。言葉は買う予定・なしなら「買う所を開く」、買ったなら「買った所を開く」。
- **Rationale**：`javascript:`・`data:`・`http:` を入れない（XSS と中間者）。ユーザー名とパスワードの入った URL は、ほかの所の偽の見せ方に使われうる。開く先のドメインを出すと、どこへ行くか分かる。
- **Alternatives considered**：許す店（Amazon・楽天など）を決める → 出版社・技術書典・BOOTH など、読む本の買う所はさまざまなので狭すぎる。

## R7 本をまとめるときの引き継ぎ

- **Decision**：まとめ先の状態はそのまま。まとめ先の `purchase_status` が `none` で `purchase_url` も null なら、元の本の2つを使う。
- **Rationale**：reading-002 の「分かったこと」と同じ考え方（まとめ先が空なら元の値）。状態はまとめ先を選んだ人の意図を優先する。
- **Alternatives considered**：買った > 買う予定 > なし の強いほうを取る → リンクと買ったかが別々の本から来て食い違う。

## R8 ログ

- **Decision**：本を直す窓口のログに、リンクを出さない（今もログは本文を出さないので、`logging.test.ts` にリンクを足して確かめるだけ）。
- **Rationale**：何を買おうとしているかは、本人の好みの情報（原則 II）。
