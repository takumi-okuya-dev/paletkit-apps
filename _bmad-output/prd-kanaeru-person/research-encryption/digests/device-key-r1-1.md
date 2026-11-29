# ダイジェスト：端末だけの鍵の現実（D2・1回目・係1）

見た日：すべて 2026-11-29。予算（15回）を使い切った。中身を読んだ情報源は7件で、残りは検索結果の要約から。

## 主張

### 1. WebAuthn の PRF 拡張の対応状況

- **C1**：iOS/iPadOS 18以上の Safari 18以上は、iCloud キーチェーンのパスキーで PRF を取れる。
  - iOS の Chrome・Firefox も中身は WebKit なので同じ。
  - iOS 18.0〜18.3 には、別の端末から認証するときにデータが消えかねないバグがあった。18.4以上では動くとされる。
  - 出典：https://www.corbado.com/blog/passkeys-prf-webauthn
  - 発行：Corbado・2025-04-16（2026-09-29 更新。表は2026年8月時点）
  - 確からしさ：medium・vendor-blog
- **C2**：Safari 18以上（macOS 15・iOS 18・iPadOS 18）は、内蔵の認証器で PRF に対応する。Android 14以上の Chrome 116以上は、Google パスワードマネージャーのパスキーで PRF を使える。
  - 出典：https://github.com/kummahiih/private-circle/blob/main/docs/WEBAUTHN_PRF_SUPPORT.md
  - 発行：2026-08 時点
  - 確からしさ：medium・community
- **C3**：Android の Chrome・Edge・Samsung Internet が最も広く対応している。Google パスワードマネージャーのパスキーは、すべて PRF に対応する。Android の Firefox は 149（2026年3月）から。
  - 出典：Corbado・medium
- **C4**：macOS 15以上の Safari 18以上・Chrome 132以上・Firefox 139 は、iCloud キーチェーンのパスキーで PRF に対応する。
  - 出典：C1 と C2 の2つで合っている
  - 確からしさ：medium〜high
- **C5**：Windows 10 は対応していない。
  - Windows 11 は、2026年2月の更新（24H2 はビルド 26100.7840以上、25H2 は 26200.7840以上）のあと、Windows Hello で PRF を取れる。
  - Chrome・Edge は 147以上で、作るときにも PRF が返る。Firefox は 148以上。
  - 出典：Corbado（private-circle も同じ趣旨）・medium
- **C6**：認証器ごとの違い。
  - iCloud キーチェーンと Google パスワードマネージャーは、作るときに求めていなくても、認証のときに PRF を返す。
  - Chrome のプロファイルの認証器は、PRF に対応しない。
  - Microsoft パスワードマネージャーは、作るときは返すが、認証のときに `NotAllowedError` で失敗する。
  - Samsung Pass は、作るときは返さず、次の認証から返す。
  - 出典：Corbado・medium（標本が少ない）
- **C7**：「PRF に対応しているか」を答える仕組みの値は当てにならない。実際に呼んで、値が返るかで判断する必要がある。
  - 出典：Corbado・medium
- **C8**：QR で別の端末のパスキーを使うとき（ハイブリッド）の PRF について、情報源が食い違う。
  - Apple のフォーラム：macOS 15.0.1 の Safari 18.0.1 で返らなかった。Safari 18.4 でも同じという報告がある。
  - Corbado の表：iOS 18.4以上のハイブリッドは「動く」。
  - 出典：https://developer.apple.com/forums/thread/774112
  - 確からしさ：low〜medium（今の版で直ったかは確かめていない）
- **C9**：Safari で外付けのセキュリティキーを使うと、PRF に不具合がある（WebKit bug 311099・2026年3月）。内蔵の Touch ID・Face ID は影響を受けない。
  - 出典：https://bugs.webkit.org/show_bug.cgi?id=311099
  - 確からしさ：medium（要約から）
- **C10**：同じパスキー・同じ salt なら、PRF の値は決まって同じになる（high）。
  - 同期したパスキーで、別の端末でも同じ値が出るかを明記した一次の資料は、得られなかった（確かめていない）。
  - 出典：Corbado。Bitwarden https://bitwarden.com/blog/prf-webauthn-and-its-role-in-passkeys/（2025-02-05）

### 2. LINE アプリの中のブラウザ

- **C11**：iOS 26.6・LINE 26.12.1 の LINE の内蔵ブラウザでは、パスキーが使えなかった。
  - `PublicKeyCredential` はあるが、`isUserVerifyingPlatformAuthenticatorAvailable()` は false を返す。`credentials.get()` は約4ミリ秒で `NotAllowedError` になり、画面には何も出ない。
  - 回避策は、URL に `openExternalBrowser=1` を付けて外のブラウザで開くこと。ただし「LIFF には当てはまらない」と書いている。
  - LIFF と Android は試していない。
  - 出典：https://dev.to/sp0033212000/passkeys-in-in-app-browsers-the-api-is-there-but-it-wont-work-3m9a
  - 発行：2026-10 ごろ
  - 確からしさ：medium・community（1件の実測）
- **C12**：アプリの中のブラウザは、WebAuthn を止めて、はっきりした誤りを出さずに失敗することが多い。見分けて、外のブラウザへ送るのがよいとされる。
  - 出典：https://mojoauth.com/blog/known-broken-passkey-combinations-and-workarounds（2026-07 ごろ）
  - 確からしさ：low〜medium
