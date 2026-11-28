# 窓口と画面の道：読書記録の本の状態（5つ）・本棚の絞りこみ・買ったかどうかと買う所のリンク（reading-003）

新しい窓口はない。今の窓口の入力と答えに欄を足す。どれもログインした持ち主だけ。ほかの人の本は `404 READING_NOT_FOUND`（AD-32）。

## 窓口（`/api/v1/reading/…`）

| 窓口 | 変わること |
|---|---|
| `GET /books` | 並びを R5 にする（状態の並び → 最後に取りこんだ時刻 → 足した時刻）。1冊ずつに `purchaseStatus` を足す |
| `POST /books` | 入力に `status`（なくてよい。なければ `reading`） |
| `GET /books/{bookId}` | 答えに `purchaseStatus`・`purchaseUrl` |
| `PATCH /books/{bookId}` | 入力に `purchaseStatus`・`purchaseUrl`（`""` か `null` で消す）。`status` は5つのどれか。答えは今のとおり本 |
| `POST /books/{bookId}/markers/import` | 答えに `startedReading`（この束で状態を読んでいる途中に変えたか） |
| `POST /books/{bookId}/merge` | まとめ先の買ったかどうかとリンクが空なら、元の本の値を使う（R7）。形は変わらない |

**入力の確かめ（400 `VALIDATION_FAILED`）**：

- `status`：5つのどれか。
- `purchaseStatus`：`none`・`planned`・`bought` のどれか。
- `purchaseUrl`：前後の空白を除いて、`https:` の URL・ホスト名がある・ユーザー名とパスワードがない・2,000字まで。空は null（消す）。知らせは「買う所は https:// で始まる URL を貼ってください。」。

## 画面の道（`/reading/…`）

| 道 | 変わること |
|---|---|
| `/reading` | search params `status`（5つのどれか）・`purchase`（`planned`・`bought`）。どちらもなければ「すべて」。知らない値は無視する |
| `/reading/books/new` | 状態の選択肢（最初は読んでいる途中） |
| `/reading/books/{bookId}` | 「買う所」のまとまり：買ったか（なし・買う予定・買った）・リンクの欄と保存・リンクを開くボタン（開く先のドメインつき・新しいタブ）。マーカーがなければ「まだマーカーがありません。読み始めたら取りこめます。」と「取りこむ」 |
| `/reading/import/confirm` | 束の答えの `startedReading` のどれかが true なら、入れ終えて移る本の画面で「マーカーを取りこんだので、状態を「読んでいる途中」にしました。」を1回だけ出す（画面の中の置き場 `import-session.ts` で渡す） |
