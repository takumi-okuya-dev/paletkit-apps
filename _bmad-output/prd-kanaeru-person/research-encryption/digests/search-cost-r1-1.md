# ダイジェスト：暗号のまま検索と費用（D3・1回目・係1）

見た日：すべて 2026-11-29。

## 先に断ること

- Google Cloud の料金ページ（KMS・Secret Manager）は、WebFetch では本文が取れず、タイトルだけが返った。
  - 値段は検索結果の抜粋から取ったもの。料金ページの本文と照らせていない。
- 予算（15回）を使い切った。次のものは読めていない。
  - Joplin・Proton・MiniSearch の公式の説明
  - Node.js の AES-GCM の速さ

## 主張

### A. 暗号のまま検索

1. **blind index の作り**：平文のキーつきハッシュ（HMAC など）を、暗号文と別の列に置く。索引の鍵は暗号の鍵と分け、DB には渡さない。
   - 出典：https://paragonie.com/blog/2017/05/building-searchable-encrypted-databases-with-php-and-sql
   - 発行：Paragon Initiative・2017-05-25
   - 確からしさ：high・crypto-expert（原典だが、2年以内という条件より古い）
2. **完全一致だけ**：blind index で探せるのは完全一致だけ。大文字と小文字のような違いでもハッシュが変わる。
   - 出典：1 と同じ・high
3. **漏れること**：
   - DB だけを見る攻撃者にも、どの行が同じ値か（同じ値の判定）と、その頻度が分かる。
   - 平文を入れられる攻撃者は、値を順に試して索引と突き合わせられる。この攻撃は、HMAC のほうが Argon2 より現実的。
   - 機密の高いデータには、HMAC より PBKDF2・scrypt・Argon2 を勧めている。
   - 出典：1 と同じ・high
4. **索引を短く切る**：16・32・64 bit に切り詰め、Bloom filter のように使える。
   - 一致したら「たぶん一致」なので、候補を戻して確かめる。一致しなければ「確実に違う」。
   - 出典：1 と同じ・high
5. **部分一致用の索引**：目的ごとに別の鍵の索引を、別の表に置く。
   - 平文の一部から作った索引は、本当の値を漏らしうる。値の種類が少ないデータでとくに危ない。必要なときだけ作る。
   - 出典：1 と同じ・high
6. **AWS の beacon**：
   - 切り詰めた HMAC のタグ。切らない HMAC は値と1対1なので、頻度の分布が残り、頻度の分析で攻撃される。
   - 和らげ方：切り詰めてわざと衝突させる。区画（partition）の番号を混ぜる。区画を N 個にすると、1回の検索に N 回の問い合わせが要る。
   - 出典：https://docs.aws.amazon.com/database-encryption-sdk/latest/devguide/beacons.html
   - 発行：AWS・日付は不明
   - 確からしさ：high・official-docs
7. **AWS の beacon は等しいかだけ**：
   - 部分一致の代わりは virtual field（値の一部を切り出した仮の欄。決まった区切りの部分の一致）。
   - 任意の部分文字列の検索は書かれていない。
   - 出典：6 と同じ・high
8. **n-gram の blind index の弱さ**：直接分析した資料は見つからなかった。
   - 推論（確かめていない）：3 と 6 から、n-gram の頻度が漏れる。日本語の2文字ずつの組は種類が限られ、とくに弱いはず。
9. **Standard Notes**：サーバーは「値を保存して返すだけの入れ物」で、データを読めない・戻せない。検索の仕組みは書かれていない。
   - 出典：https://standardnotes.com/help/security/encryption
   - 発行：Standard Notes・日付は不明
   - 確からしさ：medium・official-docs
10. **Notesnook の暗号**：端末の上で XChaCha20-Poly1305 と Argon2 を使う。v3.0 から、端末の中でも暗号にした。
    - 出典：https://blog.notesnook.com/introducing-notesnook-v3
    - 発行：Notesnook・日付は不明
    - 確からしさ：medium・official-docs
