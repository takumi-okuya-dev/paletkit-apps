# 点検：AD-35（人物メモの中身の暗号）の決めごとは確かめてから書いたか

- 点検した変更：`git -C …/person diff -- _bmad-output/architecture-kanaeru/architecture-kanaeru.md`（ブランチ `docs/core-person-encryption`。AD-35 を足し、AD-3 の person の行・AD-31・Consistency Conventions・Open Questions 12・Deferred を直したもの）
- 見たコード：`/Users/takumi/Documents/my-repositories/kanaeru-apps/person/` の作業ツリー（2026-11-29 時点）
- 見た外の一次情報：Google Cloud「Secret Manager のアクセス制御」（docs.cloud.google.com/secret-manager/docs/access-control）・Node.js「Web Crypto API」（nodejs.org/api/webcrypto.html）
- 手元で試したこと：Node 22.23 の `globalThis.crypto.subtle` で、32バイトの鍵を `HKDF` で読みこみ → `deriveKey` で HMAC-SHA256 の鍵 → `sign` で32バイトの値が出ること（プロジェクトは Node 26.13。`package.json` の engines・`Dockerfile`）
- 点検の日：2026-11-29

## 結論

**大筋は実物に合っているが、直してから確かめに回すべき点がある。**

- 合っていたこと：`packages/secret-box` の形（AES-256-GCM・包むたびに12バイトの IV・版ごとの鍵の束 `{"1":"<32バイトの base64>"}`・ひもづけ〈AAD〉）。今の `TOKEN_ENCRYPTION_KEYS` の配線（`kernel/config.ts` で起動のときに形を確かめる・なければ `undefined` で機能が断る・Secret Manager → Cloud Run の環境の値・`<name>-run` にだけ `secretAccessor`）。`person_note` と `person_meeting` の中身の列の拾い方（schema.ts の列と AD-35 の一覧に漏れはない）。並びと上限が平文の列（`updated_at`・`met_on`）だけで決まること。Web Crypto で HKDF と HMAC-SHA256 が使えること。Cloud SQL の自動バックアップ（PITR なし）。
- 直すべきこと：最初の鍵を作るときの競合（下の 1）、「運営者は読めない」の残るリスクの書き方が実物の IAM と違う（下の 2）、土台の配線が共通の変更で、今の `DomainRouteDeps` のままでは「人物メモ専用」にならない（下の 3）。

## 指摘（重い順）

### 1. 【高】データの鍵（DEK）を作る所に競合の決まりがない。同時の初回で、開けないメモができる

- **AD-35 の行**：「最初にメモか会った場を作るときに作り、`person_key`（使う人1行。`owner_account_id` が主キー）に…持つ」。
- **実物**：最初の作成になりうる窓口が複数ある（`repository.ts` の `insertNote`・`findOrCreateMeeting`・`findOrCreateEventMeeting`）。帰り道のスマホで「人を足す」と「会った場を作る」がほぼ同時に来る・送り直しが重なることは、今の作りでも想定している（`createRequestId`・`recent_append_ids`）。2つの要求がそれぞれ DEK を作り、片方の `person_key` の INSERT だけが通ると、負けた側が自分の DEK で包んだ行は**二度と開けない**（その DEK はどこにも残らない）。
- **直し方**：AD-35 の「鍵は2段」に1行足す。「`person_key` は `INSERT … ON CONFLICT (owner_account_id) DO NOTHING RETURNING` で作り、返らなければ読み直して開ける。中身を包むのは、DB にある `person_key` を開けた DEK だけ（自分で作った DEK を、INSERT が通ったと確かめる前に使わない）。同じトランザクションの中で行う」。

### 2. 【高】「人の IAM に読む役割を付けない」「GCP の持ち主は IAM を変えれば KEK を読める」は、実物の権限と合わない

