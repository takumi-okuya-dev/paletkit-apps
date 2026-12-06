# 読書記録（reading）の地図

2026-11-28 作成（reading-001 pr1：表とアプリの登録。pr2：窓口・画面・取りこみ。決めた理由は [specs/reading/001-bookshelf-import/research.md](../../specs/reading/001-bookshelf-import/research.md)）。2026-11-29 に reading-002（Kindle の取りこみ・探す・あとで調べる。[research](../../specs/reading/002-kindle-search/research.md)）を足した。同じ日に reading-003（本の状態を5つ・本棚の絞りこみ・買ったかどうかと買う所のリンク。[research](../../specs/reading/003-shelf-purchase/research.md)）を足した。2026-12-06 に reading-004 の pr1（説明の材料・やってみることの表と、マーカーの見せた時刻の列。[research](../../specs/reading/004-explain-try/research.md)）を足した。窓口と画面（説明の材料・やってみることとカレンダー・思い出す・本の画面の上のまとめ）は pr2。

読書記録（key `reading`）の1つの領域（構成の決めごと AD-32〜AD-34）。

- **何をするか**：使う人が Kindle と GoodNotes で引いたマーカーとコメントを1か所に集め、人に話す・やってみる・書く材料にする（[PRD](../../_bmad-output/prd-kanaeru-reading/prd-kanaeru-reading.md)）。
- **持ち主**：本とマーカーは使う人の account の記録。組織には入れない（AD-19・AD-32）。
- **本のファイルを持たない**：取りこむファイル（GoodNotes の PDF・Kindle の書き出しの HTML）は端末の中で読み、マーカーとコメントだけを送る（AD-34）。

この版で入っているのは、本棚・本を足す（書誌の検索）・GoodNotes の PDF と Kindle の書き出しと貼り付けの取りこみ・取りこみ直し・本の画面（章ごとの数）・本棚を整えること（reading-001）と、すべての本から探す・あとで調べる（reading-002）と、本の状態（5つ）・本棚の絞りこみ・買ったかどうかと買う所のリンク（reading-003）と、説明の材料（AI の貼る形）・やってみることとカレンダー・思い出す画面・本の画面の上のまとめ（reading-004）。Kindle の Web のノートブックの貼り付けは、実物の形を確かめてから足す。書き出しとブログの下書きは reading-005。目次の貼り付けは、使ってみて要ると分かってから。PaletKit の ID の入った「買う」リンク（アフィリエイト）は作っていない（PRD FR-R45・FR-R49）。

## 1. アプリの登録

| 項目 | 値 |
|---|---|
| key・道の頭 | `reading`・`/reading`（画面）・`/api/v1/reading/…`（窓口） |
| 領域 | `reading` の1つ |
| 使ってよいほかのアプリ | なし（`uses: []`） |
| 公開 | 台帳に行がない間は運営者だけに見える（AD-16） |
| 退会 | 退会の前の手順（`withdrawal`）は出さない。持ち主を指す外部キーの CASCADE で、account と一緒に消える。退会の確かめの画面には `accountData`「本・マーカーとコメント・説明の材料・やってみること」が出る |

## 2. 表