- **C13**：LIFF の関数。
  - `liff.isInClient()` は、LIFF のブラウザの中で true になる。
  - `liff.openWindow({ external: true })` で、外のブラウザを開ける。
  - LINE の公式の文書に、WebAuthn の記述は見つからなかった。
  - 出典：https://developers.line.biz/en/reference/liff/
  - 確からしさ：medium

### 3. 実際のサービスの作り

- **C14**：Bitwarden は、Web の保管庫と Chromium 系の拡張機能で、パスキーでの解錠に対応する。
  - パスキーごとに「暗号に使う」設定が要り、ブラウザと認証器の両方が PRF に対応していなければならない。
  - macOS では、Web の保管庫に Chromium 系のブラウザが要る。PRF が使えないときは、マスターパスワードか PIN に戻る。
  - 出典：https://bitwarden.com/help/login-with-passkeys/
  - 確からしさ：medium〜high・official-docs
- **C15**：Corbado の測定。
  - Bitwarden がほかのサイトへ PRF を返す率は、iOS・Safari で0%、Android で29%。
  - Dashlane は、自社の保管庫には PRF を使うが、ほかのサイトには返さない。
  - 出典：Corbado・medium
- **C16**：WebAuthn L3 の共同編集者 Tim Cappalli が、PRF を暗号の鍵に使うと「なくしたときの被害が計り知れなく大きくなる」と警告した。
  - おすすめの作り：
    - データの鍵（DEK）でデータを暗号にする。
    - パスキーごとに、PRF の値から HKDF で鍵を包む鍵（KEK）を作り、DEK を包む。包んだ DEK を、いくつもサーバーに置く。
    - PRF の値をそのまま鍵にしない。salt を固定しない。認証器1つを前提にしない。
  - 使う人が整理のつもりでパスキーを消し、メモを失う例がある。W3C で `prfUsageDetails` が提案されている。
  - 出典：https://lilting.ch/en/articles/passkeys-prf-extension-encryption-risk（2026-02-28、2026-08-05 更新）
  - 確からしさ：medium（原典は確かめていない）
- **C17**：Proton の回復の作り。
  - 回復フレーズは端末で作り、サーバーには照合用の値だけを置く。鍵の写しを包む「2つめのパスワード」として働く。
  - 回復ファイル（暗号にした鍵の控え）もある。
  - 鍵を開けられなくなると、データはすべて読めなくなる。
  - 出典：https://proton.me/blog/data-recovery-end-to-end-encryption
  - 確からしさ：medium（要約から）
- **C18**：Notesnook はサーバーで開けない。回復は、回復キーかバックアップのファイルに頼る。Inkdrop も、パスワードを忘れたら戻せないと書いている。
  - 出典：https://notesnook.com/help/recovering-your-account
  - 出典：https://docs.inkdrop.app/reference/recover-password
  - 確からしさ：medium（要約から）

### 4. ブラウザで暗号を扱うときの落とし穴

- **C19**：Safari 17以上の保存の決まり。
  - 初めは「消えてもよい」扱いで、ディスクが足りないとき・容量を超えたとき・長く使われないときに、最後に使ったのが古いサイトから消される。「長く」の日数は書かれていない。
  - `navigator.storage.persist()` で「消さない」扱いを頼める。認めるかは WebKit が決め、ホーム画面のアプリかどうかも材料になる。
  - 容量は、ディスクの60%まで。
  - 出典：https://webkit.org/blog/14403/updates-to-storage-policy/
  - 発行：2023-08-10
  - 確からしさ：high（古い）
  - 「7日で消える」は、この記事では確かめられなかった。
- **C20**：HTTPS は通り道を守るが、サーバーが配るコードが本物かは守らない。これが Web の E2E の弱さ。
  - 対策の試み：WEBCAT（FPF）・WhatsApp Web の Code Verify（Meta と Cloudflare、2022-03-10）・Mozilla の「Trustworthy JavaScript for the Open Web」（2026-05）。
  - 出典：https://freedom.press/tech/news/introducing-webcat-web-based-code-assurance-and-transparency/
  - 出典：https://engineering.fb.com/2022/03/10/security/code-verify/
  - 出典：https://hacks.mozilla.org/2026/05/trustworthy-javascript-for-the-open-web/
  - 確からしさ：medium（要約から）

## 手がかり

- Mozilla Hacks（2026-05）と、Cloudflare の JavaScript を信頼できるものにする案。
- Android の LINE の内蔵ブラウザと LIFF で、パスキーが動くか（実機で確かめる）。
- 同期したパスキーの PRF の値が、端末をまたいで同じか（仕様と Apple・Google の文書）。
- Corbado の PRF デモ：https://webauthn-passkeys-prf-demo.explore.corbado.com/
- WebKit bug 314934。`prfUsageDetails`。

## 見つからなかったもの

- Apple・Chrome の公式の対応状況のページ。
- LINE の公式の、WebAuthn の記述。
- 1Password・Dashlane・Standard Notes の公式の作り。
- 「Safari が7日で消す」が IndexedDB に当てはまるか。
- Argon2 の WASM。
- 回復コードをなくす率。鍵をなくした声のまとまった資料。