- **AD-35 の行**：KEK の段「読めるのは、その環境の Cloud Run の実行のサービスアカウントだけで、人の IAM に読む役割を付けない」と、運営者の段「残ること：…GCP の持ち主は IAM を変えれば KEK を読める」。
- **実物**：
  - Google の文書：基本の役割 `roles/owner` は `secretmanager.versions.access`（秘密の値を読む権限）を**含む**（`roles/editor`・`roles/viewer` は含まない）。`infra/README.md` 65行目のとおり、このプロジェクトにはオーナー（人）がいる。→ 持ち主は **IAM を変えなくても** 今の時点で KEK を読める。
  - 鍵の値は、人が手元で作って入れる手順（`infra/README.md` 9 の 2：`openssl rand -base64 32 | gcloud secrets versions add …`）。人物メモの鍵も同じ手順にするなら、作った人は一度は値に触れる。
  - 実行のサービスアカウント `<name>-run` は、サービスと **migrate の job の両方** の身分（`iam.tf` の表・`run.tf` の両方の `service_account`）。今の migrate の job は `DATABASE_URL` だけを渡す（`run.tf`）ので値は届かないが、IAM の上では読める。
  - デプロイの身分 `<name>-deployer` は `<name>-run` として動かせ（`roles/iam.serviceAccountUser`）、サービスと migrate の job を更新して動かせる（`roles/run.developer`）。→ 本番なら main に、ステージングなら develop にマージできる人は、KEK を使うコードを出せる。
- **直し方**：
  - 「人の IAM に読む役割を付けない」は「`<name>-run` のほかに `secretAccessor` を付けない（ただしプロジェクトのオーナーは基本の役割で読める）」と事実どおりに書く。
  - 「残ること」を「プロジェクトのオーナーは今のままで KEK を読める・鍵を作る人は値に触れる・main（ステージングは develop）にマージできる人は KEK を使うコードを出せる。技術で止めるのは『運営者の画面・道具・スクリプトに戻す道を作らない』まで」と書き直す（PRD 7.3 の専門家の確認に渡す材料になる）。
  - migrate の job には `PERSON_ENCRYPTION_KEYS` を渡さないことを1行足す（さらに狭めるなら、サービスと job の身分を分ける。分けるかは共通の PR で決める）。

### 3. 【中】鍵の配線は土台の共通の変更で、今の `DomainRouteDeps` に足すとすべての領域に渡る

- **AD-35 の行**：「生の鍵から箱を作る関数が要れば、`packages/secret-box` に足す（…共通の PR）」とだけあり、ほかの土台の変更の扱いは書いていない。KEK は「人物メモ専用」。
- **実物**：
  - 秘密の箱は、組み立て（`apps/api/src/app.ts` の `routeDeps`）が**1つの `DomainRouteDeps` をすべての領域の `routes()` に渡す**（`for (const [name, domain] of domains) … domain.routes(routeDeps)`）。`kernel/http.ts` の `secretBox` も全領域が受け取る。ここに人物メモの箱を足すと、ほかの領域からも使え、「専用」は名前だけになる。
  - 足す所は `kernel/config.ts`（2つの値と superRefine の確かめ・`ApiConfig`）・`kernel/http.ts`・`app.ts`・`.env.example`・`e2e/env.ts`・`apps/api/test/config.test.ts`・`infra/modules/environment/{secrets,iam,run,variables}.tf`・`infra/variables.tf`・`infra/README.md`。どれも共通のファイル（CLAUDE.md の並行開発 4）。
  - Cloud Run は、版のない秘密を `version = "latest"` で参照すると新しい版が立ち上がらない（`infra/README.md` 9 の 1 の注）。→「鍵がないとき 503」が効くのは、環境の値そのものを渡していない環境（手元・テスト・その機能を切にした環境）だけ。
