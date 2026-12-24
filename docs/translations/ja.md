# Japanese glossary

How `frontend/i18n/locales/ja.ts` renders the terms that recur across the app, so a new string or a bulk edit keeps one word per concept. `en.ts` stays the reference.

When a term changes, edit `ja.ts` and this file in the same change.

## Money and records

| English                  | Japanese     | Notes                                                                                                                   |
| ------------------------ | ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| record                   | 記録         | One income, expense, transfer or settlement entry.                                                                      |
| income                   | 収入         |                                                                                                                         |
| expense                  | 支出         |                                                                                                                         |
| transfer                 | 振替         | A transfer between two accounts of the wallet. A SEPA bank transfer is _振込_.                                          |
| transfer outside         | 外部への振替 | The account itself is _外部_.                                                                                           |
| settle                   | 精算         | Kind of record that settles a debt.                                                                                     |
| kind                     | 種類         | _記録の種類_.                                                                                                           |
| adjustment               | 調整         |                                                                                                                         |
| payee                    | 支払先       | Who the money goes to, and the person of a debt I owe. Also where the direction isn't known, such as search and import. |
| payer                    | 支払元       | Who the money comes from, and the person of a debt that owes me.                                                        |
| amount                   | 金額         | Received amount _受取金額_.                                                                                             |
| description              | 説明         |                                                                                                                         |
| date and time            | 日時         |                                                                                                                         |
| balance                  | 残高         | Opening balance _開始残高_, current balance _現在の残高_, balance as of _残高の基準日時_.                               |
| currency                 | 通貨         | Main currency _主要通貨_, custom currency _カスタム通貨_.                                                               |
| exchange rate            | 為替レート   |                                                                                                                         |
| split (a record)         | 分ける       | Split with _分け合う相手_, split evenly _均等に分ける_, a share _分担_.                                                 |
| planned payment          | 予定支払い   |                                                                                                                         |
| plan a payment           | 支払いを予定 | _返済を予定_ for a debt.                                                                                                |
| recurrence               | 繰り返し     | One-time _1回のみ_.                                                                                                     |
| auto validate            | 自動承認     | Used for the field and the badge.                                                                                       |
| pending approval         | 承認待ち     |                                                                                                                         |
| validate                 | 記録する     | Turns a planned payment into a record.                                                                                  |
| skip (a planned payment) | スキップ     | Skipped _スキップ済み_, unskip _スキップを取り消す_.                                                                    |
| all time                 | 全期間       |                                                                                                                         |
| time span                | 期間         |                                                                                                                         |
| today, yesterday         | 今日, 昨日   |                                                                                                                         |

## Wallet structure

| English         | Japanese             | Notes                                                                                                                                                        |
| --------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| wallet          | ウォレット           | Shared wallet _共有ウォレット_, leave _退出_.                                                                                                                |
| account (money) | 口座                 | A bank account, cash, a card.                                                                                                                                |
| category        | カテゴリ             | Subcategory _サブカテゴリ_, parent _親カテゴリ_, unknown _不明なカテゴリ_.                                                                                   |
| label           | ラベル               |                                                                                                                                                              |
| budget          | 予算                 | Budgeted _予算額_, recorded _記録済み_, amount per period _期間ごとの金額_.                                                                                  |
| rollover        | 繰り越し             | What a budget period leaves unspent or overspends, carried into the next one. Roll over _繰り越す_, rolls over _繰り越しあり_, with rollover _繰り越し込み_. |
| debt            | 債務                 | Lent _貸し_, borrowed _借り_. The person's name takes _さん_: _{payee}さんに返済予定_.                                                                       |
| settled         | 精算済み             | Once the balance is back to zero.                                                                                                                            |
| closed          | 完了                 | Open _未完了_, reopen _再開_.                                                                                                                                |
| forgive a debt  | 債務を免除           |                                                                                                                                                              |
| repayment       | 返済                 |                                                                                                                                                              |
| period          | 期間                 | Past period _過去の期間_.                                                                                                                                    |
| semester        | 半年                 | This half-year _今回の半年_.                                                                                                                                 |
| length          | 間隔                 | A budget's period length.                                                                                                                                    |
| overview        | 概要                 | Page title of a wallet.                                                                                                                                      |
| filters, sort   | フィルター, 並べ替え | Sort options read _名前順_, _新しい順_.                                                                                                                      |
| search          | 検索                 |                                                                                                                                                              |

## Sharing and security