| 表 | 列 | 決まり |
|---|---|---|
| `reading_book` | `id`・`owner_account_id`・`title`・`author`・`isbn`・`cover_url`・`catalog_source`・`want`・`status`・`purchase_status`・`purchase_url`・`sources`・`last_imported_at`・`created_at`・`updated_at` | 本（最上位の記録）。長さの CHECK は約束の `READING_BOOK_LIMITS` と同じ（`char_length`。コードポイントで数える）。`isbn` は13桁の数字。`cover_url` は `https://cover.openbd.jp/` で始まるものだけ（AD-33）。`catalog_source` は `ndl`・`openbd`・`manual`（作ったあと変えない）。`status` は `reading`（読んでいる途中）・`to_read`（これから読む）・`interested`（気になる）・`finished`（読んだ）・`dropped`（やめた）（reading-003 で5つにした。前からある3つの値は変えず、画面の言葉だけを変えた）。`purchase_status` は `none`・`planned`・`bought`（買ったかどうか。既定 `none`。状態とは別の軸）。`purchase_url` は null か `https://` で始まる2,000字まで（利用者が貼った買う所のリンク。ログに出さない）。`sources` は `kindle`・`goodnotes`・`other` の中で3つまで（重なりは約束で止める）。一意 `(id, owner_account_id)`（マーカーの複合の外部キーが指す）。索引 `(owner_account_id, status, last_imported_at desc nulls last, created_at desc)`（本棚の並び） |
| `reading_marker` | `id`・`book_id`・`owner_account_id`・`source`・`chapter`・`page`・`location`・`position`・`text`・`comment`・`comment_edited`・`question`・`question_edited`・`dedupe_key`・`learned`・`researched_at`・`deleted_at`・`created_at`・`updated_at` | マーカー（コメントだけのものもある。`text` が空なら `comment` が要る）。`source` は `goodnotes`・`kindle`・`paste`。`position` は本の中の並びの番号。`dedupe_key` は重なりを見分ける鍵（そろえた文とページか位置の SHA-256 の16進64字。API が作る）で、一意 `(book_id, dedupe_key)`。`comment_edited`・`question_edited` は、読書記録で直したものを取りこみ直しで上書きしないための印。消したマーカーは `deleted_at` を入れて残す（取りこみ直しで戻さない）。`learned` は分かったこと（null か 1〜2,000字）、`researched_at` は調べた時刻で、2つは組で持つ（どちらかだけは入らない。取りこみ直しで変えない）。`reminded_at` は最後に思い出す画面で見せた時刻（null は見せていない。reading-004。取りこみ直しで変えない）。`(book_id, owner_account_id)` の複合の外部キーで、持ち主の違う本にマーカーを付けさせない。索引 `(book_id, deleted_at, position)`・`owner_account_id`・`(owner_account_id, question, researched_at)` |
| `reading_explanation` | `id`・`book_id`・`owner_account_id`・`heading`・`points`・`example`・`try_ideas`・`origin`・`created_at`・`updated_at` | 説明の材料（reading-004。本に1つ：一意 `book_id`）。`heading` は1〜200字、`example` は1〜2,000字。`points` は jsonb の配列で3〜5個・全体 32KB まで（中身 `{ text, quote, location }` の字数は約束の `ExplanationPoint` で止める）。`try_ideas` は1〜3個（字数は約束で止める）。`origin` は `ai`・`manual`（最後に残したときの形）。`(book_id, owner_account_id)` の複合の外部キーで本を指す（CASCADE）。中身はログに出さない |
| `reading_try` | `id`・`book_id`・`owner_account_id`・`text`・`scheduled_at`・`result`・`result_note`・`result_at`・`created_at`・`updated_at` | やってみること（reading-004）。`text` は1〜200字。`result` は null（まだ残していない）・`done`・`not_yet`・`dropped`。`result` と `result_at` は組。`result_note` は結果があるときだけ1〜500字。結果を待つもの（null か `not_yet`）は1冊に3つまで（足すときに API が数える。DB では止めない）。複合の外部キーで本を指す（CASCADE）。索引 `(book_id, scheduled_at)`・`owner_account_id`。文と一言はログに出さない |

消し方：

| 外部キー | 消し方 |
|---|---|
| `reading_book.owner_account_id`・`reading_marker.owner_account_id` | `CASCADE`（使う人のデータ。退会で消える） |
| `reading_marker` の本への複合の外部キー | `CASCADE`（本を消すと、マーカーも消える） |
| `reading_explanation`・`reading_try` の本への複合の外部キーと `owner_account_id` | `CASCADE`（本を消す・退会で消える。reading-004） |

## 3. 窓口

どれもログインが要る。ほかの人の本・マーカーは `404 READING_NOT_FOUND`（あると知らせない）。入力の誤りは `400`。