- **直し方**：AD-35 に「土台の配線（config・組み立て・infra）は、person の PR の前に小さな共通の PR で入れる」と書く。渡し方は「`DomainRouteDeps` の共通の欄にせず、組み立てが person の領域にだけ渡す（例：領域の名前で渡す道具を分ける）か、少なくとも lint でほかの領域からの参照を止める」を決める。infra は `TOKEN_ENCRYPTION_KEYS` と同じく「入れ物を先に作り、版を手で足してから全体の apply」の順を README に足す（環境ごとの入にする印も要る）。

### 4. 【中】`packages/secret-box` の今の形で足りる所と足りない所を、AD-35 に書き分ける

- **AD-35 の行**：「DEK で包むのも、KEK で DEK を包むのも、`packages/secret-box` と同じ形…生の鍵から箱を作る関数が要れば…足す」「DEK から作った（HKDF で用途を分けた）HMAC-SHA256」。
- **実物**（`packages/secret-box/src/index.ts`）：
  - `seal(plaintext: string, binding)`・`open(): Promise<string>` は**文字だけ**を扱う。鍵は `createSecretBox(keyRingJson, currentVersion)` の JSON だけで受け取る。
  - → DEK の箱は、今のままでも `createSecretBox(JSON.stringify({"1": base64(DEK)}), 1)` で作れる。KEK で DEK を包むのも、DEK を base64 の文字にすれば今の `seal` で足りる。**箱を作る新しい関数は必須ではない**（あると読みやすい、程度）。
  - 足りないのは HKDF と HMAC。箱の中は `importKey("raw", …, "AES-GCM", false, …)` で、鍵を出さない・HKDF に使えない。HMAC の値を作る関数はどこにもない。AD-35 は「どこに置くか」を書いていない。
  - 同じ DEK を、そのまま AES-GCM の鍵にも HKDF の入力にも使う形になっている（「DEK で包む」「DEK から HKDF」）。
  - Web Crypto：Node の文書で `deriveKey`/`deriveBits` は `HKDF`、`sign` は `HMAC` を載せる。手元（Node 22）で HKDF → HMAC-SHA256 の鍵 → 32バイトの値まで動いた。プロジェクトの Node 26 でも使える。
- **直し方**：「`packages/secret-box` に、生の鍵（32バイト）から HKDF で用途（`info`）ごとに『包む箱』と『HMAC の値を作る関数』を導く関数を1つ足す（共通の PR）。DEK はそのまま AES の鍵にせず、包む鍵も HMAC の鍵も HKDF で導く」と書く。今の「要れば足す」は「足す（HKDF と HMAC のため）」に変える。

### 5. 【中】ひもづけに「行の ID」を入れるなら、ID を先に知る方法が要る

- **AD-35 の行**：中身の暗号文の「ひもづけは『使う人の ID・表・行の ID』」。
- **実物**：主キーは DB の既定 `uuidv7()` で作る（`kernel/columns.ts` の `primaryId()`）。`insertNote`・`findOrCreateMeeting`・`findOrCreateEventMeeting` は INSERT のあとに `returning` で ID を知る。API は uuidv7 を自分で作っていない（`apps/api/src` に作る所がない）。→ 今の形のままでは、包むときに行の ID が分からない。
- **直し方**：「INSERT の前に DB から `select uuidv7()` で ID を取り、その ID で包んで入れる」など、ID を先に決める方法を AD-35 か仕様の宿題に書く（`crypto.randomUUID()` は v4 なので、主キーは uuidv7 の決まり〈coding.md 6-4〉とずれる）。

### 6. 【中】「行ごとに1つの暗号文」だと、一覧でも話したこと（最大2万字）まで戻す

