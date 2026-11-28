# Data Model: 読書記録の本の状態（5つ）・本棚の絞りこみ・買ったかどうかと買う所のリンク（reading-003）

DB の変更は1つ（pr1）。`reading_book` の状態の CHECK を広げ、列を2つ足す。データは書きかえない（前の版のアプリでも、今ある3つの状態の本は壊れない形。docs/rules/coding.md 3）。表は [reading-001 の data-model](../001-bookshelf-import/data-model.md)。

## reading_book（変える・足す列）

| 列 | 型 | 決まり |
|---|---|---|
| `status`（変える） | text | `reading`・`to_read`・`interested`・`finished`・`dropped`。既定 `reading`（R2） |
| `purchase_status`（足す） | text not null | `none`・`planned`・`bought`。既定 `none`（R6） |
| `purchase_url`（足す） | text | null か、`https://` で始まる 2,000字までの URL（R6） |

- 確かめ（CHECK）：
  - `reading_book_status_check` を置きかえる：`status in ('reading', 'to_read', 'interested', 'finished', 'dropped')`。
  - `reading_book_purchase_status_check`：`purchase_status in ('none', 'planned', 'bought')`。
  - `reading_book_purchase_url_check`：`left(purchase_url, 8) = 'https://' and char_length(purchase_url) <= 2000`。
- 索引：今の `reading_book_owner_shelf_idx`（持ち主・状態・最後に取りこんだ時刻・足した時刻）のまま。
- 取りこみ（`importMarkers`）：状態が `to_read`・`interested` なら `reading` にする（R4）。買ったかどうかとリンクは変えない。
- 本をまとめる（`mergeBooks`）：状態はまとめ先のまま。まとめ先の `purchase_status = 'none'` かつ `purchase_url is null` なら、元の本の2つを使う（R7）。

## 状態の移り方

- 使う人は、本の画面でいつでも5つのどれにでも変えられる（決まった順はない）。
- 自動で変わるのは1つだけ：`to_read`・`interested` の本にマーカーを取りこむと `reading`（R4）。
- 買ったかどうかは、使う人が変えるだけ（自動では変わらない）。

## 約束（packages/contracts/src/reading・足すもの）

- `options.ts`：
  - `READING_BOOK_STATUSES = ["reading", "to_read", "interested", "finished", "dropped"]`。
  - `READING_BOOK_STATUS_LABELS`：読んでいる途中・これから読む・気になる・読んだ・やめた。
  - `READING_PURCHASE_STATUSES = ["none", "planned", "bought"]` と `READING_PURCHASE_STATUS_LABELS`（なし・買う予定・買った）。
- `limits.ts`：`READING_BOOK_LIMITS.purchaseUrl = 2_000`。
- `book.ts`：
  - `PurchaseUrlInput`（R6 の確かめ。空は null）。
  - `BookCreateInput.status`（なくてよい）。
  - `BookUpdateInput.purchaseStatus`・`BookUpdateInput.purchaseUrl`。
  - `BookSummary.purchaseStatus`。`Book.purchaseStatus`・`Book.purchaseUrl`。
- `marker.ts`：`MarkerImportResult.startedReading`（boolean）。
- `schema.test.ts`（API）：約束の選択肢と DB の CHECK の並びが同じかを見張る（今の作りに足す）。