| 方法 | 道 | 中身 |
|---|---|---|
| POST | `/api/v1/reading/catalog/search` | 書誌を探す（本文 `{ q }`。書名は国立国会図書館サーチの OpenSearch〈`dpid=iss-ndl-opac`〉、ISBN は openBD → なければ NDL。候補の書影は openBD にまとめて問い合わせる。5秒で打ち切り、失敗は `502 READING_CATALOG_UNAVAILABLE`。出口は `deps.fetch`） |
| GET・POST | `/api/v1/reading/books` | 本棚（状態の並び〈読んでいる途中・これから読む・気になる・読んだ・やめた〉→ 最後に取りこんだ順 → 足した順。並びは `repository.ts` の `SHELF_ORDER`）・本を足す（`status` を選べる。なければ `reading`） |
| GET・PATCH・DELETE | `/api/v1/reading/books/{bookId}` | 本（消していないマーカーを `position` の順に）・直す（`purchaseStatus`・`purchaseUrl` を別々に直せる。`purchaseUrl` は `https:` の URL・ホスト名がある・ユーザー名とパスワードがない・2,000字まで。`""` か null で消す）・消す |
| POST | `/api/v1/reading/books/{bookId}/merge` | 本をまとめる（`{ intoBookId }`。同じ本どうしは `422 READING_SAME_BOOK`。まとめ先の状態はそのまま。まとめ先の買ったかどうかが `none` でリンクもなければ、元の本の2つを使う） |
| GET | `/api/v1/reading/books/{bookId}/marker-keys` | マーカーの鍵の一覧（消したものも含む） |
| POST | `/api/v1/reading/books/{bookId}/markers/import` | マーカーの束を取りこむ（1〜500件。本文 100KB まで）。本が `to_read`・`interested` なら `reading` にし、答えの `startedReading` で知らせる |
| PATCH・DELETE | `/api/v1/reading/markers/{markerId}` | マーカーを直す（コメント・? の印・章・分かったこと）・消す（`deleted_at`）。分かったこと（`learned`）を入れると `researched_at` を今にし、空か null で両方消す |
| POST | `/api/v1/reading/search` | すべての本をまたいで探す（本文 `{ query }`。1〜100字。言葉は URL に載せない）。本ごとに、書名・分かりたいことと、マーカーの文・コメント・分かったことの当たった所を前後20字つきで返す（1つのマーカーは最初に当たった欄を1つ。1冊20件・全体100件まで。こえたら `truncated`） |
| GET | `/api/v1/reading/questions` | あとで調べるの一覧（? の印のある、消していないマーカーと本の書名・分かりたいこと。調べていないものが先） |
| POST | `/api/v1/reading/books/{bookId}/explanation/parse` | 貼り戻した AI の答えを読み取って確かめる（本文 `{ answer }`。30,000字まで。**残さない**。形が違えば `422 AI_RESPONSE_INVALID` で、どこが違うかを `fields` に。reading-004） |
| PUT・DELETE | `/api/v1/reading/books/{bookId}/explanation` | 説明の材料を残す（なければ作り、あれば置きかえる。`origin` は `ai`・`manual`）・消す（なくても 204） |
| POST | `/api/v1/reading/books/{bookId}/tries` | やってみることを足す（`{ text, scheduledAt }`。予定の日時は時差つきの ISO 8601。結果を待つものが3つあれば `422 READING_TRY_LIMIT`。本の行を押さえて数える） |
| PATCH・DELETE | `/api/v1/reading/tries/{tryId}` | やってみることを直す（文・予定の日時・結果・一言。結果を入れると `resultAt` を今に。結果を null に戻す道はない。結果のないものに一言は 400）・消す |
| POST | `/api/v1/reading/books/{bookId}/remember` | 思い出す画面の中身（消していないマーカーを、コメントのあるもの → 見せたのが古いもの〈見せていないものが先〉→ 本の中の順に5つ）を選び、`reminded_at` を今にする（同じ日〈日本時間〉の開き直しでは変えない）。書名・分かりたいこと・マーカー（今回より前に見せた時刻つき）・マーカーの数・やってみることを返す。書くので POST |

本（`GET /books/{bookId}`）の答えには、説明の材料（`explanation`。なければ null）とやってみること（`tries`。予定の日時の順）が入る。本をまとめるときは、まとめ先に材料がなければ元の材料を移し（あれば元のものは消える）、やってみることはすべて移す（3つをこえてよい）。マーカーの見せた時刻は新しいほうを残す（reading-004 の research R11）。

