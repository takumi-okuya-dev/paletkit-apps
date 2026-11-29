# ダイジェスト：2回目（まとめ役が自分で確かめたもの）

見た日：すべて 2026-11-29。

## 料金（公式の料金ページの本文を curl で取り、読んだ）

- **R2-1**：Cloud KMS の鍵の版（SOFTWARE の保護レベル）。
  - 対称の AES-256 と HMAC、RSA 2048 は $0.000082192/時（月にすると約 $0.06）。HSM は $0.001369863/時。
  - 暗号の操作は、SOFTWARE と HSM が1万回あたり $0.03。管理の操作は無料。消した鍵の版は無料。
  - 無料枠は、Cloud KMS Autokey で作った鍵だけに、決まった上限まで。
  - 出典：https://cloud.google.com/kms/pricing?hl=en
  - 確からしさ：high・pricing（係1の主張14〜16を確かめ、月額を補った）
- **R2-2**：Secret Manager。
  - 有効なシークレットの版は、月6個まで無料。それを超えると $0.000082192/時（月にすると約 $0.06）。
  - アクセスの操作は、月1万回まで無料。それを超えると1万回あたり $0.03。管理の操作は無料。
  - ローテーションの通知は月3回まで無料で、超えると1回 $0.05。
  - $0.06/1万回のアクセスは Parameter Manager のもの（係1の主張18の食い違いはこれで解けた）。
  - 出典：https://cloud.google.com/secret-manager/pricing?hl=en
  - 確からしさ：high・pricing

## 委員会の注意喚起（PDF の本文を読んだ）

- **R2-3**：令和6年3月25日の注意喚起「クラウドサービス提供事業者が個人情報保護法上の個人情報取扱事業者に該当する場合の留意点について」。
  - 不正アクセスの事案で、委員会は、クラウドサービス提供事業者が委託を受けて個人データを取り扱う個人情報取扱事業者に当たると判断した。
  - 判断の考慮要素は、次の3つ。
    - ①利用規約で、事業者が保守・運用上必要と判断すれば、データを「監視、分析、調査等必要な行為を行うことができる」とし、特定の場合に使えることになっていた。
    - ②「保守用 ID を保有し、クラウドサービス利用者の個人データにアクセス可能な状態であり、取扱いを防止するための技術的なアクセス制御等の措置が講じられていなかったこと」。
    - ③確認書を取り交わしたうえで、実際に個人データを取り扱っていた。
  - Q7-53 の基準（契約条項と適切なアクセス制御）を、そのまま引いている。
  - この文書の「クラウドサービス利用者」は、個人情報取扱事業者のこと。
  - 出典：https://www.ppc.go.jp/files/pdf/240325_alert_cloud_service_provider.pdf（一覧：https://www.ppc.go.jp/news/careful_information/240325_alert_cloud_service_provider）
  - 発行：個人情報保護委員会・2024-03-25
  - 確からしさ：high・regulator-text

## 同期したパスキーの PRF の値（検索の結果。Apple の公式の文書ではない）

- **R2-4**：iCloud キーチェーンで同期したパスキーの PRF の値が、端末によって違うという報告がいくつもある。
  - 例：iPhone から Mac は違い、Mac から iPhone は合う。同じ端末か、ハイブリッドかで違う。
  - Apple のシステムエンジニアが、2025年のスレッドで「バグで、ハイブリッドの値はその場の値と合うべき」と書いた。
  - iPhone 同士の不一致は、iOS 18.4以上で直ったという報告がある。
  - 一方で、iOS 26 で作ったパスキーの値を iOS 18.6.2 で出せなかった、というもっと新しい報告もある。
  - 出典：https://developer.apple.com/forums/thread/822523
  - 出典：https://developer.apple.com/forums/thread/774111
  - 出典：https://developer.apple.com/forums/thread/764730
  - 確からしさ：medium・community（Apple の公式のフォーラムだが、報告は一部の人のもの）
- **R2-5**：第三者の対応表は、iCloud キーチェーンを「iOS/iPadOS 18.4以上・macOS 15.4以上で、同期しても値が合う」としている。
  - PRF の値は HKDF を通してから鍵に使う。作るときと使うときで、本人の確かめ（user verification）の設定をそろえる。
  - 出典：https://raw.githubusercontent.com/DeOrganized/stacks-passkey-wallet/HEAD/docs/prf-support-matrix.md
  - 確からしさ：low〜medium・community