- **AD-35 の行**：`person_note` は中身の欄を「行ごとに1つの暗号文」。Open Questions 12 は「遅ければ、一覧の欄と本文を分けて戻すなど」。
- **実物**：一覧 `listNotes` は要約の列（名前・よみ・LINE の名前・見た目・タグ）だけを最大500行読む（`repository.ts`・`PERSON_LIST_MAX = 500`）。話したことは最大2万字（`person_note_talk_check`。UTF-8 で最大約60KB）。Cloud Run は 1 CPU・512Mi・60秒（`run.tf`）。1つの暗号文にすると、一覧を出すたびに全員分の本文を戻すことになり、検索は「すべて読む」ので上限もない。あとから2つに分けると、全行の包み直し（もう1回の移り方）になる。
- **直し方**：最初から「要約の暗号文（一覧に出す欄）」と「本文の暗号文（アカウント・話したこと・次に話したいこと）」の2つにする、と AD-35 に書く（ひもづけに欄の区別を入れる）。Open Questions 12 は「検索で本文まで戻す速さとメモリー」を測る問いに絞る。

### 7. 【低】タグの HMAC は要らない可能性が高い（漏れを減らせる）

- **実物と AD-35**：検索は「持ち主のメモをすべて読み、API で戻してから探す」。今の `tag_keys` が要るのは、DB でタグだけで絞る `searchNotes` の `arrayContains` だけ。戻してから探す形なら、タグの絞りも API でできる。一方で、タグごとの決まった HMAC は、同じ使う人の中で「同じタグを付けた人の数」を DB を読む人に見せる（AD-35 の Prevents「索引から中身が読み取れること」と少しぶつかる）。
- **直し方**：`tag_keys` は持たず、タグの絞りも戻してから行う形を先に考える。HMAC が要るのは、DB の一意で守る「手で書いた会った場の名前」だけになる。残すなら、残す理由（速さ）と漏れ（同じタグの数）を書く。

### 8. 【低】平文で残すものの一覧に、意味を表すものが2つ抜けている

- **実物**：
  - 交流会から作る会った場は、名前を暗号にしても、平文の `event_id` から event の表の名前（平文）が分かる（交流会が消えるまで）。どの交流会に行ったかも平文。
  - `person_note_meeting`（どの人とどの会った場で会ったかの組）は平文の表で、AD-35 の一覧に出てこない。
- **直し方**：「平文で残す」に `person_note_meeting` の組と、「交流会から作る会った場の名前は、交流会が残っている間は `event_id` から分かる」を書き足す（直さなくてよいが、隠せていないことを書いておく）。

### 9. 【低】そのほかの確かめ

- **バックアップ**：`infra/cloud_sql.tf` は `retained_backups = 7`・`retention_unit = "COUNT"`・毎日 03:00 UTC（日本時間12時）・`point_in_time_recovery_enabled = false`。「7日分」はほぼ正しいが、正確には「毎日1回の7回分」。PITR が切なので WAL は残らず、「バックアップの中では戻せる」「消えるまでの日数は今と同じ」は合っている。直すなら「7回分（毎日1回）」。
- **移り方の 1**：平文の `name_key` を null にできるようにする間、古い行（`name_key` の一意）と新しい行（HMAC の一意）が別々の索引で守られ、手で書いた会った場が二重にできうる。「HMAC の列と一意の索引は、一度だけの処理で古い行の HMAC を埋めてから作る」順を、仕様の宿題として書く。
- **KEK を替える処理**：DEK を包み直す処理は、全員の DEK を平文で扱う（＝中身を開ける力を持つ）。「定時の処理・手で流すスクリプトに作らない」と両立させるなら、「使う人が次に person の窓口を呼んだときに、古い版の `person_key` だけを包み直す」と書くのがよい。そのときは来ない人の分が残り、古い版を束から外せない、と書き添える（Threads は「延長で包み直され最長60日」で外す。`infra/README.md` 9 の 3）。
- **`TOKEN_ENCRYPTION_KEYS` の用途**：AD-35 は「外のサービスのトークンの鍵」と書くが、今は組織の招待の札の写しにも使っている（`specs/suite/001-organization/spec.md`）。分ける理由は変わらないので、書き方だけ「ほかの用途の鍵」でよい。
