# 事業性：B13 日記アプリ

調べた日：2026-11-29。数字・規約には出典と確認日を付けた。
- **確かめ済み**＝2つ以上のページで一致したもの。
- **要確認**＝1つのページだけ、または食い違いがあるもの。
- **抜粋のみ・要確認**＝ページを開けず、検索の抜粋だけで見たもの。

法律の部分は論点の整理で、法的な助言ではない。**全部、専門家（弁護士・弁理士など）の確認が前提**。

持ち主の言葉：日々の考え事の整理や思ったことを書くところ。それをAIエージェントのMCPなどで取り込めると良い。思考の整理や自己分析などがあればいい。MBTIや恋愛タイプ診断のように、流行りのものも取り入れられたらおもしろい。生成AIで人間自身の文章力が落ちていくことが懸念される。それを解決していきたい。

読み方【仮決め】：
- AI は代わりに書かない。問いかけと振り返りだけをし、書くのは本人。
- 書いたものは、使う人自身の AI エージェントから MCP で読める。
- 性格タイプは**アプリの中で診断しない**。ほかで受けた結果（例：16Personalities の「INFP」、ラブタイプ16の結果）を保存し、会話のネタとして見せる・共有する（持ち主からの追加の前提）。

前提の材料：[事業性の共通の部分](../business-viability.md)（土台の費用・決済の手数料・損益分岐の考え方・値付けの案・特定商取引法など）。ここでは共通の数字をくり返さず、B13 に当てはめた結果だけを書く。

**結論（先に）**
- **生成AIに置きかえられる危うさ：中**。「問いかけてくれる相手」だけなら、ChatGPT のプロジェクト（無料プランでも使える）に「代わりに書かず、質問だけして」と指示すれば作れる。危うさは高い。残るのは、①日付つきの本人の文章がたまる場所、②書く習慣の仕組み、③**どの AI にも渡せる、自分の言葉の記録**（AI の記憶は会社ごとに閉じている）、④交流会・LINE とのつながり。
- **お金**：アプリの中で安い AI（Claude Haiku 5.5・gpt-5-nano など）に1日1回問いかけさせても、1人あたり月**約1〜3円**。中くらいの型でも月**約5〜8円**。費用の足かせは AI ではない。ただし、何往復も話す使い方だと月100円を超える型もあるので、回数の上限が要る。MCP で使う人の AI に読ませる形なら、AI の費用は使う人もち。
- **思わぬ費用**：毎日の LINE のリマインドを公式アカウントで送ると、1人で月30通。無料の200通は**6人分**で尽きる。
- **値付け**：似たアプリは muute が月750円・年5,000円、Day One は年$49.99〜74.99、Rosebud は月$12.99（無料プランを2026年9月末でやめた）。単独で売るより、**スイートの中の1本**がすすめ【仮決め】。
- **法律で気をつける点**：「MBTI」は登録商標で、日本MBTI協会は「16Personalities は MBTI ではない」と強く言っている。**16Personalities の結果を「MBTI」と呼ばない**。画面の言葉は「性格タイプ（16タイプ）」にする。16Personalities とラブタイプ16の**タイプの名前の一覧・説明文・イラストは、アプリに入れない**（どちらも無断の商用利用を禁じている）。本人が自分で入れた文字だけを保存して見せる。日記には病歴・信条・他人の情報が書かれうるので、外国の AI に送るときの扱いは専門家確認。

---

## 1. 生成AIに置きかえられないか

### 1-1. 汎用AIの「覚える」「まとめる」機能（公式のヘルプで確認）

