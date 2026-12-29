export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'ローカルファースト・暗号化対応のお金管理',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: '入力してください',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: '「{field}」と同じ内容にしてください',
    /**
     * Message for a string that is too short. The minimum number of characters is interpolated as {min}
     */
    minLength: '{min}文字以上',
    /**
     * Message for a string that is too long. The maximum number of characters is interpolated as {max}
     */
    maxLength: '{max}文字以内',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: '数値を入力してください',
    /**
     * Generic message for validating a field that counts something, so it has to be a whole number of at least 1
     */
    count: '1以上の整数を入力してください',
    /**
     * Generic message for validating a field that has to be a number above zero, such as an exchange rate
     */
    positive: '0より大きい数値を入力してください',
    /**
     * Message for a date of a record that comes after the current moment. Only planned payments can be in the future
     */
    notFuture: '未来の日時は指定できません',
  },
  errors: {
    /**
     * Shown when signing up with a username another account already has
     */
    usernameTaken:
      'このユーザー名は既に使われています。別の名前を生成してください。',
    /**
     * Shown when a client makes too many signup, login or username requests in a short time, so the server refuses more for a while
     */
    tooManyRequests: '試行回数が多すぎます。数分後にもう一度お試しください。',
    /**
     * Shown when signing up without an invite link on a server that only takes accounts with one
     */
    registrationClosed:
      'このサーバーでは招待リンクからのみアカウントを作成できます。管理者にリンクをご依頼ください。',
    /**
     * Shown when signing up with an invite link that was already used, has expired, or was made for another username
     */
    inviteInvalid:
      'この招待リンクは使用済み、期限切れ、または別のユーザー名用です。新しいリンクをご依頼ください。',
    /**
     * Shown when signing up during the open beta once every seat of it is taken. {date} is the launch date, when the open beta ends and signing up opens again
     */
    openBetaFull:
      '申し訳ありません。オープンベータの席はすべて埋まりました。naito Walletの公開日である{date}に、またお越しください!',
    /**
     * Shown when cancelling a Bitcoin top-up whose payment was already sent
     */
    depositPaying:
      'お支払いは処理中です。確認でき次第、アカウントに反映されます。',
    /**
     * Shown when logging in with a username that has no account, or with the wrong password
     */
    wrongCredentials: 'ユーザー名またはパスワードが正しくありません',
    /**
     * Shown when the server has no account for a user, such as the one a greeting link introduces
     */
    userNotFound: 'このユーザーのアカウントは存在しません',
    /**
     * Shown when another session of the same user is changing the keys of a wallet. Only one session can change them at a time
     */
    rotationHeldElsewhere: '別のセッションがこのウォレットの鍵を変更中です',
    /**
     * Shown when creating an API key from a device that hasn't yet received a wallet's new key, after the wallet's key changed on another device. Trying again a moment later works
     */
    apiKeyStaleGrant:
      'ウォレットの鍵が変更され、このデバイスはまだ追いついていません。少し待ってから、もう一度お試しください。',
    /**
     * Shown when the password typed to unlock the session or to change the password is not the user's current password
     */
    wrongPassword: 'パスワードが正しくありません',
    /**
     * Shown when the user opens a greeting link they created themselves. A greeting link introduces a user to someone else
     */
    greetingIntroducesYou: 'このあいさつリンクはあなた自身を紹介するものです',
    /**
     * Shown when the keys the server holds for the user a greeting link introduces are not the keys in the link. The server may be lying, so the user can't be trusted
     */
    greetingKeysMismatch:
      'サーバーが保管しているこのユーザーの鍵があいさつリンクと一致しないため、信頼できません',
    /**
     * Shown when the keys the server holds for a user were not signed by that user. The server may be lying, so the user can't be trusted
     */
    publishedKeysInvalid:
      'サーバーが保管しているこのユーザーの鍵に本人の署名がないため、信頼できません',
    /**
     * Shown when a known user's keys are no longer the ones the current user verified, because they changed their password or the server is lying. {nickname} is the name the current user gave them
     */
    peerKeysChanged:
      '{nickname}さんの鍵は、確認後に変更されました。新しいあいさつリンクでもう一度確認してください。',
    /**
     * Shown as an error when the server refuses to share a wallet, change the password or replace a wallet's key, because the account has no time paid. Also shown in the modals that unshare or rotate wallets, as the reason their confirmation is disabled. The grace period after the paid time ends doesn't count
     */
    paymentRequired:
      'ウォレットの共有やパスワードの更新には、アカウントの残り期間が必要です。',
    /**
     * Shown when the code the user typed to prove the account to support doesn't have the shape of one
     */
    proofCodeMalformed:
      'サポートから届いたコードではありません。チケットからもう一度コピーしてください。',
    /**
     * Shown when the code the user typed to prove the account to support was already used by another account
     */
    proofCodeTaken:
      'このコードは使用済みです。サポートに新しいコードをご依頼ください。',
    /**
     * Shown when a request could not reach the server
     */
    network:
      'サーバーに接続できませんでした。接続を確認して、もう一度お試しください。',
    /**
     * Shown for any error without a more precise message, such as a bug
     */
    unknown: '問題が発生しました',
  },
  general: {
    /**
     * Shown when the API keys couldn't be loaded, as the title of an error toast and in place of their list
     */
    apiKeysLoadFailed: 'APIキーを読み込めませんでした',
    /**
     * Shown while the device has no network, in place of the list of API keys, and as the tooltip of a disabled control that needs the server, such as the button adding paid time to the account
     */
    unavailableOffline: 'オフライン中は利用できません',
    tabs: {
      /**
       * Tab of the items still running or starting later, such as the planned payments with a payment to come or waiting for approval, or the budgets not over yet
       */
      active: '有効',
      /**
       * Tab of the items that are over, such as the planned payments with nothing left to come or approve, or the budgets whose last period is over
       */
      ended: '終了',
    },
    /**
     * Shown in place of the date of an imported row whose date could not be read
     */
    noDate: '日付なし',
    /**
     * Label of the username field in the login and signup forms, and of the disabled field showing it in the settings
     */
    username: 'ユーザー名',
    debts: {
      /**
       * What a debt where the user lent money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      lent: '{payee}さんから返済待ち',
      /**
       * What a debt where the user borrowed money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      borrowed: '{payee}さんに返済予定',
      /**
       * What a debt that is settled or was closed says, in the debts list. The payee's name is interpolated as {payee}
       */
      closed: '{payee}さんと精算済み',
    },
    translationNotice: {
      /**
       * Title of the toast shown when the app opens or switches to a language no native speaker has proofread yet
       */
      title: '翻訳を確認中です',
      /**
       * Body of that toast
       */
      description:
        'ネイティブスピーカーがこの言語を確認しており、まもなく更新されます。不自然な翻訳がありましたら、申し訳ありません。',
    },
    openBetaToast: {
      /**
       * Title of the toast shown after signing up or logging in during the open beta
       */
      title: 'オープンベータにご参加中です!',
      /**
       * Body of the toast shown after signing up or logging in during the open beta. The feedback button is a square icon button at the top of the screen, which opens the support page. {date} is when the open beta ends
       */
      description:
        '{date}まで、問題の報告やご意見は左上のフィードバックボタンからお寄せください。naito Walletをお楽しみください!',
      /**
       * Title of the toast shown once after signing up during the open beta, to an account that got free months
       */
      seatTitle: '最初のテスターになっていただき、ありがとうございます!',
      /**
       * Body of the toast shown once after signing up during the open beta, to an account that got free months. The feedback button is a square icon button at the top of the screen, which opens the support page. {n} is how many months the account got for free, {date} is when the open beta ends
       */
      seatDescription:
        'お礼として、アカウントは{n}か月間無料です。{date}まで、問題の報告やご意見は左上のフィードバックボタンからお寄せください。',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'naito Wallet {version}が公開されました',
      description: {
        /**
         * Body of the update toast in the Android app downloaded from GitHub
         */
        github:
          'アプリを更新するには、GitHubから新しいAPKをダウンロードしてください。',
        /**
         * Body of the update toast in the Android app installed from Google Play
         */
        google: 'Google Playでアプリを更新してください。',
        /**
         * Body of the update toast in the iOS app
         */
        apple: 'App Storeでアプリを更新してください。',
      },
      /**
       * Button of the update toast in the Android app downloaded from GitHub, which opens the release's page on GitHub
       */
      download: 'ダウンロード',
      /**
       * Button of the update toast in the store apps, which opens the app's page in the store
       */
      update: '更新',
    },
    /**
     * Tooltip of the link to the naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip: 'ウォレットを安全に共有する方法:安全な通信経路',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'naito Walletはブラウザ上でデータを暗号化するため、JavaScriptが必要です。このサイトでJavaScriptを有効にしてください。',
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: 'その他の操作',
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee:
      '同じ支払先「{payee}」の他の{count}件の記録も「{category}」に設定しますか?',
    /**
     * Offer shown after the user picks a category for a record, when planned payments of the same {payee}, with money going the same way, would take {category} too. {what} is `plannedPayments`, or `recordsAndPlanned` when other records would too
     */
    samePayeeAlso:
      '同じ支払先「{payee}」の{what}も「{category}」に設定しますか?',
    /**
     * In `samePayeeAlso`, the other records that would take the category. The number is interpolated as {count}
     */
    otherRecords: '他の{count}件の記録',
    /**
     * In `samePayeeAlso`, the planned payments that would take the category. The number is interpolated as {count}
     */
    plannedPayments: '他の{count}件の予定支払い',
    /**
     * In `samePayeeAlso`, when both other records and planned payments would take the category. {records} is `otherRecords`, {planned} is `plannedPayments`
     */
    recordsAndPlanned: '{records}と{planned}',
    /**
     * Offer shown after the user changed the spelling of a payee in the record form. Accepting renames {from} to {to} on the {count} other records, planned payments and debts spelled {from}, whatever the case, accents and punctuation. When {to} is {from} without its store number, the entries with other store numbers count too
     */
    renameSamePayee:
      '他の{count}件の項目でも「{from}」を「{to}」に変更しますか?',
    /**
     * Button accepting the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    acceptSamePayee: 'はい',
    /**
     * Button dismissing the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    declineSamePayee: 'いいえ',
    offlineTrialEnded: {
      /**
       * Title of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      title: 'アカウントなしのお試し期間が終了しました',
      /**
       * Body of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      description:
        'naito Walletを使い続けるには、アカウントを作成するかログインしてください。ウォレットはアカウントに移行されます。または、ウォレットを復元してアプリの使用をやめることもできます。',
    },
    /**
     * Label of the button that exports every wallet this device holds, one file each. Shown in the unlock modal, where it needs no password, on the paywall of the Android and iOS apps, and on their login and signup pages once their trial without an account ended
     */
    recoverData: 'データを復元',
    /**
     * How long the free trial of the subscription lasts, on the paywall of the store apps. {n} is a number of days
     */
    freeTrial: '{n}日間無料',
    recurrences: {
      /**
       * How often a planned payment repeats, in the recurrence field of the record form and in the list of planned payments. {n} is the number of days between two payments
       */
      daily: '{n}日ごと',
      /**
       * How often a planned payment repeats. {n} is the number of weeks between two payments
       */
      weekly: '{n}週間ごと',
      /**
       * How often a planned payment repeats. {n} is the number of months between two payments
       */
      monthly: '{n}か月ごと',
      /**
       * How often a planned payment repeats. {n} is the number of years between two payments
       */
      yearly: '{n}年ごと',
      /**
       * A weekly recurrence and its days. {every} is a text like "Every 2 weeks", {days} a list of weekday names like "Monday and Wednesday"
       */
      onWeekdays: '{every}、{days}',
      /**
       * A monthly recurrence and the day of the month it pays on. {every} is a text like "Every 2 months"
       */
      onDay: '{every}、{day}日',
      /**
       * A monthly recurrence starting on the 29th or 30th. It pays on the last day of the months too short to have that day. {every} is a text like "Every 2 months"
       */
      onDayOrLast: '{every}、{day}日(日数が足りない月は末日)',
      /**
       * A monthly recurrence starting on the 31st. It pays on the last day of every month. {every} is a text like "Every 2 months"
       */
      onLastDay: '{every}、末日',
      onWeekOfMonth: {
        /**
         * A monthly recurrence paying on the first given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        first: '{every}、第1{weekday}',
        /**
         * A monthly recurrence paying on the second given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        second: '{every}、第2{weekday}',
        /**
         * A monthly recurrence paying on the third given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        third: '{every}、第3{weekday}',
        /**
         * A monthly recurrence paying on the fourth given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        fourth: '{every}、第4{weekday}',
        /**
         * A monthly recurrence paying on the last given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        last: '{every}、最終{weekday}',
      },
      /**
       * A recurrence that ends on a date. {schedule} is a text like "Every month on day 15", {date} the last date that can have a payment
       */
      until: '{schedule}、{date}まで',
      /**
       * A recurrence that ends after a number of payments. {schedule} is a text like "Every month on day 15", {n} the number of payments
       */
      count: '{schedule}、{n}回',
      /**
       * Shown in place of the recurrence of a planned payment that happens only once
       */
      once: '1回のみ',
    },
    /**
     * Shown in place of the category of a record or a planned payment whose category this device does not hold
     */
    unknownCategory: '不明なカテゴリ',
    /**
     * Shown in place of various dates and numbers that we don't know or can't parse
     */
    unknown: '?',
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'アクセシビリティ',
    /**
     * Label of the language selector
     */
    language: '言語',
    /**
     * Label of the theme selector
     */
    theme: 'テーマ',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'ログアウト',
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: '変更を保存中です',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        '直近の変更はまだこのデバイスに保存されていません。少し待ってから、もう一度移動してください。',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet and writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'このデバイスへの変更の保存が失敗し続けています。直近の変更はこのタブにしかなく、閉じると失われます。',
    },
    /**
     * Label of the buttons that open the window to delete the account and keep its wallets on this device
     */
    switchOffline: 'オフライン版に切り替える',
    storeOtherAccount: {
      /**
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      title: 'このサブスクリプションは別のアカウントのものです',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      description:
        'お使いのストアアカウントは、既に別のnaito Walletアカウントの支払いに使われています。そのアカウントにログインするか、別のストアアカウントで登録してください。',
    },
    accountDeletion: {
      /**
       * Item of the list of warnings in the modals that delete the account, saying everyone the user shared their wallets with is asked whether to delete them or keep a copy
       */
      shared:
        'ウォレットを共有していた全員に、削除するかコピーを残すかの確認が表示されます。',
      /**
       * Item of the list of warnings in the modals that delete the account, saying the paid time left on the account is not refunded
       */
      paidTime: 'アカウントの残り期間は失われます。',
      /**
       * Label of the text field in the modals that delete the account, where the user types their username, interpolated as {username}, to enable the button
       */
      confirmUsername: '確認のため、下の欄に「{username}」と入力してください',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'アカウントを削除できませんでした',
      paymentMethodNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        title: 'お支払い方法が保存されたままの可能性があります',
        /**
         * Description of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        description:
          'アカウントは削除されましたが、定期支払い用に保存されたお支払い方法を削除できませんでした。引き続き削除を試みます。今後請求されないことを確実にしたい場合は、ご連絡ください。',
      },
      subscriptionNotCancelled: {
        /**
         * Title of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        title: 'サブスクリプションが更新される可能性があります',
        /**
         * Description of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        description:
          'アカウントは削除されましたが、Google Playでサブスクリプションを解約できませんでした。引き続き解約を試みます。更新を確実に止めるには、Google Playで解約してください。',
      },
      /**
       * Item of the list of warnings in the modals that delete the account, shown when the account has an App Store subscription, which we can't cancel for the user
       */
      appleSubscription:
        'アカウントを削除しても、App Storeのサブスクリプションは解約されません。先にデバイスの設定で解約してください。',
    },
    accountDeleted: {
      /**
       * Title of the toast shown when this device found its account deleted, such as after a year without payment, and kept the wallets as wallets without an account
       */
      title: 'アカウントは存在しなくなりました',
      /**
       * Description of the toast shown when this device found its account deleted and kept the wallets as wallets without an account
       */
      description:
        'オフライン版を使用中です。ウォレットはこのデバイスに残されています。',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'ログアウトされました',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'このセッションは別のデバイスで終了されたか、期限が切れました。続けるには、もう一度ログインしてください。',
    },
    changesRefused: {
      /**
       * Title of the toast shown when the server refused some of the user's changes for good, such as an edit to a wallet they may only read. The changes were discarded and will not be retried
       */
      title: '保存されなかった変更があります',
      /**
       * Description of the toast shown when the server refused some of the user's changes for good. {n} is how many changes were discarded
       */
      description: 'サーバーが{n}件の変更を拒否したため、破棄されました。',
    },
    appUpdate: {
      /**
       * Title of the toast shown once a new version of the app has been downloaded in the background. It stays until the user reloads or dismisses it
       */
      title: '新しいリリースの準備ができました!',
      /**
       * Description of the toast offering the new version. Reloading switches every open tab of the app to it at once
       */
      description: '再読み込みすると反映されます。',
      /**
       * Button of the new version toast that reloads the app into the new version
       */
      reload: '再読み込み',
      /**
       * Link at the end of the new version toast's description that opens the list of changes on the naito.one website, in a new tab
       */
      changelog: '新機能を見る',
    },
    clockAhead: {
      /**
       * Title of the toast shown while the server refuses the user's changes because the date and time of their device are ahead of the server's. It stays until the clock is correct
       */
      title: 'お使いのデバイスの時計が進んでいます',
      /**
       * Description of the toast shown while the device's clock is ahead of the server's. The changes stay on the device and are saved once the clock is correct
       */
      description: 'このデバイスの日時が正しくなるまで、変更を保存できません。',
    },
    inAppBrowser: {
      /**
       * Title of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app, which show links in a browser of their own. It stays until the user dismisses it
       */
      title: 'ブラウザで naito Wallet を開いてください',
      /**
       * Description of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app. The menu is the one of that app, usually three dots in a corner of the screen
       */
      description:
        'このページは別のアプリ内で開いているため、ここで入力した内容は失われる可能性があり、ブラウザにも反映されません。画面の隅のメニューからブラウザで開いてください。',
      /**
       * Button of the in-app browser toast that opens this page in the user's browser. Only shown on Android
       */
      open: 'ブラウザで開く',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: 'このウォレットは存在しません',
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description:
        '削除されたか、リンクが間違っている可能性があります。代わりに、ウォレット一覧から開いてください。',
    },
    walletRotating: {
      /**
       * Title of the toast shown when the user opens a wallet whose key is being replaced, on this device or another. The user is sent to the wallets overview at the same time
       */
      title: 'このウォレットは新しい鍵に置き換え中です',
      /**
       * Description of the toast shown when the user opens a wallet whose key is being replaced. The user is sent to the wallets overview at the same time
       */
      description: '置き換えが完了すると、また開けるようになります。',
    },
    rotationsResumed: {
      /**
       * Title of the toast shown at startup when this device continues replacing the key of wallets, which a previous visit left unfinished, such as after a reload during a password change. It goes away once every replacement is done
       */
      title: 'ウォレットの鍵の置き換えを続けています',
      /**
       * Description of the toast shown at startup when this device continues replacing the key of wallets a previous visit left unfinished. It goes away once every replacement is done
       */
      description:
        'このデバイスは、ウォレットに新しい鍵を設定する途中で中断されました。完了するまでアプリを開いたままにしてください。',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: 'この債務は存在しません',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        '削除されたか、リンクが間違っている可能性があります。代わりに、ウォレットの債務一覧から開いてください。',
    },
    plannedNotFound: {
      /**
       * Title of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      title: 'この予定支払いは存在しません',
      /**
       * Description of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      description:
        '削除されたか、リンクが間違っている可能性があります。代わりに、ウォレットの予定支払い一覧から開いてください。',
    },
    budgetNotFound: {
      /**
       * Title of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      title: 'この予算は存在しません',
      /**
       * Description of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      description:
        '削除されたか、リンクが間違っている可能性があります。ウォレットの予算一覧から開いてください。',
    },
    /**
     * Placeholder and accessible name of the box the user types text to look for in, on the records and statistics pages
     */
    searchRecords: '支払先または説明を検索',
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: '検索',
    /**
     * Placeholder of a search field that narrows a list to what matches it, and offers to create an item named after the search when nothing matches
     */
    searchOrCreate: '検索または作成',
    /**
     * Option of a filter that leaves every item in the list
     */
    all: 'すべて',
    sorts: {
      /**
       * Option ordering a list by name, from A to Z
       */
      name: '名前順',
      /**
       * Option ordering a list newest first
       */
      recent: '新しい順',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'キャンセル',
    /**
     * Label of the button that drops something for good without saving it: the changes of a form, an import, or an Apple Pay payment
     */
    discard: '破棄',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      '他のデバイスを紛失した場合にのみ引き継いでください。まだ鍵を置き換え中の場合は、そのデバイスの完了をお待ちください。引き継ぐと、このデバイスが保持しているデータと、サーバーからまだ開けるデータだけが残ります。他のデバイスだけにある変更は完全に失われます。{more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      '他のデバイスだけにある変更と、すでに新しい鍵になっているもののこのデバイスにない行は、完全に失われることを理解しました',
    /**
     * Shown in every modal whose confirmation gives wallets a new key, such as revoking access, forgetting a user or changing the password. Re-encrypting a wallet's rows takes longer the more it holds, and closing the app stops it until it is resumed
     */
    rotationDuration:
      'ウォレットのデータが多いほど新しい鍵の設定に時間がかかるため、完了するまでこの画面を開いたままにしてください。',
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: '閉じる',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: '共有',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: '取り消す',
    /**
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
     */
    delete: '削除',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: '退出',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: '除外',
    accessLevel: {
      /**
       * Access level that lets a known user see a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: '閲覧可',
      /**
       * Access level that lets a known user see and change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: '編集可',
    },
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: '確認',
    /**
     * Label of every button that goes back one step: the button of the greeting page and the tooltip of the back button in a wallet's header
     */
    back: '戻る',
    /**
     * Tooltip and accessible name of the button that opens and closes the sidebar of a wallet
     */
    toggleSidebar: 'サイドバーを開閉',
    /**
     * Name of every link to the naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: '詳細を見る',
    /**
     * Tooltip of every link to the naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: '既知のユーザーの確認',
    /**
     * Tooltip of the link to the naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: '鍵の置き換え',
    /**
     * Tooltip of the link to the naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'パスワードは復元できません',
    /**
     * Name of the link to the naito.one Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: '利用規約',
    /**
     * Name of the link to the naito.one Privacy Policy, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    privacyPolicy: 'プライバシーポリシー',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'ウォレット「{name}」',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: '表示する記録はありません。',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'ウォレットを作成',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: '口座を作成',
    /**
     * Tooltip of the buttons that open the modal creating an account: the one at the end of the accounts page and the one on a wallet's overview
     */
    createAccountTooltip: '銀行口座や現金など、お金の置き場所を追加します',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: '口座を編集',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: 'ラベルを作成',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: 'ラベルを編集',
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: 'カテゴリを作成',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'カテゴリを編集',
    /**
     * Button opening the form of a new budget, and title of that form
     */
    createBudget: '予算を作成',
    /**
     * Button opening the form of an existing budget, and title of that form
     */
    editBudget: '予算を編集',
    /**
     * Name of a budget counting every expense, when the user gave it no name and it has no category or label
     */
    allExpenses: 'すべての支出',
    /**
     * Name of a budget counting every income, when the user gave it no name and it has no category or label
     */
    allIncome: 'すべての収入',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: '債務を作成',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: '債務を編集',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: '記録を作成',
    /**
     * Label of every button that creates a planned payment: the floating button of the planned payments page, and the title and submit button of the modal it opens
     */
    createPlanned: '予定支払いを作成',
    /**
     * Tooltip of the buttons that create a record, a debt or a planned payment. Shown while they are disabled because the wallet has no account yet
     */
    requiresAccount: '記録を追加する前に、最初の口座を作成してください',
    /**
     * Shown in the record list in place of the category of a transfer between two of the wallet's accounts, and used as the name of the wallet's transfers category when a wallet is created
     */
    transfer: '振替',
    /**
     * Shown in the record list in place of the category of a transfer to or from somewhere the wallet does not track
     */
    transferOutside: '外部への振替',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another of the user's wallets, named {wallet}
     */
    transferToWallet: '「{wallet}」への振替',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another of the user's wallets, named {wallet}
     */
    transferFromWallet: '「{wallet}」からの振替',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferToOtherWallet: '別のウォレットへの振替',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferFromOtherWallet: '別のウォレットからの振替',
    /**
     * Option offered on both sides of a transfer, standing for somewhere the wallet does not track, so that money can be moved in from or out to it
     */
    outside: '外部',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title of the modal it opens
     */
    editRecord: '記録を編集',
    /**
     * Label of the button that saves changes to an existing record
     */
    saveRecord: '記録を保存',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: '記録を追加',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: '名前',
    /**
     * Label of the currency field of every form that has one: the wallet and account forms
     */
    currency: '通貨',
    /**
     * Label of the currency field of the wallet forms. The wallet's totals are shown in this currency, converting the accounts in other currencies
     */
    mainCurrency: '主要通貨',
    /**
     * Description under the main currency field of the wallet forms
     */
    mainCurrencyDescription:
      '合計・債務・統計を表示する通貨です。いつでも変更できます。口座はどの通貨でも作成できます',
    /**
     * Warning in the forms importing a file whose accounts are in several currencies, listed as {currencies}. An account in a currency new to the wallet is converted one to one until the user sets its exchange rate
     */
    checkRates:
      'このファイルには{currencies}の口座があります。インポート後に、各口座の為替レートを確認してください。',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: '色',
    /**
     * Label of the field naming who the money goes to: in the record form while the entry takes money out, and on a debt while I owe the person, in the debt form, the record form and the split picker. Also names that field wherever the direction isn't known: the column role of an import, the preview of a cleaned payee, and the search field
     */
    payee: '支払先',
    /**
     * Label of the field naming who the money comes from: in the record form while the entry brings money in, and on a debt while the person owes me, in the debt form, the record form and the split picker
     */
    payer: '支払元',
    /**
     * Label of the free text field describing a record or a debt
     */
    description: '説明',
    /**
     * Label of the amount field of the record and debt forms. A negative amount is money spent and a positive one is money received
     */
    amount: '金額',
    /**
     * Label of the account field of the record and debt forms
     */
    account: '口座',
    /**
     * Label of the date field of the debt forms
     */
    date: '日付',
    /**
     * Label of the category field of a record, and title of the category picker
     */
    category: 'カテゴリ',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'ラベル',
    /**
     * Shown in the dropdown of a labels field when it has no label to list. The wallet may have no labels, or the search may match no label
     */
    noLabels: 'ラベルなし',
    /**
     * Shown in place of the value of a field the user has not picked anything for yet
     */
    choose: '選択…',
    /**
     * Title of the error notification shown when the payments that have come due could not be recorded
     */
    materialiseFailed: '期日が来た支払いを記録できませんでした',
    plannedTip: {
      /**
       * Title of the tip shown after the user saved their first planned payment, pointing at the menu entry that lists them
       */
      title: '「予定支払い」に保存しました',
      /**
       * Text of the tip on the "Planned payments" menu entry. Validating turns one occurrence of the planned payment into a record
       */
      body: '承認すると記録になります。「自動承認」なら、自動的に記録されます。',
    },
    paymentsRecorded: {
      /**
       * Title of the notification shown when the iPhone app opens and records the Apple Pay transactions the Shortcuts automation queued since. The count is interpolated as {n}, and the name of the wallet they were recorded in as {wallet}
       */
      title: '不在中に{n}件のApple Pay取引を「{wallet}」に記録しました',
      /**
       * Button of that notification, opening the records page filtered to the recorded transactions
       */
      show: '表示',
    },
    paymentsTip: {
      /**
       * Title of the notification shown once in the iPhone app, after the user typed an expense by hand, suggesting the Apple Pay automation
       */
      title: 'Apple Payの自動化',
      /**
       * Text of the notification suggesting the Apple Pay automation
       */
      description:
        'ショートカットを使えば、Apple Payの取引をnaito Walletに自動で入力できます。',
      /**
       * Button of that notification, opening the Apple Pay section of the settings
       */
      setUp: '設定する',
    },
    categoriesLabelsTip: {
      /**
       * Title of the tip shown the first time the user opens the categories page or the labels page
       */
      title: 'カテゴリとラベル',
      /**
       * Text of the tip on the categories and labels pages. A record has one category and any number of labels
       */
      body: 'カテゴリは記録を分類します。ラベルは旅行やプロジェクト、習慣など、カテゴリをまたいで記録に付けることができます。',
    },
    demo: {
      kinds: {
        /**
         * Name of a demo wallet of made-up personal finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        personal: '個人',
        /**
         * Name of a demo wallet of a small business's made-up finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        business: '小規模事業',
      },
      /**
       * Title of the error toast shown when a demo wallet could not be created
       */
      failed: 'デモウォレットを作成できませんでした',
    },
  },
  categories: {
    required: {
      /**
       * Name of the category of transfers between accounts
       */
      transfers: '振替',
      /**
       * Name of the category of opening balances and balance corrections
       */
      adjustments: '調整',
      /**
       * Name of the category of debt records where money leaves the wallet, such as lending or repaying
       */
      loanInterests: '貸付・利息',
      /**
       * Name of the category of debt records where money arrives, such as borrowing or being repaid
       */
      lendingRenting: '借入・賃借',
      /**
       * Name of the category of records nobody categorised yet, such as imported ones
       */
      missing: '未分類',
    },
    personal: {
      /**
       * Name of a category, at the root of the tree
       */
      foodDrinks: '飲食',
      /**
       * Name of a category, under "Food, drinks"
       */
      barCafe: 'バー・カフェ',
      /**
       * Name of a category, under "Food, drinks"
       */
      groceries: '食料品',
      /**
       * Name of a category, under "Food, drinks"
       */
      restaurantFastFood: 'レストラン・ファストフード',
      /**
       * Name of a category, at the root of the tree
       */
      shopping: '買い物',
      /**
       * Name of a category, under "Shopping"
       */
      clothesShoes: '衣類・靴',
      /**
       * Name of a category, under "Shopping"
       */
      electronicsAccessories: '電子機器・アクセサリー',
      /**
       * Name of a category, under "Shopping"
       */
      homeGarden: '住まい・庭',
      /**
       * Name of a category, under "Shopping"
       */
      petsAnimals: 'ペット・動物',
      /**
       * Name of a category, under "Shopping"
       */
      stationeryTools: '文房具・工具',
      /**
       * Name of a category, at the root of the tree
       */
      housing: '住居',
      /**
       * Name of a category, under "Housing"
       */
      energyUtilities: '光熱費',
      /**
       * Name of a category, under "Housing"
       */
      maintenanceRepairs: 'メンテナンス・修理',
      /**
       * Name of a category, under "Housing"
       */
      mortgage: '住宅ローン',
      /**
       * Name of a category, under "Housing"
       */
      propertyInsurance: '住宅保険',
      /**
       * Name of a category, under "Housing"
       */
      rent: '家賃',
      /**
       * Name of a category, under "Housing"
       */
      services: 'サービス',
      /**
       * Name of a category, at the root of the tree
       */
      transportation: '交通',
      /**
       * Name of a category, under "Transportation"
       */
      businessTrips: '出張',
      /**
       * Name of a category, under "Transportation"
       */
      longDistance: '長距離移動',
      /**
       * Name of a category, under "Transportation"
       */
      publicTransport: '公共交通機関',
      /**
       * Name of a category, under "Transportation"
       */
      taxi: 'タクシー',
      /**
       * Name of a category, at the root of the tree
       */
      vehicle: '車両',
      /**
       * Name of a category, under "Vehicle"
       */
      fuelElectricity: '燃料・電気',
      /**
       * Name of a category, under "Vehicle"
       */
      leasing: 'リース',
      /**
       * Name of a category, under "Vehicle"
       */
      parking: '駐車場',
      /**
       * Name of a category, under "Vehicle"
       */
      rentals: 'レンタル',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleInsurance: '車両保険',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleMaintenance: '車両のメンテナンス',
      /**
       * Name of a category, at the root of the tree
       */
      lifeEntertainment: '生活・娯楽',
      /**
       * Name of a category, under "Life, entertainement"
       */
      activeSportFitness: 'スポーツ・フィットネス',
      /**
       * Name of a category, under "Life, entertainement"
       */
      booksAudioSubscriptions: '本・音声・定期購読',
      /**
       * Name of a category, under "Life, entertainement"
       */
      charityGifts: '寄付・贈り物',
      /**
       * Name of a category, under "Life, entertainement"
       */
      cultureSportEvents: '文化・スポーツイベント',
      /**
       * Name of a category, under "Life, entertainement"
       */
      educationDevelopment: '教育・自己啓発',
      /**
       * Name of a category, under "Life, entertainement"
       */
      healthCareDoctor: '医療・診察',
      /**
       * Name of a category, under "Life, entertainement"
       */
      hobbies: '趣味',
      /**
       * Name of a category, under "Life, entertainement"
       */
      holidayTripsHotels: '休暇・旅行・ホテル',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lifeEvents: '冠婚葬祭',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lotteryGambling: '宝くじ・ギャンブル',
      /**
       * Name of a category, under "Life, entertainement"
       */
      tvStreaming: 'テレビ・配信',
      /**
       * Name of a category, under "Life, entertainement"
       */
      wellnessBeauty: '健康・美容',
      /**
       * Name of a category, at the root of the tree
       */
      communicationPc: '通信・PC',
      /**
       * Name of a category, under "Communication, PC"
       */
      internet: 'インターネット',
      /**
       * Name of a category, under "Communication, PC"
       */
      phoneCellPhone: '電話・携帯電話',
      /**
       * Name of a category, under "Communication, PC"
       */
      postalServices: '郵便サービス',
      /**
       * Name of a category, under "Communication, PC"
       */
      softwareAppsGames: 'ソフトウェア・アプリ・ゲーム',
      /**
       * Name of a category, at the root of the tree
       */
      financialExpenses: '金融費用',
      /**
       * Name of a category, under "Financial expenses"
       */
      advisory: '相談料',
      /**
       * Name of a category, under "Financial expenses"
       */
      chargesFees: '手数料',
      /**
       * Name of a category, under "Financial expenses"
       */
      fines: '罰金',
      /**
       * Name of a category, under "Financial expenses"
       */
      insurances: '保険',
      /**
       * Name of a category, under "Financial expenses"
       */
      taxes: '税金',
      /**
       * Name of a category, at the root of the tree
       */
      investments: '投資',
      /**
       * Name of a category, under "Investments"
       */
      collections: 'コレクション',
      /**
       * Name of a category, under "Investments"
       */
      financialInvestments: '金融投資',
      /**
       * Name of a category, under "Investments"
       */
      realty: '不動産',
      /**
       * Name of a category, under "Investments"
       */
      savings: '貯蓄',
      /**
       * Name of a category, under "Investments"
       */
      vehiclesChattels: '車両・動産',
      /**
       * Name of a category, at the root of the tree
       */
      income: '収入',
      /**
       * Name of a category, under "Income"
       */
      checksCoupons: '小切手・クーポン',
      /**
       * Name of a category, under "Income"
       */
      duesGrants: '会費・助成金',
      /**
       * Name of a category, under "Income"
       */
      gifts: '贈与',
      /**
       * Name of a category, under "Income"
       */
      interestsDividends: '利息・配当',
      /**
       * Name of a category, under "Income"
       */
      incomeLotteryGambling: '宝くじ・ギャンブル',
      /**
       * Name of a category, under "Income"
       */
      refunds: '還付・返金(税金、購入)',
      /**
       * Name of a category, under "Income"
       */
      rentalIncome: '賃貸収入',
      /**
       * Name of a category, under "Income"
       */
      sale: '売却',
      /**
       * Name of a category, under "Income"
       */
      wageInvoices: '給与・請求',
      /**
       * Name of a category, at the root of the tree
       */
      others: 'その他',
    },
    business: {
      /**
       * Name of a category, at the root of the tree
       */
      salesRevenue: '売上',
      /**
       * Name of a category, under "Sales revenue"
       */
      products: '商品',
      /**
       * Name of a category, under "Sales revenue"
       */
      services: 'サービス',
      /**
       * Name of a category, at the root of the tree
       */
      otherRevenue: 'その他の収益',
      /**
       * Name of a category, under "Other revenue"
       */
      interestCapitalGains: '利息・譲渡益',
      /**
       * Name of a category, under "Other revenue"
       */
      miscellaneousRevenue: '雑収入',
      /**
       * Name of a category, under "Other revenue"
       */
      refunds: '還付(税金)',
      /**
       * Name of a category, at the root of the tree
       */
      newFunding: '新規調達',
      /**
       * Name of a category, under "New funding"
       */
      newEquityInvestments: '新規の出資',
      /**
       * Name of a category, under "New funding"
       */
      newNotesBonds: '新規の手形・社債',
      /**
       * Name of a category, at the root of the tree
       */
      spaceEquipment: '場所・設備',
      /**
       * Name of a category, under "Space, equipment"
       */
      equipmentRent: '設備の賃借・リース',
      /**
       * Name of a category, under "Space, equipment"
       */
      repairsMaintenance: '修理・メンテナンス',
      /**
       * Name of a category, under "Space, equipment"
       */
      spaceRent: '場所の賃料',
      /**
       * Name of a category, under "Space, equipment"
       */
      utilities: '光熱費',
      /**
       * Name of a category, at the root of the tree
       */
      payrollTravel: '人件費・出張',
      /**
       * Name of a category, under "Payroll, travel"
       */
      contractors: '外注先',
      /**
       * Name of a category, under "Payroll, travel"
       */
      educationTeamEvents: '研修・チームイベント',
      /**
       * Name of a category, under "Payroll, travel"
       */
      employees: '従業員',
      /**
       * Name of a category, under "Payroll, travel"
       */
      travelExpenses: '出張費',
      /**
       * Name of a category, at the root of the tree
       */
      inventoryPurchase: '仕入れ',
      /**
       * Name of a category, under "Inventory purchase"
       */
      goodsForSale: '販売用商品',
      /**
       * Name of a category, under "Inventory purchase"
       */
      material: '材料',
      /**
       * Name of a category, under "Inventory purchase"
       */
      otherSupplies: 'その他の消耗品',
      /**
       * Name of a category, under "Inventory purchase"
       */
      parts: '部品',
      /**
       * Name of a category, at the root of the tree
       */
      operationalServices: '業務サービス',
      /**
       * Name of a category, under "Operational services"
       */
      customerServices: 'カスタマーサービス',
      /**
       * Name of a category, under "Operational services"
       */
      logisticsServices: '物流サービス',
      /**
       * Name of a category, under "Operational services"
       */
      marketingSalesServices: 'マーケティング・営業サービス',
      /**
       * Name of a category, under "Operational services"
       */
      operationsComputingServices: '運用・IT サービス',
      /**
       * Name of a category, under "Operational services"
       */
      otherKeyServices: 'その他の主要サービス',
      /**
       * Name of a category, at the root of the tree
       */
      otherBillsCharges: 'その他の請求・費用',
      /**
       * Name of a category, under "Other bills, charges"
       */
      accountingLegalServices: '会計・法務サービス',
      /**
       * Name of a category, under "Other bills, charges"
       */
      interestChargesInsurance: '利息・手数料・保険',
      /**
       * Name of a category, under "Other bills, charges"
       */
      otherAdminExpenses: 'その他の管理費',
      /**
       * Name of a category, under "Other bills, charges"
       */
      softwareTelecom: 'ソフトウェア・通信',
      /**
       * Name of a category, under "Other bills, charges"
       */
      taxes: '税金',
      /**
       * Name of a category, at the root of the tree
       */
      loansRepayment: '借入の返済',
      /**
       * Name of a category, under "Loans repayment"
       */
      notesBonds: '手形・社債',
      /**
       * Name of a category, at the root of the tree
       */
      assetsPurchase: '資産の購入',
      /**
       * Name of a category, under "Assets purchase"
       */
      equipmentTools: '設備・工具',
      /**
       * Name of a category, under "Assets purchase"
       */
      informationTechnology: '情報技術',
      /**
       * Name of a category, under "Assets purchase"
       */
      licences: 'ライセンス',
      /**
       * Name of a category, under "Assets purchase"
       */
      machinesVehicles: '機械・車両',
      /**
       * Name of a category, under "Assets purchase"
       */
      propertyFurniture: '不動産・家具',
    },
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'ログイン',
      /**
       * Description search engines and link previews show for the login page. About 155 characters at most, since longer ones are cut
       */
      description:
        'ログインして、ウォレットを複数のデバイス間や共有相手と同期できます。エンドツーエンド暗号化なので、私たちを含め誰も中身を読めません。',
      form: {
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'パスワード',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'このデバイスを信頼する',
        /**
         * Tooltip of the link to the naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
         *
         * Check official documentation name in the corresponding language
         */
        trustTooltip: '信頼済みデバイスと未信頼デバイス',
        /**
         * Shown under the trust checkbox in the login and signup forms when it is checked and locked, because the wallets created on this device without an account move to the account
         */
        trustForced:
          'このデバイスにあるウォレットを残すために必要です。ウォレットはアカウントに移行されます。',
      },
      /**
       * Label of the button on the login page that opens the documentation about what the user can still do without their password. No one can reset the password, so it must not read like a password reset
       */
      recoveryOptions: '復旧の選択肢',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'アカウントを作成',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'アカウントなしでオフライン利用',
      /**
       * Title of the error notification shown when logging in or unlocking fails. Its description says why
       */
      failed: 'ログインに失敗しました',
    },
    signup: {
      /**
       * Title of the signup page, shown above the signup form. Also the label of the form's submit button, and of the button opening the signup page under the offer on the subscription page
       */
      signup: '新規登録',
      /**
       * Description search engines and link previews show for the signup page. About 155 characters at most, since longer ones are cut
       */
      description:
        '名前もメールも電話番号も不要でアカウントを作成。ウォレットの同期と共有ができ、エンドツーエンド暗号化のうえスイスで保管されます。',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'パスワードの確認',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: '別の名前を生成',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: '生成中...',
        /**
         * Shown under the username field in the signup form
         */
        saveUsername:
          'パスワードと一緒に保管してください。ログインに両方必要です。',
        /**
         * Label of the checkbox in the signup form and in the password change form confirming the user understands that nobody can recover their data if they forget their password
         *
         * A link to the naito Wallet documentation about it, named "Learn more", is interpolated as {more}
         */
        noRecovery:
          'パスワードを忘れると、誰もデータを復元できないことを理解しました。{more}',
        /**
         * Label of the checkbox in the signup form accepting the Terms of Service and the Privacy Policy
         *
         * A link to the Terms of Service, named "Terms of Service", is interpolated as {terms}, and a link to the Privacy Policy, named "Privacy Policy", as {privacy}
         */
        acceptTerms: '{terms}と{privacy}を読み、同意します',
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: '既存のアカウントを使う',
      /**
       * Title of the error notification shown when creating the account fails. Its description says why
       */
      failed: '登録に失敗しました',
      /**
       * Title of the error notification shown when the server could not generate a username for the signup form. Its description says why
       */
      generateFailed: 'ユーザー名を生成できませんでした',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'ホーム',
      /**
       * Title of the home page in search results, link previews and the browser tab. About 60 characters at most, since longer ones are cut
       */
      searchTitle: 'naito Wallet:銀行ログイン不要のプライベート家計簿',
      /**
       * Description search engines and link previews show for the home page. About 155 characters at most, since longer ones are cut
       */
      description:
        '銀行ログイン、AI、広告なしのプライベートな家計簿・支出管理アプリ。銀行のファイルをインポートし、友人との債務も管理できます。ブラウザで無料。',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: '自分だけが読める空のウォレットを新しく作成します',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'ウォレットはまだありません。最初の1つを作成しましょう!',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: '共有ウォレット',
      /**
       * Name given to the copy made when duplicating a wallet, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name}(コピー)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: '複製に失敗しました',
      tip: {
        /**
         * Title of the tip on the only wallet of the home page, shown once the user has their first wallet
         */
        title: '初めてのウォレット',
        /**
         * Text of the tip on the only wallet of the home page, inviting the user to open it
         */
        body: '初めてのウォレット、おめでとうございます!開いて口座を追加しましょう。',
      },
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: '共有',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'あなたのあいさつリンク',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          '共有用リンクを生成して、相手があなたを確認し、ウォレットを共有できるようにします',
        /**
         * Shown above the nickname field to explain where it will be seen and what it defaults to
         */
        hint: 'リンクを開いた相手に表示される名前です。初期値はユーザー名です',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'ニックネーム',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'リンクを取得',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip:
          'このニックネームであなたを紹介するリンクとQRコードを作成します',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: '既知のユーザー',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: '以前に本人確認をしたユーザー',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'まだ誰もいません。相手のあいさつリンクを開くか、下からQRコードをスキャンして追加してください。',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'QRコードからユーザーを追加',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'カメラを開いて、一緒にいる相手のあいさつQRコードをスキャンします',
      },
      apiAccess: {
        /**
         * Heading of the share page's section about API keys, which let the user's own programs read or write some of their wallets
         */
        title: 'APIアクセス',
        /**
         * Shown under the heading of the API access section
         */
        description: '外部のプログラムからnaito Walletを操作できるようにします',
        /**
         * Label of the button that opens the page managing API keys
         */
        manage: 'APIキーを管理',
        /**
         * Tooltip and accessible name of the switch left of the button managing API keys. The switch turns API access on for this device. Turning it on opens a modal explaining API access first. Turning it off revokes every key
         */
        enable: 'APIアクセスを有効にする',
      },
    },
    'share-api': {
      /**
       * Title of the page that manages API keys, which let a program of the user read or write some of their wallets
       */
      'share-api': 'APIキー',
      /**
       * Shown under the title of the API keys page
       */
      description:
        '上級者向けです。ウォレットにアクセスする外部プログラムごとに、キーを1つずつ作成してください。データを守るため、使っていないキーは削除してください',
      /**
       * Shown instead of the list of API keys when the user has none
       */
      empty: 'APIキーはまだありません',
      /**
       * Label of the button that opens the modal creating an API key
       */
      create: 'APIキーを作成',
      /**
       * Shown under an API key's name, with when a program last used it. {date} is a date and time
       */
      lastUsed: '最終使用:{date}',
      /**
       * Shown under an API key's name when no program used it yet
       */
      neverUsed: '未使用',
      /**
       * Warning on an API key that can no longer reach some of its wallets, because their key was replaced. Shown in place of when the key was last used
       */
      lost: '一部のウォレットにアクセスできなくなりました。新しいキーを作成してください',
      /**
       * Name shown for an API key whose details can't be decrypted, which only happens if the server tampered with them
       */
      unreadable: '読み取れないキー',
      /**
       * Label of the icon button that revokes an API key
       */
      revoke: '取り消す',
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'あいさつ',
      /**
       * Shown under the title of the greeting page when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'このユーザーは確認済みです',
      /**
       * Shown under the title of the greeting page when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'あるユーザーが次の名前で自己紹介しています:「{nickname}」',
      /**
       * Shown under the title of the greeting page when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        '以前に確認したユーザーが次の名前で自己紹介しています:「{nickname}」',
      /**
       * Shown under the title of the greeting page when the greeting link cannot be read
       */
      damaged: 'このあいさつリンクは不完全か、壊れています',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: '同じユーザーの以前のエントリ',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: '相手のニックネーム',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: '相手の新しいニックネーム',
      /**
       * Label of the button that stores a new known user
       */
      add: '既知のユーザーに追加',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: 'このユーザーを確認して、既知のユーザーに追加します',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: '既知のユーザーを更新',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip: 'このユーザーの新しい鍵を確認して、エントリを置き換えます',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'ユーザーを確認しました',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription:
        'ニックネーム:「{nickname}」(v{version})({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: '確認に失敗しました',
    },
    subscription: {
      /**
       * Title of the page where the user pays for their account, also shown as label in the nav
       */
      subscription: 'サブスクリプション',
      paymentsOff: {
        /**
         * Title of the alert on the subscription page when the server the app syncs with takes no payments, such as a self-hosted one
         */
        title: '支払いはオフです',
        /**
         * Text of the alert on the subscription page when the server takes no payments. Its accounts never expire, so the offer below is greyed out
         */
        description:
          'このサーバーは支払いを受け付けていません。アカウントの期限はありません。',
      },
      /**
       * Subtitle of the subscription page
       */
      description: 'アカウントに期間を追加',
      /**
       * Notice under the card presenting the subscription, saying what naito Wallet is not. Its name can be mistaken for a payment or cryptocurrency wallet
       */
      disclaimer:
        'naito Walletは、お金を記録するためのツールです。銀行でも、決済サービスでも、暗号資産のウォレットでもなく、お金を預かったり動かしたりすることはありません。表示される内容は、金融アドバイスではありません。',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        '支払いをやめてアカウントを削除します。ウォレットはこのデバイスに残ります',
      status: {
        /**
         * State of an account with paid time left, where the last paid day is interpolated as {date}
         */
        paidUntil: '{date}まで支払い済み',
        /**
         * State of an account whose paid time ended, where the day it ended is interpolated as {date}. Also shown during the grace period, while the account still syncs
         */
        expiredOn: '{date}に期間が終了しました',
      },
      /**
       * Button under the account's state on the subscription page, shown while the user has automatic top-ups or pending payments. It opens their list
       */
      pending: '自動チャージと保留中のチャージ',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'チャージ履歴を読み込めませんでした',
      cancelledInStore: {
        /**
         * Alert on the subscription page, when the user cancelled their Google Play subscription. It still pays until its end
         */
        google:
          'Google Playのサブスクリプションはキャンセル済みで、更新されません。',
        /**
         * Alert on the subscription page, when the user cancelled their App Store subscription. It still pays until its end
         */
        apple:
          'App Storeのサブスクリプションはキャンセル済みで、更新されません。',
      },
      managedInStore: {
        /**
         * Alert on the subscription page of the website, when the account pays through a Google Play subscription
         */
        google:
          'サブスクリプションはGoogle Play経由で更新されます。Google Playアプリで管理または解約してください。',
        /**
         * Alert on the subscription page of the website, when the account pays through an App Store subscription
         */
        apple:
          'サブスクリプションはApp Store経由で更新されます。デバイスの設定で管理または解約してください。',
      },
      offer: {
        /**
         * Shown right after the monthly price of the subscription, such as "CHF 3"
         */
        perMonth: '/月',
        /**
         * Label of the button that opens the top-up modal. Also the title of that modal, and the action of the notice shown at the top of every page
         */
        addTime: '期間を追加',
        manage: {
          /**
           * Label of the button that opens the Google Play page where the user manages or cancels their subscription
           */
          google: 'Google Playで管理',
          /**
           * Label of the button that opens the App Store page where the user manages or cancels their subscription
           */
          apple: 'App Storeで管理',
        },
      },
    },
    paywall: {
      /**
       * Title of the page of the Android and iOS apps that sells the subscription, shown after signup and whenever the account has no paid time
       */
      paywall: '登録する',
      /**
       * Label of the button on the paywall that opens the modal deleting the user's account
       */
      deleteAccount: 'アカウントを削除',
      /**
       * Name of the link to the naito.one Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: '利用規約',
      /**
       * Name of the link to the naito.one Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'プライバシーポリシー',
      /**
       * Name of the link to the naito.one Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'ストアサブスクリプションポリシー',
      /**
       * Name of the link to the naito.one support page, at the bottom of the paywall
       */
      support: 'サポート',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: '設定',
      links: {
        /**
         * Heading of the section of the settings page that lists the pages of the naito.one website: documentation, support and legal documents
         */
        title: 'ヘルプと法的情報',
        /**
         * Name of the link to the naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'ドキュメント',
        /**
         * Name of the link to the naito.one support page, in the list of links on the settings page
         */
        support: 'サポート',
        /**
         * Name of the link to the naito.one Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'お支払いポリシー',
        /**
         * Name of the link to the naito.one Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'ストアサブスクリプションポリシー',
        /**
         * Name of the link to the naito.one legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
         *
         * Check official document name in the corresponding language
         */
        legalNotice: '法的通知',
      },
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'パスワードを変更',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'パスワードを変更すると、すべてのウォレットが再暗号化されます。アクセスを回復するには、ウォレットを共有している全員に新しいあいさつリンクを送る必要があります',
        form: {
          /**
           * Shown under the disabled username field of the change password form
           */
          usernameHelp: 'ユーザー名は変更できません',
          /**
           * Label of the current password field in the change password form
           */
          password: '現在のパスワード',
          /**
           * Label of the new password field in the change password form
           */
          newPassword: '新しいパスワード',
          /**
           * Label of the new password confirmation field in the change password form
           */
          confirmNewPassword: '新しいパスワードの確認',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            '鍵の置き換え中にこのデバイスを紛失した場合、データをオフラインで保持している別の信頼済みデバイスがない限り、パスワードを覚えていても全データにアクセスできなくなることを理解しました。中断した鍵の置き換えはいつでも再開できます。',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'パスワードの変更には、信頼済みデバイスでのセッションが必要です。もう一度ログインして、このデバイスを信頼してください。',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'ウォレットの鍵を置き換え中です。完了してからパスワードを変更してください。',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}:',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'アカウントの鍵を置き換えています...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: '「{name}」に新しい鍵を設定しています...',
        /**
         * Progress shown while the rotation of a wallet another device started is taken over, before the password changes, where the name of the wallet is interpolated as {name}
         */
        takingOver: '「{name}」の鍵の置き換えを引き継いでいます...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'パスワードを変更しました',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'パスワードを変更できませんでした',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'ウォレットに新しい鍵を設定できませんでした。再試行します',
        confirm: {
          /**
           * Title of the modal shown before the password changes, asking the user to confirm everything the key rotations need, such as who keeps access to the wallets they own
           */
          title: 'パスワード変更の確認',
          /**
           * Paragraph of the password change confirmation, shown when API access is on. The password change deletes every API key, because someone who knew the old password could have created one
           */
          apiKeys:
            '以前のパスワードを知る人がキーを作成した可能性があるため、APIキーは削除されます。変更後に、共有ページで新しいキーを作成してください。',
          /**
           * Title of the same modal while the password changes and the wallets get new keys, which needs nothing from the user
           */
          changing: 'パスワードを変更しています',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'チェックを入れたままの全員が、新しい鍵であなたのウォレットに再びアクセスできるようになります。各ユーザーのバージョンと確認日を確認してください。確認済みのバージョンと違う場合はチェックを外してください。そのユーザーはアクセスできなくなりますが、あいさつリンクで再確認し、あとでウォレットを共有し直せます。{more}',
          /**
           * Paragraph of the confirmation modal naming the wallets another device started giving a new key and never finished, whose rotation the password change takes over. The quoted names of the wallets are interpolated as {names}
           */
          takeOver:
            '別のデバイスが{names}の鍵の置き換えを開始しましたが、完了していません。パスワードを変更すると、先にその鍵の置き換えを引き継ぎます。',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            '別のデバイスがウォレット{ids}の鍵を置き換え中ですが、このデバイスには保存されていません。そのデバイスが完了するまでロックされたままです。',
        },
      },
      deleteAccount: {
        /**
         * Label of the button on the settings page that opens the modal confirming the deletion of the account
         */
        title: 'アカウントを削除',
        /**
         * Tooltip of the button that opens the modal confirming the deletion of the account
         */
        description:
          '確認用のウィンドウを開き、アカウントと所有するすべてのウォレットを削除します。先にエクスポートすることもできます。',
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': '概要',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': '口座',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: '口座はまだありません。最初の1つを作成しましょう!',
      /**
       * Shown in place of the list when the wallet has accounts but none matches the search
       */
      noMatch: '一致する口座はありません。',
      /**
       * Option ordering the accounts by their current balance, highest first
       */
      sortBalance: '残高順',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': '記録',
      /**
       * Shown under the title of the records page in place of its dates when the page shows records of all time
       */
      allTime: '全期間',
      /**
       * Button at the bottom of the filter sheet of the records page, which opens the export modal for the records the page shows
       */
      export: '表示中の記録をエクスポート',
      /**
       * Title of the alert shown on the records page after an import, until the user closes it. The number of rows imported is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '{count}行をインポートしました',
      /**
       * In the alert shown after an import, when some imported rows got no category, so they went under the "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedMissing: 'うち{count}行のカテゴリは選択できませんでした。',
      /**
       * In the alert shown after an import, when some imported rows are transfers whose other account the file doesn't name, so they went to "Outside", meaning out of the wallet. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedOutside:
        '{count}件の振替がウォレットの外部への振替になりました。ご自分の口座の1つへの振替だった場合は、記録を編集してその口座を選択してください。',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported transfers going outside the wallet
       */
      showOutside: '振替を表示',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported rows under the "Missing" category
       */
      showMissing: '不明を表示',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': '統計',
      tabs: {
        /**
         * Label of the tab of the statistics page showing what the wallet holds and how that moved over the period
         */
        balance: '残高',
        /**
         * Label of the tab of the statistics page showing what the planned payments of the period ahead come to
         */
        projections: '予測',
        /**
         * Label of the tab of the statistics page showing what came in and what went out over the period
         */
        cashFlow: 'キャッシュフロー',
        /**
         * Label of the tab of the statistics page showing where the money of the period went
         */
        expenses: '支出',
        /**
         * Label of the tab of the statistics page showing the figures of the period as tables
         */
        reports: 'レポート',
      },
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': '予定支払い',
      /**
       * Shown under the title of the planned payments page, saying the list has no span to choose: it holds every planned payment, whenever it falls due
       */
      showsAll: 'すべての期間の予定支払い',
      /**
       * Shown in place of the list when the wallet has no planned payment
       */
      empty: 'このウォレットに予定支払いはありません。',
      /**
       * Shown in place of the list when the wallet has planned payments but none matches the filter and the search
       */
      noMatch: '一致する予定支払いはありません。',
      kinds: {
        /**
         * Option of the filter that leaves only the planned payments bringing money in
         */
        income: '収入',
        /**
         * Option of the filter that leaves only the planned payments taking money out
         */
        expense: '支出',
        /**
         * Option of the filter that leaves only the planned transfers
         */
        transfer: '振替',
      },
      /**
       * Option ordering the planned payments by when they next come round, soonest first
       */
      sortNext: '次回日順',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has planned payments but none of them is active
         */
        active: '有効な予定支払いはありません。',
        /**
         * Shown in place of the list when the wallet has planned payments but none of them has ended
         */
        ended: '終了した予定支払いはありません。',
      },
      openTip: {
        /**
         * Title of the tip on the first planned payment of the list
         */
        title: '予定支払いを開く',
        /**
         * Text of the tip on the first planned payment of the list
         */
        body: '予定支払いをクリックすると、詳細、今後の予定日、すでに作成された記録を確認できます。',
      },
      formTip: {
        /**
         * Title of the tip on the date and repeat fields of the form, shown the first time the user creates a planned payment from this page
         */
        title: '1回のみ、または繰り返し',
        /**
         * Text of the tip on the date and repeat fields of the form. The form is the one used for records everywhere in the app
         */
        body: '記録と同じフォームです。予定支払いは、未来の日付に1回だけ、または繰り返すように設定できます。',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Link under the planned payment to a debt it repays or adds to, with the person's name interpolated as {payee}
       */
      debt: '「{payee}」さんとの債務',
      /**
       * Title of the page of one planned payment of a wallet
       */
      'wallets-walletId-planned-plannedId': '予定支払い',
      /**
       * Label of the button turning one payment that has come due into a record
       */
      validate: '記録する',
      /**
       * Label of the button saying the user does not want one payment of a planned payment
       */
      dismiss: 'この支払いをスキップ',
      /**
       * Label of the button that wants a skipped payment after all
       */
      restore: 'スキップを取り消す',
      /**
       * Shown under the date of a payment the user said they do not want
       */
      dismissed: 'スキップ済み',
      /**
       * Shown under the date of the next payment, which has not come due yet
       */
      upcoming: 'これから',
      /**
       * Shown under the date of the next payment of a planned payment that validates itself. That payment becomes a record on its own when its date passes
       */
      upcomingAuto: '自動的に記録されます',
      /**
       * Shown under the date of a payment that has come due and is waiting for the user to confirm it
       */
      waiting: '承認待ち',
      /**
       * Title of the error notification shown when skipping a payment, or wanting it again, could not be stored
       */
      dismissFailed: 'この支払いを変更できませんでした',
      /**
       * Tooltip of the button that ends the recurrence of a planned payment today, so it plans nothing more
       */
      archive: 'アーカイブ',
      /**
       * Tooltip of the button on an archived planned payment that makes its recurrence never end again
       */
      unarchive: 'アーカイブ解除',
      /**
       * Title of the error notification shown when archiving or unarchiving a planned payment could not be stored
       */
      archiveFailed: 'この予定支払いをアーカイブできませんでした',
      /**
       * Body of the modal confirming that a planned payment is archived
       */
      archiveWarning:
        '繰り返しは今日で終了します。今日以降の支払いは予定されません。記録済みの支払いは残り、保留中の支払いは引き続き承認できます。',
      /**
       * Body of the modal confirming that an archived planned payment is unarchived
       */
      unarchiveWarning:
        '繰り返しの終了日がなくなり、再び支払いが予定されます。承認待ちの支払いが多数作成される場合があります。',
    },
    'wallets-walletId-budgets': {
      /**
       * Title of the budgets page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-budgets': '予算',
      /**
       * Shown in place of the list when the wallet has no budget
       */
      empty: 'このウォレットに予算はありません。',
      /**
       * Shown in place of the list when the wallet has budgets but none matches the filter and the search
       */
      noMatch: '一致する予算はありません。',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has budgets but all of them ended
         */
        active: '有効な予算はありません。',
        /**
         * Shown in place of the list when the wallet has budgets but none of them ended
         */
        ended: '終了した予算はありません。',
      },
      /**
       * Tooltip of the button at the end of the budgets page that opens the form of a new budget
       */
      createTooltip:
        'カテゴリやラベルごとに、支出や収入の見込み額を、繰り返しまたは特定の期間で設定します',
      /**
       * Sort of the budgets by how much of the current period's amount they already spent or received
       */
      sortSpent: '支出',
    },
    'wallets-walletId-budgets-budgetId': {
      /**
       * Title of the page of one budget
       */
      'wallets-walletId-budgets-budgetId': '予算',
      /**
       * Heading of the chart of what the budget's past periods spent or received, against the amount each one expected
       */
      periods: '過去の期間',
      /**
       * Bars of the chart of the past periods: what the matching records came to in each period
       */
      spent: '記録済み',
      /**
       * Line of the chart of the past periods: the amount each period expected
       */
      expected: '予算額',
      /**
       * Line of the chart of the past periods of a budget that rolls over: the amount each period had, with what earlier periods left or overspent
       */
      available: '繰り越し込み',
      /**
       * Button before the dates of the shown period, which shows the period before it
       */
      older: '前の期間',
      /**
       * Button after the dates of the shown period, which shows the period after it
       */
      newer: '次の期間',
      /**
       * Heading of the planned payments the budget counts
       */
      planned: '予定支払い',
      /**
       * Heading of the records the budget counts in the shown period
       */
      records: 'この期間の記録',
      /**
       * Shown in place of the records when the shown period has none the budget counts
       */
      noRecords: 'この期間に記録はありません。',
      /**
       * Floating button opening the form of a new planned payment counted in the budget
       */
      planPayment: '支払いを予定',
      /**
       * Floating button deleting the budget, and title of the modal confirming it
       */
      delete: '予算を削除',
      /**
       * Body of the modal confirming the deletion of a budget
       */
      deleteWarning: '予算とその履歴は削除されます。記録は残ります。',
      /**
       * Second paragraph of the modal confirming the deletion of a budget. {link} is the endInsteadLink text, which opens the budget form
       */
      endInstead: '履歴を残すには、代わりに{link}してください。',
      /**
       * Link of the endInstead paragraph, which closes the modal and opens the budget form
       */
      endInsteadLink: '終了日を設定',
      /**
       * Error toast shown when the budget could not be deleted
       */
      deleteFailed: '予算を削除できませんでした',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': '債務',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: '貸し',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: '借り',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: '完了',
      tabs: {
        /**
         * Tab of the debts that are still running, lent or borrowed
         */
        open: '未完了',
        /**
         * Tab of the debts that are settled or were closed
         */
        closed: '完了',
      },
      /**
       * Shown in place of the list when the wallet has no debt
       */
      empty: 'このウォレットに債務はありません。',
      /**
       * Shown in place of the list when the wallet has debts but none matches the filter and the search
       */
      noMatch: '一致する債務はありません。',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has debts but none of them is still running
         */
        open: '未完了の債務はありません。',
        /**
         * Shown in place of the list when the wallet has debts but none of them is settled or closed
         */
        closed: '完了した債務はありません。',
      },
      /**
       * Tooltip of the button at the end of the debts page that opens the modal creating a debt, while the wallet has an account
       */
      createTooltip: '貸したお金や借りたお金を、返済されるまで管理します',
      /**
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt, the money lent, borrowed or paid back
       */
      lend: 'お金を貸す・借りる',
      /**
       * Tooltip of the "Lend or borrow money" button of the modal opened by "Create debt"
       */
      lendTooltip: '受け渡したお金を記録し、その債務を開きます',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share someone owes the user
       */
      split: '支払いを分け合う',
      /**
       * Tooltip of the "Split a payment" button of the modal opened by "Create debt"
       */
      splitTooltip: '他の人と分け合う支払いを記録します',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share the user owes for the whole amount
       */
      paidForMe: '立て替えてもらった',
      /**
       * Tooltip of the "Someone paid for me" button of the modal opened by "Create debt"
       */
      paidForMeTooltip:
        '他の人に立て替えてもらった支払いを記録します。その分を後で返すことになります',
      /**
       * First row of the picker opened by "Split a payment" or "Someone paid for me", opening the form of a new payment instead of a recorded one
       */
      newPayment: '新しい支払い',
      /**
       * Title of the picker of the records that can be split, opened by "Split an existing payment"
       */
      pickRecord: '支払いを選択',
      openTip: {
        /**
         * Title of the tip on the first debt of the list
         */
        title: '債務を開く',
        /**
         * Text of the tip on the first debt of the list
         */
        body: '債務をクリックすると、記録を確認したり、編集したり、返済を予定したりできます。',
      },
      formTip: {
        /**
         * Title of the tip on the record form, shown the first time the user adds a debt from this page
         */
        title: '記録と同じフォーム',
        /**
         * Text of the tip on the record form opened from the debts page. The wallet overview is the wallet's home page, whose add button offers the same choices
         */
        body: '債務は記録の集まりなので、わざと同じフォームです。ウォレットの概要からも債務を追加できます。',
      },
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': '債務',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '({state})',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: '債務を免除',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: '債務を無視',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: '債務を再開',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        '債務の記録はすべて残りますが、未精算でも「完了」セクションに移動します。予定されていた返済は削除され、この債務と分け合う予定支払いは債務に影響しなくなります。あとで再開できます。',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: '債務は「未完了」セクションに戻ります。',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: '債務を変更できませんでした',
      /**
       * Label of the button opening the form of a planned payment that pays the debt back, by default in full a month from now
       */
      planRepayment: '返済を予定',
      /**
       * Heading of the planned payments that repay the debt or add to it, above the list of its records
       */
      planned: '予定',
      /**
       * Heading of the records of the debt, under its planned payments
       */
      records: '記録',
      /**
       * Title of the modal shown when the debt's balance just reached zero while repayments are still planned
       */
      settledTitle: '債務を精算しました',
      /**
       * Body of the modal shown when the debt's balance just reached zero while repayments are still planned. {n} is how many are planned
       */
      settledQuestion:
        'この債務は精算済みですが、返済がまだ{n}件予定されています。削除しますか?',
      /**
       * Button of the modal shown when the debt is settled, keeping the planned repayments
       */
      keepRepayments: '残す',
      /**
       * Button of the modal shown when the debt is settled, deleting the planned repayments
       */
      deleteRepayments: '削除',
      /**
       * Title of the error notification shown when deleting the planned repayments of a settled debt fails
       */
      deleteRepaymentsFailed: '予定していた返済を削除できませんでした',
      tip: {
        /**
         * Title of the first step of the tip on a debt's page, pointing at the button editing the debt
         */
        editTitle: '債務を編集',
        /**
         * Text of the first step of the tip on a debt's page. A debt is a list of records, each with a description of its own
         */
        editBody:
          '債務を編集すると、その名前や詳細が変わります。各記録の説明はそのまま残ります。',
        /**
         * Title of the second step of the tip on a debt's page, pointing at the "Plan a repayment" button
         */
        planTitle: '返済を予定',
        /**
         * Text of the second step of the tip on a debt's page, on the button that opens the form of a planned payment settling the debt
         */
        planBody:
          'この債務の残額の返済を、一度に、または複数回の支払いとして予定できます。',
      },
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'カテゴリ',
      /**
       * Tooltip of the button at the end of the categories page that opens the modal creating a category
       */
      createTooltip: '記録を分類するカテゴリを追加します',
      /**
       * Shown in place of the tree when no category matches the search
       */
      noMatch: '一致するカテゴリはありません。',
      /**
       * Heading of the section at the end of the categories page listing the categories the wallet needs, such as transfers and adjustments, which can't be deleted
       */
      needed: 'ウォレットに必要なカテゴリ',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'ラベル',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: 'ラベルはまだありません。最初の1つを作成しましょう!',
      /**
       * Shown in place of the list when the wallet has labels but none matches the search
       */
      noMatch: '一致するラベルはありません。',
      /**
       * Tooltip of the button at the end of the labels page that opens the modal creating a label
       */
      createTooltip: 'カテゴリをまたいで記録に付けるラベルを追加します',
    },
    'wallets-walletId-import': {
      /**
       * Title of the page of a wallet that imports files into it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'インポート',
      /**
       * Heading of the import section
       */
      importTitle: 'インポート',
      /**
       * Shown under the disabled file drop zone of a demo wallet, a wallet of made-up data
       */
      demo: 'デモウォレットのデータは架空のものなので、インポートはできません。',
      /**
       * Under the import heading, saying which files the dropzone takes
       */
      importDescription:
        'スプレッドシートや他の家計簿アプリの記録をこのウォレットに追加します',
      /**
       * Info box at the top of the import page, pointing to the home page, where a wallet can be created from a file
       *
       * A link to the home page, named "home page", is interpolated as {home}
       */
      newWallet:
        '新しいウォレットとしてインポートするには、{home}の「ウォレットを作成」を使ってください。',
      /**
       * Name of the link to the home page, interpolated in the info box at the top of the import page
       */
      homePage: 'ホームページ',
      /**
       * Heading of the section about what the app remembers from past imports
       */
      historyTitle: 'インポート履歴',
      /**
       * Under the import history heading
       */
      historyDescription:
        'アプリは、ファイルの種類ごとに設定した内容をすべてのウォレットで記憶し、次に同じ種類のファイルをインポートするときに活かします。',
      /**
       * Label of the button that opens the modal forgetting the import history
       */
      forgetHistory: 'インポート履歴を削除',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: '現金',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: '開始残高',
      /**
       * Label of the exchange rate field of an account in another currency than the wallet's main currency: what one unit of the account's currency, interpolated as {currency}, is worth in the main currency, interpolated as {main}
       */
      rate: '1 {currency}の価値({main})',
      /**
       * Description under the exchange rate field of the account form. Every account of the currency, interpolated as {currency}, shares one rate
       */
      rateDescription:
        '{currency}のすべての口座がこのレートを共有するため、ここで変更するとすべてに反映されます',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription: '「調整」カテゴリの記録として保存されます',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: '開始残高の日付',
      /**
       * Label of the field holding what the account holds at a moment the user picks, shown while editing an account
       */
      currentBalance: '現在の残高',
      /**
       * Description under the current balance field, explaining that stating one books a record under the "Adjustments" category and that leaving the field empty changes nothing
       */
      currentBalanceDescription:
        '「調整」の記録で、残高を実際の現在の残高に合わせます。空欄にすると残高はそのままです',
      /**
       * Label of the field holding the moment the stated current balance is counted at, shown while editing an account
       */
      currentBalanceDate: '残高の基準日時',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: '口座を保存できませんでした',
      rateTip: {
        /**
         * Title of the tip on the exchange rate field, shown the first time the user picks a currency other than the wallet's main one
         */
        title: '為替レート',
        /**
         * Text of the tip on the exchange rate field and the button beside it, which looks the rate up online
         */
        body: 'このレートは、口座の合計を主要通貨に換算するためのものです。横のボタンで、匿名でレートを取得できます。いつでも変更できます。各振替には、作成した日のレートが個別に保持されます。',
      },
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server, which the user knows as the cloud
       */
      busy: 'クラウドと同期中',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'オフライン',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server, which the user knows as the cloud
       */
      online: 'このデバイスとクラウドは同期済みです',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, but support lets it download for a while so the user can export their data. The changes made on this device don't upload
       */
      expired: '読み取り専用:残り期間なし',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, so nothing downloads or uploads
       */
      suspended: '同期停止中:残り期間なし',
      /**
       * Tooltip of the sync indicator in the header when the server refuses uploads because the storage of the user, or of the owner of a wallet shared with them, is full. Changes from the server still download
       */
      storageFull: '読み取り専用:ストレージ満杯',
      /**
       * Tooltip of the sync indicator in the header after sync hit an error that only a bug in the app explains. It stays until the app reloads
       */
      failed: '予期しないエラー:サポートにお問い合わせください',
    },
    categoryPicker: {
      /**
       * Label of the category button when several categories are picked, where {n} is how many
       */
      count: '{n}件のカテゴリ',
    },
    itemPicker: {
      /**
       * Label of a picker's button when several items are picked, where {n} is how many
       */
      count: '{n}件を選択中',
      /**
       * Shown in a picker when no item matches the search
       */
      empty: '一致なし',
      /**
       * Button of a picker of several items that unpicks every picked item
       */
      clear: 'クリア',
      /**
       * Button of a picker of several items that closes it once the user picked the items they want
       */
      done: '完了',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'アイコン',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: '親カテゴリ',
      /**
       * Option of the category form field choosing the parent category, which puts the category at the top level, under no other
       */
      noParent: 'カテゴリなし',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'ウォレットに必要なカテゴリのため、名前は変更できますが削除はできません。',
      /**
       * Shown in the category form for the transfers category, whose name the record list does not show, so the user can change neither its name nor the fact it exists
       */
      named:
        'ウォレットに必要なカテゴリで、名前はアプリが付けるため、色とアイコンのみ変更できます。',
      /**
       * Button beside the colour field of the category form, shown when the category's colour differs from the one of the category it sits under. Sets the colour to that one
       */
      parentColor: '親カテゴリの色を使う',
      /**
       * Button inside the name field of the category form, shown when the user renamed one of the categories the wallet started with. Gives it back its default name, which then follows the app's language
       */
      defaultName: '既定の名前を使う',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'カテゴリを保存できませんでした',
    },
    categoryTreeNode: {
      /**
       * Tooltip of the button on a row of the categories page that creates a category inside that one
       */
      create: 'サブカテゴリを追加',
      /**
       * Tooltip of the lock shown in place of the delete button on a category the wallet needs, such as transfers or adjustments
       */
      needed: 'ウォレットに必要なカテゴリのため、削除できません',
      /**
       * Tooltip of the lock shown in place of the delete button on a category holding, somewhere under it, a category the wallet needs
       */
      holdsNeeded: '中のカテゴリがウォレットに必要なため、削除できません',
    },
    categoryChipIcon: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: '予定支払いから作成',
      /**
       * Screen reader text on a record that is someone's share of a record split with them. Sighted users only see an icon
       */
      share: '分け合った記録の分担分',
    },
    categoryIconPicker: {
      /**
       * Button of the category form that opens the list of icons to choose the category's icon from. The chosen icon is shown beside it
       */
      choose: '選択',
      /**
       * Placeholder of the field searching the list of icons by their English name
       */
      search: 'アイコンを英語で検索',
      /**
       * Hint below the icons found by a search, also shown alone when none matched. It suggests searching generic and alternative words. In the translations, keep the examples in English, as the icons can only be searched for in English
       */
      broader:
        'お探しのアイコンが見つかりませんか?より一般的な言葉や別の言葉でお試しください(pictureの代わりにphoto、foodの代わりにbowl)',
    },
    budgetItem: {
      /**
       * What a budget spent or received in its current period, against what it expects. {spent} and {amount} are amounts
       */
      spent: '{amount}のうち{spent}',
      /**
       * Days left in the budget's current period. {n} is the number of days
       */
      daysLeft: '残り{n}日',
      /**
       * Shown in place of the days left by a budget whose first period is yet to come. {date} is its start
       */
      startsOn: '{date}から開始',
      /**
       * Shown in place of the days left by a budget whose last period is over. {date} is its end
       */
      endedOn: '{date}に終了',
      /**
       * Badge on a budget whose periods carry what they leave or overspend into the next ones
       */
      rollsOver: '繰り越しあり',
      /**
       * Shown in place of the days left when the user looks at a past period of a budget that goes on
       */
      past: '過去の期間',
      /**
       * Shown under the progress of an expense budget that spent more than it expects. {amount} is how much more
       */
      over: '{amount}超過',
      /**
       * Shown under the progress of a budget that hasn't reached what it expects. {amount} is how much is missing
       */
      left: '残り{amount}',
      /**
       * Shown under the progress of an income budget that received more than it expects. {amount} is how much more
       */
      extra: '{amount}多い',
    },
    budgetFormModal: {
      kinds: {
        /**
         * Tab of the budget form for a budget counting expenses, and option of the budgets page's filter that leaves only those budgets
         */
        expense: '支出',
        /**
         * Tab of the budget form for a budget counting income, and option of the budgets page's filter that leaves only those budgets
         */
        income: '収入',
      },
      /**
       * Label of the field naming the budget
       */
      name: '名前',
      /**
       * Help of the name field, which may stay empty
       */
      nameHelp: '任意です。未入力の場合はカテゴリ名またはラベルになります',
      /**
       * Label of the field holding what the budget expects in each period
       */
      amount: '期間ごとの金額',
      /**
       * Help of the amounts of the budget, listed with the period each one starts from
       */
      amountHelp: '各金額は、その期間から次の金額の期間まで適用されます',
      /**
       * Switch making what a budget's period leaves or overspends add to, or take from, the periods after it
       */
      rollover: '繰り越す',
      /**
       * Help of the switch making what a budget's period leaves or overspends carry into the periods after it, until the next amount starts
       */
      rolloverHelp:
        '期間の余りや超過分が、次の金額が始まるまで後の期間に繰り越されます',
      /**
       * Period an amount applies from. {date} is the start of that period
       */
      from: '{date}から',
      /**
       * Accessible name of the field choosing the period a new amount applies from
       */
      period: '最初の期間',
      /**
       * Button inside an amount that fills it with what the matching records came to per period while that amount applies, over the last 12 months at most
       */
      average: '該当する記録の平均で入力',
      /**
       * Button removing one amount. The amount before it then applies until the next one
       */
      deleteAmount: '金額を削除',
      /**
       * Button adding an amount that applies from a period the user picks
       */
      addAmount: '金額を追加',
      /**
       * Label of the field choosing the category the budget counts
       */
      category: 'カテゴリ',
      /**
       * Choice of the category field that counts records of every category
       */
      anyCategory: 'すべてのカテゴリ',
      /**
       * Help of the labels field
       */
      labelsHelp: 'いずれかのラベルが付いた記録を集計します',
      /**
       * Label of the field holding the start of the budget's first period
       */
      start: '開始',
      /**
       * Label of the field choosing how long each period of the budget lasts
       */
      repeats: '期間',
      /**
       * Choice of the period field for a budget with a single period, from its start to its end, such as a trip
       */
      once: '1回のみ(終了日まで)',
      periods: {
        /**
         * Choice of the period field. {n} is the number of days each period lasts
         */
        daily: '{n}日ごと',
        /**
         * Choice of the period field. {n} is the number of weeks each period lasts
         */
        weekly: '{n}週間ごと',
        /**
         * Choice of the period field. {n} is the number of months each period lasts
         */
        monthly: '{n}か月ごと',
        /**
         * Choice of the period field. {n} is the number of years each period lasts
         */
        yearly: '{n}年ごと',
      },
      /**
       * Accessible name of the field beside the period, holding how many days, weeks, months or years each period lasts
       */
      interval: '間隔',
      /**
       * Label of the field holding the day the budget stops, excluded
       */
      end: '終了',
      /**
       * Error of the end field when it is not after the start
       */
      endBeforeStart: '開始より後の日付にしてください',
      /**
       * Label of the field holding the amount prefilled on the records added from the budget
       */
      recordValue: '記録ごとの金額',
      /**
       * Help of the amount per record field
       */
      recordValueHelp: '予算から追加する記録に自動で入力されます',
      /**
       * Error toast shown when the budget could not be saved
       */
      failed: '予算を保存できませんでした',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'カテゴリ「{name}」を削除しますか?',
      /**
       * Shown in the delete modal above the list of the category's sub-categories, which are deleted with it
       */
      branch: 'サブカテゴリも一緒に削除されます:',
      /**
       * Label of the field choosing where the records of the deleted category and its sub-categories go, when they hold records but no planned payment. {n} is the number of records
       */
      movingRecords: '{n}件の記録の移動先',
      /**
       * Label of the field choosing where the planned payments of the deleted category and its sub-categories go, when they hold planned payments but no record. {n} is the number of planned payments
       */
      movingPlanned: '{n}件の予定支払いの移動先',
      /**
       * Label of the field choosing where the budgets of the deleted category and its sub-categories go, when they hold budgets but no record or planned payment. {n} is the number of budgets
       */
      movingBudgets: '{n}件の予算の移動先',
      /**
       * Label of the field choosing where the contents of the deleted category and its sub-categories go, when they hold several kinds of things. {contents} is a list of `records`, `planned` and `budgets`, such as "3 records and 1 budget"
       */
      movingSeveral: '{contents}の移動先',
      /**
       * Number of records, inserted into `movingSeveral`. {n} is the number
       */
      records: '{n}件の記録',
      /**
       * Number of planned payments, inserted into `movingSeveral`. {n} is the number
       */
      planned: '{n}件の予定支払い',
      /**
       * Number of budgets, inserted into `movingSeveral`. {n} is the number
       */
      budgets: '{n}件の予算',
      /**
       * Title of the list choosing which category the records, planned payments and budgets move to
       */
      destination: '移動先',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'カテゴリを削除できませんでした',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: '口座一覧',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: '口座を管理',
      filter: {
        /**
         * Tooltip of an account tile. Clicking narrows the page to that one account. Holding or Shift+clicking adds it to the accounts shown
         */
        only: 'この口座のみ表示。長押しかShift+クリックで複数表示',
        /**
         * Tooltip of the only account tile the page is narrowed to, and button replacing the new account button while the page is narrowed. Both widen the page back to every account
         */
        all: 'すべての口座を表示',
      },
      tip: {
        /**
         * Title of the tip on the button creating an account, shown while the wallet has none
         */
        title: '最初の口座を作成',
        /**
         * Text of the tip on the button creating an account, saying what an account is
         */
        body: '口座は、銀行口座やカード、現金など、お金の置き場所です。記録には口座が必要です。',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: '最新の記録',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: '直近の記録を表示',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: '全口座',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: '新しい記録',
      /**
       * Title of the question shown when the user closes, without saving, the record form the iPhone app filled from an Apple Pay payment
       */
      paymentClosedTitle: 'この取引はあとで記録しますか?',
      /**
       * Body of the question shown when the user closes, without saving, the record form filled from an Apple Pay payment
       */
      paymentClosedDescription:
        '「あとで」を選ぶと、次回アプリを開いたときにこのApple Pay取引が再び表示されます。「破棄」を選ぶと完全に削除されます。',
      /**
       * Button keeping the Apple Pay payment, to offer it again the next time the app opens
       */
      later: 'あとで',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: '口座',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's categories
       */
      categories: 'カテゴリ',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's labels
       */
      labels: 'ラベル',
      /**
       * Accessible name of the tabs narrowing the records to income, expenses or transfers
       */
      kind: '記録の種類',
      kinds: {
        /**
         * Tab showing every kind of record
         */
        all: 'すべて',
        /**
         * Tab showing only the records bringing money in, transfers left out
         */
        income: '収入',
        /**
         * Tab showing only the records taking money out, transfers left out
         */
        expense: '支出',
        /**
         * Tab showing only the transfers, between the wallet's accounts or with the outside
         */
        transfer: '振替',
      },
    },
    colorInput: {
      /**
       * Accessible name of the colour swatch of a colour field, which opens the colour picker
       */
      choose: '色を選択',
      /**
       * Tooltip of the button at the end of a colour field that empties it, so the default colour is used
       */
      clear: '既定の色を使う',
    },
    currencyInput: {
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: '{currency}を使う',
      /**
       * Tooltip and accessible name of the button next to the currency picker, shown when the chosen currency is a custom one. It opens a modal to rename it or change its decimals
       */
      edit: '通貨を編集',
    },
    currencyModal: {
      /**
       * Option of the decimals field in the custom currency modal, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '小数{count}桁',
      /**
       * Label of the field in the custom currency modal setting how many decimals the amounts of that currency show
       */
      decimalsLabel: '小数桁数',
      /**
       * Message under the fields of the custom currency modal, when the wallet already uses that currency. The currency's name before the edit is interpolated as {currency}
       */
      shared: 'このウォレットの{currency}のすべてに適用されます',
      /**
       * Error under the name field of the custom currency modal, when the name is a currency the wallet already uses or a standard one. The typed name is interpolated as {currency}
       */
      exists: '{currency}は既に存在します。一覧から選択してください',
      /**
       * Title of the modal adding a currency that isn't in the list, such as a cryptocurrency or loyalty points, or renaming one
       */
      title: 'カスタム通貨',
    },
    rateSearchButton: {
      /**
       * Tooltip and accessible name of the button next to an exchange rate field. It opens a web search for what one unit of {from} is worth in {to}
       */
      label: '{from}から{to}へのレートを匿名で調べる',
    },
    recordFormModal: {
      /**
       * Title and submit button of the form when the new entry creates a debt and is a planned payment at the same time
       */
      createDebtAndPlanned: '債務と予定支払いを作成',
      /**
       * Offer shown after the user edited a transfer whose other side is in their wallet {wallet}, when that side now has another date or amount. Accepting gives it the date, and the amount when both accounts have the same currency
       */
      matchPeer: '「{wallet}」のもう一方の記録も合わせて更新しますか?',
      /**
       * Button accepting the offer to update the other side of a transfer in another wallet
       */
      acceptMatchPeer: '更新',
      /**
       * Offer shown after the user deleted a transfer whose other side is in their wallet {wallet}, or sent it somewhere else. Accepting deletes that other side
       */
      deletePeer: '「{wallet}」のもう一方の記録も削除しますか?',
      /**
       * Button accepting the offer to delete the other side of a transfer in another wallet
       */
      acceptDeletePeer: '削除',
      /**
       * Button dismissing the offer to update or delete the other side of a transfer in another wallet
       */
      declinePeer: '残す',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: '食料品店',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: '月々の食料品',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: '記録を削除',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'この記録は、このウォレットを持つすべてのデバイスで削除されます。',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'この振替の両方の記録が、このウォレットを持つすべてのデバイスで削除されます。',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: '記録を保存できませんでした',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: '記録を削除できませんでした',
      /**
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'この開始日は使用できません',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        '開始日を動かすと、それ以降のすべての支払いが再計画されるため、記録済みの最後の支払いより後にする必要があります。記録済みの内容は変更されません。',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: '予定支払いを編集',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'この支払いを記録',
      /**
       * Title of the form, and label of the button opening it, when the next payment of a planned payment that validates itself is turned into a record before its date
       */
      validateEarly: 'この支払いを早めに記録',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'この日付は過ぎています',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        '選択した日付は過ぎているため、予定ではなく通常の記録として保存されます。日付を変更するにはキャンセルしてください。',
      /**
       * Title of the modal shown when an entry added from a budget is dated outside that budget, so the budget doesn't count it
       */
      outsideBudgetTitle: '予算の期間外',
      /**
       * Paragraph of the modal shown when an entry added from a budget is dated outside that budget
       */
      outsideBudgetWarning:
        '選んだ日付は予算の開始前または終了後なので、予算には集計されません。日付を変更するにはキャンセルしてください。',
      /**
       * Title of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureTitle: 'この日付は未来です',
      /**
       * Paragraph of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureWarning:
        '選んだ日付は未来なので、記録ではなく予定支払いとして保存されます。日付を変更するにはキャンセルしてください。',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'この予定支払いは、このウォレットを持つすべてのデバイスで削除されます。作成済みの記録は残ります。',
      /**
       * Label of the button deleting a planned payment, and title of the modal confirming it
       */
      deletePlanned: '予定支払いを削除',
      /**
       * Title of the error notification shown when the planned payment could not be deleted
       */
      deletePlannedFailed: '予定支払いを削除できませんでした',
      /**
       * Tooltip of the disabled button moving part of a record to another category, when the record is a transfer or on a debt, or when it has no amount left to move
       */
      movePartBlocked: '移動できるものがありません',
      /**
       * Title of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardTitle: '保存せずに閉じますか?',
      /**
       * Body of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardWarning:
        'この記録の一部を別のカテゴリに移動したため、金額が減っています。保存せずに閉じると移動は取り消され、記録の金額は元のままになります。',
      /**
       * Button of the confirmation that closes it and returns to the record form
       */
      keepEditing: '編集を続ける',
    },
    recordMovePartModal: {
      /**
       * Hint of the amount to move: the field also takes a calculation with + - * and /, and shows its result. Keep the example as it is
       */
      calculate: '4.5+12のような計算も入力できます',
      /**
       * Title of the modal moving part of the amount of a record to another category, and label of the button opening it
       */
      title: '一部を別のカテゴリに移動',
      /**
       * Description of the modal moving part of the amount of a record to another category
       */
      description:
        '移動する分は、保存すると同じ日付・口座・支払先の別の記録になります。',
      /**
       * Under the amount field, while it holds no amount that can move. {amount} is the amount the moved part has to stay below
       */
      limit: '{amount}未満',
      /**
       * Under the amount field. {amount} is what stays on the record once the part has moved
       */
      rest: 'この記録には{amount}が残ります',
      /**
       * Button moving the part to the category
       */
      move: '移動',
      tip: {
        /**
         * Title of the tip shown the first time the user opens the modal
         */
        title: '移動する?分ける?',
        /**
         * Text of the tip, telling moving a part apart from sharing a payment with other people. {split} is the label of the record form's button for the latter, `recordShares.add`
         */
        body: '靴下と食料品を一緒に買ったときのように、この記録の一部が別のカテゴリに当たる場合は「移動」を使います。支出を誰かと分け合う場合は、この画面を閉じて、記録の「{split}」を使ってください。',
      },
    },
    recordFormKinds: {
      /**
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: '記録の種類を切り替える',
      kinds: {
        /**
         * Option of the record form field choosing the kind of record, for money coming into the wallet
         */
        income: '収入',
        /**
         * Option of the record form field choosing the kind of record, for money going out of the wallet
         */
        expense: '支出',
        /**
         * Option of the record form field choosing the kind of record, for money moving between two accounts, or in or out of the wallet without being earned or spent
         */
        transfer: '振替',
        /**
         * Option of the record form field choosing the kind of record, for an entry on a debt whose amount is fixed to bring the debt back to zero
         */
        settle: '精算',
      },
    },
    recordFormAmounts: {
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: '受取金額',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: '為替レート',
      /**
       * Tooltip of the amount of the other side of a transfer to another of the user's wallets, named {wallet}, when the user clicks it. That amount can only be changed in that wallet
       */
      peerAmount: 'この金額は「{wallet}」で変更してください',
    },
    recordFormSides: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: '振替元の口座',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: '振替先の口座',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: '振替の反対側を選んでください',
      /**
       * Message shown under the second side of a transfer when neither side is an account of the wallet the form is open in, such as Outside and an account of another wallet
       */
      noWalletSide: 'どちらか一方は、このウォレットの口座にしてください',
      /**
       * Message shown under a side of a transfer when the user picks an account of the wallet that holds the transfer's other side, while that side hasn't downloaded to this device
       */
      peerNotLoaded:
        'このウォレット側の記録はまだダウンロードされていません。オンラインになってからもう一度お試しください',
      /**
       * Message shown under the second side of a transfer that would become a planned payment, when one side is an account of another wallet
       */
      plannedOtherWallet: '予定の振替では、まだ別のウォレットを使えません',
      /**
       * Label above the account a transfer takes money from, when that account is in another of the user's wallets, named {wallet}
       */
      fromWallet: '「{wallet}」から',
      /**
       * Label above the account a transfer puts money into, when that account is in another of the user's wallets, named {wallet}
       */
      toWallet: '「{wallet}」へ',
    },
    recordFormSchedule: {
      /**
       * Label of the field holding when a record happened
       */
      datetime: '日時',
      /**
       * Option of the recurrence dropdown making an entry a normal one-time entry
       */
      oneTime: '1回のみ',
      /**
       * Label of the field choosing the interval of a recurring entry
       */
      recurrence: '繰り返し',
      /**
       * Option of the recurrence dropdown opening the recurrence picker, to choose how often the entry repeats
       */
      chooseRecurrence: '繰り返しを選択',
      /**
       * Option of the recurrence dropdown of a recurring entry, opening the recurrence picker to change how often the entry repeats
       */
      editRecurrence: '繰り返しを編集',
      recurrenceFromPlanned: {
        /**
         * Description under the recurrence field when editing a record created from a planned payment, whose recurrence and auto-validation can't be changed from the record
         *
         * A link to the planned payment's page is interpolated as {page}
         */
        base: 'この記録は予定支払いから作成されました。繰り返しと自動承認は{page}で変更できます',
        /**
         * Name of the link to the page of the planned payment a record was created from, interpolated in the description under the recurrence field
         */
        page: '予定支払いのページ',
      },
      /**
       * Label of the switch that lets each occurrence of a recurring payment become a record on its own once its date has passed
       */
      autoValidate: '自動承認',
      autoValidateTip: {
        /**
         * Title of the tip on the auto validate checkbox, shown the first time the user makes a record recurring
         */
        title: '自動承認',
        /**
         * Text of the tip on the auto validate checkbox. Validating a payment turns it into a record
         */
        body: 'オフにすると、各支払いを自分で承認します。オンにすると、日付を過ぎた支払いが自動で記録になります。どちらの場合も、支払いを早めに承認したり、自動で承認された支払いを編集したりできます。',
      },
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: '開始日時',
      /**
       * Label of the field holding when a one-time planned payment is due, as long as no recurrence is chosen
       */
      futureDate: '未来の日時',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        '新しい開始日は、記録済みのすべての支払いより後にする必要があります',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: '無効な日時です',
    },
    recordFormDebt: {
      /**
       * Label of the button that books the entry on a debt, as money lent to or borrowed from someone, and title of the modal listing the debts to pick from
       */
      linkDebt: '貸す・借りる',
      /**
       * Tooltip of the disabled button that books the entry on a debt, shown when the entry is a transfer, which can't be booked on a debt
       */
      linkDebtTransfer: '振替は債務にリンクできません',
      /**
       * Label of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebt: '新しい債務',
      /**
       * Tooltip of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebtTooltip: '新しい債務を作成して、この記録をリンクします',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: '債務の相手:{name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: '債務のリンクを解除',
    },
    recordShares: {
      /**
       * Label of the list of people a record is split with, each owing part of it or having paid part of it
       */
      title: '分け合う相手',
      /**
       * Button in the person picker creating a new debt with the name typed in the search, interpolated as {payee}
       */
      createDebt: '「{payee}」さんとの新しい債務',
      /**
       * Accessible name of the amount of a share. Its placeholder is the currency code
       */
      amount: '金額',
      /**
       * Option of a share where the person owes the user that amount, as they paid it for them
       */
      owesMe: '相手が借りる',
      /**
       * Option of a share where the user owes the person that amount, as they paid it for the user
       */
      iOwe: '自分が借りる',
      /**
       * Button at the bottom of the person picker of a split share, which removes the share
       */
      remove: '分担を削除',
      /**
       * Line under the shares giving the part of the total that is the user's own, interpolated as {amount}
       */
      part: 'あなたの負担:{amount}',
      /**
       * Button beside the user's part giving every share and the user's part the same amount
       */
      splitEvenly: '均等に分ける',
      /**
       * Tooltip of the button splitting the total evenly. Warns that it replaces the amount of every share
       */
      splitEvenlyTooltip: 'あなたを含む全員に、合計を同じ金額で分けます',
      /**
       * Button adding a person to share the record with
       */
      add: '分ける',
      /**
       * Short error beside the title of the shares when one has no person or no amount above zero
       */
      incomplete: '相手または金額が未入力',
      /**
       * Short error beside the title of the shares when two of them are with the same person
       */
      twice: '同じ相手が重複',
      /**
       * Short error beside the title of the shares when what others owe the user is the whole amount or more, leaving the user no part
       */
      owedTooMuch: '相手の負担が大きすぎます',
      /**
       * Short error beside the title of the shares when what others paid for the user is more than the amount
       */
      paidTooMuch: '相手の支払額が多すぎます',
      tip: {
        /**
         * Title of the tip shown once the user split a record with someone for the first time
         */
        title: '記録を分け合う',
        /**
         * Text of the tip on the shares of a record. "Owes me" and "I owe" are the two options of the select on each share
         */
        body: '友達2人との食事で90支払い、それぞれが3分の1をあなたに負担する場合:90の支出を1件記録し、各友達を「相手が借りる」で30ずつ追加します。カテゴリにはあなたの分担分だけが集計され、各友達の債務が増えます。「自分が借りる」はその逆で、友達があなたのピザを支払った場合や、あとで支払いを完了する購入に使います。',
      },
    },
    recordItem: {
      /**
       * Screen reader text before the full amount shown under a split record's own part, the amount a bank statement shows
       */
      total: '分割前の全額',
    },
    recordRecurrenceModal: {
      /**
       * Title of the modal where the user chooses how often a planned payment repeats
       */
      title: '繰り返し',
      /**
       * Label of the row choosing how many days, weeks, months or years separate two payments, as in "Every 2 months"
       */
      every: '間隔',
      periods: {
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few days, as in "Every 2 days"
         */
        daily: '日',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few weeks, as in "Every 2 weeks"
         */
        weekly: '週間',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few months, as in "Every 2 months"
         */
        monthly: 'か月',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few years, as in "Every 2 years"
         */
        yearly: '年',
      },
      /**
       * Label of the select choosing the weekdays of a weekly recurrence
       */
      weekdays: '曜日',
      /**
       * Option of a monthly recurrence paying on the day of the month of the start date. {day} is that day, like 15
       */
      sameDay: '毎月同じ日({day}日)',
      sameWeekday: {
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the first given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        first: '毎月第1{weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the second given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        second: '毎月第2{weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the third given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        third: '毎月第3{weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the fourth given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        fourth: '毎月第4{weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the last given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        last: '毎月最終{weekday}',
      },
      /**
       * Label of the select choosing when the recurrence stops
       */
      ending: '終了',
      endings: {
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which never stops
         */
        never: 'なし',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops on a date the user picks
         */
        until: '日付を指定',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops after a number of payments the user picks
         */
        count: '回数を指定',
      },
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the date of the last payment of a planned payment, included
       */
      until: '最後の支払い日(この日まで)',
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the number of payments of a planned payment, the first one included
       */
      count: '支払い回数',
      /**
       * Error shown in the recurrence modal when the date of the last payment of a planned payment comes before its start date
       */
      untilBeforeStart: '開始日より後の日付を選んでください',
      /**
       * Button closing the recurrence modal and putting the chosen recurrence in the record form
       */
      done: '完了',
    },
    plannedItem: {
      /**
       * Shown in place of the name of a planned payment that has none, which a one-off payment needs no description for
       */
      unnamed: '予定支払い',
      /**
       * Shown in place of the recurrence of a planned payment that has no payment left to come
       */
      ended: '終了',
      /**
       * Badge counting the payments of one planned payment that have come due and are waiting for the user to confirm them
       */
      waiting: '{n}件待ち',
      /**
       * Badge on a planned payment whose payments become records on their own when their date passes. The user doesn't have to approve them
       */
      autoValidates: '自動承認',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: '並べ替え',
      /**
       * Accessible name of the handle above the filter bar, which opens and closes the drawer holding the other filters
       */
      filters: 'フィルター',
      /**
       * Button at the end of the filter bar putting every filter but the span back to showing everything, the search included
       */
      clear: 'フィルターを解除',
      /**
       * Tooltip of the button at the end of a search box that empties it
       */
      clearSearch: '検索をクリア',
      /**
       * Tooltip and accessible name of the button standing for the search and the clear button on a phone, while the span selector takes their room. Pressing it shows them again
       */
      more: '検索とフィルターの解除',
    },
    persistenceModal: {
      /**
       * Title of the modal shown after login or signup in the web app, before the app asks the browser to keep its data. Some browsers then ask the user whether to allow it
       */
      title: 'データの保存',
      /**
       * Text of the modal shown before the app asks the browser to keep its data
       */
      description:
        'ディスクの空き容量が少なくなると、ブラウザがウォレットを削除してしまうことがあります。これを防ぐため、データを保持するようブラウザに要求します。続行をクリックすると、確認を求められる場合があります。',
      /**
       * Button of the modal that closes it, after which the browser may ask its question
       */
      continue: '続行',
    },
    databaseRescueModal: {
      /**
       * Title of the modal shown when this device couldn't update its local database to the app's new version. The app can't be used until the user resets it
       */
      title: 'ローカルデータを更新できません',
      /**
       * Text of the modal shown when this device couldn't update its local database to the app's new version
       */
      description:
        'このデバイスは、ローカルデータをこのバージョンのアプリに更新できませんでした。データは残っていますが、リセットするまでアプリで使えません。',
      /**
       * Text of the modal shown when this device couldn't update its local database, saying what to do. The reset button stays disabled until the user downloaded the backup
       */
      steps:
        '先にバックアップをダウンロードしてから、リセットしてください。サーバーに保存されているウォレットは再ダウンロードされ、そうでないウォレットはバックアップから復元できます。まだアップロードされていない変更は、バックアップにのみ残っています。',
      /**
       * Text of the modal shown when this device couldn't update its local database and holds no wallets, so the user can reset without a backup. Replaces the two other texts
       */
      nothingToBackUp:
        'このデバイスは、ローカルデータをこのバージョンのアプリに更新できませんでした。このデバイスにはバックアップするウォレットがないため、すぐにデータをリセットできます。',
      /**
       * Button opening the list of wallets to download one export file each from, before the user resets the local data. Shows a check once every wallet was downloaded
       */
      backUp: 'バックアップをダウンロード',
      /**
       * Button deleting the local data that couldn't be updated, then reloading the app
       */
      reset: 'ローカルデータをリセット',
      /**
       * Title of the error shown when the backup couldn't be made. The user can still reset
       */
      backupFailed: 'バックアップを作成できませんでした',
      /**
       * Title of the error shown when the local data couldn't be deleted, usually because the app is open in another tab
       */
      resetFailed:
        'リセットできませんでした。アプリのほかのタブを閉じて、もう一度お試しください',
    },
    databaseRestoreModal: {
      /**
       * Title of the modal, or of the notification, shown after the local data was reset
       */
      title: 'ローカルデータをリセットしました',
      /**
       * Text of the modal shown after the local data was reset, asking for the backup files to restore the wallets no account holds
       */
      description:
        'リセットが完了しました。このデバイスにしかなかったウォレットを復元するには、ダウンロードしたバックアップファイルを選択してください。サーバーに保存されているウォレットは自動で再ダウンロードされます。',
      /**
       * Text of the notification shown after the local data was reset, when the user is logged in and no wallet needs the backup
       */
      downloading: 'ウォレットをサーバーから再ダウンロードしています。',
      /**
       * Button opening the file picker to choose the backup files
       */
      restore: 'バックアップから復元',
      /**
       * Button closing the modal without restoring anything. It doesn't show again
       */
      skip: 'スキップ',
      /**
       * Notification shown once the wallets were restored from the backup
       */
      restored: '{n}件のウォレットを復元しました',
      /**
       * Title of the error shown when restoring from the backup failed
       */
      failed: 'ウォレットを復元できませんでした',
    },
    unsupportedDeviceModal: {
      /**
       * Title of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      title: 'アプリが突然終了しました',
      /**
       * Text of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      description:
        '閉じるのが早すぎたか、デバイスのメモリが足りないのかもしれません。',
      /**
       * Recommendation shown in the modal, below the text suggesting why the app closed. Firefox Mobile is the Android browser, which runs the web app on such phones
       */
      firefox:
        '何度も失敗する場合は、Firefox モバイルでウェブアプリをご利用になることをおすすめします。',
      /**
       * Button of the modal, in the Android app only, opening the web app in the phone's browser
       */
      openWebApp: 'ウェブアプリを開く',
      /**
       * Button of the modal, loading the local database again
       */
      tryAgain: 'もう一度試す',
    },
    tipHost: {
      /**
       * Accessible name of the button closing a tip, which then never shows again
       */
      close: 'ヒントを閉じる',
      /**
       * Button of every tip that stops showing tips until the user turns them back on in the settings
       */
      turnOff: 'ツアーをオフにする',
      /**
       * Button of a tip with several steps, going back to the previous step
       */
      back: '戻る',
      /**
       * Button of a tip with several steps, going to the next step
       */
      next: '次へ',
      /**
       * Button of the last step of a tip, closing it for good
       */
      gotIt: 'わかりました',
      /**
       * Title of the toast shown after the user turned tips off
       */
      turnedOff: 'ツアーをオフにしました',
      /**
       * Text of the toast shown after the user turned tips off
       */
      turnedOffDescription: '設定で再度オンにするか、最初からやり直せます。',
    },
    paymentUnfiledModal: {
      /**
       * Title of the modal listing the Apple Pay payments the iPhone app could not record by itself, because the user did not pick an account for them in Shortcuts or the account is gone
       */
      title: 'Apple Pay取引',
      /**
       * Below the title of the modal listing the Apple Pay payments waiting for a wallet
       */
      description: '各取引のウォレットを選ぶと記録されます。',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the list of wallets to record it in. Also the hidden name of that list
       */
      choose: 'ウォレットを選択',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the record form filled from it, when the user has a single wallet
       */
      record: '記録',
      /**
       * Title of the confirmation before dropping one Apple Pay payment of the list
       */
      discardTitle: 'この取引を破棄しますか?',
      /**
       * Body of the confirmation before dropping one Apple Pay payment of the list
       */
      discardDescription: '記録されず、再び表示されることもありません。',
      /**
       * Title of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeTitle: 'これらの取引はあとで記録しますか?',
      /**
       * Body of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeDescription:
        '「あとで」を選ぶと、次回アプリを開いたときに再び一覧に表示されます。「すべて破棄」を選ぶと完全に削除されます。',
      /**
       * Button keeping every Apple Pay payment of the list, to list them again the next time the app opens
       */
      later: 'あとで',
      /**
       * Button dropping every Apple Pay payment of the list for good
       */
      discardAll: 'すべて破棄',
      /**
       * In place of the merchant of an Apple Pay payment, when the bank did not give one
       */
      noMerchant: '不明な店舗',
      /**
       * In place of the amount of an Apple Pay payment, when the bank did not give one
       */
      noAmount: '金額なし',
    },
    settingsApplePay: {
      /**
       * Title of the settings section, shown in the iPhone app only, about recording Apple Pay transactions through a Shortcuts automation
       */
      title: 'Apple Pay',
      /**
       * Text under the title of the Apple Pay section, followed by a "Learn more" link
       */
      description:
        'ショートカットを使えば、Apple Payの取引をnaito Walletに自動で入力できます。',
      /**
       * Button opening the ready-made automation in the Shortcuts app, or the steps to create it by hand. Also the title of those steps
       */
      add: 'オートメーションを追加',
      /**
       * Below the button adding the automation. Shortcuts adds every automation switched off
       */
      turnOn:
        'ショートカットで、実行するカードを確認してからオートメーションをオンにしてください。',
      steps: {
        /**
         * First step of setting up the automation. Automation, Wallet and the + are named as in the Shortcuts app
         */
        trigger:
          'ショートカットで「オートメーション」を開き、+をタップして「Wallet」を選びます。',
        /**
         * Second step. "Run Immediately" is named as in the Shortcuts app
         */
        cards: 'カードを選び、「即時実行」を選んでから「次へ」をタップします。',
        /**
         * Third step. "Add payment" and "Review payment" are the names of the app's actions in Shortcuts
         */
        action:
          'naito Walletのアクションから、そのまま記録するなら「支払いを追加」、アプリを開いて承認するなら「支払いを確認」を選びます。',
        /**
         * Fourth step. "Shortcut Input", Amount, Merchant and "Card or Pass" are named as in the Shortcuts app
         */
        fields:
          '金額、店舗、カードを、ショートカットの入力の金額、店舗、カードまたはパスに設定し、naito Walletの口座を選びます。',
      },
      /**
       * Button opening the Shortcuts app
       */
      open: 'ショートカットを開く',
    },
    settingsDemoWallets: {
      /**
       * Title of the settings section creating a demo wallet, a wallet of made-up data that stays on this device
       */
      title: 'デモウォレット',
      /**
       * Text of the settings section creating a demo wallet, a wallet of made-up data, above one button per kind of demo wallet
       */
      description:
        '架空のデータが入ったウォレットで、アプリを試せます。このデバイスにだけ保存され、いつでも削除できます。',
      /**
       * Tooltip of the button of a kind of demo wallet this device already has, since there can only be one of each
       */
      exists: 'このデモウォレットはすでにあります',
    },
    settingsTips: {
      /**
       * Title of the settings section about the tips that explain the app the first time the user meets a feature
       */
      title: 'ツアー',
      /**
       * Label of the switch turning every tip on or off
       */
      show: 'ツアーを表示',
      /**
       * Button that shows again every tip the user already closed, and turns tips back on
       */
      showAgain: 'ツアーを最初からやり直す',
      /**
       * Toast shown after the user asked to see every tip again. Each tip shows when the user next reaches what it explains
       */
      shownAgain: 'アプリを使うと、ツアーが最初から始まります',
      /**
       * Title of the error toast shown when the tip settings could not be saved
       */
      failed: 'ヒントの設定を保存できませんでした',
    },
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'ログアウトしますか?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'ログアウトすると、このデバイスのすべてのウォレット、記録、未送信の変更が削除されます。次回ログインしたときは、サーバーに同期済みのデータだけが利用できます。',
      /**
       * Warning in the logout modal for an account with no paid time, which the server deletes on a date interpolated as {date}. A button below it opens the window that switches to the offline version
       */
      deletion:
        'アカウントの支払いがないため、{date}に、サーバーに保存されたすべてのウォレットとともに削除されます。ウォレットをこのデバイスに残すには、代わりにオフライン版に切り替えてください。',
      rotating:
        'このデバイスはウォレットの鍵を置き換え中です。今ログアウトすると破損します。そのウォレットの完全なコピーを持つ別の信頼済みデバイスがある場合のみ復旧できます。',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending: '{count}件の変更がまだアップロードされておらず、失われます。',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'このデバイスに保存されている{count}件のウォレットへのアクセス権がなくなり、失われます。先にコピーを残してください。',
    },
    walletEntry: {
      /**
       * Badge next to the name of a demo wallet, a wallet of made-up data
       */
      demo: 'デモ',
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: '鍵を置き換え中...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: '鍵の置き換えが中断されました',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'このウォレットへのアクセス権がなくなりました',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: '別のデバイスが鍵を置き換え中...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          '未確認のユーザーが共有したウォレットです。使うには、そのユーザーのあいさつリンクを開いてください',
        /**
         * Shown under the name of a wallet whose sharer replaced their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          '共有した相手が鍵を置き換えました。このウォレットを使うには、新しいあいさつリンクで本人を再確認してください',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because they replaced their own keys since it was shared with them
         */
        unreadable:
          '共有した相手に別のあいさつリンクを送り、あなたの新しい本人確認をしてもらってください',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: 'このウォレットを開く',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: 'このウォレットは開けません',
        /**
         * Tooltip of the link of a wallet whose key is being replaced, on this device or another. It can be opened again once the replacement is done
         */
        openRotating: '鍵の置き換えが完了すると、このウォレットを開けます',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: '鍵の置き換えを引き継ぐ',
        /**
         * Tooltip of the button that opens the modal to rename a wallet and change it's currency
         */
        edit: '編集',
        /**
         * Tooltip of the button that writes a wallet to a file the user downloads, and the label of that action in the overflow menu
         */
        export: 'エクスポート',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: '複製',
        /**
         * Tooltip of the button that copies a wallet the user lost access to into a new one of their own, and the label of that action in the overflow menu
         */
        keepCopy: 'コピーを残す',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: '「{nickname}」さんから共有されました',
    },
    walletLeaveDemoModal: {
      /**
       * Title of the modal shown when the user leaves a demo wallet, a wallet of made-up data, for any other page
       */
      title: 'デモウォレットを削除しますか?',
      /**
       * Text of the modal shown when the user leaves a demo wallet, a wallet of made-up data, asking whether to delete it
       */
      body: 'デモウォレットから移動します。今すぐ削除できます。また使いたくなったら、設定から新しく作成できます。',
      /**
       * Button of the modal shown when the user leaves a demo wallet, keeping the demo wallet and going on to the page the user asked for
       */
      keep: '残す',
      /**
       * Title of the error toast shown when the demo wallet could not be deleted
       */
      failed: 'デモウォレットを削除できませんでした',
    },
    walletDemoModal: {
      /**
       * Title of the modal offering a demo wallet when the user creates their first wallet
       */
      title: 'まずデモウォレットを試しますか?',
      /**
       * Text of the modal offering a demo wallet when the user creates their first wallet. A demo wallet is a wallet of made-up data, which stays on this device
       */
      body: '例を見ながらのほうが分かりやすい、という方も多いようです。デモウォレットには架空の口座、記録、予算が入っていて、このデバイスにだけ保存され、いつでも削除できます。',
      /**
       * Button of the modal offering a demo wallet, declining the demo and going on to create an empty wallet
       */
      decline: 'いいえ、空のウォレットを作成',
      /**
       * Toast shown after the user declined the demo wallet
       */
      declined: 'デモウォレットは、設定からいつでも作成できます。',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: '作成',
      /**
       * Label of the button that submits the wallet creation form once a file was chosen, which fills the new wallet with what that file holds
       */
      import: 'インポート',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'ウォレットを作成できませんでした',
      /**
       * Title of the error notification shown when the wallet could not be filled with what the chosen file holds
       */
      importFailed: 'ファイルをインポートできませんでした',
      /**
       * Heading of the section of the wallet creation form where a file fills the new wallet
       */
      importTitle: 'インポート',
      /**
       * Description under the heading of the import section of the wallet creation form, saying what choosing a file is for
       */
      importDescription:
        '他の家計簿アプリから移行したり、バックアップを復元したりできます',
      /**
       * Name of the detected format of the chosen file, where the format is interpolated as {format} and the version of it the file was written in as {version}
       */
      formatVersion: '{format}(バージョン{version})',
      /**
       * Shown in the import box of the wallet creation form once a file is chosen, saying how many records it would add to the wallet. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '{count}件の記録',
      /**
       * Shown in the import box of the wallet creation form once a spreadsheet is chosen, saying the user picks its rows on the next page
       */
      rowsLater: 'インポートする行は、ウォレットの作成後に選びます',
      /**
       * Tooltip of the button that forgets the chosen file, so another one can be chosen
       */
      clear: '別のファイルを選ぶ',
      /**
       * Label of the field of the wallet creation form choosing which set of categories the new wallet starts with
       */
      template: 'カテゴリ',
      /**
       * Under the categories field of the wallet creation form. The set can't be swapped for another once the wallet exists, only edited
       */
      templateDescription:
        'ウォレットの開始時のカテゴリです。あとから編集できます',
      /**
       * Shown in the categories field of the wallet creation form once a backup of a wallet is chosen, which brings its own categories
       */
      templateFromFile: 'ファイルから',
      templates: {
        /**
         * Option of the categories field of the wallet creation form: categories for personal finances, such as groceries or rent
         */
        personal: '個人',
        /**
         * Option of the categories field of the wallet creation form: categories for a business, such as sales revenue or payroll
         */
        business: 'ビジネス',
        /**
         * Option of the categories field of the wallet creation form: only the few categories every wallet needs, such as transfers
         */
        empty: '空',
      },
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'ウォレットをエクスポート',
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'ウォレットファイル',
          /**
           * Under the wallet file choice of the export modal
           */
          description: 'アプリで再インポートできるファイル',
        },
        csv: {
          /**
           * Label of the export modal's choice writing a CSV file, holding the records only
           */
          label: 'CSV',
          /**
           * Under the CSV choice of the export modal
           */
          description: 'スプレッドシートで開ける記録',
        },
      },
      csvDescriptions: {
        /**
         * Paragraph of the export modal, shown when exporting every record of the wallet as CSV, saying what the file holds
         */
        all: 'ファイルにはすべての記録が1行ずつ入り、口座、カテゴリ、ラベルは名前で書き出されます。予定支払いや債務へのリンクは失われます。',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows as CSV, saying what the file holds
         */
        filtered:
          'ファイルには表示中の記録が1行ずつ入り、口座、カテゴリ、ラベルは名前で書き出されます。',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'ファイルにはウォレットのすべて(記録、予定支払い、口座、カテゴリ、ラベル、債務)が入ります。',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows, saying what the file holds
         */
        filtered:
          'ファイルには表示中の記録と、それらがリンクしているすべてが入ります。',
      },
      elsewhere: {
        all: {
          /**
           * Line at the bottom of the export modal opened from the records page, which exports only the records the page shows. A link to the wallet list, which opens the export of the whole wallet, is interpolated as {page}
           */
          base: 'ウォレット全体をエクスポートするには、{page}に移動してください。',
          /**
           * Name of the link to the wallet list, interpolated at the bottom of the export modal
           */
          page: 'ウォレット一覧',
        },
        filtered: {
          /**
           * Line at the bottom of the export modal that exports the whole wallet. A link to the records page is interpolated as {page}
           */
          base: '一部の記録だけをエクスポートするには、{page}で絞り込んでからエクスポートしてください。',
          /**
           * Name of the link to the records page, interpolated at the bottom of the export modal
           */
          page: '記録ページ',
        },
      },
      /**
       * Warning at the top of the export modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the file may be incomplete
       */
      incomplete:
        'このデバイスには「{name}」のすべてがない可能性があり、不足分もダウンロードできなかったため、ファイルが不完全な場合があります。',
      /**
       * Shown in the export modal in place of the number of records to export while the wallet is still being read
       */
      counting: '記録を数えています...',
      /**
       * Shown in the export modal, saying how many records the file would hold. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '{count}件の記録をエクスポートします',
      /**
       * Label of the button that saves the wallet to a file
       */
      export: 'エクスポート',
      /**
       * Title of the error notification shown when the wallet could not be written to a file
       */
      failed: 'ウォレットをエクスポートできませんでした',
    },
    importChooserModal: {
      /**
       * Title of the modal shown in the Android app when another app opens a file with it, through "Open with" or "Share"
       */
      title: 'ファイルをインポート',
      /**
       * Below the title of the modal asking which wallet to import a file into. The file's name is interpolated as {name}
       */
      description: '「{name}」をインポートするウォレットを選んでください。',
      /**
       * Button below the list of wallets that creates a new wallet from the file
       */
      newWallet: 'このファイルから新しいウォレットを作成',
    },
    importDropzone: {
      /**
       * Label of the box where the user drops or chooses a file to import, in the wallet creation form and on the import page
       */
      label: 'ファイルをドロップまたは選択',
      /**
       * Shown in the file import box in place of its label while the chosen file is being read. Reading a file of years of records takes a moment
       */
      reading: 'ファイルを読み込み中...',
    },
    importDropzoneNote: {
      /**
       * Shown under the file import box, listing every kind of file and app we read. The list is interpolated as {formats}. Each app is spelled the way the app spells its own name
       */
      formats: '対応形式:{formats}',
      /**
       * Label of the link to the support page, shown under the file import box after the message saying the chosen file is of no format the app can read
       */
      support: '対応をリクエスト',
      failures: {
        /**
         * Shown under the file import box when no format recognises the chosen file, followed by a link to the support page
         */
        unsupported: 'このファイル形式にはまだ対応していません。',
        /**
         * Shown under the file import box when the chosen file was exported from a newer version of the app than this one
         */
        newerVersion:
          'このファイルは新しいバージョンのアプリでエクスポートされました。インポートするにはアプリを更新してください',
        /**
         * Shown under the file import box when the chosen file is of a format we read, but damaged, so there is nothing we can take out of it
         */
        malformed: 'このファイルは破損していて読み込めません',
        /**
         * Shown under the file import box when the chosen file is too large for the app to read at all
         */
        tooLarge: 'このファイルは大きすぎて読み込めません',
      },
    },
    importHistoryModal: {
      /**
       * Title of the modal confirming that the app forgets how the user set up past imports
       */
      title: 'インポート履歴を削除しますか?',
      /**
       * Paragraph of the modal saying what forgetting the import history changes
       */
      description:
        '次にインポートするファイルは、もう一度設定が必要になります。インポート済みの記録はそのまま残ります。',
      /**
       * Label of the button confirming
       */
      forget: '削除',
      /**
       * Title of the error notification shown when the import history could not be forgotten
       */
      failed: 'インポート履歴を削除できませんでした',
    },
    importRowsModal: {
      /**
       * Title of the import modal, followed by the name of the current step once the chosen file is ready
       */
      title: 'インポーター',
      /**
       * Shown above the columns of a spreadsheet exported by the Money Manager app, pointing to its backup file, which imports with more details. ".mmbak" is the extension of that file
       */
      moneyManagerBackup:
        'このMoney Managerのスプレッドシートには、繰り返しの取引と、別の通貨の口座への振替で加算される金額が含まれません。すべてを残すには、代わりにバックアップファイル(.mmbak)をインポートしてください。',
      steps: {
        /**
         * Title of the import modal while the user checks how we read the file, and answers what we couldn't detect
         */
        columns: 'ファイル',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: '対応付け',
        /**
         * Title of the import modal while the user turns on or off what the import does on its own, such as finding recurring payments
         */
        smart: 'スマートオプション',
        /**
         * Title of the import modal while the user picks the rows to import
         */
        rows: '行',
      },
      /**
       * Shown with a spinner when the import modal opens, while it gets the chosen file ready. Reading a template and the wallet's accounts, categories and labels can take a moment
       */
      preparing: 'インポートを準備しています...',
      /**
       * Name of the current step in the title of the import modal, followed by its position. The step name is interpolated as {step}, its number as {current} and the number of steps as {total}
       */
      stepNumber: '{step}({current}/{total})',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'シート',
      /**
       * Shown on a step of the import modal when the app filled in the earlier steps from how the user set up a similar file before
       */
      skipped:
        '以前に似たファイルをインポートしたことがあるため、前のステップを自動で入力しました。',
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'カテゴリを自動で選択',
      /**
       * Label of the switch that replaces the payee of each row by the name the wallet already uses for it, such as "Migros" for "MIGROS 4471"
       */
      walletPayees: 'ウォレットの支払先名を使用',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: '日付の列と金額の列を選んでください。',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'インポートした口座',
      /**
       * Shown when an account the import creates has a currency other than the wallet's, and the user hasn't given its exchange rate yet
       */
      needsRates: '新しい通貨ごとに為替レートを入力してください。',
      /**
       * Label of the button going back one step
       */
      back: '戻る',
      /**
       * Label of the button going to the next step
       */
      next: '次へ',
      /**
       * Label of the button importing the picked rows. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      import: '{count}行をインポート',
      /**
       * Title of the error notification shown when the file could not be read or imported
       */
      failed: 'ファイルをインポートできませんでした',
      /**
       * Title of the error notification shown when the rows were imported, but remembering how the file was read for next time failed
       */
      templateFailed: 'このファイルの読み取り方を記憶できませんでした',
      /**
       * Title of the confirmation shown when the user closes the import modal before importing
       */
      discardTitle: 'インポートを破棄しますか?',
      /**
       * Body of the confirmation shown when the user closes the import modal before importing
       */
      discardDescription: 'このファイルで選んだ列、対応付け、行は失われます。',
      /**
       * Button of the confirmation that closes it and returns to the import modal
       */
      keepImporting: 'インポートを続ける',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Warnings and Skipped are the names of tabs
       */
      rowsDescription:
        '選択した行はすべてインポートされます。カテゴリを判定できなかった行は「不明」に入り、インポート後に修正できます。気になる行は「警告」で、誤って除外された行は「スキップ」で確認してください。',
    },
    importCheck: {
      /**
       * Heading above the questions about the file that we could not answer by reading it
       */
      questionsTitle: 'いくつかの質問',
      which: {
        date: '日付はどの列にありますか?',
        amount: '金額はどの列にありますか?',
      },
      /**
       * Placeholder of the field picking a column of the file
       */
      pickColumn: '列を選択',
      /**
       * Label of the field picking how the file writes dates. Each option shows a date of the file read that way
       */
      dateOrder: '正しい日付はどれですか?',
      /**
       * Label of the field picking which mark separates the cents in the file's amounts. Each option shows an amount of the file read that way
       */
      decimal: '正しい金額はどれですか?',
      /**
       * Heading above the first rows of the file, shown as the file writes them
       */
      previewTitle: 'プレビュー',
      /**
       * Under the heading of the preview, saying it shows only the first rows of the file, so the user can tell the file holds what they expect. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewDescription:
        'ファイルの最初の{count}行です。内容が想定どおりか確認してください。',
      /**
       * Under the heading of the preview when the file has no more rows than the preview shows, so it lists all of them. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewAll:
        'ファイルの{count}行すべてです。内容が想定どおりか確認してください。',
      /**
       * Button showing every setting of how we read the file: the sheet, the header row, the formats and what each column holds
       */
      advanced: '詳細設定',
    },
    importColumns: {
      /**
       * Label of the switch that offers every kind of content for each column, not only those its values look like
       */
      allRoles: 'すべての列の種類を表示',
      /**
       * Shown above a column whose file has no header, with the column's position as {position}
       */
      column: '列{position}',
      roles: {
        ignore: '無視',
        date: '日付',
        amount: '金額',
        credit: '入金',
        debit: '出金',
        payee: '支払先',
        description: '説明',
        account: '口座',
        category: 'カテゴリ',
        subcategory: 'サブカテゴリ',
        labels: 'ラベル',
        currency: '通貨',
        kind: '収入か支出か',
        transfer: '振替',
        pending: '保留中',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: '読み取り設定',
      /**
       * Label of the number field saying how many rows at the top of the file come before the records, such as a title and the row naming the columns
       */
      header: 'スキップする行数',
      /**
       * Under the input of the number field saying how many rows at the top of the file come before the records
       */
      headerDescription:
        'ファイルの先頭から何行が記録以外か(タイトルや列名の行など)。最後の行が列名になります。ファイルが記録から始まる場合は0にしてください。',
      /**
       * Label of the field picking in which order the file writes dates
       */
      dateOrder: '日付の形式',
      dateOrders: {
        dmy: '日が先(03.11.2026)',
        mdy: '月が先(11/03/2026)',
        ymd: '年が先(2026-11-03)',
      },
      /**
       * Label of the field picking which mark separates the cents in the file's amounts
       */
      decimal: '数値の形式',
      decimals: {
        dot: 'ピリオド(1,234.50)',
        comma: 'カンマ(1.234,50)',
      },
      /**
       * Label of the switch that reads the payee out of the description and removes card numbers and references from it
       */
      cleanText: '支払先と説明を分ける',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'ファイルの項目をウォレットの項目に対応付けました。正しくない対応は変更してください。',
      /**
       * Heading of the column listing the accounts, categories and labels as the file names them
       */
      inFile: 'ファイル内',
      /**
       * Heading of the column listing what each value of the file becomes in the wallet
       */
      inWallet: 'ウォレット内',
      /**
       * Heading of the exchange rates of the currencies new to the wallet, which the accounts the import creates hold
       */
      ratesTitle: '為替レート',
      /**
       * Under the heading of the exchange rates
       */
      ratesDescription:
        'これらの口座は、ウォレットにとって新しい通貨を持っています。合計に反映されるよう、主要通貨での値を入力してください。',
      /**
       * Heading of the accounts the file names
       */
      accounts: '口座',
      /**
       * Heading of the categories the file names
       */
      categories: 'カテゴリ',
      /**
       * Heading of the labels the file names
       */
      labels: 'ラベル',
      /**
       * Shown in place of an account name, for the rows of a file that names no account
       */
      unnamedAccount: '口座のない行',
      /**
       * Choice that creates the value in the wallet
       */
      create: '作成する',
      /**
       * Choice that leaves the value out. An ignored category leaves the row to the automatic categories
       */
      ignore: '無視',
    },
    importRecurring: {
      /**
       * Label of the switch that turns the recurring payments found in the file into planned payments
       */
      label: '繰り返しの支払いを検出',
      /**
       * Button opening the list of recurring payments found, when all are kept. The number found is interpolated as {n}
       */
      detected: '{n}件検出',
      /**
       * Button opening the list of recurring payments found, when the user left some out. The number kept is interpolated as {selected}, the number found as {n}
       */
      selected: '{n}件中{selected}件を選択',
      /**
       * Title of the picker listing every recurring payment found, where the user picks those to keep
       */
      title: '繰り返しの支払い',
    },
    importRecurringRow: {
      /**
       * Under a recurring payment found, in place of how often it repeats, when the user turned off the option: its payments are imported as records, without a planned payment
       */
      individual: '個別の記録',
      /**
       * Under a recurring payment found, how many payments it holds, interpolated as {n}, and the date of the first one as {date}
       */
      payments: '{date}以降の{n}件の支払い',
    },
    importRows: {
      tabs: {
        toImport: 'インポート対象',
        warnings: '警告',
        skipped: 'スキップ',
      },
      hints: {
        toImport:
          '過去の記録ときーワードからカテゴリを選びました。正しくないものは変更してください。',
        warnings:
          '各行の理由を確認し、インポートしたくない行は外してください。',
        skipped: '読み取れない行を除き、必要なものを追加してください。',
      },
      empty: {
        toImport: 'インポートされる行はありません。',
        warnings: '再確認が必要なインポート対象の行はありません!',
        skipped: 'すべての行がインポートされます!',
      },
      /**
       * Shown with a celebration icon under the last row of a long list
       */
      end: '以上です!',
      /**
       * Label of the button adding every row of the skipped tab to the import
       */
      addAll: 'すべてインポートに追加',
      /**
       * Label of the button removing every row of the selected tab from the import
       */
      removeAll: 'すべてインポートから外す',
      /**
       * Accessible name of the checkbox picking a row
       */
      check: 'この行をインポート',
      statuses: {
        duplicate: '重複の可能性',
        imported: '既に存在',
        deleted: '以前に削除済み',
        unreadable: '読み取り不可',
      },
      /**
       * Badge on a row dated in the future, imported as a planned payment that becomes a record on its date
       */
      planned: '予定',
      /**
       * Badge on a row paying an existing planned payment, whose name is interpolated as {planned}. Importing it confirms that payment
       */
      validates: '「{planned}」への支払い',
      /**
       * Under a row paying a one-time planned payment, such as a pending card payment, at another amount, followed by the amount the planned payment or its record had. The row stays unchecked so the user picks which amount to keep
       */
      changedFrom: '変更前の金額',
      /**
       * Badge on a row the bank has yet to book, such as a card payment it only reserved. It is imported as a planned payment that waits until the bank books it
       */
      pending: '保留中',
      /**
       * Badge on a row that is one payment of a recurring payment the import found. It is imported as a record linked to a new planned payment
       */
      recurring: '繰り返し',
      /**
       * Under a row that may duplicate an existing record, followed by that record's amount. The record's date is interpolated as {date}, its payee or description as {text}
       */
      duplicateOf: '{date}の「{text}」と同様',
      /**
       * Badge on a row whose currency is not its account's
       */
      otherCurrency: '別の通貨',
      /**
       * Tooltip of the badge on a row whose currency is not its account's
       */
      currencyMismatch:
        'ファイルの通貨が口座の通貨と一致しません。値はそのままインポートされ、誤っている可能性があります。',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'ウォレットを編集',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: '保存',
      /**
       * Label of the field shown when the user changes the main currency of a wallet: what one unit of the new main currency, interpolated as {currency}, is worth in the previous one, interpolated as {previous}
       */
      rate: '1 {currency}の価値({previous})',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'ウォレット名を変更できませんでした',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy made by duplicating a wallet would be incomplete
       */
      title: '不完全なウォレットを複製しますか?',
      /**
       * Paragraph of the duplicate modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the copy may be incomplete
       */
      incomplete:
        'このデバイスには「{name}」のすべてがない可能性があり、不足分もダウンロードできなかったため、コピーが不完全な場合があります。',
      /**
       * Label of the button that duplicates the wallet despite the copy being incomplete
       */
      fork: 'それでも複製',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with known users, where the name of the wallet is interpolated as {name}
       */
      title: '「{name}」を共有',
      /**
       * Shown in place of the list of people a wallet is shared with, when the owner shared it with nobody
       */
      empty: '誰とも共有していません',
      /**
       * Button under the list of people a wallet is shared with, shown when every known user of the current user already has access or they have none. Opens the page where they add one
       */
      addPeer: '新しいユーザーを確認',
      /**
       * Button of the share modal that gives the wallet a new key, opening a modal where the owner confirms who keeps access. Used when an API key reaching the wallet leaked
       */
      rotate: '鍵を置き換える',
      /**
       * Tooltip of the button that gives the wallet a new key
       */
      rotateTooltip:
        'ウォレットに新しい鍵を設定します。たとえば、ウォレットにアクセスできたAPIキーが漏えいした場合に使います',
      /**
       * Button under the list of people the wallet is shared with, opening a form to share it with one more known user
       */
      add: '既知のユーザーと共有',
      /**
       * Tooltip of the icon button that takes the access of a known user to the wallet away
       */
      revoke: 'アクセスを取り消す',
      /**
       * Notification shown once the owner changed the access level of a known user in the list, where the nickname of the known user is interpolated as {nickname} and the new access level, worded as general.accessLevel, as {level}
       */
      levelChanged: '「{nickname}」さん:アクセスを「{level}」に設定しました',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: '共有できませんでした',
    },
    walletShareFormModal: {
      /**
       * Title of the modal sharing a wallet with one more known user
       */
      title: '既知のユーザーと共有',
      /**
       * Placeholder of the selector naming the known user to share the wallet with, and title of its list. It only lists known users who don't have access yet
       */
      peer: '既知のユーザーを選択',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'ウォレットを削除',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'ウォレットから退出',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting:
        '「{name}」を削除すると、このデバイスからウォレットとその内容がすべて消えます。',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        '共有していた全員も利用できなくなり、あなたの変更を受け取らなくなります。既にデバイスにコピーを持つ人は残すことを選べますが、それを防ぐ方法はありません。',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        '「{name}」への自分のアクセスのみを削除します。所有者のウォレットは残り、再度共有してもらうこともできます。',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: '削除できませんでした',
    },
    walletAccessModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      titleRevoke: 'アクセスを取り消す',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user who replaced their keys, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: '{nickname}さんと再び共有',
      /**
       * Paragraph of the access modal opened by replacing a wallet's key, where the name of the wallet is interpolated as {name}
       */
      rotating:
        '「{name}」に新しい鍵を設定するため、漏えいしたAPIキーでは、今後追加する内容を読み取れません。ウォレットにアクセスできたあなたのAPIキーは、アクセスできなくなります。チェックを外した全員もアクセスできなくなります。',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when they give the wallet a new key, and label of its button that confirms it
       */
      rotate: '鍵を置き換える',
      /**
       * Tooltip of the button that confirms giving the wallet a new key
       */
      rotateTooltip:
        'チェックした全員のために、ウォレットに新しい鍵を設定します',
      /**
       * Title of the error notification shown when the wallet's key could not be replaced
       */
      failedRotate: '鍵を置き換えられませんでした',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'チェックを外した全員は「{name}」にアクセスできなくなり、ウォレットには新しい鍵が設定されます。既にデバイスにあるコピーは残りますが、以降の変更は受け取りません。',
      /**
       * Paragraph of the access modal opened by revoking the only person a wallet is shared with, where the name of the wallet is interpolated as {name} and the name the user gave that person as {nickname}
       */
      revokingOne:
        '「{nickname}」さんは「{name}」へのアクセスを失い、ウォレットには新しい鍵が設定されます。デバイスにあるコピーは残りますが、以降の変更は受け取りません。',
      /**
       * Paragraph of the access modal opened by sharing again with a known user who replaced their keys since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '{nickname}さんは前回のアクセス以降に鍵を置き換えたため、「{name}」に新しい鍵を設定します。チェックを外した全員はアクセスできなくなります。',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'アクセスが残る全員のバージョンと確認日を確認してください。確認済みのバージョンと違う場合はキャンセルし、あいさつリンクで再確認してください。{more}',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'チェックを外した全員のアクセスを取り消します',
      /**
       * Tooltip of the button that confirms sharing the wallet again under a new key
       */
      shareTooltip:
        'チェックした全員のために、ウォレットに新しい鍵を設定します',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failedRevoke: '取り消せませんでした',
      /**
       * Title of the error notification shown when the wallet could not be shared again under a new key
       */
      failedShare: '共有できませんでした',
    },
    walletTakeOverRotationModal: {
      /**
       * Title of the modal asking the owner to confirm taking over a key rotation another device started and never finished
       */
      title: '鍵の置き換えを引き継ぎますか?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro:
        '別のデバイスが「{name}」への新しい鍵の設定を開始しましたが、完了していません。',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'チェックを入れたままの全員に新しい鍵が渡されます。各ユーザーのバージョンと確認日を確認してください。確認済みのバージョンと違う場合はチェックを外してください。そのユーザーはアクセスできなくなりますが、あとでウォレットを共有し直せます。{more}',
      /**
       * Label of the button that confirms taking over the key rotation
       */
      takeOver: '引き継ぐ',
      /**
       * Tooltip of the button that confirms taking over the key rotation
       */
      takeOverTooltip: 'このデバイスが保持しているデータで鍵を置き換えます',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: '鍵の置き換えを引き継げませんでした',
    },
    shareAccessLevel: {
      /**
       * Accessible name of the field choosing whether a known user can view or edit a wallet. Also read by screen readers as the title of its list of options on a touch screen
       */
      label: 'アクセスレベル',
    },
    pendingUploads: {
      /**
       * Shown while a long change, such as a password change or a key replacement, waits for this device's changes to upload. The number of changes still waiting is interpolated as {count}
       */
      count: '{count}件の変更がアップロード待ちです',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user who replaced their keys since the current user verified them
       */
      stale: 'このユーザーの本人情報は、前回の確認後に変更されました',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'ユーザーの本人情報の確認には、サーバーへの接続が必要です',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'このユーザーに最後に付けたニックネームです。一致しない場合は、何かがおかしい可能性があります。',
      /**
       * Badge showing the version of a known user, a number that counts up each time the current user verifies them again
       */
      version: 'バージョン{version}',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'この数字は、このユーザーを再確認するたびに増えます。減った場合は、何かがおかしい可能性があります。',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'このユーザーのこのバージョンを確認した日付です。一致しない場合は、何かがおかしい可能性があります。',
      versionTip: {
        /**
         * Title of the tip on the version badge of a known user, shown the first time the user sees someone they verified
         */
        title: '確認バージョン',
        /**
         * Text of the tip on the version badge of a known user. Reverifying is checking again the identity of someone who replaced their keys. A link to the documentation follows
         */
        body: 'この数字は、このユーザーを再確認するたびに増えます。減った場合は何かおかしなことが起きているため、共有しないでください。',
      },
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'ユーザーを除外しますか?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        '「{nickname}」さんを除外すると、既知のユーザーから外れます。ウォレットを共有できなくなり、再び共有するには新しいあいさつリンクで確認し直す必要があります。',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        '「{nickname}」さんと共有していたすべてのウォレットに先に新しい鍵を設定し、除外する前にアクセスを終了させます。既にデバイスにあるコピーは残りますが、以降の変更は受け取りません。',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'アクセスが残る全員のバージョンと確認日を確認してください。確認済みのバージョンと違う場合はキャンセルし、このユーザーを除外する前に、あいさつリンクで再確認してください。{more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        '「{nickname}」さんから共有されたウォレットはこのデバイスに残りますが、新しいあいさつリンクで再確認するまで使えなくなります。このデバイスから削除するウォレットにチェックを入れてください。アクセス権のないウォレットを残した場合も、あとで複製や削除ができます。',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: '自分のアクセスを放棄し、このデバイスから削除します',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'ウォレットをダウンロード中です。このユーザーと共有しているウォレットを見落とさないよう、完了までお待ちください。',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'ウォレットに新しい鍵を設定するには、信頼済みデバイスでのセッションが必要です。このユーザーを除外するには、もう一度ログインして、このデバイスを信頼してください。',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'ウォレットに新しい鍵を設定するには、サーバーへの接続が必要です。オンラインに戻れば、このユーザーを除外できます。',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'このユーザーと共有しているウォレットの1つが、現在変更できません。ホームでウォレットを確認してから、もう一度お試しください。',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '「{name}」の鍵を置き換え中({current}/{total})',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '「{name}」をこのデバイスから削除中',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '「{nickname}」さんを除外中',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'このユーザーを除外できなかったため、既知のユーザーのままです。',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'このユーザーと共有していたすべてのウォレットに新しい鍵を設定し、既知のユーザーから外します',
    },
    shareRekeyModal: {
      /**
       * Title of the modal asking the user to give a new key to the wallets they shared with a known user whose new keys they just verified, where the name the current user gave the known user is interpolated as {nickname}
       */
      title: '「{nickname}」さんと再び共有',
      /**
       * Paragraph of the rekey modal explaining why the wallets need a new key, where the name the current user gave the known user is interpolated as {nickname}
       */
      intro:
        'これらのウォレットは、「{nickname}」さんの古い鍵で共有されたままで、古いパスワードを知る人なら誰でも開けます。チェックを入れたままの全員(「{nickname}」さんを含む)のために、それぞれに新しい鍵を設定します。',
      /**
       * Paragraph of the rekey modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'アクセスが残る全員のバージョンと確認日を確認してください。確認済みのバージョンと違う場合はキャンセルし、あいさつリンクで再確認してください。{more}',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'ウォレットに新しい鍵を設定するには、信頼済みデバイスでのセッションが必要です。先にもう一度ログインして、このデバイスを信頼してください。',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'ウォレットに新しい鍵を設定するには、サーバーへの接続が必要です。オンラインに戻れば、再び使えます。',
      /**
       * Shown in place of the confirmation when one of the wallets cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'これらのウォレットの1つが、現在変更できません。ホームでウォレットを確認してから、もう一度お試しください。',
      /**
       * Progress shown while a wallet is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '「{name}」の鍵を置き換え中({current}/{total})',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: '鍵の置き換えに失敗しました',
      /**
       * Tooltip of the button that confirms giving the wallets a new key
       */
      confirmTooltip:
        'チェックを入れたままの全員のために、これらのウォレットそれぞれに新しい鍵を設定します',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'あなたのあいさつリンク',
      description: {
        /**
         * Paragraph of the greeting link modal explaining how to hand the link over
         *
         * A link to the naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: '信頼できる相手に、このQRコードを直接スキャンしてもらうか、下のリンクを{channel}で送ってください。',
        /**
         * Name of the link to the naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
         */
        channel: '安全な通信経路',
      },
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'リンクをコピー',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'あいさつリンクをクリップボードにコピーします',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'あいさつリンクをコピーしました',
      /**
       * Label of the button that opens the phone's share sheet with the greeting link, and title of that share sheet
       */
      share: 'リンクを共有',
      /**
       * Title of the error notification shown when the phone's share sheet could not open
       */
      shareFailed: 'リンクを共有できませんでした',
      /**
       * Accessible name of the QR code holding the greeting link
       */
      qr: 'あなたのあいさつリンクのQRコード',
    },
    shareScanModal: {
      /**
       * Title of the modal that scans someone else's greeting link
       */
      title: 'あいさつリンクをスキャン',
      /**
       * Paragraph of the scanning modal explaining what to point the camera at
       */
      description:
        '信頼できる相手が見せているQRコードにカメラを向けるか、その写真を選んでください。',
      /**
       * Message shown when the browser has no camera interface at all, so scanning can only be done from a photo
       */
      unsupported:
        'このブラウザではカメラを使えません。代わりにQRコードの写真を選んでください。',
      /**
       * Message shown when the user refused the camera permission
       */
      denied:
        'カメラへのアクセスが拒否されました。ブラウザの設定で許可するか、代わりにQRコードの写真を選んでください。',
      /**
       * Message shown when the device has no camera to offer, or another app is holding it
       */
      unavailable:
        '使えるカメラがありません。代わりにQRコードの写真を選んでください。',
      /**
       * Message shown when a QR code was read but carries something other than a greeting link
       */
      wrongCode: 'そのQRコードはあいさつリンクではありません。',
      /**
       * Message shown when the chosen photo holds no QR code we could read
       */
      noCode: 'その写真にQRコードが見つかりませんでした。',
      /**
       * Status line shown under the camera preview while it watches for a QR code to read
       */
      scanning: 'QRコードを探しています…',
      /**
       * Label of the button that picks a photo of a QR code to scan
       */
      photo: '写真を選ぶ',
    },
    navFeedback: {
      /**
       * Tooltip of the header button shown during the open beta, which opens a modal explaining how to report a problem or send feedback
       */
      tooltip: 'ベータ期間中のご意見をお寄せください!',
      /**
       * Title of the modal the feedback button opens during the open beta
       */
      title: 'ベータ版のフィードバック',
      /**
       * First paragraph of the feedback modal, above its three steps
       */
      description:
        'ベータ期間中にご協力いただき、ありがとうございます!問題が起きたら、すぐに次の手順を行ってください:',
      /**
       * First step of the feedback modal
       */
      screenshot: '問題が起きた画面のスクリーンショットを撮ります。',
      /**
       * Second step of the feedback modal, above the button that downloads the debug report. The report is a file listing what the app did lately and the state of the device's data, without its content
       */
      report:
        'どのアカウントかがわかることを了承いただける場合は、デバッグレポートをダウンロードしてください。個人データは含まれませんが、どのアカウントがあなたのものかは判別できます。送信前に、内容をご自身で確認していただいて構いません。',
      /**
       * Label of the button in the feedback modal that downloads the debug report
       */
      download: 'デバッグレポートをダウンロード',
      /**
       * Third step of the feedback modal, above the button opening the support page
       */
      send: '両方をサポートに送り、何が起きたか、何をしたかを説明してください。',
      wentWell:
        '問題がありませんでしたか?それは良かったです!ご質問やご意見、機能のご要望もお気軽にお寄せください!',
      /**
       * Label of the button in the feedback modal that opens the support page in a new tab
       */
      contact: 'サポートに問い合わせ',
      /**
       * Title of the error notification shown when the debug report could not be built or saved. Its description says why
       */
      downloadFailed: 'デバッグレポートをダウンロードできませんでした',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'アカウントにログイン',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'このデバイスでアカウントからログアウト',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: '言語とテーマを変更',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * A link to the naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: '知っている人からのあいさつだけを、安全な通信経路で受け取ってください。{more}',
    },
    alertSubscription: {
      demo: {
        /**
         * Title of the banner shown on every page of a demo wallet, a wallet of made-up data, in place of any other banner
         */
        title: 'デモウォレット',
        /**
         * Text of the banner shown on every page of a demo wallet, a wallet of made-up data
         */
        description: 'アプリを試すための架空のデータです。',
      },
      /**
       * Button of the notices about the account's paid time in the Android and iOS apps, which opens the subscription page to subscribe through Google Play or the App Store
       */
      subscribe: '購読する',
      syncReminder: {
        /**
         * Title of the notice shown on every page 3 months after a device used without an account first stored data, then once a year
         */
        title: 'このデバイスだけがデータの唯一のコピーを持っています',
        /**
         * Body of the notice shown on every page 3 months after a device used without an account first stored data, then once a year. Its buttons export every wallet and open the signup page
         */
        description:
          '紛失するとウォレットは失われます。バックアップをダウンロードするか、アカウントを作成して、他のデバイスにエンドツーエンド暗号化で同期しましょう。',
        /**
         * Button of the notice that the device holds the only copy of its data, which exports every wallet on the device, one file each
         */
        export: 'バックアップをダウンロード',
      },
      neverPaid: {
        /**
         * Title of the notice shown at the top of every page when the account never paid, so changes made on this device don't upload
         */
        title: 'アカウントが有効化されていません',
        /**
         * Body of the notice shown at the top of every page when the account never paid. The day we delete the account if it still hasn't paid is interpolated as {date}
         */
        description:
          '{date}までに期間を追加してください。追加しない場合、アカウントは削除されオフライン版に戻ります。',
      },
      expired: {
        /**
         * Title of the notice shown at the top of every page when the paid time and the grace period after it ended, so changes made on this device don't upload. The day the paid time ended is interpolated as {date}
         */
        title: '{date}に期間が終了しました',
        /**
         * Body of the notice shown at the top of every page when the paid time and the grace period after it ended, so nothing syncs. The day we delete the account and the wallets it owns is interpolated as {date}
         */
        description:
          '期間を追加するまで同期されません。{date}にアカウントとウォレットを削除します。',
      },
      readWindow: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but support lets the account download for a while so the user can get their data back
         */
        title: 'データを再び利用できます',
        /**
         * Body of that notice. The last day the account can download is interpolated as {date}
         */
        description:
          '{date}までにウォレットをエクスポートするか、期間を追加して再び同期してください。',
      },
      grace: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days
         */
        title: '期間が終了しました',
        /**
         * Body of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days. The day it stops syncing is interpolated as {date}
         */
        description: 'アカウントは{date}まで同期を続けます。',
      },
      storageFull: {
        /**
         * Title of the notice shown at the top of every page when the account used all of its storage, so changes made on this device no longer upload
         */
        title: 'ストレージがいっぱいです',
        /**
         * Body of the notice shown at the top of every page when the account used all of its storage. Deleting data barely frees any, so only support can help
         */
        description:
          'ご不便をおかけして申し訳ありません。同期を続けるにはサポートにご連絡ください。',
        /**
         * Button of that notice, which opens the support page
         */
        action: 'サポートに連絡',
      },
      ownerStorageFull: {
        /**
         * Title of the notice shown on the pages of a wallet someone else shared with the user, when that person used all of their storage, so changes to the wallet no longer upload
         */
        title: 'ウォレットの所有者のストレージが不足しています',
        /**
         * Body of that notice
         */
        description:
          'このウォレットへのあなたの変更は、所有者のストレージが増えるまでこのデバイスに残ります。',
      },
    },
    copyButton: {
      /**
       * Tooltip of the button next to a value, such as an IBAN, that copies it to the clipboard
       */
      copy: 'コピー',
      /**
       * Tooltip of that button for a moment after it copied the value
       */
      copied: 'コピーしました',
    },
    depositInstructionsModal: {
      /**
       * Label of the code the user has to write in the payment message or on the paper sent with cash, so we can find their payment
       */
      transactionId: '取引ID',
      /**
       * Label of the name of the bank account's holder
       */
      holder: '受取人',
      /**
       * Label of the street of the bank account holder's postal address, or of the address to send cash to
       */
      street: '通り名',
      /**
       * Label of the building number of that postal address
       */
      number: '番地',
      /**
       * Label of the postcode of that postal address
       */
      postcode: '郵便番号',
      /**
       * Label of the city of that postal address
       */
      city: '市区町村',
      /**
       * Label of the country of that postal address
       */
      country: '国',
      iban: {
        /**
         *  Tooltip of the button and title of the modal explaining how to pay a deposit by bank transfer
         */
        title: 'IBANの手順',
        steps: {
          '1': 'ネットバンキングで、SEPAクレジット振込を作成します。スイス国内の場合は、国内支払いを作成します。',
          '2': '下の詳細をコピーします。',
          '3': '取引IDを必ず通信欄に入力してください。入力がないと、誰が支払ったか分かりません。',
          '4': '受け取った正確な金額を、受取日のレートでCHFに換算し、その分の期間をアカウントに追加します。',
        },
      },
      cash: {
        /**
         * Tooltip of the button and title of the modal explaining how to pay a deposit with cash sent by mail
         */
        title: '現金郵送の手順',
        /**
         * Label of the button that prints a page to put in the envelope with the cash, showing our postal address for the envelope's window and the transaction ID
         */
        print: '伝票を印刷',
        /**
         * Tooltip of the button that prints the slip to put in the envelope with the cash, saying which paper and envelopes it fits
         */
        printTooltip:
          'A4用紙を2つ折りまたは3つ折りにして、左または右に窓のある封筒に入れる場合用です。',
        steps: {
          '1': '支払いたい金額の現金を封筒に入れます。スイスフランとユーロに対応しています。',
          '2': '下の伝票を印刷するか、取引IDを紙に書いて、封筒に入れます。取引IDがない、または読めない場合、誰が支払ったか分かりません。',
          '3': '封筒と中身は破棄されます。他のものは封筒に入れないでください。',
          '4': '下の郵送先住所に封筒を送ってください。直接のお届けはできません。',
          '5': '受け取った正確な金額を、受取日のレートでCHFに換算し、その分の期間をアカウントに追加します。',
          '6': '現金の領収書は発行できません。',
        },
      },
      showAgain:
        'この手順は、サブスクリプションページの保留中のチャージから、いつでも再表示できます。',
    },
    depositPendingModal: {
      /**
       * Title of the modal listing the user's automatic top-ups and the ones waiting for a payment
       */
      title: 'チャージ履歴',
      /**
       * Shown at the top of the modal listing the user's deposits, above the list
       */
      description:
        '支払い手順を再表示するには、該当する現金または銀行のアイコンをクリックしてください。',
      /**
       * Title of the error shown when a top-up could not be cancelled
       */
      cancelFailed: 'チャージをキャンセルできませんでした',
    },
    depositEntry: {
      /**
       * Name of a deposit paid once, in the list of the user's deposits
       */
      oneTime: '1回のみ',
      /**
       * Name of a top-up paid again at an interval, in the list of the user's top-ups
       */
      recurring: '自動',
      /**
       * Badge on a one-time deposit, where the last day we keep it while no payment arrives is interpolated as {date}
       */
      expires: '{date}に期限切れ',
      /**
       * Badge on a recurring deposit, where the day its next payment is due is interpolated as {date}
       */
      next: '次回:{date}',
      /**
       * Badge on a recurring deposit whose payment did not arrive, where the day it was due is interpolated as {date}
       */
      expired: '{date}に期限切れ',
      /**
       * Tooltip of the button on a Bitcoin deposit that opens its payment page again
       */
      openPaymentPage: '支払いページを開く',
      status: {
        /**
         * Note on a recurring card or TWINT deposit whose renewal charge failed. We try again a few times
         */
        chargeFailed: 'お支払い方法で請求できませんでした。',
        /**
         * Note on a recurring bank transfer deposit whose payment did not arrive by its due day
         */
        missed: '自動支払いが入金されませんでした。',
        /**
         * Note on a deposit whose payment the payment provider is processing
         */
        processing: 'お支払いを処理中です。',
        /**
         * Note on a one-time bank transfer, cash or Bitcoin deposit whose payment has not arrived yet, or on a recurring bank transfer deposit whose payment is due today
         */
        waiting: '入金を待っています。',
        /**
         * Note on a recurring bank transfer deposit whose first payment has not arrived yet
         */
        waitingFirst: '最初の入金を待っています。',
        /**
         * Note on a one-time deposit through the payment provider whose payment did not complete, such as when the user left the payment page
         */
        notReceived: 'お支払いが入金されませんでした。',
        /**
         * Note on a recurring deposit through the payment provider whose first payment did not complete, such as when the user left the payment page
         */
        firstNotReceived: '最初のお支払いが入金されませんでした。',
      },
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'データ損失を防ぐため、パスワードは信頼済みデバイスからのみ変更できます。もう一度ログインし、「{trust}」にチェックを入れてください。{more}',
      /**
       * Tooltip of the link to the naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'パスワードの変更',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'naito Walletは無料です',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: '{forever}無料です。ご利用いただけないのは、暗号化されたリアルタイム同期と共有だけです。ご希望ですか?アカウントを作成すれば、{price}で好きな月数だけお支払いいただけます。バックアップの確認や、新バージョンの公開をお知らせします。それ以外に、アプリ全体でこの邪魔なメッセージが出ることはありません。それでは、お楽しみください!',
      /**
       * Name of the link to the page explaining naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'ずっと',
      /**
       * Tooltip of the link to the naito Wallet documentation about commitments
       */
      foreverTooltip: 'naito Walletのお約束を読む',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'アカウントを作成',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'アカウントなしでnaito Walletを試す',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        '{date}まで、アカウントなしでnaito Walletを使えます。その後は、ウォレットを残し、デバイス間で同期するためにアカウントを作成してください。',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: '期間',
      groups: {
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: '暦の期間',
        /**
         * Heading of the spans as long as a calendar period but starting on a day the user picks, such as a month from the 25th, in the span selector
         */
        cycles: '開始日を指定',
      },
      /**
       * Name of the span covering every moment, which only the records page offers
       */
      allTime: '全期間',
      /**
       * Name of the span covering the days the user picks, in the span selector
       */
      custom: 'カスタム',
      /**
       * Accessible name of the field choosing the first day of a custom span
       */
      from: '開始日',
      /**
       * Accessible name of the field choosing the last day of a custom span, which is included
       */
      to: '終了日',
      /**
       * Accessible name of the select next to the span selector choosing the day a span from the group "Periods from a chosen day" starts on: a weekday, a day of the month or a month
       */
      start: '開始日',
      /**
       * Option of the select choosing the day of the month a span starts on, where the day is interpolated as {day}. A day past the end of a shorter month starts on its last day
       */
      startDay: '{day}日',
      cycles: {
        /**
         * Name of a span of one week starting on a weekday the user picks in a select next to it, in the span selector
         */
        week: '1週間(起点)',
        /**
         * Name of a span of one month starting on a day of the month the user picks in a select next to it, in the span selector
         */
        month: '1か月(起点)',
        /**
         * Name of a span of three months starting on a month the user picks in a select next to it, in the span selector
         */
        quarter: '四半期(起点)',
        /**
         * Name of a span of six months starting on a month the user picks in a select next to it, in the span selector
         */
        halfyear: '半年(起点)',
        /**
         * Name of a span of twelve months starting on a month the user picks in a select next to it, in the span selector
         */
        year: '1年(起点)',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: '前の期間',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: '次の期間',
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: '日',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: '週',
        /**
         * Name of the calendar month as a span the list of records can cover
         */
        month: '月',
        /**
         * Name of the calendar quarter as a span the list of records can cover
         */
        quarter: '四半期',
        /**
         * Name of the calendar year as a span the list of records can cover
         */
        year: '年',
      },
      relative: {
        day: {
          /**
           * Shown when the list of records covers the current day
           */
          current: '今日',
          /**
           * Shown when the list of records covers the day before the current one
           */
          previous: '昨日',
          /**
           * Shown when the list of records covers an earlier day, where how many days back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count}日前',
        },
        week: {
          /**
           * Shown when the list of records covers the current week
           */
          current: '今週',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: '先週',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count}週間前',
        },
        month: {
          /**
           * Shown when the list of records covers the current month
           */
          current: '今月',
          /**
           * Shown when the list of records covers the month before the current one
           */
          previous: '先月',
          /**
           * Shown when the list of records covers an earlier month, where how many months back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count}か月前',
        },
        quarter: {
          /**
           * Shown when the list of records covers the current quarter
           */
          current: '今四半期',
          /**
           * Shown when the list of records covers the quarter before the current one
           */
          previous: '前四半期',
          /**
           * Shown when the list of records covers an earlier quarter, where how many quarters back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count}四半期前',
        },
        halfyear: {
          /**
           * Shown when the list of records covers the current six months of a span from the group "Periods from a chosen day"
           */
          current: '今回の半年',
          /**
           * Shown when the list of records covers the six months before the current ones
           */
          previous: '前の半年',
          /**
           * Shown when the list of records covers earlier six months, where how many half-years back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count}半年前',
        },
        year: {
          /**
           * Shown when the list of records covers the current year
           */
          current: '今年',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: '昨年',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count}年前',
        },
      },
    },
    statisticsBalance: {
      /**
       * Title of the chart drawing what the wallet held over the period
       */
      trend: '残高の推移',
      /**
       * Title of the chart drawing what each account held at the end of the period
       */
      perAccount: '口座ごとの残高',
      /**
       * Shown in place of the chart drawing what each account held at the end of the period, when the filter leaves no account to draw
       */
      noAccounts: '表示する口座がありません',
    },
    statisticsCashFlow: {
      /**
       * Title of the figures and the chart comparing what came in with what went out over the period
       */
      title: 'キャッシュフロー',
      /**
       * Label of the money that came in over the period
       */
      income: '収入',
      /**
       * Label of the money that went out over the period
       */
      expense: '支出',
      /**
       * Title of the chart drawing what came in and what went out over the period, with the difference as a line
       */
      trend: 'キャッシュフローの推移',
      /**
       * Title of the chart comparing the period with the one before it and with the same period a year ago
       */
      comparison: '比較',
      /**
       * Accessible name of the control choosing which figure the three periods are compared on
       */
      comparedOn: '比較する項目',
      compared: {
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what the periods were left with: what came in less what went out
         */
        net: 'キャッシュフロー',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what came in over the periods
         */
        income: '収入',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what went out over the periods
         */
        expense: '支出',
      },
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen
       */
      thisPeriod: '今期',
      /**
       * Name of the line of the cash flow comparison chart drawing the period before the one on screen
       */
      lastPeriod: '前期',
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen, a year earlier
       */
      lastYear: '昨年',
    },
    statisticsExpenses: {
      /**
       * Title of the chart splitting the expenses of the period, which the user can open a category of
       */
      perCategory: 'カテゴリ別の支出',
      /**
       * Accessible name of the control choosing whether the expenses are split by category or by label
       */
      groupedBy: 'グループ化',
      grouping: {
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the category each record is filed under
         */
        categories: 'カテゴリ',
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the labels each record carries
         */
        labels: 'ラベル',
      },
      /**
       * Step of the trail back to the whole period, shown before the category the user opened
       */
      everyCategory: 'すべてのカテゴリ',
      /**
       * Step of the trail back to the whole period, shown before the label the user picked in the expenses chart split by label
       */
      everyLabel: 'すべてのラベル',
      /**
       * Title of the chart drawing what each category spent over the buckets of the period
       */
      stacks: '期間内の推移',
      /**
       * Title of the list of the biggest expenses of the period
       */
      highest: '支出の多い順',
      /**
       * Title of the chart drawing the categories that spent the most, each one on its own
       */
      main: '主な具体的カテゴリ',
      /**
       * Title of the chart comparing what each expense budget spent over the shown period with what it expected
       */
      budgets: '予算',
      /**
       * Bar of the budgets chart holding what the budget's records spent over the shown period
       */
      budgetSpent: '支出',
      /**
       * Bar of the budgets chart holding what the budget expected over the shown period
       */
      budgetExpected: '予算額',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'この期間に支出はありません',
      tip: {
        /**
         * Title of the first step of the tip on the statistics page, pointing at the pie of expenses
         */
        pieTitle: 'スライスを開く',
        /**
         * Text of the first step of the tip on the statistics page, on the pie of expenses per category
         */
        pieBody: 'スライスをクリックすると、そのサブカテゴリを確認できます。',
        /**
         * Title of the second step of the tip on the statistics page, pointing at the select switching the pie between categories and labels
         */
        groupingTitle: 'ラベルごとの合計',
        /**
         * Text of the second step of the tip on the statistics page. A record has one category and any number of labels
         */
        groupingBody:
          '円グラフをラベルに切り替えると、記録のカテゴリに関係なく、ラベルごとの合計を確認できます。',
        /**
         * Title of the third step of the tip on the statistics page, pointing at the pie again
         */
        adjustmentsTitle: '調整は除外されます',
        /**
         * Text of the third step of the tip on the statistics page. "Adjustments" is the category of the records the app creates when the user corrects an account's balance
         */
        adjustmentsBody:
          '口座の現在残高を修正したときなどに作成される調整の記録は、統計に含まれません。',
      },
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments and budgets come to until the end of the period ahead, per category
       */
      payments: '次の期間の支払い',
      /**
       * Figure holding what every planned payment and budget comes to until the end of the period ahead
       */
      plannedTotal: '見込み',
      /**
       * Dataset of the payments chart holding what a budget still expects, after its records and planned payments. {name} is the name of the budget
       */
      remaining: '「{name}」の予算残り',
      /**
       * Dataset of the payments chart holding records outside any running budget. {name} is the name of the category
       */
      recorded: '「{name}」の記録済み',
      /**
       * Shown in place of the chart drawing what the planned payments and budgets come to, when nothing is planned or budgeted for the period ahead
       */
      noPayments: '次の期間に予定や予算はありません',
      /**
       * Step of the trail back to every period of the payments chart, shown before the period the user opened
       */
      everyPeriod: 'すべての期間',
      tip: {
        /**
         * Title of the tip on the statistics page, pointing at the chart of the payments expected per period
         */
        paymentsTitle: '期間を開く',
        /**
         * Text of the tip on the statistics page, on the chart of the payments expected per period
         */
        paymentsBody: '列をクリックすると、収入と支出の詳細を確認できます。',
      },
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: '次の期間末の残高',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: '現在',
      /**
       * Bar of the chart drawing what the accounts held at the end of the period ahead, once that period is over, holding what they held when it started
       */
      periodStart: '期間開始時点',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets bring in until then
       */
      income: '見込み収入',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets take out until then
       */
      expense: '見込み支出',
      /**
       * Accessible name of the line of the payments chart holding the income minus the expenses of each bar
       */
      net: '差引',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts would hold once the period ahead is over
       */
      final: '期間末',
    },
    statisticsReports: {
      /**
       * Title of the table holding the figures of what came in and what went out over the period
       */
      cashFlow: 'キャッシュフロー',
      /**
       * Column of the cash flow table of the reports, holding the records that brought money in
       */
      income: '収入',
      /**
       * Column of the cash flow table of the reports, holding the records that took money out
       */
      expense: '支出',
      /**
       * Row of the cash flow table of the reports, holding how many records brought money in and how many took it out
       */
      count: '記録',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out per day of the period, which stays a day whatever the period is
       */
      dailyAverage: '1日あたり',
      /**
       * Row of the cash flow table of the reports, holding what one record bringing money in, and one taking it out, is worth on average
       */
      recordAverage: '1件あたり',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out in total
       */
      total: '合計',
      /**
       * Figure holding what the period was left with, which is what came in less what went out
       */
      net: 'キャッシュフロー',
      /**
       * Title of the table holding what each category came to over the period
       */
      book: '記録簿',
      /**
       * Line of the records book table of the reports, holding what every category comes to
       */
      grandTotal: '合計',
      /**
       * Tooltip of a category row with subcategories. Tapping the row shows them
       */
      open: 'サブカテゴリを切り替え',
      /**
       * Shown in the records book table of the reports in place of the income or the expenses side when no category holds anything on it
       */
      noCategories: 'この側には何もありません',
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: '口座「{name}」を削除しますか?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: 'この口座の記録と予定支払いも一緒に削除されます。',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: '口座を削除できませんでした',
    },
    labelFormModal: {
      /**
       * Placeholder of the name field of the label form
       */
      namePlaceholder: '仕事',
      /**
       * Title of the error notification shown when storing the label fails
       */
      failed: 'ラベルを保存できませんでした',
    },
    labelPicker: {
      /**
       * Shown in the dropdown of the labels field of the record form when no label has the typed name, before a preview of the label it creates and selects
       */
      create: '作成',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: 'ラベル「{name}」を削除しますか?',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'このラベルは、付いていた記録、予定支払い、予算から外されます。',
      /**
       * Paragraph of the modal warning that deleting the label also deletes the budgets that only counted records with this label. {n} is the number of budgets
       */
      budgets: 'このラベルだけを集計していた{n}件の予算も削除されます。',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'ラベルを削除できませんでした',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: '山田 花子',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'コンサートのチケット',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: '債務を保存できませんでした',
    },
    debtItem: {
      /**
       * Line under a debt's amount giving what is left once every planned payment on the debt is recorded, interpolated as {amount}
       */
      projected: '予定支払い後:{amount}',
      /**
       * Line under a debt's amount giving what is left once the planned payments of the next year are recorded, when some planned payments on the debt go on longer. The amount is interpolated as {amount}
       */
      projectedYear: '1年後:{amount}',
    },
    unlockModal: {
      /**
       * Title of the modal and label of the button that submits the unlock form
       */
      unlock: 'ロック解除',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'ロックを解除できませんでした',
      /**
       * Label of the password field. The username of the locked account is interpolated as {username}
       */
      password: '「{username}」のパスワード',
      /**
       * Tooltip of the button in the unlock modal that exports every wallet this device holds, for a user who forgot their password. The files hold only what the device downloaded, so some may be incomplete
       */
      recoverTooltip:
        'パスワードをお忘れですか?このデバイスにあるウォレットをダウンロード',
    },
    walletExportAll: {
      /**
       * Label of the button that exports every wallet on this device, once the wallets were exported. The button can't be pressed again
       */
      exported: 'ウォレットをエクスポートしました',
      /**
       * Title of the error notification shown when exporting every wallet on this device fails
       */
      failed: 'ウォレットをエクスポートできませんでした',
      /**
       * Title of the notification shown when the user asks to export every wallet, but this device holds none
       */
      nothing: 'このデバイスにウォレットはありません',
    },
    walletExportListModal: {
      /**
       * Text of the modal listing every wallet, each with a button saving its export file. The modal closes once every wallet was saved
       */
      description: 'ウォレットごとに別々のファイルにエクスポートします。',
      /**
       * Button of a row of the wallet list, saving that wallet's export file. Shows a check once saved
       */
      export: 'エクスポート',
    },
    settingsDeleteAccountModal: {
      /**
       * Notice at the top of the account deletion modal, proposing to switch to the offline version instead, which keeps the wallets on this device
       */
      offline:
        'アカウントは削除したいけれど、オフラインでアプリを使い続けたい場合は、オフライン版に切り替えましょう!',
      /**
       * Title of the modal that confirms deleting the account
       */
      title: 'アカウントを削除しますか?',
      /**
       * Item of the list of warnings in the account deletion modal, saying the deletion can't be undone
       */
      permanent:
        'この操作は元に戻せません。削除後は、誰もアカウントとそのウォレットを復元できません。',
      /**
       * Paragraph of the account deletion modal, above the button that exports every wallet. A link to the documentation about portability, named "in another app", is interpolated as {portability}
       */
      backup:
        '先にウォレットをエクスポートして、コピーを残しましょう。新しいアカウントに再インポートしたり、オフラインで使ったり、{portability}使ったりできます。',
      /**
       * Name of the link to the documentation about portability, interpolated in the paragraph of the account deletion modal, which ends with "use them offline or in another app"
       */
      portability: '他のアプリで',
      /**
       * Tooltip of the link to the naito Wallet documentation about portability
       */
      portabilityTooltip: 'naito Walletのポータビリティについて読む',
      /**
       * Label of the button in the account deletion modal that opens the list of every wallet on this device, to export each to its own file
       */
      export: 'すべてのウォレットをエクスポート',
      /**
       * Warning in the account deletion modal after the export, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'このデバイスには{names}のすべてのデータがない可能性があり、不足分もダウンロードできなかったため、ファイルが不完全な場合があります。',
      /**
       * Label of the button that deletes the account
       */
      delete: 'アカウントを削除',
    },
    subscriptionOffer: {
      /**
       * Heading of the card presenting the subscription, on the subscription page and on the paywall of the iOS app, saying there is only one plan
       */
      tagline: 'シンプルな価格',
      /**
       * Shown below the price to indicate that value added tax is included in the price
       */
      note: '税込',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying it includes everything the app does without an account
       */
      freeFeatures: '無料機能はすべて',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying the server can't read the user's data and needs no personal details
       */
      zeroTrust: 'ゼロトラスト・匿名',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      e2ee: 'エンドツーエンド暗号化',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      sync: 'リアルタイム同期',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      share: 'ウォレットの共有',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying how much data the server stores for the account
       */
      storage: '100MBのストレージ',
      /**
       * Tooltip of the info icon beside the storage item. The icon links to the documentation explaining why 100 MB is enough storage
       */
      storageDetails: '100MBで十分な理由',
    },
    subscriptionStoreOffer: {
      renewal: {
        /**
         * Paragraph under the price of the subscription in the Android app. Google requires that it says the subscription renews automatically and how to cancel it
         */
        google:
          'サブスクリプションは自動で更新されます。Google Playでいつでも解約できます。',
        /**
         * Paragraph under the price of the subscription in the iOS app. Apple requires that it says the subscription renews automatically and how to cancel it
         */
        apple:
          'サブスクリプションは自動で更新されます。解約は、現在の期間が終了する24時間前までにデバイスの設定で行ってください。',
      },
      /**
       * Label of the button in the Android and iOS apps that buys the subscription
       */
      subscribe: '登録する',
      /**
       * Label of the button in the Android and iOS apps that buys the subscription when it starts with a free trial
       */
      startTrial: '無料トライアルを開始',
      /**
       * Label of the button in the Android and iOS apps that looks for a subscription the user's Google or Apple account already holds
       */
      restore: '購入を復元',
      /**
       * Title of the error shown when the price of the subscription could not be loaded from Google Play or the App Store
       */
      productFailed: '価格を読み込めませんでした',
      /**
       * Title of the error shown when buying the subscription through Google Play or the App Store failed
       */
      buyFailed: '購入を完了できませんでした',
      nothingRestored: {
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Google account
         */
        google: 'Googleアカウントにサブスクリプションが見つかりません',
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Apple account
         */
        apple: 'Appleアカウントにサブスクリプションが見つかりません',
      },
    },
    subscriptionOfflineModal: {
      /**
       * Title of the modal that deletes the account and keeps its wallets on this device, to use the app without an account
       */
      title: 'オフライン版に切り替えますか?',
    },
    subscriptionOfflineForm: {
      /**
       * Item of the list in the switch to offline modal, saying every wallet on this device stays, shared ones included, as wallets only the user has
       */
      kept: 'このデバイスにあるウォレットはすべて、共有されたものも含め、あなただけのウォレットとして残ります。',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'アカウントは削除されます。アカウントの他の信頼済みデバイスには、それぞれのコピーが残ります。',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'このデバイスには{names}のすべてのデータがない可能性があり、不足分もダウンロードできませんでした。このデバイスにあるものを残すなら、そのまま切り替えてください。',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'アカウントを削除してオフライン版に切り替える',
    },
    settingsSupportProof: {
      /**
       * Label of the button opening the window where the user enters a code support gave them in a ticket, to prove the account is theirs
       */
      title: 'サポートにアカウントを証明',
      /**
       * Label of the button the user presses after reading the warning about proving the account to support, to show the field for the code
       */
      continue: '理解したので続ける',
      warning: {
        /**
         * Description of the warning above the form proving the account to support. Proving it lets support restore access to the data or refund paid time
         */
        description:
          'naito.oneサポートは、お支払い済み期間の返金や、サブスクリプション期限切れ後にウォレットを再ダウンロードしていただく場合にのみ、どのアカウントがあなたのものかを知る必要があります。その場合、チケットでコードをお渡しします。入力するとアカウントがそのチケットに紐づくため匿名ではなくなりますが、サポートがウォレットを見ることはできません。他の方法で受け取ったコードは入力しないでください。',
      },
      /**
       * Label of the field where the user types the code support gave them
       */
      code: 'サポートからのコード',
      /**
       * Label of the checkbox the user has to tick before proving the account to support
       */
      understood:
        'この機能を使うとアカウントの匿名性が失われること、ただしデータは自分だけが読めるままであることを理解しました。',
      /**
       * Label of the button that sends the code to prove the account to support
       */
      submit: 'このアカウントが自分のものだと証明',
      /**
       * Notification shown once the code was accepted. Support can now see which account the ticket is about
       */
      proven: '証明を送信しました。サポート担当に確認を依頼してください。',
      /**
       * Title of the error notification when the code could not be sent
       */
      failed: 'コードを送信できませんでした',
    },
    shareApiAccessModal: {
      /**
       * Title of the modal that explains API keys before the user turns API access on
       */
      title: 'APIアクセス',
      /**
       * Paragraph of the API access modal saying what an API key does
       */
      what: 'APIアクセスを有効にすると、外部のプログラムからnaito Walletを操作できるAPIキーを作成できます。',
      /**
       * Paragraph of the API access modal saying that the key is shown once and is as sensitive as the wallets it reaches
       */
      secret:
        'APIキーを持つ人は誰でも、選択したウォレットを読み取り、書き込みできます。パスワードと同じくらい大切に扱ってください!',
      /**
       * Paragraph of the API access modal saying what revoking a key does, and that a wallet's key changing cuts the API key off it
       */
      revoke:
        'APIキーを取り消すと、そのキーがアクセスできたあなたのウォレットの鍵が置き換えられ、データが守られます。ほかの理由でウォレットの鍵が変わった場合も、APIキーはアクセスできなくなるため、新しいキーを作成する必要があります。',
      /**
       * Warning of the API access modal about wallets other users shared with the current user, whose keys only their owner can change
       */
      trust:
        '共有されたウォレットにアクセスできるAPIキーが漏えいした場合は、キーを取り消し、所有者にウォレットの共有画面で「鍵を置き換える」を使うようご依頼ください。そうしないと、過去と今後のデータが危険にさらされます。',
      /**
       * Label of the button that closes the API access modal without turning API access on
       */
      leaveOff: 'オフのままにする',
      /**
       * Label of the button that turns API access on, in the API access modal
       */
      confirm: 'オンにする',
    },
    apiKeyCreateModal: {
      /**
       * Warning in the modal creating an API key, against scammers asking for a key
       */
      warning:
        'naito WalletのサポートからAPIキーの作成をお願いすることはありません。内容を理解している場合にのみ作成してください。選択したすべてのウォレットを閲覧でき、場合によっては編集もできるため、信頼できない人やプログラムには決して渡さないでください。',
      /**
       * Title of the modal creating an API key
       */
      title: 'APIキーを作成',
      /**
       * Label of the field naming an API key
       */
      name: '名前',
      /**
       * Hint under the field naming an API key
       */
      nameHint: 'あなたにだけ表示され、キーの見分けに使います',
      /**
       * Heading of the list of wallets an API key can reach, in the modal creating one
       */
      wallets: 'ウォレット',
      /**
       * Hint under the heading of the wallets an API key can reach. The access level of a wallet can't be higher than the user's own
       */
      walletsHint: 'キーが閲覧または編集できるウォレットを選択してください',
      /**
       * Label of the button that creates the API key
       */
      create: '作成',
      /**
       * Title of the error toast when creating an API key failed
       */
      failed: 'APIキーを作成できませんでした',
    },
    apiKeyShownModal: {
      /**
       * Title of the modal showing a newly created API key
       */
      title: '新しいAPIキー',
      /**
       * Paragraph of the modal showing a new API key, saying it is never shown again
       */
      once: '今すぐコピーしてください。閉じると、もう一度表示することはできません。',
    },
    apiKeyWalletBadge: {
      /**
       * Tooltip of the badge of a wallet an API key can read but not change, on the API keys page
       */
      read: 'このキーはウォレットを閲覧できますが、変更はできません',
      /**
       * Tooltip of the badge of a wallet an API key can read and change, on the API keys page
       */
      write: 'このキーはウォレットを閲覧・変更できます',
      /**
       * Tooltip of the badge of a wallet an API key can no longer reach, because the wallet's key was replaced, on the API keys page
       */
      lostTooltip:
        'ウォレットの鍵が置き換えられたため、このキーはウォレットにアクセスできなくなりました。再びアクセスするには、新しいキーを作成してください',
    },
    apiKeyRevokeModal: {
      /**
       * Title of the modal revoking an API key
       */
      title: 'APIキーを取り消す',
      /**
       * Paragraph of the revoke modal saying what revoking does
       */
      warning: 'キーはすぐに使えなくなります。',
      /**
       * Title of the revoke modal when the user turns API access off, which revokes every API key
       */
      allTitle: 'APIアクセスをオフにする',
      /**
       * Paragraph of the revoke modal when the user turns API access off, saying that every API key is revoked
       */
      allWarning: 'すべてのAPIキーが取り消され、すぐに使えなくなります。',
      /**
       * Paragraph of the revoke modal introducing the list of wallets the user owns whose keys are replaced, so a copy of the API key can't open their new rows
       */
      rotates:
        'あわせて次のウォレットの鍵も置き換えます。APIキーを知る人が、今後追加する内容を読み取れないようにするためです:',
      /**
       * Paragraph of the revoke modal for an account without paid time, which can't replace wallet keys. The key is only deleted
       */
      unpaid:
        'アカウントの残り期間がないため、キーがアクセスできたウォレットの鍵は置き換えられません。キーをコピーした人が別の方法で新しい行を入手すると、読み取れる可能性があります。キーの削除のみ行います。',
      /**
       * Paragraph of the revoke modal introducing the list of wallets others shared with the user, which the API key reached
       */
      shared:
        '次のウォレットの鍵を置き換えられるのは、その所有者だけです。APIキーが漏えいした場合は、所有者に共有画面で「鍵を置き換える」を使うようご依頼ください:',
      /**
       * Shown in the revoke modal while the wallets are still loading
       */
      blockedSyncing: 'ウォレットを読み込み中です…',
      /**
       * Shown in the revoke modal on a device that isn't trusted, which can't change wallet keys
       */
      blockedUntrusted:
        'ウォレットの鍵の変更には、信頼済みのデバイスが必要です。信頼済みのデバイスからキーを取り消してください。',
      /**
       * Shown in the revoke modal while offline
       */
      blockedOffline: 'キーを取り消すには、オンラインである必要があります。',
      /**
       * Shown in the revoke modal when one of the wallets is being rotated or can't be changed right now
       */
      blockedUnavailable:
        'いずれかのウォレットは現在変更できません。使用できるようになってから、もう一度お試しください。',
      /**
       * Progress of the revoke modal while it changes a wallet's key. {name} is the wallet's name, {current} and {total} count the wallets
       */
      rotating: '{name}の鍵を置き換え中({current}/{total})…',
      /**
       * Progress of the revoke modal while it deletes the API keys
       */
      deleting: 'キーを削除しています…',
      /**
       * Label of the button that revokes the API key
       */
      revoke: '取り消す',
      /**
       * Label of the button that revokes every API key and turns API access off
       */
      allRevoke: 'オフにする',
      /**
       * Title of the error toast when revoking failed. Confirming again continues where it stopped
       */
      failed: 'APIキーを取り消せませんでした',
    },
    settingsBackupModal: {
      android: {
        /**
         * Title of the modal that explains Android backups before the user turns them on, in the Android app
         */
        title: 'Googleバックアップ',
        /**
         * Paragraph of the Android backup modal saying when Android backs up and how the user gets the data back
         */
        what: 'Androidは、スマートフォンがWi-Fiで充電中に、このアプリのデータを1日に1回ほどGoogleアカウントにコピーします。同じGoogleアカウントでログインした新しいスマートフォンでは、設定時に復元されます。',
        /**
         * Paragraph of the Android backup modal saying that Google alone decides how the backup is encrypted, and pointing the user to Google's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'バックアップの保存方法や暗号化、閲覧できる人はGoogleが管理します。オンにする前に{help}で仕組みをご確認ください。',
        /**
         * Text of the link to Google's help page about Android backups, in the Android backup modal's encryption paragraph
         */
        help: 'Googleのヘルプページ',
        /**
         * Warning of the Android backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'このコピーについては、Googleと画面ロックを信頼することになります。当社の利用規約とプライバシーポリシーの対象外で、Googleの規約が適用され、当社はコピーの閲覧、削除、復元ができません。',
        /**
         * Note of the Android backup modal for phones without Google services, such as custom Android versions, which may send backups to another service
         */
        otherServices:
          'Googleサービスのないスマートフォンでは、代わりに別のサービスにバックアップされることがあり、その暗号化はそのサービス独自のものです。',
      },
      ios: {
        /**
         * Title of the modal that explains iCloud backups before the user turns them on, in the iOS app
         */
        title: 'iCloudバックアップ',
        /**
         * Paragraph of the iCloud backup modal saying when iOS backs up and how the user gets the data back. iOS also puts the data in backups made with a computer
         */
        what: 'お使いのデバイスは、Wi-Fiで充電中かつ画面ロック中に、このアプリのデータを1日に1回ほどiCloudにコピーし、コンピュータで作成したバックアップにも含めます。同じApple Accountでログインした新しいデバイスでは、設定時に復元されます。',
        /**
         * Paragraph of the iCloud backup modal saying that Apple alone decides how the backup is encrypted, and pointing the user to Apple's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'バックアップの保存方法や暗号化、閲覧できる人はAppleが管理します。オンにする前に{help}で仕組みをご確認ください。',
        /**
         * Text of the link to Apple's help page about iCloud data security, in the iCloud backup modal's encryption paragraph
         */
        help: 'Appleのヘルプページ',
        /**
         * Warning of the iCloud backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'このコピーについては、Appleとお使いのApple Accountを信頼することになります。当社の利用規約とプライバシーポリシーの対象外で、Appleの規約が適用され、当社はコピーの閲覧、削除、復元ができません。',
      },
      /**
       * Paragraph of the backup modal saying what the backup holds. The app stores wallets on the phone without its own end-to-end encryption, and never stores the password or the keys
       */
      contents:
        'バックアップには、このデバイスが保存している状態のウォレットが含まれ、naito Walletのエンドツーエンド暗号化はかかっていません。パスワードや鍵は含まれないため、復元後にアカウントのロックを解除するにはパスワードが必要です。',
      /**
       * Button of the backup modal that turns backups on
       */
      confirm: 'バックアップをオンにする',
    },
    settingsPreferences: {
      /**
       * Title of the menu section that allows setting display preferences for the current device
       */
      preferences: '設定',
      /**
       * Label of the setting that blurs every amount the app shows, so nobody next to the user can read them
       */
      hideAmounts: '金額を隠す',
      backup: {
        /**
         * Label of the setting, in the Android app, that lets Android copy the app's data to the user's Google account, so a new phone can restore it. Turning it on opens a modal explaining it first
         */
        android: 'Googleバックアップ',
        /**
         * Label of the setting, in the iOS app, that lets iOS copy the app's data to the user's iCloud, so a new iPhone or iPad can restore it. Turning it on opens a modal explaining it first
         */
        ios: 'iCloudバックアップ',
      },
      /**
       * Label of the setting that sets the locale used specifically to display numbers
       */
      numberLocale: '数値の地域設定',
      /**
       * Option of the number locale preference that formats numbers like the interface language does
       */
      defaultNumberLocale: 'デフォルト',
    },
    depositModal: {
      /**
       * Label of the field in the top-up modal choosing between a one-time and an automatic top-up
       */
      type: '種類',
      oneTime: {
        /**
         * Option of the deposit type field for a single payment
         */
        label: '1回チャージ',
        /**
         * Shown under the option of the deposit type field for a single payment
         */
        description:
          '好きな月数分をお支払いいただけます。自動更新はありません。',
      },
      recurring: {
        /**
         * Option of the deposit type field for a payment repeated automatically
         */
        label: '自動チャージ',
        /**
         * Shown under the option of the deposit type field for a payment repeated automatically
         */
        description: '選んだ間隔で自動的に支払います。いつでも解約できます。',
      },
      /**
       * Label of the field in the deposit modal where the user enters how much to pay for a one-time deposit
       */
      amount: '金額',
      /**
       * Label of the select in the deposit modal choosing how many months pass between the payments of a recurring deposit
       */
      interval: '間隔',
      /**
       * Shown under the amount of a one-time deposit, above the day the paid time will end after the deposit. The time the amount pays for, such as "3 months", is interpolated as {added}
       */
      newExpiration: '+{added}、有効期限:',
      /**
       * Shown under the interval of a recurring deposit, above the amount each payment charges. The day of the second payment is interpolated as {date}
       */
      amountBilled: '今回請求、次回は{date}:',
      method: {
        /**
         * Label of the field in the deposit modal choosing how to pay
         */
        title: '支払い方法',
        iban: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'IBAN',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'SEPA銀行振込でIBANに支払う',
        },
        twint: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'TWINT',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'スイス国内でTWINTで支払う',
        },
        visa: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Visa',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Visaで支払う',
        },
        mastercard: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Mastercardで支払う',
        },
        'american-express': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'American Express',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'American Expressで支払う',
        },
        alipay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Alipay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Alipayで支払う',
        },
        'wechat-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'WeChat Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'WeChat Payで支払う',
        },
        btcpay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'BTCPay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'ビットコインで暗号資産払い',
        },
        cash: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: '現金郵送',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'CHFまたはEURの現金を郵送',
        },
      },
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when it can't make automatic top-ups
       */
      noRecurring: '自動チャージ非対応',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when the amount is below the minimum it takes because of its fees. The minimum, such as "CHF 10.00", is interpolated as {min}
       */
      hasMinimum: '手数料のため最低{min}から',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when this server isn't set up to take it
       */
      unavailable: '利用不可',
      acceptTerms: {
        /**
         * Label of the checkbox in the deposit modal accepting the Payment Policy and giving up the EU right of withdrawal. We credit the payment as soon as it arrives, so the user can't withdraw afterwards
         *
         * A link to the Payment Policy, named "payment terms", is interpolated as {terms}
         */
        base: '{terms}に同意し、支払いをすぐに反映するよう依頼します。これにより撤回権を失います',
        /**
         * Name of the link to the Payment Policy, interpolated in the label of the deposit modal checkbox that starts with "I accept the payment terms"
         */
        terms: '支払い条件',
      },
      /**
       * Label of the button that starts the deposit, where the name of the selected payment method is interpolated as {method}
       */
      proceed: '{method}で進む',
      /**
       * Title of the error notification shown when starting a deposit failed
       */
      payFailed: '支払いを開始できませんでした',
      /**
       * Shown full screen while the browser loads the payment provider's page
       */
      redirecting: '支払いページに移動しています…',
    },
    depositResult: {
      /**
       * Shown when coming back from the payment provider after the payment failed or the user cancelled it
       */
      failed: '支払いが失敗またはキャンセルされました。請求はされていません。',
      /**
       * Shown while waiting for the payment provider to confirm the payment
       */
      waiting: '支払いの確認を待っています…',
      /**
       * Shown once the payment was added to the account
       */
      credited: 'お支払いを受け取りました。ありがとうございます!',
      /**
       * Shown when the payment provider didn't confirm the payment within two minutes
       */
      timeout:
        '支払いはまだ確認されていません。完了している場合は、後でアカウントに反映されます。',
      /**
       * Shown when we couldn't check whether the payment arrived, for example because the server was unreachable. The payment itself may have gone through
       */
      error:
        '支払いを確認できませんでした。完了している場合は、後でアカウントに反映されます。',
      /**
       * Shown when coming back from the Bitcoin payment page. We credit the payment once the Bitcoin network confirms it, which usually takes up to an hour
       */
      btcpay:
        'ビットコインネットワークで承認されると、通常1時間以内にアカウントに反映されます。',
      /**
       * Label of the button that opens the print dialog, where the user can save the payment confirmation as a PDF
       */
      save: 'PDFで保存',
      receipt: {
        /**
         * Shown under the notice when the app couldn't confirm a payment made on a payment provider's page, such as by card or TWINT. {support} is a link to the support form, with the text of `support`
         */
        base: '技術的な理由により、後からアプリで領収書を取得することはできません。必要な場合は{support}までお問い合わせください。',
        /**
         * Text of the link to the support form, inside `base`
         */
        support: 'サポート',
      },
      /**
       * Title of the printed payment confirmation
       */
      printName: 'naito Walletお支払い確認書',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'naito Walletお支払い確認書 {date}',
    },
    depositConfirmation: {
      /**
       * Label of the code identifying the payment, shown on the payment confirmation
       */
      transactionId: '取引ID',
      /**
       * Label of the date and time the payment was received
       */
      date: '日付',
      /**
       * Label of the amount paid, in Swiss Francs
       */
      amount: '金額',
      /**
       * Label of the price of one month of subscription when the user paid
       */
      monthlyPrice: '月額',
      /**
       * Label of how much subscription time the payment adds, such as "3 months"
       */
      time: 'お支払い期間',
      /**
       * Label of how often an automatic top-up charges the user again
       */
      renews: '更新',
      /**
       * How often an automatic top-up charges the user again. {interval} is a duration, such as "3 months"
       */
      renewsEvery: '{interval}ごと',
      /**
       * Label of the dates the payment pays for
       */
      period: '対象期間',
      /**
       * The dates the payment pays for. {from} and {to} are dates
       */
      periodRange: '{from}~{to}',
      /**
       * Label of who received the payment: name, postal address and email
       */
      payee: '支払先',
    },
  },
  iosShortcuts: {
    addPayment: {
      /**
       * Name of the Shortcuts action that records a payment without opening the app, typically run by an automation when the user pays with a card in Apple Wallet
       */
      title: '支払いを追加',
      /**
       * Description of the Shortcuts action that records a payment without opening the app
       */
      description: 'アプリを開かずに、naito Walletに支払いを記録します。',
    },
    reviewPayment: {
      /**
       * Name of the Shortcuts action that opens the app with a new record filled in from a payment, for the user to check and save
       */
      title: '支払いを確認',
      /**
       * Description of the Shortcuts action that opens the app with a new record filled in from a payment
       */
      description:
        '支払い内容が入力された状態でnaito Walletを開きます。編集や承認ができます。',
    },
    parameters: {
      /**
       * Label of the Shortcuts actions' field for the amount paid
       */
      amount: '金額',
      /**
       * Label of the Shortcuts actions' field for the currency of the amount paid
       */
      currency: '通貨',
      /**
       * Label of the Shortcuts actions' field for the shop or person paid
       */
      merchant: '店舗',
      /**
       * Label of the Shortcuts actions' field for the name of the card paid with, as Apple Wallet gives it
       */
      card: 'カード',
      /**
       * Label of the Shortcuts actions' field for the app account the payment is recorded in. Also the name Shortcuts gives to this kind of value
       */
      account: '口座',
    },
    accounts: {
      /**
       * Choice of the account field that lets the user pick the account in the app instead
       */
      other: 'その他',
      /**
       * Name shown for an account an automation was set up with, which the app no longer lists, for example because it was deleted
       */
      unknown: '不明な口座',
    },
  },
} as const
