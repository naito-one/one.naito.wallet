export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'ローカルファースト・E2EE の個人向け家計管理アプリ',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: '空にはできません',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: '「{field}」と一致させてください',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: '数値を入力してください',
  },
  general: {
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
      title: '変更はまだ保存中です',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        '最近の変更はまだこの端末に保存されていません。少し待ってから、もう一度移動してください。',
      /**
       * Description used instead when writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'この端末への保存が繰り返し失敗しています。最新の変更はこのタブにのみ存在し、閉じると失われます。',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'ログアウトしました',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'このセッションは別のデバイスによって終了したか、期限切れになりました。続けるにはもう一度ログインしてください。',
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
        '削除されたか、リンクが間違っている可能性があります。ウォレットの一覧から開いてください。',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: 'この貸し借りは存在しません',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        '削除されたか、リンクが間違っている可能性があります。ウォレットの貸し借りの一覧から開いてください。',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'キャンセル',
    /**
     * Names of the currencies an account can be held in, shown beside the currency code in the account form
     */
    currencies: {
      CHF: 'スイスフラン',
      EUR: 'ユーロ',
      GBP: '英ポンド',
      USD: '米ドル',
    },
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
    forget: '忘れる',
    accessLevel: {
      /**
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: '閲覧できる',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: '編集できる',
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
    toggleSidebar: 'サイドバーの表示を切り替える',
    /**
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: '詳しく見る',
    /**
     * Tooltip of every link to the Naito Wallet documentation about what the server can and cannot do: the one in the password change confirmation and the one in the forget user modal
     *
     * Check official documentation name in the corresponding language
     */
    threatModel: '脅威モデル',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'ウォレット「{name}」',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: '表示する取引がありません',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'ウォレットを作成',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: '口座を作成',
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
    createCategory: 'カテゴリーを作成',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'カテゴリーを編集',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: '貸し借りを作成',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: '貸し借りを編集',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: '取引を作成',
    /**
     * Label of every button that creates a transfer, which is money moved between two accounts of the wallet: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createTransfer: '振替を作成',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title and submit button of the modal it opens
     */
    editRecord: '取引を編集',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: '取引を追加',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: '名前',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: '色',
    /**
     * Label of the field naming who the money went to or came from, in the record and debt forms
     */
    payee: '相手先',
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
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'ラベル',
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
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'パスワードを忘れました :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'アカウントを作成',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'アカウントなしでオフラインで使う',
    },
    signup: {
      /**
       * Title of the signup page, also shown above the signup form and as a label of the form submit button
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
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: '{manual}を読み、パスワードを忘れた場合の影響を理解しました',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'マニュアル',
          /**
           * Tooltip of the link to the Naito Wallet user manual in the signup form
           */
          manualTooltip: 'Naito Wallet のマニュアルを読む',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Naito One が法的な更新についてアカウント経由で連絡できないことを理解し、{channels}のいずれかで自ら最新情報を確認する責任を負います',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: '公開チャンネル',
          /**
           * Tooltip of the link to the page listing public channels of Naito Wallet in the signup form
           */
          channelsTooltip: 'Naito Wallet の法的・製品の更新を追う方法を見る',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: '既存のアカウントを使う',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'ホーム',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: '自分だけが読める空のウォレットを作成します',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'ウォレットがまだありません。最初のものを作りましょう！',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: '共有されたウォレット',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name}（コピー）',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: '複製に失敗しました',
      /**
       * Title of the success notification shown when keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      offlineSuccess:
        '「{name}」を常に同期し、オフラインでも完全に使えるようにしています',
      /**
       * Title of the success notification shown when no longer keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      notOfflineSuccess:
        '「{name}」は使うときだけ同期します。オフラインでは一部のデータが欠けることがあります',
      /**
       * Title of the error notification shown when keeping a wallet available offline, or no longer doing so, could not be stored
       */
      offlineFailed: 'オフライン利用設定の変更に失敗しました',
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
          '共有できるリンクを作成すると、ほかの人があなたの身元を確認し、ウォレットを共有できます',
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
          'このニックネームであなたを紹介するリンクと QR コードを作成します',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: '確認済みのユーザー',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: '身元をすでに確認したユーザー',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'まだ誰もいません。相手のあいさつリンクを開いて追加するか、下の QR コードを読み取ってください。',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'QR コードからユーザーを追加',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'カメラを開いて、その場にいる相手のあいさつ QR コードを読み取ります',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'あいさつ',
      /**
       * Shown under the title when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'このユーザーはすでに確認済みです',
      /**
       * Shown under the title when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'あるユーザーが「{nickname}」として自己紹介しています',
      /**
       * Shown under the title when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'すでに確認したユーザーが「{nickname}」として自己紹介しています',
      /**
       * Shown under the title when the greeting link cannot be read
       */
      damaged: 'このあいさつリンクは不完全か壊れています',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: '同じユーザーの以前の登録',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: '相手に付けるニックネーム',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: '相手に付ける新しいニックネーム',
      /**
       * Label of the button that stores a new known user
       */
      add: '確認済みのユーザーに追加',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: 'このユーザーを確認して、確認済みのユーザーに追加します',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: '登録を更新',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip: 'このユーザーの新しい鍵を確認して、登録を置き換えます',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'ユーザーを確認しました',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription:
        'ニックネーム：「{nickname}」（v{version}）（{verifiedAt}）',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: '確認に失敗しました',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: '設定',
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'パスワードを変更',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'パスワードを変更すると、すべてのウォレットが再暗号化されます。アクセスを取り戻すには、ウォレットを共有している全員に新しいあいさつリンクを送る必要があります',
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
            'パスワードの更新中にこのデバイスを失うと、パスワードを覚えていてもすべてのデータへのアクセスを失うことを理解しています。ただし、別の信頼済みデバイスがデータをオフラインで保持している場合は除きます。中断された更新はいつでも再開できます。',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'パスワードの変更には、信頼済みデバイスでのセッションが必要です。もう一度ログインし、このデバイスを信頼してください。',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'ウォレットが新しい鍵を受け取っている最中です。パスワードを変更する前に、それが終わるまで待ってください。',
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
        rotating: '「{name}」に新しい鍵を与えています...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'パスワードを変更しました',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'パスワードの変更に失敗しました',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'ウォレットに新しい鍵を与えることに失敗しました。再試行しています',
        confirm: {
          /**
           * Title of the modal asking the user to confirm who keeps access to the wallets they own
           */
          title: '誰がアクセス権を保持しますか？',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'チェックを残した人は全員、新しい鍵のもとでウォレットへのアクセス権を再び得ます。それぞれのバージョンと確認日を確かめてください。あなたが確認したバージョンでない人がいる場合は、そのチェックを外してください。その人はアクセス権を失いますが、後でまたあいさつリンクで確認し、ウォレットを再び共有できます。{more}',
        },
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
      empty: '口座がまだありません。最初のものを作りましょう！',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': '取引',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': '統計',
      /**
       * Shown in place of the statistics, which have no interface yet
       */
      empty: '統計はまだ作られていません。',
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': '予定された支払い',
      /**
       * Shown in place of the list when the wallet has no planned payment. They cannot be created yet
       */
      empty: 'このウォレットには予定された支払いがありません。',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': '貸し借り',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: '貸した',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: '借りた',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: '終了',
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': '貸し借り',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '（{state}）',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: '貸しを免除する',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: '借りを無視する',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: '貸し借りを再開する',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        '貸し借りの取引はすべて残りますが、清算されていなくても「終了」の欄に移ります。後で再開できます。',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'この貸し借りは「進行中」の欄に戻ります。',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: '貸し借りを変更できませんでした',
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'カテゴリー',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'ラベル',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: 'ラベルがまだありません。最初のものを作りましょう！',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: '現金',
      /**
       * Label of the account currency field
       */
      currency: '通貨',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: '開始残高',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription: '「調整」カテゴリーの取引として保存されます',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: '開始残高の日付',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: '口座を保存できませんでした',
    },
    categoryPicker: {
      /**
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: 'カテゴリーを選ぶ',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'アイコン',
      /**
       * Hint below the icon field, telling the user the field takes the name of an icon
       */
      iconDescription:
        'アイコンの名前（例: material-symbols:home-outline-rounded）',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: '親カテゴリー',
      /**
       * Option of the "Inside" field that puts the category at the top level, under no other
       */
      noParent: 'カテゴリーなし',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'ウォレットにはこのカテゴリーが必要です。名前は変えられますが、削除はできません。',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'カテゴリーを保存できませんでした',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'カテゴリー「{name}」を削除しますか？',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        'その中のすべての取引と予定された支払いを別のカテゴリーに移す必要があります。移動先を選んでください。',
      /**
       * Label of the field choosing which category the records move to
       */
      destination: '移動先',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'カテゴリーを削除できませんでした',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: '口座の一覧',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: '口座を管理',
      filter: {
        /**
         * Tooltip of an account tile while every account is shown, which narrows the page to that one account
         */
        only: 'この口座だけを表示',
        /**
         * Tooltip of an account tile the page is not narrowed to, which adds it to the ones shown
         */
        also: 'この口座も表示',
        /**
         * Tooltip of an account tile the page is narrowed to, among others, which takes it out of the ones shown
         */
        stop: 'この口座の表示をやめる',
        /**
         * Tooltip of the only account tile the page is narrowed to, which widens the page back to every account
         */
        all: 'すべての口座を表示',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: '最近の取引',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: '表示する取引の期間',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: 'すべての口座',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: '新しい取引',
    },
    recordFormModal: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: '出金元の口座',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: '入金先の口座',
      /**
       * Message shown when a transfer would move money from an account into itself
       */
      sameAccount: '別の口座を選んでください',
      /**
       * Label of the category field of a record
       */
      category: 'カテゴリー',
      /**
       * Placeholder of the payee field
       */
      payeePlaceholder: '〇〇スーパー',
      /**
       * Placeholder of the description field
       */
      descriptionPlaceholder: '今月の食料品',
      /**
       * Label of the field holding when a record happened
       */
      datetime: '日付と時刻',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: '取引を削除',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'この取引は、このウォレットを持つすべてのデバイスで削除されます。',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'この振替の両側が、このウォレットを持つすべてのデバイスで削除されます。',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: '取引を保存できませんでした',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: '取引を削除できませんでした',
    },
    recordItem: {
      /**
       * Shown in place of the category of a record that is one half of a transfer
       */
      transfer: '振替',
      /**
       * Shown in place of the category of a record whose category this device does not hold
       */
      unknownCategory: '不明なカテゴリー',
    },
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'ログアウトしますか？',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'ログアウトすると、このデバイスからすべてのウォレット、取引、未送信の変更が削除されます。次回ログインしたときに利用できるのは、サーバーに同期済みの内容だけです。',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'このデバイスでウォレットが新しい鍵を受け取っている最中です。いまログアウトすると、そのウォレットは壊れます。復元できるのは、そのウォレットの完全なコピーがある別の信頼済みデバイスがある場合だけです。',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        'まだアップロードされていない変更が {count} 件あり、失われます。',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'このデバイスにまだ保存されているウォレットが {count} 件あり、もうアクセス権がないため失われます。残すには先に複製してください。',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: '鍵を更新しています...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: '鍵の更新が中断されました',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'このウォレットへのアクセス権はもうありません',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: '別のデバイスで鍵を更新しています...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'まだ確認していない相手から共有されました。相手のあいさつリンクを開くと使えます',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          '共有した相手の鍵が変わりました。新しいあいさつリンクで相手の身元をもう一度確認すると、このウォレットを使えます',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          '共有した相手にあいさつリンクをもう一度送り、あなたの新しい身元を確認してもらってください',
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
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: '鍵の更新を続ける',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: '名前を変更',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: '複製',
        /**
         * Tooltip of the checkbox on a wallet row that keeps every row of that wallet downloaded on this device
         */
        offline:
          '常に同期してオフラインでも完全に使えるようにします。ディスク、ネットワーク、バッテリーをより多く使います',
        /**
         * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: 'その他の操作',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: '「{nickname}」があなたと共有しました',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: '作成',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'ウォレットの作成に失敗しました',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'ウォレットの名前を変更',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: '保存',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'ウォレットの名前変更に失敗しました',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy a fork would make is incomplete
       */
      title: '不完全なウォレットを複製しますか？',
      /**
       * Paragraph of the fork modal explaining that this device doesn't hold the whole wallet, whose name is interpolated as {name}, so the fork might be incomplete
       */
      incomplete:
        'このデバイスには「{name}」のすべてがなく、残りをダウンロードできないため、複製は不完全になります。これについてできることはありません。',
      /**
       * Label of the button that forks the wallet despite the copy being incomplete
       */
      fork: 'それでも複製する',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: '「{name}」を共有',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: '確認済みのユーザー',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname}（バージョン {version}）',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers:
        'まず、相手のあいさつリンクで確認済みのユーザーに追加してください。',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip:
        'このユーザーに、選んだ権限でウォレットへのアクセスを与えます',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'このユーザーのウォレットへのアクセス権を取り消します',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: '共有に失敗しました',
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
      deleting: '「{name}」を削除すると、中身ごとこのデバイスから消えます。',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        '共有していた全員もそれを失い、あなたの変更を受け取らなくなります。すでに自分のデバイスにコピーを持っている人は、それを残すことを選べますし、それはどうにもできません。',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'あなたは「{name}」への自分のアクセス権だけを外します。所有者はそれを保持し、またあなたに共有できます。',
      /**
       * Tooltip of the button that confirms deleting the wallet
       */
      deleteTooltip: '共有している全員のためにこのウォレットを削除します',
      /**
       * Tooltip of the button that confirms giving up the current user's own access to the wallet
       */
      leaveTooltip: 'このウォレットへの自分のアクセス権を外します',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: '削除に失敗しました',
    },
    walletRevokeModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      title: 'アクセス権を取り消す',
      /**
       * Paragraph of the revoke modal explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'チェックを外した人は「{name}」へのアクセス権を失い、このウォレットは新しい鍵を受け取ります。相手はすでにデバイスにあるコピーを保持し、以降の変更は受け取りません。',
      /**
       * Paragraph of the revoke modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'アクセス権を保つ人全員のバージョンと確認日を確かめてください。あなたが確認したバージョンでない人がいる場合は、取り消しをやめ、あいさつリンクでもう一度確認してから進めてください。',
      /**
       * Shown under the name of each known user in the revoke modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'バージョン {version}、{verifiedAt} に確認',
      /**
       * Shown in place of the version or the verification date of a known user the current user no longer has
       */
      unknown: '?',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'チェックを外した全員のアクセス権を取り消します',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failed: '取り消しに失敗しました',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: '鍵の更新を続けますか？',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        '「{name}」の鍵の更新は、このデバイスで、すでに終了したセッションによって始められ、そのデータがここに残っています。このデバイスで始めた場合にかぎり続けてください。いま別のデバイスが更新している場合、ここで続けるとその更新が止まります。',
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: '続ける',
      /**
       * Tooltip of the button that confirms continuing the key rotation
       */
      continueTooltip: 'このデバイスで鍵の更新を続けます',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: '鍵の更新の再開に失敗しました',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale: '前回の確認からこのユーザーの身元が変わりました',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'ユーザーの身元を確認するにはサーバーへのアクセスが必要です',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        '前回このユーザーに付けたニックネームです。一致しない場合は何かおかしいです。',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'この番号はこのユーザーを再確認するたびに増えます。減ることがあれば何かおかしいです。',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'このユーザーのこのバージョンを確認した日付です。一致しない場合は何かおかしいです。',
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'このユーザーを忘れますか？',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        '「{nickname}」を忘れると、確認済みのユーザーから外れます。相手とウォレットを共有できなくなり、また共有するには新しいあいさつリンクでもう一度確認する必要があります。',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        '「{nickname}」と共有したウォレットはそれぞれ先に新しい鍵を受け取り、忘れる前に相手のアクセス権を終了させます。相手はすでにデバイスにあるコピーを保持し、以降の変更は受け取りません。ウォレットの内容が多いほど時間がかかるので、終わるまでこの画面を開いたままにしてください。',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'アクセス権を保つ人全員のバージョンと確認日を確かめてください。あなたが確認したバージョンでない人がいる場合は、取り消しをやめ、このユーザーを忘れる前にあいさつリンクでもう一度確認してください。{more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        '「{nickname}」があなたと共有したウォレットはこのデバイスに残りますが、新しいあいさつリンクでもう一度確認するまで使えなくなります。鍵は相手のものなので、忘れても相手のアクセス権は奪えません。代わりに、このデバイスから削除したいものを選んでください。',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'アクセス権を放棄し、このデバイスから削除します',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'ウォレットはまだダウンロード中です。このユーザーと共有されたウォレットを見逃さないよう、終わるまで待ってください。',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'ウォレットに新しい鍵を与えるには、信頼済みデバイスでのセッションが必要です。このユーザーを忘れるには、もう一度ログインしてこのデバイスを信頼してください。',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'ウォレットに新しい鍵を与えるにはサーバーが必要です。オンラインに戻れば、このユーザーを忘れる操作は再び行えます。',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'このユーザーと共有したウォレットのひとつが、いま変更できません。ホームページでウォレットを確認してから、もう一度お試しください。',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating:
        '「{name}」に新しい鍵を与えています（{total}件中{current}件目）',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '「{name}」をこのデバイスから削除しています',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '「{nickname}」を忘れています',
      /**
       * Shown beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending: 'アップロード待ちの変更が {count} 件あります',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed:
        'このユーザーを忘れることに失敗しました。まだ確認済みのユーザーのままです。',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'このユーザーと共有したウォレットすべてに新しい鍵を与えてから、確認済みのユーザーから外します',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'あなたのあいさつリンク',
      /**
       * Paragraph of the greeting link modal explaining how to hand the link over
       */
      description:
        '信頼する相手に、この QR コードを直接読み取ってもらうか、下のリンクを安全な経路で送ってください。',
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
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'アカウントにログインします',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'このデバイスでアカウントからログアウトします',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: '言語とテーマを変更します',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * Base text in which the content below is interpolated as a link
       */
      base: 'あいさつは、知っている相手から安全な経路で届いたものだけを受け入れてください。{more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'ウォレットを安全に共有する方法：安全な経路',
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * Base text in which the label of the login page's trust checkbox is interpolated as {trust}, and the content below as a link
       */
      base: 'データ損失を防ぐため、パスワードの変更は信頼済みデバイスからのみ行えます。もう一度ログインし、「{trust}」にチェックを入れてください。{more}',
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
      title: '無料オフライン版について',
      /**
       * Body of the offline notice
       *
       * Base text in which the two contents below are interpolated as links
       */
      base: 'あなたは Naito Wallet のオフライン版を使っています。これは{source}であり、これからもずっとそうです。ウォレットを同期・共有できない点を除けば、足りない機能も制限された機能もありません。エンドツーエンド暗号化のリアルタイム同期を使い、Naito Wallet を作る人たちを支えたい場合は、{account}をご検討ください。',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments
       *
       * Content interpolated in the string above as a link
       */
      source: '無料でオープンソース',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      sourceTooltip: 'Naito Wallet のコミットメントを読む',
      /**
       * Name of the link to the signup page
       *
       * Content interpolated in the base string as a link
       */
      account: 'アカウントの作成',
      /**
       * Tooltip of the link to the signup page
       */
      accountTooltip: 'アカウントを作成して、ウォレットを同期・共有します',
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
        durations: '直近の期間',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'カレンダー単位',
      },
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
        days: '直近 {count} 日',
        /**
         * Name of a span of weeks ending now, where how many weeks it covers is interpolated as {count}. One form per plural form of the language
         */
        weeks: '直近 {count} 週間',
        /**
         * Name of a span of months ending now, where how many months it covers is interpolated as {count}. One form per plural form of the language
         */
        months: '直近 {count} か月',
        /**
         * Name of a span of years ending now, where how many years it covers is interpolated as {count}. One form per plural form of the language
         */
        years: '直近 {count} 年',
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
          past: '{count} 日前',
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
          past: '{count} 週間前',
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
          past: '{count} か月前',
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
          past: '{count} 四半期前',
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
          past: '{count} 年前',
        },
      },
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: '口座「{name}」を削除しますか？',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: 'その取引と予定された支払いも一緒に削除されます。',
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
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: 'ラベル「{name}」を削除しますか？',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'このラベルは、付いていた取引と予定された支払いから外されます。',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'ラベルを削除できませんでした',
    },
    debtItem: {
      /**
       * What a debt where the user lent money says under the payee's name, where that name is interpolated as {payee}
       */
      lent: '{payee} からの貸し',
      /**
       * What a debt where the user borrowed money says under the payee's name, where that name is interpolated as {payee}
       */
      borrowed: '{payee} への借り',
      /**
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: '清算済み',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: '山田太郎',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'コンサートのチケット',
      /**
       * Description of the amount field of the debt form, saying which sign means what
       */
      valueDescription: 'マイナスの金額は貸し、プラスの金額は借りになります。',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: '貸し借りを保存できませんでした',
    },
    debtRecordFormModal: {
      /**
       * Description of the amount field of the form adding a record to a debt, where what would settle the debt is interpolated as {amount}
       */
      valueDescription: '{amount} でこの貸し借りは清算されます。',
      /**
       * Placeholder of the description field of the form adding a record to a debt
       */
      descriptionPlaceholder: '1 回目の返済',
      /**
       * Title of the error notification shown when storing the record fails
       */
      failed: '取引を保存できませんでした',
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
      failed: 'ロック解除に失敗しました',
    },
  },
} as const