| 製品 | 機能 | プラン | 出典・確認日・状態 |
|---|---|---|---|
| ChatGPT | 保存したメモリ：本人が頼んだこと・役に立つと判断したことを覚える。チャット履歴の参照：過去の会話から関係のあるものを使って答えを合わせる | ヘルプは「プラン・地域・端末で違う」とだけ書く | [OpenAI ヘルプ：Memory in ChatGPT](https://help.openai.com/en/articles/8590148-memory-in-chatgpt)（2026-11-29）。共通の部分の 1-1 でも同じ機能を確認済み → **確かめ済み**（機能があること）。プランごとの範囲は**要確認** |
| ChatGPT | プロジェクト：チャット・ファイル・指示をまとめ、その中で文脈を使い回す。プロジェクトだけの記憶にもできる | **Free・Go・Plus で使える**。ファイルは Free が5個、Go・Plus が25個まで | [OpenAI ヘルプ：Projects in ChatGPT](https://help.openai.com/en/articles/10169521-projects-in-chatgpt)（2026-11-29）**要確認**（1ページ） |
| Claude | メモリ：話しながら話題ごとに覚え、次の会話に持ちこす。プロジェクトごとに別の記憶 | **Free・Pro・Max・Ultra で初めからオン** | [Claude ヘルプ：chat search and memory](https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context)（2026-11-29）**要確認**（1ページ。第三者の解説も同じ内容：[ai-toolbox](https://www.ai-toolbox.co/claude-management-and-productivity/claude-memory-how-it-works-2026)・抜粋のみ） |
| Claude | 過去のチャットの検索 | **有料プランだけ** | 同上 |
| Gemini | 過去のチャットの記憶：チャットを参照して本人をより深く理解する | 18歳以上・個人のアカウント・アクティビティの保存がオン。**Gem と Gemini Live では使えない**。日本が対象かはページに書かれていない | [Gemini ヘルプ（日本語）](https://support.google.com/gemini/answer/16598469?hl=ja)（2026-11-29）。Gem で使えない点は第三者の解説とも一致 → **確かめ済み**。日本で使えるかは**要確認** |

**読み取り**：
- 3社とも、**無料でも「覚えている相手」に話す形**ができる。
- ChatGPT のプロジェクトに「日記の相手。代わりに書かず、毎回3つ質問して」と指示を置けば、muute の問いかけに近いものが**無料で**作れる。
- ただし、どの記憶も**要約・話題の断片**で、日付つきの本文の束ではない。会社をまたいで持ち運べない。

### 1-2. 自分の記録を AI エージェントに渡す道（MCP）

| 製品 | 自分で用意した MCP サーバーをつなぐ | 出典・確認日・状態 |
|---|---|---|
| Claude | **Free・Pro・Max・Ultra・Team・Enterprise で使える**。Free は1つまで | [Claude ヘルプ：custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)（2026-11-29）。Free が1つまでの点は第三者の解説とも一致 → **確かめ済み** |
| ChatGPT | 書き込みまでできる完全な MCP は **Business・Enterprise/Edu だけ**。**Pro は読む（read/fetch）だけ**。Free・Go・Plus は**ヘルプに書かれていない** | [OpenAI ヘルプ：custom MCP servers](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)（2026-11-29）**要確認**。第三者の解説はプランの範囲が食い違う（[coworker.ai](https://coworker.ai/blog/chatgpt-mcp)・抜粋のみ） |
| Gemini（アプリ） | 調べた範囲では見つからなかった | **要確認** |

**読み取り**：
- 「書いた日記を自分の AI に読ませる」は、**今いちばん素直に使えるのは Claude**（無料でも1つつなげる）。
- ChatGPT の個人向けのプランでは、自前の MCP をつなげるかがはっきりしない。ChatGPT の中から呼ばれる形（Apps SDK・プラグインとして公開）は、共通の部分の 1-3 の「AI を入口にする道」と同じ論点（要確認）。
- PaletKit には MCP の認可（OAuth）の仕組みがすでにあるので、作る量は小さい。

### 1-3. 判定

| 機能 | 危うさ | 理由 |
|---|---|---|
| AI が質問して考えを引き出す | **高** | ChatGPT のプロジェクト・Claude のメモリに指示を書けば、無料で近いことができる |
| 書いたものの要約・感情の分析・自己分析 | **高** | 汎用 AI が得意なこと。muute・Rosebud・Day One Gold も同じ機能を売っている |
| 日付つきで本人の文章がたまり、検索・書き出しができる | **中** | AI の記憶は要約。ただし Day One・muute・メモアプリも同じことをする |
| 「AI は代わりに書かない」と約束する場所（本人の言葉だけが残る） | **中〜低** | 汎用 AI は頼めば代わりに書く。「書かない」を作りで守るのは、AI 会社の製品の向きと逆 |
| 自分の言葉の記録を、MCP で**どの AI にも**渡せる | **低〜中** | 各社の記憶は自社の中に閉じている。持ち運べる記録は AI 会社が作りにくい。ただし Notion・Obsidian など汎用のメモにも MCP がある |
| 書く習慣（毎日の問い・LINE の通知・連続日数） | **中** | ChatGPT にも決まった時刻のタスクがある（[B11 の事業性](../b11-trend-catchup/business.md) 2-1）。LINE で届くのは違い |
| ほかで受けた性格タイプを保存し、交流会の話のネタにする | **低** | 交流会という現場と LINE の共有が要る。AI は1人で使う |

**総合：中**。「AI が問いかける日記」として単独で売ると**高**。①本人の言葉だけの記録、②どの AI にも渡せる、③交流会・LINE、の3つを組み合わせたときだけ**中〜低**。

### 1-4. 「AI に聞けば済む」以上に要るもの

1. **たまる記録**：日付・本文・タグ。AI の記憶の要約ではなく、本人が書いた原文。
2. **本人が書く習慣**：書くのは本人。AI は問いだけ。文章を書く力を落とさない、という約束が売り。
3. **AI に渡せる自分の言葉**：MCP で読ませる。AI を乗りかえても記録は残る。
4. **交流会と LINE**：性格タイプや「最近考えていること」を、交流会で話すネタとして見せる。ここは PaletKit にしかない。

---

## 2. お金の計算

### 2-1. 安い AI の値段（100万トークンあたりの米ドル。入力／出力）

| モデル | 入力 | 出力 | 出典・確認日・状態 |
|---|---|---|---|
| OpenAI gpt-5-nano | $0.05 | $0.40 | [OpenAI Pricing](https://developers.openai.com/api/docs/pricing)（2026-11-29）。第三者の一覧（[requesty](https://www.requesty.ai/blog/openai-api-pricing) ほか・抜粋のみ）・共通の部分 2-2 と一致 → **確かめ済み** |
| Claude Haiku 5.5（入力10万トークン以下） | $0.10 | $0.50 | [Claude Pricing](https://platform.claude.com/docs/en/about-claude/pricing)・[Anthropic：Claude Haiku](https://www.anthropic.com/claude/haiku)（2026-11-29）→ **確かめ済み** |
| Gemini 2.5 Flash-Lite | $0.10 | $0.40 | [Gemini API Pricing](https://aistudio.google.com/docs/pricing)（2026-11-29）**要確認**（1ページ） |
| Gemini 3.1 Flash-Lite | $0.25 | $1.50 | 同上。第三者の一覧（[getapipulse](https://www.getapipulse.com/blog-gemini31-flash-lite-pricing.html) ほか・抜粋のみ）・共通の部分 2-2 と一致 → **確かめ済み** |
| OpenAI gpt-5-mini | $0.25 | $2.00 | [OpenAI Pricing](https://developers.openai.com/api/docs/pricing)（2026-11-29）。第三者の一覧と一致 → **確かめ済み** |
| OpenAI gpt-5.4-mini | $0.75 | $4.50 | 同上 **要確認**（1ページ） |
| Claude Haiku 4.5（高めの上限として） | $1.00 | $5.00 | [Claude Pricing](https://platform.claude.com/docs/en/about-claude/pricing)（2026-11-29）・共通の部分 2-2 と一致 → **確かめ済み** |

注意：
- Claude のバッチ（急がない処理）は半額。週の振り返りは急がないので、バッチに回せる（同じ出典）。
- Claude 4.7 以降の型は、新しい数え方で**同じ文が約3割多いトークン**になる（同じ出典）。Haiku 5.5 も当たるかは**要確認**。
- Gemini の**無料枠は「製品の改善に使う」**。有料枠は使わない（[Gemini API Pricing](https://aistudio.google.com/docs/pricing)、2026-11-29）。使う人が自分のキーを入れる仕組みで、無料枠のキーを入れると、日記が Google の改善に使われうる。画面で知らせる。
- OpenAI の API と Anthropic の商用の API は、初めの設定では学習に使わない（[OpenAI：Data controls](https://developers.openai.com/api/docs/guides/your-data)・[Anthropic Privacy Center](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training)、2026-11-29）。OpenAI は不正の見張りのため最大30日ログを残す（同じ出典）。

### 2-2. アプリの中で AI が問いかける場合の、1人あたりの月の費用

仮定【仮定】：
- 毎日の問いかけ：1日1回・入力2,000トークン（その日の文と、問いかけの指示）・出力300トークン（質問3つほど）。月30回。→ 月に入力6万・出力9,000トークン。
- 週の振り返り：週1回・入力1万（1週間分の日記）・出力800。月4回。→ 月に入力4万・出力3,200トークン。
- 為替は1ドル＝150円（共通の部分と同じ）。日本語は1文字が約1トークン前後。

| モデル | 毎日の問いかけだけ | ＋週の振り返り |
|---|---|---|
| gpt-5-nano | 約1.0円 | 約1.5円 |
| Gemini 2.5 Flash-Lite | 約1.4円 | 約2.2円 |
| Claude Haiku 5.5 | 約1.6円 | 約2.4円 |
| Gemini 3.1 Flash-Lite | 約4.3円 | 約6.5円 |
| gpt-5-mini | 約5.0円 | 約7.4円 |
| gpt-5.4-mini | 約12.8円 | 約19.5円 |
| Claude Haiku 4.5 | 約15.8円 | 約24.2円 |

計算の例（Claude Haiku 5.5・振り返りあり）：入力10万×$0.10＋出力1.22万×$0.50＝$0.0161 → 約2.4円。

**よく話す人**【仮定】：1日3回、それぞれ5往復（毎回の入力は平均4,000トークン・出力300）。月に入力180万・出力13.5万トークン。
- Claude Haiku 5.5：約37円。
- Gemini 3.1 Flash-Lite：約98円。
- gpt-5-mini：約108円（考える型で出力が3倍になると約189円）。
- Claude Haiku 4.5：約371円。

**読み取り**：
- 「1日1回の問い＋週の振り返り」なら、安い型で月**数円**。値付けをほとんど左右しない。
- 「AI と何往復も話す日記」にすると、中くらいの型で**月100〜200円**。月480円のスイートでは重い。
- **Rosebud は、新しい記憶の仕組みが「ずっと多くの資源を使う」ことを理由に、無料プランを2026年9月30日でやめた**（[Rosebud ヘルプ](https://help.rosebud.app/account/changes-to-the-free-plan)、2026-11-29）。会話型の AI 日記の費用が重いことを示している。
- 対策：問いは1日の回数を決める。往復は短く切る。振り返りはバッチにする。B13 の「AI は問いだけ」という方針は、費用の面でも合っている。

### 2-3. AI を使わず、MCP で使う人の AI エージェントに読ませる形

- AI の費用は**使う人もち**（使う人の ChatGPT・Claude の契約の中）。PaletKit の AI の費用は0円。
- PaletKit が払うのは、MCP の読み出しのリクエストと DB の分だけ。共通の部分 2-1 の仮定では、千人規模まで無料枠に収まり、超えても1人あたり月1円未満。
- 使う人が自分の AI のキーを入れる仕組み（すでにある）でアプリの中の問いかけを動かす形も、AI の費用は使う人もち。
- 弱み：Claude 以外では、個人のプランで自前の MCP をつなげるかがはっきりしない（1-2）。AI を使っていない人には価値が見えにくい（日本で生成 AI を使ったことがある人は26.7%、共通の部分 1-1）。

### 2-4. 損益分岐（何人で土台の費用を回収できるか）

置き方（共通の部分の3章と同じ）：Web 課金の手数料は4.3%（Stripe 3.6%＋定期課金0.7%）。消費税は計算に入れない。固定費は **A＝月2,000円**（今の土台のまま）・**B＝月6,000円**（DB を24時間動かすなど）。1人あたりの増える費用は、**安い型で月4円**（AI 約3円＋土台 約1円）、**高めの型で月26円**（Haiku 4.5 で約25円＋土台）【仮定】。

| 月額（税込） | 1人あたりの手取り（安い型） | A に要る人数 | B に要る人数 | 手取り月10万円＋B に要る人数 | 高めの型のときの B／10万円＋B |
|---|---|---|---|---|---|
| 300円 | 約283円 | 8人 | 22人 | 375人 | 23人／406人 |
| 480円 | 約455円 | 5人 | 14人 | 233人 | 14人／245人 |
| 750円（muute と同じ） | 約714円 | 3人 | 9人 | 149人 | 9人／154人 |
| 980円 | 約934円 | 3人 | 7人 | 114人 | 7人／117人 |

MCP の形（AI の費用0円）でも、人数はほぼ変わらない（例：480円で B に14人）。**AI の費用は損益分岐をほとんど動かさない**。

**LINE で毎日リマインドする場合の費用**：
- LINE 公式アカウントの無料プランは月200通（友だちの数×送った回数で数える）。ライトプランは月5,000円（税別）で5,000通（[LINEヤフー for Business](https://www.lycbiz.com/jp/service/line-official-account/plan)。共通の部分 5-8 から引用）。
- 1日1回のリマインドは1人で月30通。**無料は6人分まで**。ライトプランでも166人分。
- ライトプランを足すと、固定費が月6,000円→約11,500円になり、480円なら**26人**要る（共通の部分のシナリオC）。
- リマインドは、LINE のミニアプリの通知（サービスメッセージ）・Web のプッシュ・メールで出せないかを先に確かめる（サービスメッセージを決まった時刻の知らせに使えるかは**要確認**）。

### 2-5. 解約率の目安

| 目安 | 値 | 出典・確認日・状態 |
|---|---|---|
| 月額プランの最初の更新率（中央値） | 健康・フィットネス 57%（中ほどの半分は46〜68%）・仕事の道具 54%・ソーシャルと暮らし 42% | [RevenueCat：renewal rates by category](https://www.revenuecat.com/blog/growth/average-subscription-renewal-rates-by-app-category)（2026-11-29）**要確認**（ページの日付が2022年と表示され、本文は2026年の報告を引いている） |
| 年額プランの最初の更新率（中央値） | 健康・フィットネス 25%・仕事の道具 23%・ソーシャルと暮らし 25% | 同上 **要確認** |
| 解約の理由 | 「費用」が25〜45%、「あまり使わない」が26〜40%（どの分類も） | [RevenueCat State of Subscription Apps](https://www.revenuecat.com/state-of-subscription-apps)（抜粋のみ・要確認） |
| 消費者向けのサブスク全体 | 月6.77% | 共通の部分の3章（Recurly） |

**読み取り**：
- 日記アプリに絞った数字は見つからなかった。
- 月額の人の**4〜5割が最初の1か月でやめる**。日記は「書かなくなる＝やめる」なので、「あまり使わない」が効く。
- 計画では、共通の部分と同じ**月7〜10%**（最初の月はもっと高い）を置く。480円・月10%なら LTV は約4,500円。
- 続けてもらう鍵は、書く習慣（短い問い・通知）と、たまった記録の価値（振り返り・AI に渡せる）。

---

## 3. 値付けと課金の手段

### 3-1. 似たアプリの値段

| アプリ | 値段 | 出典・確認日・状態 |
|---|---|---|
| muute（日本・AI ジャーナリング） | プレミアム：**月750円・年5,000円・買い切り20,000円**（税込）。初回は14日間の無料体験。累計150万ダウンロード（2025年6月） | [PR TIMES（2025-06-04）](https://prtimes.jp/main/html/rd/p/000000030.000070478.html)（2026-11-29）。公式 FAQ・特商法の表記の抜粋（[muute FAQ](https://muute.jp/faq)・[muute 特商法](https://muute.jp/tokutei)、抜粋のみ）と一致 → **確かめ済み**。App Store の一覧には500円・980円・年6,000円なども並ぶという抜粋あり（**要確認**） |
| Day One | Basic 無料・**Silver 年$49.99・Gold 年$74.99**（年額だけ）。AI の機能（毎日のチャット・振り返りの要約と問い・深掘りの問い）は Gold だけ。AI には1日の上限がある | [Day One Pricing](https://dayoneapp.com/pricing/)（2026-11-29）。[Rosebud のブログ](https://www.rosebud.app/blog/top-6-ai-journaling-app-for-mental-wellness)の比較と一致 → **確かめ済み** |
| Rosebud（AI ジャーナル） | **Bloom 月$12.99・年$107.99**。**無料プランは2026年9月30日で終了**。どのプランにも週ごとの AI の上限 | [Rosebud のブログ](https://www.rosebud.app/blog/top-6-ai-journaling-app-for-mental-wellness)・[Dayora](https://www.dayora.ai/rosebud-pricing)（2026-11-29）→ **確かめ済み**。無料プランの終了は [Rosebud ヘルプ](https://help.rosebud.app/account/changes-to-the-free-plan) でも確認。公式の料金のページは開けなかった（404） |
| Reflection | 無料あり・Premium 月$8（年払いで月$5.75） | [Rosebud のブログ](https://www.rosebud.app/blog/top-6-ai-journaling-app-for-mental-wellness)（2026-11-29）**要確認**（競合の書いた1ページ） |
| Mindsera | 無料（AI なし）・Genius 月$10.75〜14.99 | 同上 **要確認** |
| ChatGPT Go／Plus | 月1,500円／月3,000円 | 共通の部分 4-1 |

**読み取り**：
- 日本の muute が**月750円**、海外の AI ジャーナルは**月$8〜13（約1,200〜2,000円）**。
- AI つきの日記は、無料をやめる・AI に上限を付ける流れ（Rosebud・Day One）。
- 月750円を超えると、ChatGPT Go（1,500円）と比べられやすい。

### 3-2. スイートか個別か

**すすめ：スイートの中の1本**【仮決め】。理由：
- 単独で売ると、muute（150万ダウンロード）と正面からぶつかる。muute のほうが機能が多い。
- 交流会・LINE・ほかのアプリ（人物メモ B7・受付 B2）とのつながりが強み。スイートでこそ効く。
- AI の費用が月数円なので、スイートの値段（共通の部分の案：月480円）に入れても赤字にならない。

無料と有料の分け方【仮決め】：
- **無料**：書く・読み返す・検索・性格タイプの保存と見せる・書き出し。
- **有料（スイート）**：AI の問いかけ・週の振り返り・MCP で自分の AI に読ませる・交流会での共有の機能。
- **自分の AI のキーを入れた人**は、アプリの中の問いかけを AI の費用なしで使える形も考える。

### 3-3. 課金の手段

共通の部分 4-4 と同じ：**最初は Web 課金（Stripe）**。LINE ミニアプリは使う場として、支払いは Web で。LINE のポリシーで外部の決済への誘導が許されるかは課金の前に確かめる（共通の部分の要確認のまま）。

---

## 4. 法律・規約・商標

### 4-1. 性格タイプを「保存して見せる・共有する」形（主な形）

**① 画面で「MBTI」という言葉を使ってよいか**
- 「MBTI」「Myers-Briggs Type Indicator」の商標と著作権は **Myers & Briggs Foundation** が持ち、The Myers-Briggs Company が世界での発行元（[Myers & Briggs Foundation：Permissions and Trademarks](https://www.myersbriggs.org/using-type-as-a-professional/mbti-permission-trademarks/)、2026-11-29）。米国の登録でも権利者は同じ財団（[Trademark Elite](https://www.trademarkelite.com/trademark/trademark-detail/76510940/MBTI)・抜粋のみ）→ 権利者は**確かめ済み**。古い資料には The Myers-Briggs Company 名義と書くものもある（[検索の結果](https://www.themyersbriggs.com/en-US/Support/-/media/Myers-Briggs/Files/Support/Trademark_Guidelines.pdf)・抜粋のみ）。
- 財団の決まり：MBTI の商標は**本物の MBTI の製品とサービスを指すときだけ**使う。名詞ではなく形容詞として使う（例：「the MBTI assessment」）。初めに ® を付ける（同じ出典）。
- **日本でも商標登録されている**と日本MBTI協会が書いている。協会は、16Personalities は MBTI と「質問も結果の出し方も全く異なる」とし、認定ユーザーでない人が「MBTI」の名前を使うことを問題にしている。商標権の侵害は損害賠償や刑事罰（商標法78条）の対象、と書く（[日本MBTI協会：16Personalities性格診断テストを「MBTI®」だと思って受けられた方へ](https://www.mbti.or.jp/attention/)、2026-11-29）。
- 日本の登録の中身（登録番号・権利者・区分・今も生きているか）は、J-PlatPat で引けなかった。第三者の商標検索に「MBTI」の登録第3096531号（1995年登録）のページがあるが、中身は読めなかった（[Toreru 商標検索](https://search.toreru.jp/homes/detail/?application_number=1992311514)、抜粋のみ）→ **要確認**。
- 商標の名前を、出所を示すためでなく説明のために使う場合は、商標権が及ばないことがある（商標法26条1項6号「需要者が何人かの業務に係る商品又は役務であることを認識することができる態様により使用されていない商標」、[条文の解説](https://www.shouhyou.com/ysao26.html)、2026-11-29）。ただし当てはまるかは場面ごとの判断で、**弁理士の確認が要る**。

**すすめ**【仮決め・専門家確認】：
- 画面・機能の名前・宣伝で「MBTI」を使わない。**「性格タイプ」「16タイプ」**と書く。
- 16Personalities の結果を「MBTI の結果」と呼ばない（協会がいちばん強く問題にしている点）。
- どうしても説明に出すなら「16Personalities などの性格タイプ（MBTI®とは別のもの）」のように、別物だと分かる書き方にし、商標の表示を付ける。文面は弁理士に確認する。
- 使う人が日記の本文や自由入力の欄に「MBTI」と書くのは、使う人の言葉。PaletKit が機能や宣伝の名前に使うのとは分けて考える（専門家確認）。

**② 16Personalities の結果のタイプ名・画像を表示・共有するときの権利**
- 16Personalities の規約（2025-09-09 更新）：
  - サイトと中身の知的財産は NERIS Analytics Limited（か許諾元）が持つ。
  - 事前の同意なしに「商用の目的で中身を複製・コピー・利用」してはならない。
  - 製品は「本人の個人的な利用のため（他人を選別・評価するためではない）」。
  - 有料のプロフィールを他人と共有してはならない。
  - 結果を他人に共有すること自体は、規約に直接の定めがない。
  （[16Personalities Terms](https://www.16personalities.com/terms)、2026-11-29 **要確認**（1ページ））
- タイプの枠組み（NERIS Type Explorer®）・タイプの説明・関連する中身は © NERIS Analytics Limited（[16Personalities for AI](https://www.16personalities.com/for-ai)、2026-11-29）。
- 16Personalities は NERIS Analytics Limited の登録商標と書く解説がある（[per-sonal.co.jp](https://per-sonal.co.jp/personalfile/media/job-suitability-diagnosis/difference-between-mbti-and-16personalities/)・抜粋のみ・要確認）。

**すすめ**【仮決め・専門家確認】：
- 保存するのは、**本人が入れた4文字（例：INFP-T）と、どこで受けたかの自由入力だけ**。
- 16Personalities の**キャラクターの画像・日本語のタイプの名前の一覧（例：「仲介者」）・説明文をアプリに入れない**。選ぶ画面も作らない（4文字の自由入力にする）。
- 画像を見せたいなら、PaletKit が自分で作った絵・色にする。
- 結果のページへのリンクを本人が貼るのはよい形に近い（中身を写さない）。
- 4文字の並び（INFP など）そのものに権利が及ぶかは、**専門家確認**。
- 規約の「他人を選別・評価するためではない」に合わせ、**タイプで人を絞り込む・相性で人を勧めるような機能は作らない**。

**③ ラブタイプ16の結果**
- 運営は株式会社ラブキャラ。サイトに「キャラクター、イラスト、名称、設定のすべてについて、無断転載・利用を禁じます」とある（[ラブタイプ16 公式](https://lovetype16.jp/)、2026-11-29）。
- 同社のプレスリリース（2025-12-05）は、「ラブキャラ」「ラブタイプ診断」「ラブキャラフレンズ」「各キャラクター名称」「各キャラクターイラスト」は**商標出願済み**、著作権は同社に帰属、無断の「転載・複製・改変・模倣・商用利用」を禁じる、と書く（[PR TIMES](https://prtimes.jp/main/html/rd/p/000000001.000172366.html)、2026-11-29）→ 2ページで一致、**確かめ済み**。登録まで進んだかは**要確認**。
- 運営会社を別の会社（メイカサブランカ株式会社）と書く個人のブログもある（[note](https://note.com/tuki15ikiro/n/nd59c67b63b2e)・抜粋のみ）。今の公式の表記はラブキャラ。

**すすめ**【仮決め・専門家確認】：16Personalities と同じ。**キャラクター名・イラスト・説明はアプリに入れない**。本人が入れた文字だけを保存して見せる。キャラクター名が商標になれば、画面の機能の名前（例：「ラブタイプ欄」）に使うのも避ける。「恋愛タイプ」のような一般の言葉にする。

**④ 共有の範囲（個人の情報は最小限）**
- 性格タイプは、初めは**本人だけに見える**。共有は本人が1件ずつ選ぶ。
- 交流会で見せるのは、名前の代わりに受付アプリの表示名＋タイプの文字だけ、のように**最小限**にする。日記の本文は共有しない。
- 共有した相手の端末に残ること（LINE に送った文字は消せない）を、共有の前に知らせる。
- 性格タイプは要配慮個人情報の列挙（人種・信条・社会的身分・病歴など）には当たらないと読める（4-4）。ただし、日記の本文と結びつけて見せない。

**⑤ アプリの中で診断を作る形（やらないなら不要になる危うさ）**
- MBTI の質問は、発行元の書面の許可なく複製できない（[Myers & Briggs Foundation](https://www.myersbriggs.org/using-type-as-a-professional/mbti-permission-trademarks/)）。16Personalities・ラブタイプ16の質問も、規約・告知で商用の利用を禁じている（②③）。
- 作るなら、**パブリックドメインの IPIP の質問**（「コピー・編集・翻訳・どんな目的にも、許可なく無料で使える」、[IPIP 公式](https://ipip.ori.org/)・[Wikipedia](https://en.wikipedia.org/wiki/International_Personality_Item_Pool)、2026-11-29 **確かめ済み**）で、オリジナルの型を作る道がある。
- 今回の形（診断しない）なら、この論点は**要らない**。

### 4-2. 「診断」という言葉・心の状態の言い方

- プログラムが医療機器に当たるかは、**表示・説明資料・広告で示した使用目的とリスク**で決まる。同じ機能でも、使用目的が違えば判断が違いうる（[厚生労働省「プログラムの医療機器該当性に関するガイドライン」令和3年3月31日・令和5年3月31日一部改正（PMDA 掲載）](https://www.pmda.go.jp/files/000240233.pdf)、2026-11-29）。
- 同じガイドラインは、使う人が自分の健康記録を保存・管理・表示するプログラム（時系列の表示・統計の数値を含む）を、医療機器に当たらない典型の例に挙げる（同上）。
- 弁護士の解説も、「診断」ではなく「記録と一般的な助言」に絞ると当たりにくく、宣伝で「このアプリで病気を見つける」のような言い方をすると医療機器とみなされうる、と書く（[埼玉弁護士会の解説（2026-02-02）](https://www.saitama-bengoshi.com/oyakudachi/20260202-25/)、2026-11-29）→ 考え方は2ページで一致、**確かめ済み**。
- 承認のない医療機器の広告は、薬機法68条で禁止される（[検索の結果の解説](https://www.saitama-bengoshi.com/oyakudachi/20260202-25/) ほか・条文の原文は未確認、**要確認**）。
- 医療の広告の規制（医療法6条の5・医療広告ガイドライン）は、医業・病院・診療所に関する広告が対象（[厚生労働省の資料](https://www.mhlw.go.jp/file/05-Shingikai-10801000-Iseikyoku-Soumuka/0000179748.pdf)、抜粋のみ・要確認）。日記アプリそのものは対象外と読めるが、医師の監修を宣伝に使うときは別の注意が要る（専門家確認）。

**すすめ**【仮決め・専門家確認】：
- アプリの機能に「診断」を使わない（今回は診断しないので自然に避けられる）。「性格タイプ」「振り返り」「気持ちの記録」と書く。
- AI の振り返りで、**病名・うつの傾向・ストレスの度合いの判定**をしない。「受診したほうがよい」のような点数での案内もしない。
- 宣伝で「メンタルが治る」「心の病を防ぐ」など、病気の予防・治療を思わせる言い方をしない。「考えの整理」「自分の言葉で書く練習」と言う。
- 「死にたい」などが書かれたときの相談先の案内は、判定ではなく一律の案内にする（文面は専門家確認）。

### 4-3. 個人情報保護法

**① 日記は要配慮個人情報を含みうる**
- 要配慮個人情報には、**信条**（「個人の基本的なものの見方、考え方」、思想と信仰の両方）・**病歴**（例：がん・統合失調症を患っている）などが入る。ただし、それを**推知させるにすぎない**情報は入らない（[個人情報保護委員会 ガイドライン（通則編）令和7年3月一部改正](https://www.ppc.go.jp/files/pdf/250324_guidelines01.pdf)、2026-11-29）。
- 「気分が落ちこんだ」は推知にすぎない側に近いと読める。一方、「うつ病と診断された」は病歴に当たりうる。境目は**専門家確認**。
- 本人から直接取得するときは、本人が書いて送ったことで、取得の同意があったものと解される（同じガイドライン）。→ **本人自身のこと**は、本人が書けば取得の問題は小さい。

**② 日記に他人の名前・他人の病気が書かれうる**
- 例：「同僚の A さんが心の病気で休職した」。他人の要配慮個人情報を、その人の同意なく PaletKit が取得する形になりうる。
- 運営者が中身を扱わない作り（いわゆるクラウド例外）にできるかは、B7 人物メモと同じ論点（[B7 の事業性](../b7-people-notes.md) 5章）。条件は「契約で扱わないと決め、実際にアクセスを制御する」こと（[個人情報保護委員会 Q&A 12-3](https://www.ppc.go.jp/all_faq_index/faq1-q12-3/)、Q7-53 を参照）。**AI が日記を読んで問いかける作りは「扱わない」に当たりにくい**。
- すすめ【仮決め】：他人の名前・病気を書かないよう入力の欄に短く注意を出す。規約に書く。運営者は中身を読まない方針と暗号化。**専門家確認が済むまで、他人の情報を扱う機能（人名のタグ・人物メモとのつなぎ）は作らない**。

**③ 外国の AI の会社に送る（28条）**
- 個人情報保護委員会の注意喚起（2023-06-02）：生成 AI に個人情報を入れるときは、利用目的の範囲かを確かめる。本人の同意なく個人データを入れ、それが**応答の出力以外の目的で扱われる**と、法に違反する可能性がある。だから、AI の会社が**機械学習に使わないことを確かめる**（[個人情報保護委員会：生成AIサービスの利用に関する注意喚起等](https://www.ppc.go.jp/files/pdf/230602_alert_generative_AI_service.pdf)、2026-11-29）。
- OpenAI と Anthropic の API は、初めの設定では学習に使わない。**Gemini の無料枠は製品の改善に使う**（2-1）。→ PaletKit が払う AI は有料枠か学習しない API に限る。使う人のキーの場合も、無料枠のキーなら日記が改善に使われうることを知らせる。
- 米国の AI の会社に送るのが「外国にある第三者への提供」（28条）に当たるか、当たるなら同意の取り方・知らせる中身は**専門家確認**（共通の部分 5-5 と同じ）。
- 使う人が自分のキーを入れた場合、送るのは使う人の契約による。それでも PaletKit が送る作りなら PaletKit の取り扱いになりうる。どちらに当たるかは**専門家確認**。
- MCP で使う人の AI に読ませる形は、使う人が自分の AI に自分の記録を読ませる。PaletKit から外国の AI への提供の論点は軽くなる見込み（**専門家確認**）。ただし、使う人の AI の会社の規約・学習の設定は使う人しだい。画面で知らせる。

**④ そのほか**
- 書き出しと、アカウントを消すとデータも消える作り（共通の部分 5-8）。日記は特に、消したいときに消せることが信頼になる。
- 漏えいしたとき：要配慮個人情報を含む個人データの漏えいは、個人情報保護委員会への報告の対象（[ガイドライン（通則編）](https://www.ppc.go.jp/files/pdf/250324_guidelines01.pdf) 3-5-3）。日記は含みうる前提で手順を作る。

### 4-4. 共通の部分にあるもの

特定商取引法の表記・最終確認画面・消費者契約法・景品表示法・LINE の規約は、[共通の部分](../business-viability.md)の5章のとおり。B13 で特に足すことはない。

---

## 5. 要確認・取れなかったもの

- **日本の「MBTI」の商標の中身**（登録番号・権利者・区分・今も生きているか）。J-PlatPat はこの道具では引けなかった。称呼「エムビーティーアイ」で第9類・第41類・第42類・第45類を本人が検索する。
- **16Personalities の4文字のタイプと日本語のタイプ名**に権利が及ぶか。16Personalities の商標が日本で登録されているか。
- **ラブタイプ16のキャラクター名の商標**が登録まで進んだか。
- **「MBTI」を説明のために使う場合**に商標法26条1項6号が当たるか（弁理士）。
- **ChatGPT の Free・Go・Plus で、自前の MCP サーバーをつなげるか**。ヘルプに書かれていない。
- **Gemini のアプリで MCP をつなげるか**。Gemini の過去のチャットの記憶が日本で使えるか。
- **Claude Haiku 5.5 が新しいトークンの数え方（約3割増し）に当たるか**。
- **日記アプリに絞った解約率**。見つからなかった。RevenueCat のページの日付も食い違う。
- **muute の App Store の値段の一覧**（500円・980円・年6,000円などの抜粋）と公式の値段（月750円・年5,000円）の違い。App Store のページは開けなかった（404）。
- **Rosebud の公式の料金のページ**は開けなかった（404）。値段は Rosebud のブログと第三者の2ページで確かめた。
- **LINE ミニアプリのサービスメッセージ**を毎日のリマインドに使えるか。
- **薬機法68条の条文の原文**。解説でしか確かめていない。
- **日記に書かれた他人の情報**の扱い（クラウド例外が使えるか、AI が読む作りでどうなるか）・**外国の AI への送信（28条）**・**使う人のキーで送る場合**の整理（弁護士）。
- 「気分が落ちこんだ」など心の状態の記録が、要配慮個人情報（病歴）とどこで分かれるか（弁護士）。

---

## 出典

確かめた日はすべて 2026-11-29。

生成 AI の機能
- [OpenAI ヘルプ：Memory in ChatGPT](https://help.openai.com/en/articles/8590148-memory-in-chatgpt)
- [OpenAI ヘルプ：Projects in ChatGPT](https://help.openai.com/en/articles/10169521-projects-in-chatgpt)
- [OpenAI ヘルプ：Connecting custom MCP servers in ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- [coworker.ai：ChatGPT MCP](https://coworker.ai/blog/chatgpt-mcp)（抜粋のみ）
- [Claude ヘルプ：chat search and memory](https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context)
- [ai-toolbox：Claude Memory](https://www.ai-toolbox.co/claude-management-and-productivity/claude-memory-how-it-works-2026)（抜粋のみ）
- [Claude ヘルプ：custom connectors using remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)
- [Gemini ヘルプ：過去のチャットの記憶](https://support.google.com/gemini/answer/16598469?hl=ja)

AI の値段・データの扱い
- [Claude Pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- [Anthropic：Claude Haiku](https://www.anthropic.com/claude/haiku)
- [OpenAI Pricing](https://developers.openai.com/api/docs/pricing)
- [requesty：OpenAI API pricing](https://www.requesty.ai/blog/openai-api-pricing)（抜粋のみ）
- [Gemini API Pricing](https://aistudio.google.com/docs/pricing)
- [getapipulse：Gemini 3.1 Flash-Lite pricing](https://www.getapipulse.com/blog-gemini31-flash-lite-pricing.html)（抜粋のみ）
- [OpenAI：Data controls in the OpenAI platform](https://developers.openai.com/api/docs/guides/your-data)
- [Anthropic Privacy Center：Is my data used for model training?](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training)

似たアプリ・解約率
- [PR TIMES：muute 150万ダウンロード（2025-06-04）](https://prtimes.jp/main/html/rd/p/000000030.000070478.html)
- [muute FAQ](https://muute.jp/faq)・[muute 特定商取引法の表記](https://muute.jp/tokutei)（抜粋のみ）
- [Day One Pricing](https://dayoneapp.com/pricing/)
- [Rosebud：The 6 Best AI Journaling Apps for Mental Wellness](https://www.rosebud.app/blog/top-6-ai-journaling-app-for-mental-wellness)
- [Rosebud ヘルプ：Changes to the Free Plan](https://help.rosebud.app/account/changes-to-the-free-plan)
- [Dayora：Rosebud pricing](https://www.dayora.ai/rosebud-pricing)
- [RevenueCat：Average subscription renewal rates by app category](https://www.revenuecat.com/blog/growth/average-subscription-renewal-rates-by-app-category)
- [RevenueCat：State of Subscription Apps](https://www.revenuecat.com/state-of-subscription-apps)（抜粋のみ）
- [LINEヤフー for Business：LINE公式アカウント 料金](https://www.lycbiz.com/jp/service/line-official-account/plan)（共通の部分から引用）

商標・権利
- [Myers & Briggs Foundation：MBTI Guide to Permissions and Trademarks](https://www.myersbriggs.org/using-type-as-a-professional/mbti-permission-trademarks/)
- [The Myers-Briggs Company：Trademark Guidelines](https://www.themyersbriggs.com/en-US/Support/-/media/Myers-Briggs/Files/Support/Trademark_Guidelines.pdf)（抜粋のみ）
- [Trademark Elite：MBTI（米国）](https://www.trademarkelite.com/trademark/trademark-detail/76510940/MBTI)（抜粋のみ）
- [日本MBTI協会：16Personalities性格診断テストを「MBTI®」だと思って受けられた方へ](https://www.mbti.or.jp/attention/)
- [Toreru 商標検索：MBTI](https://search.toreru.jp/homes/detail/?application_number=1992311514)（抜粋のみ）
- [商標法26条（条文）](https://www.shouhyou.com/ysao26.html)
- [16Personalities Terms](https://www.16personalities.com/terms)
- [16Personalities for AI](https://www.16personalities.com/for-ai)
- [per-sonal.co.jp：公式MBTI®と16Personalitiesの違い](https://per-sonal.co.jp/personalfile/media/job-suitability-diagnosis/difference-between-mbti-and-16personalities/)（抜粋のみ）
- [ラブタイプ16 公式](https://lovetype16.jp/)
- [PR TIMES：株式会社ラブキャラ（2025-12-05）](https://prtimes.jp/main/html/rd/p/000000001.000172366.html)
- [note：ラブタイプ診断とは](https://note.com/tuki15ikiro/n/nd59c67b63b2e)（抜粋のみ）
- [IPIP 公式](https://ipip.ori.org/)・[Wikipedia：International Personality Item Pool](https://en.wikipedia.org/wiki/International_Personality_Item_Pool)

医療・個人情報
- [厚生労働省：プログラムの医療機器該当性に関するガイドライン（令和5年3月31日一部改正・PMDA 掲載）](https://www.pmda.go.jp/files/000240233.pdf)
- [埼玉弁護士会：ヘルスケアアプリと「プログラム医療機器」（2026-02-02）](https://www.saitama-bengoshi.com/oyakudachi/20260202-25/)
- [厚生労働省：医療広告の資料](https://www.mhlw.go.jp/file/05-Shingikai-10801000-Iseikyoku-Soumuka/0000179748.pdf)（抜粋のみ）
- [個人情報保護委員会：ガイドライン（通則編）令和7年3月一部改正](https://www.ppc.go.jp/files/pdf/250324_guidelines01.pdf)
- [個人情報保護委員会：Q&A 12-3](https://www.ppc.go.jp/all_faq_index/faq1-q12-3/)
- [個人情報保護委員会：生成AIサービスの利用に関する注意喚起等（2023-06-02）](https://www.ppc.go.jp/files/pdf/230602_alert_generative_AI_service.pdf)

共通の部分・ほかのアプリ
- [事業性の共通の部分](../business-viability.md)
- [B7 人物メモの事業性](../b7-people-notes.md)
- [B11 流行りに追いつくアプリの事業性](../b11-trend-catchup/business.md)

---

## 6. 深掘り（2026-11-29）

5章の「要確認」のうち、2つを深く調べた。①個人向けの AI で自前の MCP をつなげるか、②日本の「MBTI」の商標。確かめた日はすべて 2026-11-29。言葉の決まり（確かめ済み・要確認・抜粋のみ）は冒頭と同じ。法律の部分は論点の整理で、判断ではない。**専門家（弁理士）の確認が前提**。

### 6-1. 個人向けの AI で、自前の（リモートの）MCP サーバーをつなげるか

| 製品・プラン | つなげるか | 読むだけか・書き込みまでか | 出典・状態 |
|---|---|---|---|
| ChatGPT Business | つなげる。作って公開できるのは管理者・オーナーだけ | 書き込みまで（「full MCP」「write/modify actions」） | [OpenAI ヘルプ：custom MCP servers](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)。第三者の解説（[tokenrip](https://tokenrip.com/blog/add-mcp-to-chatgpt)、2026-10-21に公式を確認と記載）も同じ → **確かめ済み** |
| ChatGPT Enterprise・Edu | つなげる。管理者が権限を渡した人だけ作れる | 書き込みまで | 同上 → **確かめ済み** |
| ChatGPT Pro | つなげる | **読むだけ**（「read/fetch permissions」）。deep research も読むだけ | 同上 → **確かめ済み**（第三者の解説は公式ヘルプを引いたもの） |
| ChatGPT Plus | 公式ヘルプに書かれていない。第三者は「開発者モードで使える」と「使えない」に分かれる | 分からない。「公式の文書どうしが食い違う」と書く解説もある | [tokenrip](https://tokenrip.com/blog/add-mcp-to-chatgpt)（開発者向けの文書を根拠に「使える」）。開発者向けの文書（[Add custom MCP server](https://developers.openai.com/api/docs/guides/developer-mode)）を開いたが、プランの名前は書かれていなかった → **要確認** |
| ChatGPT Free・Go | 公式のどのページにも書かれていない | — | 上の2ページ・[Plugins in ChatGPT](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt) → **要確認**（書かれていない） |
| Claude（Free・Pro ほか） | **Free・Pro・Max・Ultra・Team・Enterprise でつなげる**。Free は1つまで | **書き込みまで**（データを作る・直す・消す操作ができる） | [Claude ヘルプ：custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)。1-2 の第三者の解説と一致 → **確かめ済み** |
| Gemini アプリ | **つなげる（米国だけ）**。「カスタムアプリ」としてつなぐ。18歳以上・米国・個人のアカウント・英語だけ・履歴がオン・設定は Web だけ | 書き込みもある。書き込みは毎回、本人の確認が要る | [Gemini Apps ヘルプ：custom apps](https://support.google.com/gemini/answer/17209137?hl=en&co=GENIE.Platform%3DDesktop)。第三者の解説（[Tempreon](https://tempreon.com/guides/add-mcp-server-to-gemini)、2026-11-26確認と記載）も「米国・英語だけ」で一致 → **確かめ済み**（日本では使えない） |
| Gemini アプリの必要なプラン | 公式ヘルプはプランに触れていない。「Gemini Spark を使える人だけ」と書く別のページがある | — | 同上のヘルプ・[Spark 向けの同じ記事](https://support.google.com/gemini/answer/17209137?hl=en-VI&co=GENIE.Platform%3DDesktop)（抜粋のみ）→ **要確認** |
| Gemini CLI | リモートの MCP（SSE・HTTP）と OAuth に対応。設定のキーは `url`（SSE）・`httpUrl`（HTTP） | 道具しだい | [Gemini CLI：MCP servers](https://geminicli.com/docs/tools/mcp-server/) **要確認**（1ページ・公式） |
| Gemini CLI の無料の人 | 同じページに「無料の人と Google One の人は、2026-06-18 に Antigravity CLI に置きかわった」とある | — | 同上 **要確認**（1ページ） |
| Claude Code | リモートの MCP（HTTP）と OAuth 2.0 に対応。例：`claude mcp add --transport http <名前> <URL>` | 道具しだい | [Claude Code：MCP](https://code.claude.com/docs/en/mcp) **要確認**（1ページ・公式） |
| Cursor | リモートの MCP（SSE・Streamable HTTP）と OAuth に対応 | 道具しだい | [Cursor：MCP](https://cursor.com/docs/context/mcp) **要確認**（1ページ・公式）。無料のプランで使えるかは書かれていない |

補足：
- ChatGPT の公式ヘルプは「開発者モードを先にオンにしなくてよい。プラグインのページから足す」と書く（[OpenAI ヘルプ](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)）。今の名前は「プラグイン」「アプリ」。「コネクタ」という言葉は使っていない。
- 同じヘルプは、国による制限は「ない」と書く。
- 開発者向けの文書は「読む道具と書く道具の両方に対応」「書き込みは初めから確認が要る」と書く。使える場は Web だけと書く（[Add custom MCP server](https://developers.openai.com/api/docs/guides/developer-mode)）。プランごとの違いとは別の話。
- ChatGPT がつなぐのはリモートのサーバーだけ。PaletKit の MCP はリモートなので、この点は問題にならない。

**読み取り**【仮決め】：
- 日本の個人で、**無料で書き込みまでできるのは Claude だけ**（1つまで）。
- ChatGPT の個人向けで確かなのは「Pro は読むだけ」。B13 の主な使い方は「日記を AI に読ませる」なので、Pro なら足りる。
- Plus で使えるかは公式で確かめられなかった。宣伝で「ChatGPT で使える」と書くなら、Plus で本人が試してから書く。
- Gemini アプリは、日本ではまだ使えない。
- 開発者向けの道具（Claude Code・Cursor・Gemini CLI）は、どれもリモートの MCP と OAuth につなげる。

### 6-2. 日本の「MBTI」の商標

J-PlatPat はこの道具では開けなかった。Toreru 商標検索も「Loading...」だけで中身が出なかった。代わりに、特許庁の公報をもとにした商標検索のサイト「商標検索 patent-i」で確かめた。**1つのサイトだけなので、全部「要確認」**。今も権利が生きているか（存続・更新）は、このサイトには書かれていない。

**称呼「エムビイテイアイ」の登録（2件）**（[patent-i：エムビイテイアイ](https://patent-i.com/tm/pron/%E3%82%A8%E3%83%A0%E3%83%93%E3%82%A4%E3%83%86%E3%82%A4%E3%82%A2%E3%82%A4/)）

| 登録番号 | 商標 | 出願日 | 登録日 | 権利者 | 区分 | 状態 |
|---|---|---|---|---|---|---|
| 第5292740号 | ＭＢＴＩ | 2008-08-06 | 2010-01-08 | エムビーティーアイトラストインコーポレーテッド | 第16類・第35類・第41類・第44類 | **要確認**（1サイト。存続は書かれていない） |
| 第6602773号 | ＭＢＴＩ | 2022-04-08 | 2022-08-18 | Aladdin株式会社 | 第1類・第3類・第25類 | **要確認**（1サイト） |

- 文字商標「ＭＢＴＩ」のページも、同じ2社を権利者として挙げる（[patent-i：ＭＢＴＩ 文字商標](https://patent-i.com/tm/mark/%EF%BC%AD%EF%BC%A2%EF%BC%B4%EF%BC%A9/)、抜粋のみ）。同じサイトなので、2つめの出典には数えない。
- 第5292740号は、2010年の登録。商標権は10年ごとの更新が要る。更新されたかは**要確認**。
- この一覧に、**第9類（ソフトウェア）・第42類（ネットのサービス）・第45類は出てこない**。ただし、区分が違っても、似た商品・役務と見られれば権利が及ぶことがある。アプリのサービスと第41類・第44類が似ているかは**弁理士の確認が要る**。
- 権利者の名前「エムビーティーアイトラストインコーポレーテッド」は、4-1 で書いた米国の権利者「Myers & Briggs Foundation」と違う。2つの関係は**要確認**。
- 4-1 の Toreru の第3096531号（1995年登録）は、この称呼の一覧に出てこない。今も生きているか・権利者は**要確認**。
- 日本MBTI協会の名前で出ている登録は「ＪＡＰＡＮＡＰＴ」（第6949664号）と「ＹＵＫＩ先生」（第6851687号）の2件。どちらも第16類・第35類・第41類・第44類（[patent-i：日本MBTI協会](https://patent-i.com/tm/applicant/0160111/)）。「ＭＢＴＩ」そのものは協会の名前では出てこない → **要確認**（協会は「日本でも登録されている」と書く。権利者から使用の許しを受けている形かもしれないが、確かめていない）。
- 第三者のブログに「一般財団法人日本MBTI協会の商標登録」と書くものがある（検索の結果・抜粋のみ）。上の一覧と食い違う → **要確認**。

**「16Personalities」の日本の商標**
- 日本の登録は**見つからなかった**（検索の結果・patent-i を含む）→ **要確認**（無いとは言えない）。
- 米国では、NERIS Analytics Limited の名前で「16PERSONALITIES」（出願番号 97917251）と「16 PERSONALITIES」（出願番号 97912657）の記録がある（[Justia：97917251](https://trademarks.justia.com/979/17/16personalities-97917251.html)・[uspto.report：97912657](https://uspto.report/TM/97912657)、抜粋のみ）。97917251 は「2025-03-18 登録」と「2023年の出願のまま」の2つの書き方があり、食い違う → **抜粋のみ・要確認**。

**使う人が入れた4文字（例：INFP）を「性格タイプ」として見せることの一般的な整理**

法律の判断はしない。一般的な解説をまとめるだけ。

- 商標権が及ぶのは、原則として「商標的使用」。つまり、だれの商品・サービスかを見分ける目印としての使用（[サムライツ：商標法26条の解説](https://samuraitz.com/weblog/trademark/4894/)）。
- 商標法26条1項6号は「需要者が何人かの業務に係る商品又は役務であることを認識することができる態様により使用されていない商標」に権利が及ばないと定める。平成26年の改正で、それまでの裁判の考え方を条文にしたもの（同じ解説・[iplaw-net：商標法（8）](https://iplaw-net.com/ip-qa/trademark-8)（抜粋のみ）・4-1 の[条文の解説](https://www.shouhyou.com/ysao26.html)）→ 条文の中身は**確かめ済み**。
- 例として、商品の説明（「タカラ本みりん入り」）・飾りの絵・**ソフトウェアの機能の名前として画面に出す表示（Mac の「QuickLook」）**が、商標的使用でない例に挙げられている（[サムライツ](https://samuraitz.com/weblog/trademark/4894/)）。同じ QuickLook の例を挙げる解説が検索の結果にもある（抜粋のみ）→ **要確認**（開いて確かめたのは1ページ）。
- 26条1項2号・3号は、商品・役務の中身を「普通に用いられる方法で表示する」もの（記述的な表示）に権利が及ばないと定める（同じ解説）。
- アプリの画面に絞った判断の例は、見つからなかった。表示のしかた・機能の性質・使う人の受け止め方で、場面ごとに決まる（検索の結果の解説のまとめ）。

当てはめの論点（**判断ではない。弁理士に確かめる**）：
- 「INFP」などの4文字は、今回の調べでは、日本で商標として登録されているものを探していない → **未調査**。
- 本人が入れた4文字を、本人の画面に「性格タイプ：INFP」と出すのは、PaletKit のサービスの目印として使うのとは違う形に見える。ただし、当たるかは弁理士の確認が要る。
- いちばん危ういのは「MBTI」という言葉を、機能の名前・宣伝・アプリの説明に出すこと。目印としての使用と見られやすい（4-1 のすすめのとおり、使わない）。
- 26条は、権利者から訴えられたときの言い分（抗弁）の根拠。「当たらないから使ってよい」と先に決めるための道具ではない。

### 6-3. 5章の「要確認」の今の状態

| 5章の項目 | 深掘りのあと |
|---|---|
| 日本の「MBTI」の商標の中身 | 第5292740号（第16・35・41・44類、権利者 エムビーティーアイトラストインコーポレーテッド）と第6602773号（第1・3・25類、Aladdin株式会社）が見つかった。1サイトだけ。存続・更新・第3096531号は**まだ要確認**。J-PlatPat で本人が引く |
| 16Personalities の商標が日本で登録されているか | 日本では見つからなかった。米国の出願だけ抜粋で見た。**まだ要確認** |
| 「MBTI」を説明のために使う場合の26条1項6号 | 一般的な解説は確かめた。当てはまるかは**弁理士** |
| ChatGPT の Free・Go・Plus で自前の MCP をつなげるか | Pro は読むだけ・Business 以上は書き込みまで（確かめ済み）。Free・Go は公式に書かれていない。Plus は第三者が食い違う。**まだ要確認**。本人が Plus で試す |
| Gemini のアプリで MCP をつなげるか | つなげるが、**米国・英語・18歳以上だけ**（確かめ済み）。日本では今は使えない。必要なプランは**要確認** |

### 6-4. この節の出典

確かめた日はすべて 2026-11-29。

AI と MCP
- [OpenAI ヘルプ：Connecting custom MCP servers in ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- [OpenAI 開発者向け：Add custom MCP server](https://developers.openai.com/api/docs/guides/developer-mode)
- [OpenAI ヘルプ：Plugins in ChatGPT](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)
- [tokenrip：How to add MCP to ChatGPT (2026)](https://tokenrip.com/blog/add-mcp-to-chatgpt)
- [Claude ヘルプ：custom connectors using remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp)
- [Gemini Apps ヘルプ：Connect & manage custom apps](https://support.google.com/gemini/answer/17209137?hl=en&co=GENIE.Platform%3DDesktop)
- [Gemini Apps ヘルプ：custom apps for Gemini Spark](https://support.google.com/gemini/answer/17209137?hl=en-VI&co=GENIE.Platform%3DDesktop)（抜粋のみ）
- [Tempreon：How to Add a Remote MCP Server to the Gemini App](https://tempreon.com/guides/add-mcp-server-to-gemini)（MCP のサービスを売る会社の解説）
- [Gemini CLI：MCP servers](https://geminicli.com/docs/tools/mcp-server/)
- [Claude Code：MCP](https://code.claude.com/docs/en/mcp)
- [Cursor：MCP](https://cursor.com/docs/context/mcp)

商標
- [patent-i：エムビイテイアイの商標一覧](https://patent-i.com/tm/pron/%E3%82%A8%E3%83%A0%E3%83%93%E3%82%A4%E3%83%86%E3%82%A4%E3%82%A2%E3%82%A4/)
- [patent-i：ＭＢＴＩ 文字商標](https://patent-i.com/tm/mark/%EF%BC%AD%EF%BC%A2%EF%BC%B4%EF%BC%A9/)（抜粋のみ）
- [patent-i：一般社団法人日本MBTI協会の商標一覧](https://patent-i.com/tm/applicant/0160111/)
- [Toreru 商標検索：MBTI](https://search.toreru.jp/homes/detail/?application_number=1992311514)（開いたが中身が出なかった）
- [Justia：16PERSONALITIES 97917251](https://trademarks.justia.com/979/17/16personalities-97917251.html)（抜粋のみ）
- [uspto.report：16 PERSONALITIES 97912657](https://uspto.report/TM/97912657)（抜粋のみ）
- [サムライツ：商標法第26条の解説](https://samuraitz.com/weblog/trademark/4894/)
- [iplaw-net：商標法（8）侵害・被疑侵害者の抗弁](https://iplaw-net.com/ip-qa/trademark-8)（抜粋のみ）