**AI の貼る形**（AD-20 の段階1。reading-004 の research R2〜R5）
- 頼む文の組み立て・答えの JSON の読み取り・引用の照らし合わせ・コピーの文は、約束（`@workspace/contracts/reading` の `buildExplanationPrompt`・`parseExplanationAnswer`・`quoteInMarkers`・`explanationToText`）の1か所。頼む文は画面が本とマーカーから作り、利用者がコピーして外の AI に貼るだけ（PaletKit からは送らない）。
- 頼む文には、コメントか分かったことのあるマーカーを先に選び、12,000字の手前まで入れる（入れた数と全体の数を画面に出す）。
- 答えは、```json の枠 → ``` の枠 → 最初の `{` から最後の `}` の順に取り出し、zod で確かめる。読み取った下書きは、画面が欄に広げて利用者が直してから残す。
- `AI_RESPONSE_INVALID` は AD-20 の名前のまま、reading のエラー（`READING_ERRORS.AI_RESPONSE_INVALID`）として持つ（土台の code には足していない。ほかのアプリが貼る形を作るときに移すかを決める）。

**取りこみの決まり**（research R3・R4）
- 鍵は、そろえたマーカーの文（NFKC・空白と改行を1つに・日本語の字どうしの間の空白を除く）とページと位置の SHA-256。文のないものはコメントで作る。API が作り直す（`@workspace/contracts/reading` の `markerKey`。画面も同じ関数で「新しいマーカー」を数える）。
- `INSERT … ON CONFLICT (book_id, dedupe_key) DO UPDATE`：読書記録で直したコメント（`comment_edited`）と付け外した印（`question_edited`）は変えない。章は空のときだけ埋める。消したマーカーは変えない。束の中の同じ鍵は先のものだけ。
- 束ごとに `last_imported_at` を今にし、`sources` に読む場所を足す（貼り付けは `other`）。
- 分かったことと調べた時刻は、取りこみ直しで変えない。本をまとめるときは、まとめ先が空なら元の値を使う。

**探し方**（reading-002 の research R5）
- そろえ方（字と後ろの濁点などの印をまとめて NFKC → カタカナをひらがなに → 小文字。半角カナと分解された文字も当たる）と、当たった所をもとの文の中の位置で返す関数は `@workspace/contracts/reading` の `normalizeForSearch`・`findMatches`。
- DB では本人の本と消していないマーカーを全部読み、API で `findMatches` で当たりを確かめる（`search.ts`）。`lower()` の `LIKE` は全角と半角・カタカナとひらがなの違いを取りこぼすので使わない。1人の記録が増えて重くなったら、そろえた形の列を足す。

**ログ**：書名・分かりたいこと・マーカーの文・コメント・検索の言葉・探す言葉・分かったことは、ログとエラーの文に出さない。DB のエラーは `guardDbErrors` で SQLSTATE と制約の名前だけのエラーに読みかえる（`logging.test.ts`）。

## 4. 画面

