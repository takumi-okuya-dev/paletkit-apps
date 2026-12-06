# Contracts: 読書記録の窓口に足すもの（reading-004）

道の頭は `/api/v1/reading`。どれもログインが要り（`requireSession`）、ほかの人の本・やってみることは `404 READING_NOT_FOUND`。入力の誤りは `400 INVALID_INPUT`（`fields`）。DB の夜間の停止は `503 DB_UNAVAILABLE`。本文（材料・やってみること・一言・貼った文）はログに出さない。

## 本（変える）

### GET `/books/{bookId}`

答えの `Book` に2つ足す。

```jsonc
{
  // …reading-001〜003 のとおり
  "explanation": null | Explanation,
  "tries": [Try] // 予定の日時の順（同じなら足した順）
}
```

### POST `/books/{bookId}/merge`

まとめ先に説明の材料がなければ、元の本の材料をまとめ先に移す。やってみることはすべてまとめ先に移す（research R11）。答えの形は変えない。

## 説明の材料（新しい）

```jsonc
// Explanation
{
  "heading": "結論から話すと伝わる",          // 1〜200字
  "points": [                                   // 3〜5個
    { "text": "自分の言葉の説明", "quote": "本の文" | null, "location": "第2章 p.38" | null }
  ],
  "example": "朝の会議で…",                    // 1〜2,000字
  "tryIdeas": ["朝の会議で結論から話す"],       // 1〜3個（各1〜200字）
  "origin": "ai" | "manual",
  "createdAt": "2026-12-06T03:00:00.000Z",
  "updatedAt": "2026-12-06T03:00:00.000Z"
}
```

### POST `/books/{bookId}/explanation/parse`

貼り戻した AI の答えを読み取って確かめる。**残さない**（AD-20 の段階1）。

- 本文：`{ "answer": "…" }`（1〜30,000字。コードポイントで数える）
- `200`：`ExplanationDraft`（`Explanation` から `origin`・`createdAt`・`updatedAt` を除いたもの）
- `422 AI_RESPONSE_INVALID`：形が違う。`fields` の `path` は `answer`（JSON が見つからない・読めない）か、JSON の中の場所（`points`・`points.1.text`・`tryIdeas.0` など）。文言「AI の答えを読み取れませんでした。下の理由を見て、AI に直してもらうか、貼り直してください。」
- `404`：本がない

### PUT `/books/{bookId}/explanation`

残す（なければ作り、あれば置きかえる。置きかえる前の確かめは画面）。

- 本文：`ExplanationInput`（`heading`・`points`・`example`・`tryIdeas`・`origin`）。字の前後の空白は除く。`quote`・`location` の空は null。
- `200`：`Explanation`

### DELETE `/books/{bookId}/explanation`

- `204`。材料がなくても `204`（もう消えている）。

## やってみること（新しい）

```jsonc
// Try
{
  "id": "…",
  "bookId": "…",
  "text": "朝の会議で結論から話す",   // 1〜200字
  "scheduledAt": "2026-12-20T03:00:00.000Z",
  "result": null | "done" | "not_yet" | "dropped",
  "resultNote": null | "…",           // 1〜500字
  "resultAt": null | "…",
  "createdAt": "…"
}
```

### POST `/books/{bookId}/tries`

- 本文：`{ "text": "…", "scheduledAt": "2026-12-20T12:00:00+09:00" }`（時差つきの ISO 8601）
- `201`：`Try`
- `422 READING_TRY_LIMIT`：結果を待つものが3つある。文言「結果を待つやってみることは、1冊に3つまでです。先にどれかの結果を残すか、消してください。」

### PATCH `/tries/{tryId}`

- 本文（どれも省いてよい。1つは要る）：`text`・`scheduledAt`・`result`（`done`・`not_yet`・`dropped`）・`resultNote`（`""` か null で消す）
- `result` を入れると `resultAt` を今にする。`result` に null は送れない（結果を消す道は作らない。research R6）。
- `resultNote` は、結果があるとき（今あるか、同じ本文で入れるとき）だけ入れられる。ないときは `400`（`fields: resultNote`）。
- `200`：`Try`

### DELETE `/tries/{tryId}`

- `204`

## 思い出す（新しい）

### POST `/books/{bookId}/remember`

思い出す画面に出すものを選び、出したマーカーを「見せた」にする（research R9）。

- 本文なし
- `200`：

```jsonc
{
  "book": { "id": "…", "title": "…", "author": null, "want": null },
  "markers": [Marker],   // 5つまで。Marker に remindedAt（今回より前に見せた時刻）を足す
  "totalMarkers": 120,   // 消していないマーカーの数
  "tries": [Try]          // その本のやってみること（予定の日時の順）
}
```

## 約束の関数（画面と API が同じものを使う）

| 関数 | 入力 → 出力 |
|---|---|
| `buildExplanationPrompt({ book, markers })` | 本（書名・著者・分かりたいこと）とマーカー → `{ prompt, included, total }`（research R4） |
| `parseExplanationAnswer(answer)` | 貼った文 → `{ ok: true, draft }` か `{ ok: false, fields }`（research R3） |
| `quoteInMarkers(quote, markers)` | 引用とマーカー → 含まれるか（research R5） |
| `explanationToText(explanation, book)` | 材料 → コピーする文（見出し・要点〈引用は「」と位置〉・話すときの例） |
| `defaultTryTime(now)` | 今 → 今日（日本時間）の14日後の 12:00（日本時間）の `Date` |