11. **Notesnook の検索**：オフラインで見る・直す・検索ができる。v3.2 で検索をよくした。
    - 出典：https://alternativeto.net/news/2025/6/notesnook-3-2-released-with-improved-search-archiving-streamlined-importing-and-more（AlternativeTo・2025-06）
    - 出典：https://www.androidauthority.com/notesnook-open-source-notes-app-hands-on-3682208/（Android Authority・日付は不明）
    - 確からしさ：medium・community
    - 推測：端末で戻して探している。索引の作りの公式の説明は見つからない。
12. **FlexSearch**：npm の説明で、中国語・韓国語・日本語の文字の種類に対応すると書いている。n-gram かどうかは確かめていない。
    - 出典：https://npmjs.com/package/flexsearch
    - 確からしさ：low
13. **日本語の索引の分け方**：
    - n-gram は、重なった2文字ずつを索引にする。辞書で分けると一致を取りこぼすことがある。
      - 出典：https://www.ibm.com/support/knowledgecenter/en/ssw_ibm_i_72/rzash/omniz_ngramseg.htm（IBM）
      - 確からしさ：medium
    - n-gram の索引は膨らみやすい。
      - 出典：https://www.elastic.co/blog/how-to-implement-japanese-full-text-search-in-elasticsearch（Elastic）
      - 確からしさ：medium

### B. 費用（検索結果の抜粋から。料金ページの本文は読めていない）

14. **Cloud KMS の暗号の操作**：AES-256・HMAC・RSA 2048 は1万回あたり $0.03。RSA 3072/4096・楕円曲線は1万回あたり $0.15。
    - 出典：https://cloud.google.com/kms/pricing
    - 抜粋の日付：2025-03-17
    - 確からしさ：medium・pricing（3か月以内という条件を満たさない）
15. **Cloud KMS の無料枠**：
    - Autokey の鍵の版での操作だけ、月1万回が無料。Autokey の鍵の版は、月100個まで無料。
    - ふつうの鍵には無料枠がないように読める。
    - ローテーションは無料。暗号にし直すと、操作として数える。
    - 出典：14 と同じ・medium
16. **Cloud KMS の鍵の版の月額**：段階制で1時間単位で数える。今の値は読めなかった。
    - 計算例に「500版 × $0.06 = $30」があったが、古い可能性がある。
    - 確からしさ：low
17. **Secret Manager の無料枠**：有効な版が月6個まで、アクセスが月1万回まで。管理の操作は無料。
    - 出典：https://cloud.google.com/secret-manager/pricing
    - 確からしさ：medium・pricing
18. **Secret Manager の無料枠を超えた分**：
    - 有効な版は、1版・1ロケーションあたり月 $0.06。アクセスは1万回あたり $0.03。
    - Enabled と Disabled の版は、どちらも有効な版として数える。
    - ローテーションの通知は月3回まで無料で、超えると1回 $0.05。
    - 出典：https://cloud.google.com/secret-manager/pricing?hl=pt-BR
    - 確からしさ：medium
    - 注：アクセスの値段は版によって食い違う。$0.06/1万回は、Parameter Manager のものらしい。
19. **無料枠の告知**：公式ブログに、Secret Manager に無料枠を加えた記事がある。本文は読んでいない。
    - 出典：https://cloud.google.com/blog/products/identity-security/google-cloud-secret-manager-adds-free-of-charge-tier-and-more
    - 確からしさ：low

## 手がかり

- 料金ページは、ブラウザで直接読む（KMS のソフトウェア鍵の月額・Autokey でない鍵の無料枠）。
- CipherSweet の公式の説明（compound・fuzzy の索引、索引を何 bit にするかの計算）。
- AWS の searchable-encryption のページ（beacon を作ってよい欄の条件）。
- Notesnook・Standard Notes のソースコード（端末の中の検索の作り）。
- Quartz のコミット：FlexSearch で、CJK を1文字ずつ分ける例。
- classmethod：日本語のキーワード検索には trigram を選ぶ、という解説。

## 見つからなかったもの

- 料金ページの本文。KMS のソフトウェア鍵の今の月額。
- Standard Notes・Notesnook の検索の作りの公式の説明。
- Joplin・Proton の検索。MiniSearch・Lunr の日本語と速さ。
- n-gram の blind index の分析。
- サーバーで戻してから探す形の資料。
- Node.js の AES-GCM の速さ。