| 道 | 画面 |
|---|---|
| `/reading` | 本棚（上に探す欄・状態で絞る〈すべて＋5つ・冊数つき〉・買ったかで絞る〈すべて・買う予定・買った〉・本の行に状態と「買う予定」「買った」の印・主のボタン「取りこむ」）。絞りこみは道の search params（`?status=`・`?purchase=`。`shelf-filter.ts`。知らない値は無視）に入れ、選ぶと道を置きかえる。探すと本棚の代わりに本ごとの結果を出し、マーカーに当たった所を押すと本の画面のそのマーカーへ（`#marker-<id>`） |
| `/reading/books/new` | 本を足す（書名か ISBN で探す・候補を選ぶ・手で書く・状態〈最初は読んでいる途中〉・分かりたいこと・読む場所。書誌の出どころを書く） |
| `/reading/import` | 取りこむ（GoodNotes の PDF か Kindle の書き出しの HTML を選ぶ〈名前と種類の印で見分ける〉・貼り付ける） |
| `/reading/import/confirm` | 確かめてから入れる（件数・新しいマーカーの数・入れる本〈ファイルの名前に近い本を選んでおく。Kindle は書名が同じ本か、片方がもう片方を含む本〈副題の違い〉、なければ書名を入れた「新しく登録する」〉・「…」で終わるマーカーの数（出版社の上限で切れたかもしれないもの）・章の名前とコメントの付け先を直す・束で送る） |
| `/reading/books/$bookId` | 本の画面（分かりたいこと・説明の材料〈見出しと要点の頭。開くと引用と印・話すときの例・候補と「やってみることにする」。コピー・直す・AI で作り直す・消す。なければ「説明の材料を作る」「自分で書く」〉・やってみること〈結果を待つもの：カレンダーに入れる・やった・まだ〈次の予定を今日の2週間後の12時に入れ直す〉・やめた・一言・直す・消す。足す〈予定は今日の2週間後の12時〉。閉じた「結果を残したもの」〉・思い出す画面へのリンク・買う所〈買ったか・リンクを貼る／直す・「買う所を開く」「買った所を開く」〈開く先のドメインつき・新しいタブ・`rel="noopener noreferrer"`・リンクは書きかえない〉〉・取りこみで読んでいる途中にしたときの知らせ〈1回だけ〉・閉じた「マーカーのある章」〈章ごとの数。押すとその章へ〉・章ごとのマーカー・分かったこと・コメントを直す・? の印・消す・本の設定〈状態・読む場所・まとめる・消す〉）。道のハッシュ `#marker-<id>` があれば、そのマーカーへ移る |
| `/reading/questions` | あとで調べる（調べる先〈ChatGPT・Claude・Google〉を選ぶ・「〇〇 で調べる」・分かったことを書く・閉じた「調べ終えたもの」） |
| `/reading/books/$bookId/explanation` | 説明の材料を作る・直す（reading-004。`?mode=` は `ai`〈既定。1 頼む文をコピー → 2 AI の答えを貼って「読み取る」→ 3 確かめて残す〉・`manual`〈自分で書く。確かめるの段から〉・`edit`〈今の材料を直す〉。`explanation-mode.ts`。誤りは「要点2の説明：…」の形で出し、貼った文は残す。自分のマーカーにない引用に印。材料のある本で ai・manual なら、残す前に置きかえを確かめる） |
| `/reading/books/$bookId/remember` | 思い出す（reading-004。カレンダーの予定のリンクから開く。開いたときに1回だけ `remember` を呼ぶ〈React の二重の呼び出しでは呼ばない〉。分かりたいこと・読み返すマーカー5つまで・やってみること〈その場で結果を残せる〉・本の画面へのリンク。催促・連続の日数は出さない） |

- 外枠のナビは、読書記録の画面の中でだけ「本棚」（アイコン `list`）と「あとで調べる」（`search`）を出す（本のアイコンは外枠の共通の変更なので、別の共通の PR で足す）。
- **調べる先**：URL の頭は約束（`RESEARCH_TARGETS`）に決め打ち。ChatGPT `https://chatgpt.com/?q=`・Claude `https://claude.ai/new?q=`・Google `https://www.google.com/search?q=`。調べる文（`buildResearchPrompt`：書名・分かりたいこと・章・マーカーの文・メモ）は、利用者のブラウザが開く URL に入るだけで、PaletKit からは送らない（AD-20）。URL が 2,000字をこえるときは開かずにコピーする。選んだ先は localStorage の `kanaeru.reading.research-target` に覚える（使えなければ ChatGPT）。
- **やってみることの予定とカレンダー**（reading-004 の research R7・R8）：予定の日時は日本時間の日付（`type="date"`）と時刻（`type="time"`）の2つの欄で受け、時差つきの ISO 8601 で送る（`try-time.ts`。日本時間の日時は共通の `jstDateTime`）。0時〜8時を選ぶと夜間の知らせを出す（選ぶことは止めない）。既定は約束の `defaultTryTime`（今日〈日本時間〉の14日後の12時）。「Google カレンダーに入れる」は共通の `googleCalendarUrl` で、題「やってみる：{文}」・予定から30分・説明に書名と思い出す画面のリンク（`links.ts` の `rememberPageUrl`：LIFF ID があれば LINE ミニアプリの URL、なければ画面の源＋道）。新しいタブで開くだけで、Google の API は使わない。
- 書影は openBD にあるときだけ配信元から出し、なければ書名の頭の文字で仮の表紙（`Cover.tsx`）。
- 読み取った中身は画面の中の置き場（`import-session.ts`）だけに持つ（道・保存場所に入れない。読み直したら消える）。取りこみで状態を読んでいる途中にした本も、同じ置き場で本の画面に渡す。

