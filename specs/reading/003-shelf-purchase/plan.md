# Implementation Plan: 読書記録の本の状態（5つ）・本棚の絞りこみ・買ったかどうかと買う所のリンク（reading-003）

**Branch**: `feature/reading-003-shelf-purchase`（PRD の更新と仕様）・`feature/reading-003-pr1-status-purchase`（DB の変更）・`feature/reading-003-pr2-shelf-purchase`（窓口と画面） | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: [spec.md](./spec.md)・[research.md](./research.md)・[data-model.md](./data-model.md)・[contracts/reading.md](./contracts/reading.md)・[quickstart.md](./quickstart.md)

## Summary

- **pr1**：`reading_book` の状態の決まりを5つに広げ、買ったかどうか（`purchase_status`）と買う所のリンク（`purchase_url`）の列を足す。約束（contracts）の選択肢と上限も足す（DB の CHECK と並びをそろえるため）。
- **pr2**：約束の入力と答えの形（`book.ts`・`marker.ts`）・本を足す画面で状態を選ぶ・本の画面で買ったかどうかとリンクを直す・本棚の状態と買ったかの絞りこみ（道の search params）・取りこみで「これから読む」「気になる」を読んでいる途中に変える・本をまとめるときの引き継ぎ。

## Technical Context

**Language/Version**: TypeScript 6.0・Node.js 26

**Primary Dependencies**: 新しい依存はなし。

**Storage**: PostgreSQL。CHECK を1つ置きかえ、列を2つ足す DB の変更を1つ（データは書きかえない）。

**Testing**: Vitest（約束・API の結合・画面）と Playwright（本棚の絞りこみと買う所のリンク）。

**Target Platform**: iPhone の Safari（主）と PC のブラウザ。

**Constraints**:

- 今の記録の状態の値（`reading`・`finished`・`dropped`）は変えない。画面の言葉だけを「読んでいる途中」「読んだ」にする（R2）。
- 買う所のリンクは `https://` だけ。開くのは新しいタブで `rel="noopener noreferrer"`。PaletKit はリンクを書きかえない（FR-R45）。
- 絞りこみは道の search params に入れる（状態と買ったかの決まった値だけなので、個人の情報は載らない。探す言葉は reading-002 のとおり載せない）。
- 共通のファイルは触らない。

**Scale/Scope**: 最初は持ち主1人。本は数百冊まで（本棚は全部を読んで画面で絞る。R5）。

## Constitution Check

| 原則 | 確かめ |
|---|---|
| I. お金を預からない | 買う所のリンクを持つだけ。決済も、PaletKit の紹介料もない（アフィリエイトは作らない） |
| II. 個人の情報は最小限 | 足すのは買ったかどうかとリンクだけ。値段・買った日は持たない。リンクはログに出さない。本人だけが見る |
| III. 気軽さ | 気になる本はマーカーなしで足せる。絞りこみは1回押すだけ |
| IV. 小さく始める | リンクは1本。絞りこみは画面の中だけ（新しい窓口を足さない） |
| V. 運用費ゼロに近く | 新しい資源・有料のサービスを足さない |
| 技術の制約 | 表は `reading_` の中だけ。ほかの領域を読まない |

違反なし（設計のあとに見直しても同じ）。

## Project Structure

```text
packages/contracts/src/reading/   options.ts（状態5つ・買ったかの選択肢と言葉）・limits.ts（リンク 2,000字）と *.test.ts（pr1）・book.ts（入力と答えに足す）・marker.ts（取りこみの結果に足す）と *.test.ts（pr2）
apps/api/src/modules/reading/     schema.ts（CHECK と列。pr1）・repository.ts（並び・足す・直す・取りこみで状態を変える・まとめる。pr2）・*.test.ts
apps/api/drizzle/                 0028_reading_status_purchase.sql（pr1。番号は作るときの develop の次）
apps/web/src/features/reading/    AddBookPage.tsx（状態を選ぶ）・BookPage.tsx（買う所）・ShelfPage.tsx（絞りこみ・印）・routes.ts（search params）・ConfirmImportPage.tsx（読んでいる途中に変えた知らせ）と *.test.tsx（pr2）
e2e/tests/reading.spec.ts         （pr2 で足す）
docs/apps/reading.md              （pr1・pr2）
```

## Complexity Tracking

違反がないので、空。
