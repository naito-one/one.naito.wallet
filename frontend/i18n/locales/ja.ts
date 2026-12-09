export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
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
     * Shown as a warning in the password change form and the modals that share, unshare or rotate wallets while the account has no time paid, and as an error when the server refuses one of these changes for that reason. The grace period after the paid time ends doesn't count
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
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: '精算済み',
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
        '{date}まで、問題の報告やご意見は左上のフィードバックボタンからお寄せください。Naito Walletをお楽しみください!',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'Naito Wallet {version}が公開されました',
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
    seatToast: {
      /**
       * Title of the toast shown once after signing up, to one of the first accounts of the open beta, which got free months
       */
      title: '最初のテスターにご参加ありがとうございます!',
      /**
       * Body of the toast shown once after signing up, to one of the first accounts of the open beta. {n} is how many months the account got for free
       */
      description: 'お礼として、アカウントは{n}か月間無料です。',
    },
    /**
     * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip: 'ウォレットを安全に共有する方法:安全な通信経路',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'Naito Walletはブラウザ上でデータを暗号化するため、JavaScriptが必要です。このサイトでJavaScriptを有効にしてください。',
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
     * Button accepting the offer to give the picked category to the other records of the same payee
     */
    acceptSamePayee: 'はい',
    /**
     * Button dismissing the offer to give the picked category to the other records of the same payee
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
        'Naito Walletを使い続けるには、アカウントを作成するかログインしてください。ウォレットはアカウントに移行されます。または、ウォレットを復元してアプリの使用をやめることもできます。',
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
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      title: 'このサブスクリプションは別のアカウントのものです',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      description:
        'お使いのストアアカウントは、既に別のNaito Walletアカウントの支払いに使われています。そのアカウントにログインするか、別のストアアカウントで登録してください。',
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
      cardNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        title: 'カードが保存されたままの可能性があります',
        /**
         * Description of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        description:
          'アカウントは削除されましたが、定期払い用に保存されたカードを削除できませんでした。引き続き削除を試みます。今後の請求を確実に止めたい場合はご連絡ください。',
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
       * Link at the end of the new version toast's description that opens the list of changes on the Naito One website, in a new tab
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
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: '検索',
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
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the Naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      '他のデバイスが紛失した場合にのみ引き継いでください。まだローテーション中の場合は、そのデバイスの完了をお待ちください。引き継ぐと、このデバイスが保持しているデータと、サーバーからまだ開けるデータだけが残ります。他のデバイスだけにある変更は完全に失われます。{more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      '他のデバイスだけにある変更と、このデバイスにないローテーション済みの行は完全に失われることを理解しました',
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
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: '閲覧可',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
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
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: '詳細を見る',
    /**
     * Tooltip of every link to the Naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: '既知のユーザーの確認',
    /**
     * Tooltip of the link to the Naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: '鍵のローテーション',
    /**
     * Tooltip of the link to the Naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'パスワードは復元できません',
    /**
     * Name of the link to the Naito One Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: '利用規約',
    /**
     * Name of the link to the Naito One Privacy Policy, in the signup form and in the list of links on the settings page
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
     * Shown in place of the name of an import template the user didn't name, with the name of the sheet it reads as {sheet}
     */
    unnamedTemplate: '名前のないテンプレート({sheet})',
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
     * Label of the field naming who the money went to or came from, in the record and debt forms
     */
    payee: '支払先',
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
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'ログイン',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'ユーザー名',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'パスワード',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'このデバイスを信頼する',
        /**
         * Tooltip of the link to the Naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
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
         * A link to the Naito Wallet documentation about it, named "Learn more", is interpolated as {more}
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
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        '支払いをやめてアカウントを削除します。ウォレットはこのデバイスに残ります',
      status: {
        /**
         * Heading of the state of the user's account on the subscription page
         */
        title: '状態',
        /**
         * State of an account that never paid
         */
        never: '残り期間なし',
        /**
         * State of an account that never expires and has nothing to pay
         */
        lifetime: '期限なし',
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
       * Tooltip of the button next to the account's state on the subscription page. The button opens the list of the user's automatic top-ups and pending payments
       */
      pending: '自動チャージと保留中のチャージを見る',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'チャージ履歴を読み込めませんでした',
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
       * Name of the link to the Naito One Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: '利用規約',
      /**
       * Name of the link to the Naito One Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'プライバシーポリシー',
      /**
       * Name of the link to the Naito One Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'ストアサブスクリプションポリシー',
      /**
       * Name of the link to the Naito One support page, at the bottom of the paywall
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
         * Heading of the section of the settings page that lists the pages of the Naito One website: documentation, support and legal documents
         */
        title: 'ヘルプと法的情報',
        /**
         * Name of the link to the Naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'ドキュメント',
        /**
         * Name of the link to the Naito One support page, in the list of links on the settings page
         */
        support: 'サポート',
        /**
         * Name of the link to the Naito One Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'お支払いポリシー',
        /**
         * Name of the link to the Naito One Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'ストアサブスクリプションポリシー',
        /**
         * Name of the link to the Naito One legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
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
            'パスワードのローテーション中にこのデバイスを紛失した場合、データをオフラインで保持している別の信頼済みデバイスがない限り、パスワードを覚えていても全データにアクセスできなくなることを理解しました。中断したローテーションはいつでも再開できます。',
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
          'ウォレットの鍵をローテーション中です。完了するまでパスワードを変更できません。',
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
        takingOver: '「{name}」の鍵のローテーションを引き継いでいます...',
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
            '別のデバイスが{names}の鍵のローテーションを開始しましたが、完了していません。パスワードを変更すると、先にそのローテーションを引き継ぎます。',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            '別のデバイスがウォレット{ids}の鍵をローテーション中ですが、このデバイスには保存されていません。そのデバイスが完了するまでロックされたままです。',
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
      tabs: {
        /**
         * Tab of the planned payments that still have a payment to come or one waiting for the user's approval
         */
        active: '有効',
        /**
         * Tab of the planned payments whose schedule is over and that have no payment waiting for the user's approval
         */
        ended: '終了',
      },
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
    },
    'wallets-walletId-planned-plannedId': {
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
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt
       */
      fromNewRecord: '新しい記録から',
      /**
       * Tooltip of the "From a new record" button of the modal opened by "Create debt"
       */
      fromNewRecordTooltip: '貸し借りしたお金を今記録し、その債務を作成します',
      /**
       * Button of the modal opened by "Create debt". Goes to the list of records, where the user links one of them to a new debt
       */
      fromExistingRecord: '既存の記録から',
      /**
       * Tooltip of the "From an existing record" button of the modal opened by "Create debt"
       */
      fromExistingRecordTooltip: '作成済みの記録を選んで、その債務を作成します',
      /**
       * Title of the notification shown on the list of records after the user chose to create a debt from an existing record
       */
      pickRecordTitle: '記録を選択',
      /**
       * Text of the notification shown on the list of records after the user chose to create a debt from an existing record. "Link to a debt" and "New debt" are the labels of the buttons in the record's form
       */
      pickRecordHelp:
        '債務の起点となる記録を開き、「債務にリンク」、「新しい債務」の順に選んでください。',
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
        '債務のすべての記録は残りますが、未精算でも「完了」セクションに移動します。あとで再開できます。',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: '債務は「未完了」セクションに戻ります。',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: '債務を変更できませんでした',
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
       * Title of the page of a wallet that imports files into it and exports it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'インポート/エクスポート',
      /**
       * Heading of the import section
       */
      importTitle: 'インポート',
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
       * Heading of the export section
       */
      exportTitle: 'エクスポート',
      /**
       * Under the export heading
       */
      exportDescription:
        'このウォレットをバックアップしたり、他のアプリで使ったりするためにエクスポートします',
      /**
       * Label of the button that opens the modal exporting the wallet to a file
       */
      exportWallet: 'ウォレットをエクスポート',
      /**
       * Heading of the list of import templates
       */
      templatesTitle: 'テンプレート',
      /**
       * Under the templates heading, explaining what a template is
       */
      templatesDescription:
        'アプリはスプレッドシートの読み取り方を記憶するので、同じ形式の次のファイルも同じように読み取られます。テンプレートは意識しなくても使えるように作られています',
      /**
       * Tooltip of the button that renames a template, and title of the modal doing it
       */
      rename: 'テンプレート名を変更',
      /**
       * Label of the button that saves the new name of a template
       */
      save: '保存',
      /**
       * Title of the error notification shown when a template could not be renamed
       */
      templateFailed: 'テンプレートを変更できませんでした',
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
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server
       */
      busy: '同期中',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'オフライン',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server
       */
      online: '最新の状態',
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
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: 'カテゴリを選択',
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
       * Error toast shown when a category could not be saved
       */
      failed: 'カテゴリを保存できませんでした',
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
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'カテゴリ「{name}」を削除しますか?',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        'このカテゴリのすべての記録と予定支払いを、別のカテゴリに移す必要があります。移動先を選んでください。',
      /**
       * Label of the field choosing which category the records move to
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
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the box the user types text to look for in, on the records page
       */
      search: '支払先または説明を検索',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: '口座',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's categories
       */
      categories: 'カテゴリ',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's labels
       */
      labels: 'ラベル',
      /**
       * Accessible name of the control narrowing the records to money coming in or money going out
       */
      sign: '収入または支出',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which narrows to neither side. The records page starts on it
       */
      anySign: '両方',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records bringing money in
       */
      income: '収入',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records taking money out
       */
      expense: '支出',
      /**
       * Button of the records page filter putting every part of it but the span back to showing everything
       */
      clear: 'クリア',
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
       * Option of the field next to the currency picker, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '小数{count}桁',
      /**
       * Accessible name of the field next to the currency picker, setting how many decimals the amounts of that currency show
       */
      decimalsLabel: '小数桁数',
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: '{currency}を使う',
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
       * Label of the account a transfer takes money from
       */
      fromAccount: '振替元の口座',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: '振替先の口座',
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: '受取金額',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: '為替レート',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: '振替の反対側を選んでください',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: '食料品店',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: '月々の食料品',
      /**
       * Label of the field holding when a record happened
       */
      datetime: '日時',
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
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: '記録の種類を切り替え',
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
      },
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
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: '開始日時',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        '新しい開始日は、記録済みのすべての支払いより後にする必要があります',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: '無効な日時です',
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
       * Label of the button that books the entry on a debt, and title of the modal listing the debts to pick from
       */
      linkDebt: '債務にリンク',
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
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: '予定支払いを編集',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'この支払いを記録',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'この日付は過ぎています',
      /**
       * Title of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedTitle: '残高は最新ですか?',
      /**
       * Paragraph of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedQuestion:
        'この債務は、既に口座の残高に反映されていますか?反映されていない場合、残高が変わります。',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt without changing the account's balance
       */
      alreadyCounted: '反映済み',
      /**
       * Tooltip of the "Already counted" button of the modal asking whether the balance includes the debt
       */
      alreadyCountedTooltip: '債務を保存し、口座の残高はそのままにします',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt and changes the account's balance by its amount
       */
      changeBalance: '残高を変更',
      /**
       * Tooltip of the "Change the balance" button of the modal asking whether the balance includes the debt
       */
      changeBalanceTooltip: '債務を保存し、その金額だけ口座の残高を変更します',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        '選択した日付は過ぎているため、予定ではなく通常の記録として保存されます。日付を変更するにはキャンセルしてください。',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'この予定支払いは、このウォレットを持つすべてのデバイスで削除されます。作成済みの記録は残ります。',
    },
    recordItem: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: '予定支払いから作成',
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
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: '並べ替え',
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
        'このデバイスでウォレットの鍵をローテーション中です。今ログアウトすると破損します。完全なコピーを持つ別の信頼済みデバイスがある場合のみ復旧できます。',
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
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: '鍵のローテーション中...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: '鍵のローテーションが中断されました',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'このウォレットへのアクセス権がなくなりました',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: '別のデバイスで鍵のローテーション中...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          '未確認のユーザーが共有したウォレットです。使うには、そのユーザーのあいさつリンクを開いてください',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          '共有した相手の鍵が変更されました。このウォレットを使うには、新しいあいさつリンクで本人を再確認してください',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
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
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: '鍵のローテーションを引き継ぐ',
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
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'ウォレットをエクスポート',
      modes: {
        /**
         * Label of the tab of the export modal that exports everything in the wallet
         */
        all: 'すべてエクスポート',
        /**
         * Label of the tab of the export modal that exports only the records a filter narrows the wallet to
         */
        filtered: '絞り込んでエクスポート',
      },
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'ウォレットファイル',
          /**
           * Under the wallet file choice of the export modal
           */
          description: 'アプリで再インポートできる完全なバックアップ',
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
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to as CSV, saying what the file holds
         */
        filtered:
          'ファイルにはここで選んだ記録が1行ずつ入り、口座、カテゴリ、ラベルは名前で書き出されます。',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'ファイルにはウォレットのすべて(記録、予定支払い、口座、カテゴリ、ラベル、債務)が入ります。',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to, saying what the file holds
         */
        filtered:
          'ファイルにはここで選んだ記録と、それらが参照するすべてが入ります。',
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
       * How an app we don't read a file from yet is named in the list of supported formats, where its name is interpolated as {format}
       */
      planned: '{format}(近日対応)',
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
    importTemplateDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an import template. The name of the template is interpolated as {name}
       */
      title: 'テンプレート「{name}」を削除しますか?',
      /**
       * Paragraph of the modal saying what deleting an import template changes
       */
      deleting:
        'このテンプレートで行った、ファイルの取り込み方の選択は失われます。',
      /**
       * Title of the error notification shown when deleting the import template fails
       */
      failed: 'テンプレートを削除できませんでした',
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
         * Title of the import modal while the user says what each column of the file holds
         */
        columns: '列',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: '口座・カテゴリ・ラベル',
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
       * Heading on the first step of the import modal, above the table where the user says what each column of the file holds
       */
      mappingTitle: '対応付け',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'シート',
      /**
       * Shown under the columns when a template the user saved before reads this file
       */
      templateUsed: 'このようなファイル用のテンプレートで読み取りました。',
      skipped: {
        /**
         * Shown on the second step of the import modal when it opened there, because a template the user saved before read the columns
         */
        mapping: 'テンプレートを使ったため、ステップ1をスキップしました。',
        /**
         * Shown on the third step of the import modal when it opened there, because a template the user saved before read the columns and every account, category and label
         */
        rows: 'テンプレートを使ったため、ステップ1と2をスキップしました。',
      },
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'カテゴリを自動で選択',
      /**
       * Under the switch picking categories automatically
       */
      autoCategoriseDescription:
        '同じ支払先で以前使ったカテゴリから、次にキーワードから選びます。それ以外の収入は「収入」に、購入のように見えるものは「返金」に、それ以外の支出は「未分類」に入ります。',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: '日付の列と金額の列を選んでください。',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'インポートした口座',
      /**
       * Label of the field naming the template saved with the import
       */
      templateName: 'テンプレート名(任意)',
      /**
       * Under the template name field
       */
      templateNameDescription: '後で見分けるためのものです(任意)',
      /**
       * Shown when some picked rows have no category, because the wallet has no "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      uncategorised: '{count}行のカテゴリを選択',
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
       * Title of the notification shown once the rows are imported. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '{count}行をインポートしました',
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
       * Button of the confirmation that closes the import modal without importing
       */
      discard: '破棄',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Categorised, Missing, Warnings and Skipped are the names of the tabs
       */
      rowsDescription:
        '「スキップ」以外のすべての行がインポートされます。可能な限りカテゴリを選んでおいたので、残りは今でも後でも修正できます。インポート前に、気になる行は「警告」で、誤って除外した行は「スキップ」で確認してください。',
    },
    importColumns: {
      /**
       * Above the columns of the file
       */
      description:
        '最適な設定を自動で選びました。列が正しく対応しているか確認してください。「無視」にした列はインポートされません。',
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
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: '読み取り設定',
      /**
       * Heading above the switches that find the payee in the description and pick a category for each row
       */
      smartImportTitle: 'スマートインポートの設定',
      /**
       * Label of the field holding which row of the file names the columns
       */
      header: 'ヘッダー行',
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
      /**
       * Under the switch finding the payee
       */
      cleanTextDescription:
        '店名を支払先の欄に移し、説明からカード番号、参照番号、日付も取り除きます。オフにすると、上で選んだ元の列がそのまま説明になり、支払先は空になります。',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        '既存の項目に自動で対応付けました。正しく対応しているか確認してください。存在しない場合は、新規作成に設定できます。',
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
    importRows: {
      tabs: {
        categorised: '分類済み',
        missing: '未分類',
        warnings: '警告',
        skipped: 'スキップ',
      },
      hints: {
        categorised:
          '過去の記録とキーワードから選びました。おかしいものは変更してください。',
        missing:
          'カテゴリを選ぶと、その行はこの一覧から消えます。後で行う場合は、記録ページを「未分類」カテゴリで絞り込んでください。',
        warnings:
          '各行の理由を確認し、インポートしたくない行は外してください。',
        skipped: '読み取れない行を除き、必要なものを追加してください。',
      },
      empty: {
        categorised: 'カテゴリのあるインポート対象の行はまだありません。',
        missing: 'インポート対象のすべての行にカテゴリがあります!',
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
      /**
       * Shown in place of the date of a row whose date could not be read
       */
      noDate: '日付なし',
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
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: '「{name}」を共有',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: '既知のユーザー',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname}(バージョン{version})',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers: '先に、あいさつリンクで既知のユーザーを追加してください。',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: 'この既知のユーザーに、選んだアクセス権を付与します',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'このユーザーのウォレットへのアクセスを取り消します',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: '共有できませんでした',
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
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user whose keys changed, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: '{nickname}さんと再び共有',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'チェックを外した全員は「{name}」にアクセスできなくなり、ウォレットには新しい鍵が設定されます。既にデバイスにあるコピーは残りますが、以降の変更は受け取りません。',
      /**
       * Paragraph of the access modal opened by sharing again with a known user whose keys changed since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '{nickname}さんは前回のアクセス以降に鍵を変更したため、「{name}」に新しい鍵を設定します。チェックを外した全員はアクセスできなくなります。',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'アクセスが残る全員のバージョンと確認日を確認してください。確認済みのバージョンと違う場合はキャンセルし、あいさつリンクで再確認してください。{more}',
      /**
       * Shown under the name of each known user in the access modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'バージョン{version}、{verifiedAt}に確認',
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
      title: '鍵のローテーションを引き継ぎますか?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro:
        '別のデバイスが「{name}」への新しい鍵の設定を開始しましたが、完了していません。',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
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
      takeOverTooltip:
        'このデバイスが保持しているデータで鍵をローテーションします',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'ローテーションを引き継げませんでした',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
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
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'この数字は、このユーザーを再確認するたびに増えます。減った場合は、何かがおかしい可能性があります。',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'このユーザーのこのバージョンを確認した日付です。一致しない場合は、何かがおかしい可能性があります。',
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
        '「{nickname}」さんと共有していたすべてのウォレットに先に新しい鍵を設定し、除外する前にアクセスを終了させます。既にデバイスにあるコピーは残りますが、以降の変更は受け取りません。ウォレットの内容が多いほど時間がかかるので、完了するまでこの画面を開いたままにしてください。',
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
      rotating: '「{name}」をローテーション中({current}/{total})',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '「{name}」をこのデバイスから削除中',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '「{nickname}」さんを除外中',
      /**
       * Shown in the forget modal beside the progress of forgetting a known user, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '{count}件の変更がアップロード待ちです',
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
        'これらのウォレットは、「{nickname}」さんの古い鍵で共有されたままで、古いパスワードを知る人なら誰でも開けます。チェックを入れたままの全員(「{nickname}」さんを含む)のために、それぞれに新しい鍵を設定します。ウォレットの内容が多いほど時間がかかるので、完了するまでこの画面を開いたままにしてください。',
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
      rotating: '「{name}」をローテーション中({current}/{total})',
      /**
       * Shown in the rekey modal beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '{count}件の変更がアップロード待ちです',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: '鍵のローテーションに失敗しました',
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
         * A link to the Naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: '信頼できる相手に、このQRコードを直接スキャンしてもらうか、下のリンクを{channel}で送ってください。',
        /**
         * Name of the link to the Naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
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
       * Tooltip of the header button shown during the open beta, which opens the support page in a new tab so the user can send feedback
       */
      tooltip: 'ベータ期間中のご意見をお寄せください!',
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
       * A link to the Naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: '知っている人からのあいさつだけを、安全な通信経路で受け取ってください。{more}',
    },
    alertSubscription: {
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
         * Note on a recurring card deposit whose renewal charge failed. We try again a few times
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
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the Naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'データ損失を防ぐため、パスワードは信頼済みデバイスからのみ変更できます。もう一度ログインし、「{trust}」にチェックを入れてください。{more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'パスワードの変更',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'Naito Walletは無料です',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining Naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: '{forever}無料です。ご利用いただけないのは、暗号化されたリアルタイム同期と共有だけです。ご希望ですか?アカウントを作成すれば、{price}で好きな月数だけお支払いいただけます。バックアップやセキュリティのお知らせの確認、新バージョンの公開をお知らせします。それ以外に、アプリ全体でこの邪魔なメッセージが出ることはありません。それでは、お楽しみください!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'ずっと',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      foreverTooltip: 'Naito Walletのお約束を読む',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'アカウントを作成',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'アカウントなしでNaito Walletを試す',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        '{date}まで、アカウントなしでNaito Walletを使えます。その後は、ウォレットを残し、デバイス間で同期するためにアカウントを作成してください。',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: '期間',
      groups: {
        /**
         * Heading of the spans that end now, such as the last 30 days, in the span selector
         */
        durations: '直近',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: '暦の期間',
      },
      /**
       * Name of the span covering every moment, which only the export offers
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
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: '前の期間',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: '次の期間',
      durations: {
        /**
         * Name of a span of days ending now, where how many days it covers is interpolated as {count}. One form per plural form of the language. Keyed by Luxon's duration units, so the keys are plural
         */
        days: '直近{count}日',
        /**
         * Name of a span of weeks ending now, where how many weeks it covers is interpolated as {count}. One form per plural form of the language
         */
        weeks: '直近{count}週間',
        /**
         * Name of a span of months ending now, where how many months it covers is interpolated as {count}. One form per plural form of the language
         */
        months: '直近{count}か月',
        /**
         * Name of a span of years ending now, where how many years it covers is interpolated as {count}. One form per plural form of the language
         */
        years: '直近{count}年',
      },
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
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'この期間に支出はありません',
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments of the period ahead come to, per category
       */
      payments: '次の期間の支払い',
      /**
       * Figure holding what every planned payment of the period ahead comes to
       */
      plannedTotal: '予定',
      /**
       * Shown in place of the chart drawing what the planned payments of the period ahead come to, when nothing is planned for the period ahead
       */
      noPayments: '次の期間に予定はありません',
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: '次の期間末の残高',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: '現在',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead bring in
       */
      income: '予定収入',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead take out
       */
      expense: '予定支出',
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
      deleting: 'このラベルは、付いていた記録と予定支払いから外されます。',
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
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'ユーザー「{username}」のロックを解除',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'ロック解除',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'ロックを解除できませんでした',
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
       * Tooltip of the link to the Naito Wallet documentation about portability
       */
      portabilityTooltip: 'Naito Walletのポータビリティについて読む',
      /**
       * Label of the button in the account deletion modal that exports every wallet on this device, one file each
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
      kept: '共有されたものも含め、このデバイスにあるウォレットはすべて残り、あなただけのウォレットになります。',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'アカウントは削除されます。他の信頼済みデバイスには、それぞれのコピーが残ります。',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'このデバイスには{names}のすべてのデータがない可能性があり、不足分もダウンロードできませんでした。このデバイスにあるものを残すなら、そのまま切り替えてください。',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'オフライン版に切り替える',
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
          'Naito Oneサポートは、お支払い済み期間の返金や、サブスクリプション期限切れ後にウォレットを再ダウンロードしていただく場合にのみ、どのアカウントがあなたのものかを知る必要があります。その場合、チケットでコードをお渡しします。入力するとアカウントがそのチケットに紐づくため匿名ではなくなりますが、サポートがウォレットを見ることはできません。他の方法で受け取ったコードは入力しないでください。',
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
        'バックアップには、このデバイスが保存している状態のウォレットが含まれ、Naito Walletのエンドツーエンド暗号化はかかっていません。パスワードや鍵は含まれないため、復元後にアカウントのロックを解除するにはパスワードが必要です。',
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
        'postfinance-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'PostFinance Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'スイス国内でPostFinanceの口座で支払う',
        },
        card: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'VISA / Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'VISAまたはMastercardで支払う',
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
      /**
       * Shown in the top-up modal above the checkbox accepting the payment terms. We want to avoid the user loosing their account after they paid
       */
      saveCredentials:
        'お支払い前に、ユーザー名とパスワードを必ず保存してください。',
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
         * Shown under the notice when the app couldn't confirm a card, TWINT or PostFinance Pay payment. {support} is a link to the support form, with the text of `support`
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
      printName: 'Naito Walletお支払い確認書',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'Naito Walletお支払い確認書 {date}',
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
} as const