| English               | Japanese                       | Notes                                                           |
| --------------------- | ------------------------------ | --------------------------------------------------------------- |
| user                  | ユーザー                       |                                                                 |
| known user            | 既知のユーザー                 |                                                                 |
| nickname              | ニックネーム                   |                                                                 |
| greeting link         | あいさつリンク                 | Sets up and verifies the identity of the person you share with. |
| invite link           | 招待リンク                     | Opens a signup.                                                 |
| secure channel        | 安全な通信経路                 |                                                                 |
| verify                | 確認                           |                                                                 |
| access level          | アクセスレベル                 | Can view _閲覧可_, can edit _編集可_, revoke _取り消す_.        |
| share                 | 共有                           |                                                                 |
| owner                 | 所有者                         | Of a wallet.                                                    |
| device                | デバイス                       | Trust this device _このデバイスを信頼する_.                     |
| key replacement       | 鍵の置き換え                   | Never _ローテーション_. Take over _引き継ぐ_.                   |
| session               | セッション                     |                                                                 |
| storage               | ストレージ                     | Storage full _ストレージ満杯_.                                  |
| sync                  | 同期                           | Busy _クラウドと同期中_.                                        |
| offline               | オフライン                     | The offline version _オフライン版_.                             |
| encryption            | 暗号化                         | _エンドツーエンド暗号化_.                                       |
| username, password    | ユーザー名, パスワード         |                                                                 |
| login, logout, signup | ログイン, ログアウト, 新規登録 | Failed _ログインに失敗しました_.                                |
| backup                | バックアップ                   |                                                                 |
| data persistence      | データの保存                   |                                                                 |
| tour                  | ツアー                         |                                                                 |

## Account and subscription

| English          | Japanese           | Notes                                                                                  |
| ---------------- | ------------------ | -------------------------------------------------------------------------------------- |
| account (login)  | アカウント         | Never _口座_, which is a bank account.                                                 |
| subscription     | サブスクリプション | Subscribe _登録する_.                                                                  |
| top-up           | チャージ           | One-time _1回チャージ_, automatic _自動_.                                              |
| time (paid time) | 期間               | Add time _期間を追加_, no time left _残り期間なし_. Same word as a period.             |
| trial            | 無料トライアル     | Start free trial _無料トライアルを開始_; the trial without an account is _お試し期間_. |
| store            | ストア             | On Google Play or the App Store.                                                       |
| payment method   | お支払い方法       |                                                                                        |
| transaction ID   | 取引ID             |                                                                                        |
| support          | サポート           |                                                                                        |
| settings         | 設定               |                                                                                        |
| beta             | ベータ版           |                                                                                        |

## Import and export

| English   | Japanese     | Notes                                                                    |
| --------- | ------------ | ------------------------------------------------------------------------ |
| import    | インポート   |                                                                          |
| export    | エクスポート |                                                                          |
| file      | ファイル     |                                                                          |
| row       | 行           | Rows to skip _スキップする行数_, rows without an account _口座のない行_. |
| column    | 列           | _列{position}_.                                                          |
| sheet     | シート       |                                                                          |
| parsing   | 読み取り設定 |                                                                          |
| duplicate | 重複         | Possible duplicate _重複の可能性_.                                       |
| warning   | 警告         |                                                                          |
| discard   | 破棄         |                                                                          |

## Statistics

| English       | Japanese         | Notes |
| ------------- | ---------------- | ----- |
| statistics    | 統計             |       |
| cash flow     | キャッシュフロー |       |
| projections   | 予測             |       |
| reports       | レポート         |       |
| daily average | 1日あたり        |       |
| comparison    | 比較             |       |

## Actions and buttons

| English   | Japanese   | Notes                                                       |
| --------- | ---------- | ----------------------------------------------------------- |
| create    | 作成       | Object then verb: _記録を作成_, _ウォレットを作成_.         |
| new       | 新しい     | _新しい記録_, _新しい債務_.                                 |
| edit      | 編集       |                                                             |
| save      | 保存       |                                                             |
| add       | 追加       |                                                             |
| delete    | 削除       |                                                             |
| remove    | 削除       | Also for taking something out of a set, as in _分担を削除_. |
| cancel    | キャンセル |                                                             |
| confirm   | 確認       |                                                             |
| close     | 閉じる     |                                                             |
| choose    | 選択       |                                                             |
| back      | 戻る       |                                                             |
| done      | 完了       | Same word as a closed debt.                                 |
| duplicate | 複製       | Copying a wallet into a separate one.                       |
| forget    | 除外       | A known user.                                               |
| revoke    | 取り消す   |                                                             |

## Style rules

- Write sentences in the polite **です/ます** form, and keep the warm tone of the English. A button or label is a noun phrase or ends on the verb's plain form: _記録を作成_, _このデバイスを信頼する_.
- Quotes are 「…」. A colon inside a label is half-width: _読み取り専用:ストレージ満杯_.
- A plural message has one branch, used for every count.
- Size a label to the English one. Japanese runs shorter, so a label never needs abbreviating.