## 5. GoodNotes の PDF の読み方（端末の中。AD-34）

- `apps/web/src/features/reading/import/pdf.ts`：`pdfjs-dist` 4.10.38 の legacy の束を、「ファイルを選ぶ」で動的に読みこむ。worker（`?url`）と日本語の CMap（`import.meta.glob` の `?url&no-inline`）は画面の静かなファイルとして自分のドメインから出し、CSP を変えない。`isEvalSupported: false`・`disableFontFace: true`・`maxImageSize: 0`（画像は読まない）。300MB まで。
- `import/goodnotes.ts`：pdf.js に依存しない読み方。不透明度 < 1 かつ幅 8pt 以上の線をマーカーとみなし、線の下の字を拾う。`HiraginoSans` の書体の字（なければ本文と違う書体の字）をテキストボックスとみなし、100pt 以内のいちばん近いマーカーのコメントにする。ページの上の柱から章とページを取る。
- 見本：`import/__fixtures__/goodnotes-sample.pdf`（架空の文・作り方は `make-sample.ts` と `README.md`）。本物の本の PDF は置かない。

## 6. Kindle の書き出しの読み方（端末の中。AD-34）

- `apps/web/src/features/reading/import/kindle.ts`：Kindle のアプリの「ノートブックのエクスポート」の HTML を `DOMParser` で読み、`textContent` だけを使う（スクリプトは動かさない）。`.bookTitle` と `.noteHeading` がなければ Kindle の書き出しでない。
- 上から順に `.sectionHeading`（章）と `.noteHeading`＋次の `.noteText` を読む。見出しに `span.annotation_<色>`（古い形は `highlight_<色>`）があればハイライト、なければメモ。見出しの「>」の後ろの数字のうち、最後を位置、その前をページにする（表示の言葉は見ない）。
- メモは直前のハイライト（位置が10以内）のコメントにする。ページをまたいで2つに分かれたハイライト（同じ章・ページが1つ進む・位置の差が0〜1・前の文が文の終わりで終わらない）は1つにつなぐ。本の中の並び（`position`）は位置（ページのない見出しと混ざっても順がずれない）。固定のレイアウトの本の、日本語の字どうしの間の空白を除く。
- 見本：`import/__fixtures__/kindle-ja.html`（2026-11-28 に持ち主の書き出しで確かめた形を写した架空の文）・`kindle-en.html`（英語の古い形）。本物の書き出しは置かない（`KINDLE.md`）。

## 7. テスト

- 約束：`packages/contracts/src/reading/*.test.ts`（上限・鍵・貼り付け・ISBN・そろえ方と当たった所・調べる文と URL・探す入力・買う所のリンク）。
- 表：`apps/api/src/modules/reading/schema.test.ts`（CHECK・一意・複合の外部キー・消し方を、表に直に書いて確かめる）。
- 窓口：`routes.test.ts`（本・取りこみ・取りこみ直し・マーカー・まとめる・退会）・`search.test.ts`（探す・あとで調べる）・`shelf.test.ts`（状態・本棚の並び・取りこみで読んでいる途中にする・買う所・まとめるときの引き継ぎ）・`catalog.test.ts`（出口を差しかえる）・`logging.test.ts`。
- 画面：`apps/web/src/features/reading/*.test.tsx`・`import/*.test.ts`（見本の PDF を Node の pdf.js で読む・Kindle の見本の HTML を読む）。
- E2E：`e2e/tests/reading.spec.ts`（見本の PDF をブラウザで読んで入れる・貼り付け・取りこみ直し・Kindle の見本を入れる・探す・あとで調べる・気になる本と買う所と本棚の絞りこみ・axe・CSP）。
