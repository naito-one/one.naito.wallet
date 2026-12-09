export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: '本地优先的加密记账应用',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: '不能为空',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: '必须与“{field}”一致',
    /**
     * Message for a string that is too short. The minimum number of characters is interpolated as {min}
     */
    minLength: '至少 {min} 个字符',
    /**
     * Message for a string that is too long. The maximum number of characters is interpolated as {max}
     */
    maxLength: '最多 {max} 个字符',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: '必须是数字',
    /**
     * Generic message for validating a field that counts something, so it has to be a whole number of at least 1
     */
    count: '必须是不小于 1 的整数',
    /**
     * Generic message for validating a field that has to be a number above zero, such as an exchange rate
     */
    positive: '必须是大于 0 的数字',
  },
  errors: {
    /**
     * Shown when signing up with a username another account already has
     */
    usernameTaken: '此用户名已被占用，请重新生成一个。',
    /**
     * Shown when a client makes too many signup, login or username requests in a short time, so the server refuses more for a while
     */
    tooManyRequests: '尝试次数过多，请几分钟后再试。',
    /**
     * Shown when signing up without an invite link on a server that only takes accounts with one
     */
    registrationClosed:
      '此服务器仅接受通过邀请链接创建的新账户，请向管理员索取。',
    /**
     * Shown when signing up with an invite link that was already used, has expired, or was made for another username
     */
    inviteInvalid:
      '此邀请链接已被使用、已过期，或是为其他用户名生成的。请重新索取一个。',
    /**
     * Shown when cancelling a Bitcoin top-up whose payment was already sent
     */
    depositPaying: '此笔付款正在处理中，确认后将记入您的账户。',
    /**
     * Shown when logging in with a username that has no account, or with the wrong password
     */
    wrongCredentials: '用户名或密码错误',
    /**
     * Shown when the server has no account for a user, such as the one a greeting link introduces
     */
    userNotFound: '此用户的账户不存在',
    /**
     * Shown when another session of the same user is changing the keys of a wallet. Only one session can change them at a time
     */
    rotationHeldElsewhere: '另一个会话正在更换此钱包的密钥',
    /**
     * Shown when the password typed to unlock the session or to change the password is not the user's current password
     */
    wrongPassword: '密码错误',
    /**
     * Shown when the user opens a greeting link they created themselves. A greeting link introduces a user to someone else
     */
    greetingIntroducesYou: '此问候链接介绍的是您本人',
    /**
     * Shown when the keys the server holds for the user a greeting link introduces are not the keys in the link. The server may be lying, so the user can't be trusted
     */
    greetingKeysMismatch: '服务器保存的此用户密钥与问候链接不符，因此无法信任',
    /**
     * Shown when the keys the server holds for a user were not signed by that user. The server may be lying, so the user can't be trusted
     */
    publishedKeysInvalid:
      '服务器保存的此用户密钥并非由其本人签名，因此无法信任',
    /**
     * Shown when a known user's keys are no longer the ones the current user verified, because they changed their password or the server is lying. {nickname} is the name the current user gave them
     */
    peerKeysChanged:
      '{nickname} 的密钥自您验证后已更改。请通过新的问候链接重新验证。',
    /**
     * Shown as a warning in the password change form and the modals that share, unshare or rotate wallets while the account has no time paid, and as an error when the server refuses one of these changes for that reason. The grace period after the paid time ends doesn't count
     */
    paymentRequired: '共享钱包和更新密码需要账户有剩余时长。',
    /**
     * Shown when the code the user typed to prove the account to support doesn't have the shape of one
     */
    proofCodeMalformed: '这不是客服提供的代码，请从工单中重新复制。',
    /**
     * Shown when the code the user typed to prove the account to support was already used by another account
     */
    proofCodeTaken: '此代码已被使用，请向客服索取新的代码。',
    /**
     * Shown when a request could not reach the server
     */
    network: '无法连接服务器，请检查网络后重试。',
    /**
     * Shown for any error without a more precise message, such as a bug
     */
    unknown: '出了点问题',
  },
  general: {
    debts: {
      /**
       * What a debt where the user lent money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      lent: '{payee}欠我',
      /**
       * What a debt where the user borrowed money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      borrowed: '我欠{payee}',
      /**
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: '已结清',
    },
    openBetaToast: {
      /**
       * Title of the toast shown after signing up or logging in during the open beta
       */
      title: '您已加入公开测试！',
      /**
       * Body of the toast shown after signing up or logging in during the open beta. The feedback button is a square icon button at the top of the screen, which opens the support page. {date} is when the open beta ends
       */
      description:
        '直到 {date}，欢迎通过左上角的反馈按钮报告问题或留下意见。祝您使用愉快！',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'Naito Wallet {version} 已发布',
      description: {
        /**
         * Body of the update toast in the Android app downloaded from GitHub
         */
        github: '请从 GitHub 下载新的 APK 以更新应用。',
        /**
         * Body of the update toast in the Android app installed from Google Play
         */
        google: '请在 Google Play 上更新应用。',
        /**
         * Body of the update toast in the iOS app
         */
        apple: '请在 App Store 上更新应用。',
      },
      /**
       * Button of the update toast in the Android app downloaded from GitHub, which opens the release's page on GitHub
       */
      download: '下载',
      /**
       * Button of the update toast in the store apps, which opens the app's page in the store
       */
      update: '更新',
    },
    seatToast: {
      /**
       * Title of the toast shown once after signing up, to one of the first accounts of the open beta, which got free months
       */
      title: '感谢您成为我们的首批测试者！',
      /**
       * Body of the toast shown once after signing up, to one of the first accounts of the open beta. {n} is how many months the account got for free
       */
      description: '作为感谢，您的账户可免费使用 {n} 个月。',
    },
    /**
     * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip: '如何安全地共享钱包：安全渠道',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'Naito Wallet 在浏览器中加密您的数据，因此需要 JavaScript。请为此网站启用它。',
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: '更多操作',
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee: '是否也将“{payee}”的其他 {count} 条记录设为“{category}”？',
    /**
     * Button accepting the offer to give the picked category to the other records of the same payee
     */
    acceptSamePayee: '是',
    /**
     * Button dismissing the offer to give the picked category to the other records of the same payee
     */
    declineSamePayee: '否',
    offlineTrialEnded: {
      /**
       * Title of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      title: '您的免账户试用已结束',
      /**
       * Body of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      description:
        '请创建账户或登录以继续使用 Naito Wallet。您的钱包将转入您的账户，您也可以恢复它们并停止使用本应用。',
    },
    /**
     * Label of the button that exports every wallet this device holds, one file each. Shown in the unlock modal, where it needs no password, on the paywall of the Android and iOS apps, and on their login and signup pages once their trial without an account ended
     */
    recoverData: '恢复我的数据',
    /**
     * How long the free trial of the subscription lasts, on the paywall of the store apps. {n} is a number of days
     */
    freeTrial: '免费 {n} 天',
    recurrences: {
      /**
       * How often a planned payment repeats, in the recurrence field of the record form and in the list of planned payments. {n} is the number of days between two payments
       */
      daily: '每 {n} 天',
      /**
       * How often a planned payment repeats. {n} is the number of weeks between two payments
       */
      weekly: '每 {n} 周',
      /**
       * How often a planned payment repeats. {n} is the number of months between two payments
       */
      monthly: '每 {n} 个月',
      /**
       * How often a planned payment repeats. {n} is the number of years between two payments
       */
      yearly: '每 {n} 年',
      /**
       * A weekly recurrence and its days. {every} is a text like "Every 2 weeks", {days} a list of weekday names like "Monday and Wednesday"
       */
      onWeekdays: '{every}，{days}',
      /**
       * A monthly recurrence and the day of the month it pays on. {every} is a text like "Every 2 months"
       */
      onDay: '{every}，{day} 日',
      /**
       * A monthly recurrence starting on the 29th or 30th. It pays on the last day of the months too short to have that day. {every} is a text like "Every 2 months"
       */
      onDayOrLast: '{every}，{day} 日；不足的月份则在最后一天',
      /**
       * A monthly recurrence starting on the 31st. It pays on the last day of every month. {every} is a text like "Every 2 months"
       */
      onLastDay: '{every}，最后一天',
      onWeekOfMonth: {
        /**
         * A monthly recurrence paying on the first given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        first: '{every}，第一个{weekday}',
        /**
         * A monthly recurrence paying on the second given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        second: '{every}，第二个{weekday}',
        /**
         * A monthly recurrence paying on the third given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        third: '{every}，第三个{weekday}',
        /**
         * A monthly recurrence paying on the fourth given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        fourth: '{every}，第四个{weekday}',
        /**
         * A monthly recurrence paying on the last given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        last: '{every}，最后一个{weekday}',
      },
      /**
       * A recurrence that ends on a date. {schedule} is a text like "Every month on day 15", {date} the last date that can have a payment
       */
      until: '{schedule}，直到 {date}',
      /**
       * A recurrence that ends after a number of payments. {schedule} is a text like "Every month on day 15", {n} the number of payments
       */
      count: '{schedule}，共 {n} 次',
      /**
       * Shown in place of the recurrence of a planned payment that happens only once
       */
      once: '仅一次',
    },
    /**
     * Shown in place of the category of a record or a planned payment whose category this device does not hold
     */
    unknownCategory: '未知分类',
    /**
     * Shown in place of various dates and numbers that we don't know or can't parse
     */
    unknown: '?',
    /**
     * Label of the accessibility settings section
     */
    accessibility: '无障碍',
    /**
     * Label of the language selector
     */
    language: '语言',
    /**
     * Label of the theme selector
     */
    theme: '主题',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: '退出登录',
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: '您的更改仍在保存中',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description: '您最近的更改尚未存入此设备。请稍等片刻，再离开。',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet and writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        '将更改保存到此设备一再失败。您最近的更改只存在于此标签页，关闭它会丢失这些更改。',
    },
    /**
     * Label of the buttons that open the window to delete the account and keep its wallets on this device
     */
    switchOffline: '切换到离线版',
    storeOtherAccount: {
      /**
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      title: '此订阅属于另一个账户',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      description:
        '您的商店账户已在为另一个 Naito Wallet 账户付费。请登录那个账户，或使用另一个商店账户订阅。',
    },
    accountDeletion: {
      /**
       * Item of the list of warnings in the modals that delete the account, saying everyone the user shared their wallets with is asked whether to delete them or keep a copy
       */
      shared: '所有与您共享过钱包的人，都会被询问是删除钱包还是保留副本。',
      /**
       * Item of the list of warnings in the modals that delete the account, saying the paid time left on the account is not refunded
       */
      paidTime: '账户的剩余时长将作废。',
      /**
       * Label of the text field in the modals that delete the account, where the user types their username, interpolated as {username}, to enable the button
       */
      confirmUsername: '请在下方输入框中输入“{username}”以确认',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: '删除账户失败',
      cardNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        title: '您的银行卡可能仍被保存',
        /**
         * Description of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        description:
          '您的账户已删除，但我们未能删除为循环付款保存的银行卡。我们会继续尝试。如需确保不再被扣款，请联系我们。',
      },
      subscriptionNotCancelled: {
        /**
         * Title of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        title: '您的订阅可能仍会续订',
        /**
         * Description of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        description:
          '您的账户已删除，但 Google Play 未能取消您的订阅。我们会继续尝试。如需确保不再续订，请在 Google Play 中取消。',
      },
      /**
       * Item of the list of warnings in the modals that delete the account, shown when the account has an App Store subscription, which we can't cancel for the user
       */
      appleSubscription:
        '删除账户不会取消您的 App Store 订阅。请先在设备设置中取消订阅。',
    },
    accountDeleted: {
      /**
       * Title of the toast shown when this device found its account deleted, such as after a year without payment, and kept the wallets as wallets without an account
       */
      title: '您的账户已不存在',
      /**
       * Description of the toast shown when this device found its account deleted and kept the wallets as wallets without an account
       */
      description: '您现在使用的是离线版，钱包已保留在此设备上。',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: '您已退出登录',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description: '此会话已被其他设备结束，或已过期。请重新登录以继续。',
    },
    changesRefused: {
      /**
       * Title of the toast shown when the server refused some of the user's changes for good, such as an edit to a wallet they may only read. The changes were discarded and will not be retried
       */
      title: '部分更改未保存',
      /**
       * Description of the toast shown when the server refused some of the user's changes for good. {n} is how many changes were discarded
       */
      description: '服务器拒绝了您的 {n} 项更改，因此已将其丢弃。',
    },
    appUpdate: {
      /**
       * Title of the toast shown once a new version of the app has been downloaded in the background. It stays until the user reloads or dismisses it
       */
      title: '新版本已就绪！',
      /**
       * Description of the toast offering the new version. Reloading switches every open tab of the app to it at once
       */
      description: '重新加载即可使用。',
      /**
       * Button of the new version toast that reloads the app into the new version
       */
      reload: '重新加载',
      /**
       * Link at the end of the new version toast's description that opens the list of changes on the Naito One website, in a new tab
       */
      changelog: '查看更新内容',
    },
    clockAhead: {
      /**
       * Title of the toast shown while the server refuses the user's changes because the date and time of their device are ahead of the server's. It stays until the clock is correct
       */
      title: '您设备的时钟偏快',
      /**
       * Description of the toast shown while the device's clock is ahead of the server's. The changes stay on the device and are saved once the clock is correct
       */
      description: '在设备的日期和时间正确之前，此设备上的更改无法保存。',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: '此钱包不存在',
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description: '它可能已被删除，或链接有误。请改从您的钱包列表中打开。',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: '此债务不存在',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description: '它可能已被删除，或链接有误。请改从钱包的债务列表中打开。',
    },
    plannedNotFound: {
      /**
       * Title of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      title: '此计划付款不存在',
      /**
       * Description of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      description:
        '它可能已被删除，或链接有误。请改从钱包的计划付款列表中打开。',
    },
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: '搜索',
    /**
     * Option of a filter that leaves every item in the list
     */
    all: '全部',
    sorts: {
      /**
       * Option ordering a list by name, from A to Z
       */
      name: '按名称',
      /**
       * Option ordering a list newest first
       */
      recent: '最近',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: '取消',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the Naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      '仅当另一台设备已丢失时才接管。如果它仍在轮换，请等待它完成。接管只会保留此设备持有的内容，以及它仍能从服务器打开的内容。只存在于另一台设备上的更改将永久丢失。{more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      '我明白，只存在于另一台设备上的更改，以及此设备未持有的已轮换数据行，将永久丢失',
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: '关闭',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: '共享',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: '撤销',
    /**
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
     */
    delete: '删除',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: '退出',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: '移除',
    accessLevel: {
      /**
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: '可读取',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: '可编辑',
    },
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: '确认',
    /**
     * Label of every button that goes back one step: the button of the greeting page and the tooltip of the back button in a wallet's header
     */
    back: '返回',
    /**
     * Tooltip and accessible name of the button that opens and closes the sidebar of a wallet
     */
    toggleSidebar: '切换侧边栏',
    /**
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: '了解更多',
    /**
     * Tooltip of every link to the Naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: '检查已知用户',
    /**
     * Tooltip of the link to the Naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: '密钥轮换',
    /**
     * Tooltip of the link to the Naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: '无法找回密码',
    /**
     * Name of the link to the Naito One Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: '服务条款',
    /**
     * Name of the link to the Naito One Privacy Policy, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    privacyPolicy: '隐私政策',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: '钱包“{name}”',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: '没有可显示的记录。',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: '创建钱包',
    /**
     * Shown in place of the name of an import template the user didn't name, with the name of the sheet it reads as {sheet}
     */
    unnamedTemplate: '未命名模板（{sheet}）',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: '创建账户',
    /**
     * Tooltip of the buttons that open the modal creating an account: the one at the end of the accounts page and the one on a wallet's overview
     */
    createAccountTooltip: '添加存放资金的地方，如银行账户或现金',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: '编辑账户',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: '创建标签',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: '编辑标签',
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: '创建分类',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: '编辑分类',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: '创建债务',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: '编辑债务',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: '创建记录',
    /**
     * Label of every button that creates a planned payment: the floating button of the planned payments page, and the title and submit button of the modal it opens
     */
    createPlanned: '创建计划付款',
    /**
     * Tooltip of the buttons that create a record, a debt or a planned payment. Shown while they are disabled because the wallet has no account yet
     */
    requiresAccount: '添加记录前，请先创建第一个账户',
    /**
     * Shown in the record list in place of the category of a transfer between two of the wallet's accounts, and used as the name of the wallet's transfers category when a wallet is created
     */
    transfer: '转账',
    /**
     * Shown in the record list in place of the category of a transfer to or from somewhere the wallet does not track
     */
    transferOutside: '外部转账',
    /**
     * Option offered on both sides of a transfer, standing for somewhere the wallet does not track, so that money can be moved in from or out to it
     */
    outside: '外部',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title of the modal it opens
     */
    editRecord: '编辑记录',
    /**
     * Label of the button that saves changes to an existing record
     */
    saveRecord: '保存记录',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: '添加记录',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: '名称',
    /**
     * Label of the currency field of every form that has one: the wallet and account forms
     */
    currency: '货币',
    /**
     * Label of the currency field of the wallet forms. The wallet's totals are shown in this currency, converting the accounts in other currencies
     */
    mainCurrency: '主货币',
    /**
     * Description under the main currency field of the wallet forms
     */
    mainCurrencyDescription:
      '用于显示总额、债务和统计的货币。可随时更改。账户可使用任意货币',
    /**
     * Warning in the forms importing a file whose accounts are in several currencies, listed as {currencies}. An account in a currency new to the wallet is converted one to one until the user sets its exchange rate
     */
    checkRates: '此文件包含 {currencies} 的账户。导入后请检查每个账户的汇率。',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: '颜色',
    /**
     * Label of the field naming who the money went to or came from, in the record and debt forms
     */
    payee: '收款方',
    /**
     * Label of the free text field describing a record or a debt
     */
    description: '说明',
    /**
     * Label of the amount field of the record and debt forms. A negative amount is money spent and a positive one is money received
     */
    amount: '金额',
    /**
     * Label of the account field of the record and debt forms
     */
    account: '账户',
    /**
     * Label of the date field of the debt forms
     */
    date: '日期',
    /**
     * Label of the category field of a record, and title of the category picker
     */
    category: '分类',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: '标签',
    /**
     * Shown in the dropdown of a labels field when it has no label to list. The wallet may have no labels, or the search may match no label
     */
    noLabels: '没有标签',
    /**
     * Shown in place of the value of a field the user has not picked anything for yet
     */
    choose: '请选择…',
    /**
     * Title of the error notification shown when the payments that have come due could not be recorded
     */
    materialiseFailed: '无法记录到期的付款',
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: '登录',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: '用户名',
        /**
         * Label of the password field in the login and signup forms
         */
        password: '密码',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: '信任此设备',
        /**
         * Tooltip of the link to the Naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
         *
         * Check official documentation name in the corresponding language
         */
        trustTooltip: '受信任与不受信任的设备',
        /**
         * Shown under the trust checkbox in the login and signup forms when it is checked and locked, because the wallets created on this device without an account move to the account
         */
        trustForced:
          '为保留此设备上已有的钱包（它们将转入您的账户），此项为必选。',
      },
      /**
       * Label of the button on the login page that opens the documentation about what the user can still do without their password. No one can reset the password, so it must not read like a password reset
       */
      recoveryOptions: '恢复选项',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: '创建账户',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: '无需账户，离线使用',
      /**
       * Title of the error notification shown when logging in or unlocking fails. Its description says why
       */
      failed: '登录失败',
    },
    signup: {
      /**
       * Title of the signup page, shown above the signup form. Also the label of the form's submit button, and of the button opening the signup page under the offer on the subscription page
       */
      signup: '注册',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: '确认密码',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: '换一个',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: '生成中...',
        /**
         * Shown under the username field in the signup form
         */
        saveUsername: '请与密码一并保存好，登录时两者都需要。',
        /**
         * Label of the checkbox in the signup form and in the password change form confirming the user understands that nobody can recover their data if they forget their password
         *
         * A link to the Naito Wallet documentation about it, named "Learn more", is interpolated as {more}
         */
        noRecovery: '我明白，如果忘记密码，任何人都无法找回我的数据。{more}',
        /**
         * Label of the checkbox in the signup form accepting the Terms of Service and the Privacy Policy
         *
         * A link to the Terms of Service, named "Terms of Service", is interpolated as {terms}, and a link to the Privacy Policy, named "Privacy Policy", as {privacy}
         */
        acceptTerms: '我已阅读并接受{terms}和{privacy}',
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: '使用已有账户',
      /**
       * Title of the error notification shown when creating the account fails. Its description says why
       */
      failed: '注册失败',
      /**
       * Title of the error notification shown when the server could not generate a username for the signup form. Its description says why
       */
      generateFailed: '无法生成用户名',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: '首页',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: '创建只有您能读取的新空钱包',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: '还没有钱包。创建您的第一个吧！',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: '共享钱包',
      /**
       * Name given to the copy made when duplicating a wallet, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name}（副本）',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: '复制失败',
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: '共享',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: '您的问候链接',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description: '生成可分享的链接，让他人验证您的身份并与您共享钱包',
        /**
         * Shown above the nickname field to explain where it will be seen and what it defaults to
         */
        hint: '他人打开您的链接时看到的名称，默认为您的用户名',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: '昵称',
        /**
         * Label of the button that creates a greeting link
         */
        create: '获取链接',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip: '创建以此昵称介绍您的链接和二维码',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: '已知用户',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: '您之前验证过身份的用户',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty: '还没有人。打开他人的问候链接即可添加，或扫描下方他们的二维码。',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: '通过二维码添加用户',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip: '打开相机，扫描身边之人的问候二维码',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: '问候',
      /**
       * Shown under the title of the greeting page when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: '您已验证过此用户',
      /**
       * Shown under the title of the greeting page when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: '一位用户自称：“{nickname}”',
      /**
       * Shown under the title of the greeting page when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown: '您之前验证过的一位用户自称：“{nickname}”',
      /**
       * Shown under the title of the greeting page when the greeting link cannot be read
       */
      damaged: '此问候链接不完整或已损坏',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: '同一用户的先前条目',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: '您给对方的昵称',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: '您给对方的新昵称',
      /**
       * Label of the button that stores a new known user
       */
      add: '添加到已知用户',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: '验证此用户并将其添加到您的已知用户',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: '更新已知用户',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip: '验证此用户的新密钥并替换其条目',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: '用户已验证',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription: '昵称：“{nickname}”（v{version}）（{verifiedAt}）',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: '验证失败',
    },
    subscription: {
      /**
       * Title of the page where the user pays for their account, also shown as label in the nav
       */
      subscription: '订阅',
      paymentsOff: {
        /**
         * Title of the alert on the subscription page when the server the app syncs with takes no payments, such as a self-hosted one
         */
        title: '付款已关闭',
        /**
         * Text of the alert on the subscription page when the server takes no payments. Its accounts never expire, so the offer below is greyed out
         */
        description: '此服务器不接受付款，其账户不会过期。',
      },
      /**
       * Subtitle of the subscription page
       */
      description: '为您的账户增加时长',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip: '停止付费并删除账户。您的钱包会保留在此设备上',
      status: {
        /**
         * Heading of the state of the user's account on the subscription page
         */
        title: '状态',
        /**
         * State of an account that never paid
         */
        never: '无剩余时长',
        /**
         * State of an account that never expires and has nothing to pay
         */
        lifetime: '永不过期',
        /**
         * State of an account with paid time left, where the last paid day is interpolated as {date}
         */
        paidUntil: '已付费至 {date}',
        /**
         * State of an account whose paid time ended, where the day it ended is interpolated as {date}. Also shown during the grace period, while the account still syncs
         */
        expiredOn: '时长已于 {date} 用完',
      },
      /**
       * Tooltip of the button next to the account's state on the subscription page. The button opens the list of the user's automatic top-ups and pending payments
       */
      pending: '查看自动充值和待处理充值',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: '无法加载您的充值',
      managedInStore: {
        /**
         * Alert on the subscription page of the website, when the account pays through a Google Play subscription
         */
        google:
          '您的订阅通过 Google Play 续订。请在 Google Play 应用中管理或取消。',
        /**
         * Alert on the subscription page of the website, when the account pays through an App Store subscription
         */
        apple: '您的订阅通过 App Store 续订。请在设备设置中管理或取消。',
      },
      offer: {
        /**
         * Shown right after the monthly price of the subscription, such as "CHF 3"
         */
        perMonth: '/月',
        /**
         * Label of the button that opens the top-up modal. Also the title of that modal, and the action of the notice shown at the top of every page
         */
        addTime: '增加时长',
        manage: {
          /**
           * Label of the button that opens the Google Play page where the user manages or cancels their subscription
           */
          google: '在 Google Play 中管理',
          /**
           * Label of the button that opens the App Store page where the user manages or cancels their subscription
           */
          apple: '在 App Store 中管理',
        },
      },
    },
    paywall: {
      /**
       * Title of the page of the Android and iOS apps that sells the subscription, shown after signup and whenever the account has no paid time
       */
      paywall: '订阅',
      /**
       * Label of the button on the paywall that opens the modal deleting the user's account
       */
      deleteAccount: '删除账户',
      /**
       * Name of the link to the Naito One Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: '服务条款',
      /**
       * Name of the link to the Naito One Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: '隐私政策',
      /**
       * Name of the link to the Naito One Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: '应用商店订阅政策',
      /**
       * Name of the link to the Naito One support page, at the bottom of the paywall
       */
      support: '支持',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: '设置',
      links: {
        /**
         * Heading of the section of the settings page that lists the pages of the Naito One website: documentation, support and legal documents
         */
        title: '帮助与法律',
        /**
         * Name of the link to the Naito Wallet documentation, in the list of links on the settings page
         */
        docs: '文档',
        /**
         * Name of the link to the Naito One support page, in the list of links on the settings page
         */
        support: '支持',
        /**
         * Name of the link to the Naito One Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: '付款政策',
        /**
         * Name of the link to the Naito One Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: '应用商店订阅政策',
        /**
         * Name of the link to the Naito One legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
         *
         * Check official document name in the corresponding language
         */
        legalNotice: '法律声明',
      },
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: '更改密码',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          '更改密码会重新加密您的所有钱包。您需要向所有与您共享钱包的人发送新的问候链接，才能恢复访问',
        form: {
          /**
           * Label of the current password field in the change password form
           */
          password: '当前密码',
          /**
           * Label of the new password field in the change password form
           */
          newPassword: '新密码',
          /**
           * Label of the new password confirmation field in the change password form
           */
          confirmNewPassword: '确认新密码',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            '我明白，如果此设备在密码轮换期间丢失，即使我记得密码，也会失去对所有数据的访问，除非另一台受信任的设备离线保存了这些数据。中断的轮换随时可以继续。',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          '更改密码需要在受信任的设备上登录。请重新登录并信任此设备。',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating: '某个钱包的密钥正在轮换。请等待完成后再更改密码。',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}：',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: '正在更换您的账户密钥...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: '正在为“{name}”更换新密钥...',
        /**
         * Progress shown while the rotation of a wallet another device started is taken over, before the password changes, where the name of the wallet is interpolated as {name}
         */
        takingOver: '正在接管“{name}”的密钥轮换...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: '密码已更改',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: '更改密码失败',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed: '为钱包更换新密钥失败，正在重试',
        confirm: {
          /**
           * Title of the modal shown before the password changes, asking the user to confirm everything the key rotations need, such as who keeps access to the wallets they own
           */
          title: '确认更改密码',
          /**
           * Title of the same modal while the password changes and the wallets get new keys, which needs nothing from the user
           */
          changing: '正在更改您的密码',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            '您保持勾选的每个人，都会在您的新密钥下重新获得钱包访问权。请检查每个人的版本和验证日期。如果其中有人的版本与您验证过的不一致，请取消勾选：他们将失去访问权，您可以之后通过问候链接重新验证并再次与其共享钱包。{more}',
          /**
           * Paragraph of the confirmation modal naming the wallets another device started giving a new key and never finished, whose rotation the password change takes over. The quoted names of the wallets are interpolated as {names}
           */
          takeOver:
            '另一台设备已开始轮换 {names} 的密钥但尚未完成。更改密码会先接管该轮换。',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            '另一台设备正在轮换钱包 {ids} 的密钥，而此设备没有存储它们。在那台设备完成之前，它们会保持锁定。',
        },
      },
      deleteAccount: {
        /**
         * Label of the button on the settings page that opens the modal confirming the deletion of the account
         */
        title: '删除账户',
        /**
         * Tooltip of the button that opens the modal confirming the deletion of the account
         */
        description:
          '打开窗口，确认删除您的账户及您拥有的所有钱包，并可先行导出。',
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': '概览',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': '账户',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: '还没有账户。创建您的第一个吧！',
      /**
       * Shown in place of the list when the wallet has accounts but none matches the search
       */
      noMatch: '没有匹配的账户。',
      /**
       * Option ordering the accounts by their current balance, highest first
       */
      sortBalance: '按余额',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': '记录',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': '统计',
      tabs: {
        /**
         * Label of the tab of the statistics page showing what the wallet holds and how that moved over the period
         */
        balance: '余额',
        /**
         * Label of the tab of the statistics page showing what the planned payments of the period ahead come to
         */
        projections: '预测',
        /**
         * Label of the tab of the statistics page showing what came in and what went out over the period
         */
        cashFlow: '现金流',
        /**
         * Label of the tab of the statistics page showing where the money of the period went
         */
        expenses: '支出',
        /**
         * Label of the tab of the statistics page showing the figures of the period as tables
         */
        reports: '报表',
      },
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': '计划付款',
      /**
       * Shown in place of the list when the wallet has no planned payment
       */
      empty: '此钱包没有计划付款。',
      /**
       * Shown in place of the list when the wallet has planned payments but none matches the filter and the search
       */
      noMatch: '没有匹配的计划付款。',
      kinds: {
        /**
         * Option of the filter that leaves only the planned payments bringing money in
         */
        income: '收入',
        /**
         * Option of the filter that leaves only the planned payments taking money out
         */
        expense: '支出',
        /**
         * Option of the filter that leaves only the planned transfers
         */
        transfer: '转账',
      },
      /**
       * Option ordering the planned payments by when they next come round, soonest first
       */
      sortNext: '按下次日期',
      tabs: {
        /**
         * Tab of the planned payments that still have a payment to come or one waiting for the user's approval
         */
        active: '进行中',
        /**
         * Tab of the planned payments whose schedule is over and that have no payment waiting for the user's approval
         */
        ended: '已结束',
      },
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has planned payments but none of them is active
         */
        active: '没有进行中的计划付款。',
        /**
         * Shown in place of the list when the wallet has planned payments but none of them has ended
         */
        ended: '没有已结束的计划付款。',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Title of the page of one planned payment of a wallet
       */
      'wallets-walletId-planned-plannedId': '计划付款',
      /**
       * Label of the button turning one payment that has come due into a record
       */
      validate: '记入账目',
      /**
       * Label of the button saying the user does not want one payment of a planned payment
       */
      dismiss: '跳过此次付款',
      /**
       * Label of the button that wants a skipped payment after all
       */
      restore: '取消跳过此次付款',
      /**
       * Shown under the date of a payment the user said they do not want
       */
      dismissed: '已跳过',
      /**
       * Shown under the date of the next payment, which has not come due yet
       */
      upcoming: '即将到来',
      /**
       * Shown under the date of a payment that has come due and is waiting for the user to confirm it
       */
      waiting: '待您批准',
      /**
       * Title of the error notification shown when skipping a payment, or wanting it again, could not be stored
       */
      dismissFailed: '无法更改此次付款',
      /**
       * Tooltip of the button that ends the recurrence of a planned payment today, so it plans nothing more
       */
      archive: '归档',
      /**
       * Tooltip of the button on an archived planned payment that makes its recurrence never end again
       */
      unarchive: '取消归档',
      /**
       * Title of the error notification shown when archiving or unarchiving a planned payment could not be stored
       */
      archiveFailed: '无法归档此计划付款',
      /**
       * Body of the modal confirming that a planned payment is archived
       */
      archiveWarning:
        '重复将于今天结束。今天之后不再安排付款，已记录的付款会保留，待处理的付款仍可批准。',
      /**
       * Body of the modal confirming that an archived planned payment is unarchived
       */
      unarchiveWarning:
        '重复将不再有结束日期，因此会重新安排付款。可能产生大量待批准的新付款。',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': '债务',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: '借出',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: '借入',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: '已关闭',
      tabs: {
        /**
         * Tab of the debts that are still running, lent or borrowed
         */
        open: '未结清',
        /**
         * Tab of the debts that are settled or were closed
         */
        closed: '已关闭',
      },
      /**
       * Shown in place of the list when the wallet has no debt
       */
      empty: '此钱包没有债务。',
      /**
       * Shown in place of the list when the wallet has debts but none matches the filter and the search
       */
      noMatch: '没有匹配的债务。',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has debts but none of them is still running
         */
        open: '没有未结清的债务。',
        /**
         * Shown in place of the list when the wallet has debts but none of them is settled or closed
         */
        closed: '没有已关闭的债务。',
      },
      /**
       * Tooltip of the button at the end of the debts page that opens the modal creating a debt, while the wallet has an account
       */
      createTooltip: '记录借出或借入的钱，直到还清',
      /**
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt
       */
      fromNewRecord: '从新记录创建',
      /**
       * Tooltip of the "From a new record" button of the modal opened by "Create debt"
       */
      fromNewRecordTooltip: '现在记录借出或借入的钱，并为其创建债务',
      /**
       * Button of the modal opened by "Create debt". Goes to the list of records, where the user links one of them to a new debt
       */
      fromExistingRecord: '从已有记录创建',
      /**
       * Tooltip of the "From an existing record" button of the modal opened by "Create debt"
       */
      fromExistingRecordTooltip: '选择已有的记录，并为其创建债务',
      /**
       * Title of the notification shown on the list of records after the user chose to create a debt from an existing record
       */
      pickRecordTitle: '请选择记录',
      /**
       * Text of the notification shown on the list of records after the user chose to create a debt from an existing record. "Link to a debt" and "New debt" are the labels of the buttons in the record's form
       */
      pickRecordHelp:
        '打开作为债务起点的记录，选择“关联到债务”，再选“新债务”。',
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': '债务',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '（{state}）',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: '免除债务',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: '忽略债务',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: '重新开启债务',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        '该债务的所有记录都会保留，但即使尚未结清，它也会移到“已关闭”分区。您可以稍后重新开启。',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: '该债务将移回“未结清”分区。',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: '无法更改债务',
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': '分类',
      /**
       * Tooltip of the button at the end of the categories page that opens the modal creating a category
       */
      createTooltip: '添加分类，用来归类您的记录',
      /**
       * Shown in place of the tree when no category matches the search
       */
      noMatch: '没有匹配的分类。',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': '标签',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: '还没有标签。创建您的第一个吧！',
      /**
       * Shown in place of the list when the wallet has labels but none matches the search
       */
      noMatch: '没有匹配的标签。',
      /**
       * Tooltip of the button at the end of the labels page that opens the modal creating a label
       */
      createTooltip: '添加标签，跨分类标记记录',
    },
    'wallets-walletId-import': {
      /**
       * Title of the page of a wallet that imports files into it and exports it, also shown as label in the sidebar
       */
      'wallets-walletId-import': '导入/导出',
      /**
       * Heading of the import section
       */
      importTitle: '导入',
      /**
       * Under the import heading, saying which files the dropzone takes
       */
      importDescription: '将电子表格和其他记账应用中的记录添加到此钱包',
      /**
       * Info box at the top of the import page, pointing to the home page, where a wallet can be created from a file
       *
       * A link to the home page, named "home page", is interpolated as {home}
       */
      newWallet: '若要导入为新钱包，请使用{home}的“创建钱包”窗口。',
      /**
       * Name of the link to the home page, interpolated in the info box at the top of the import page
       */
      homePage: '首页',
      /**
       * Heading of the export section
       */
      exportTitle: '导出',
      /**
       * Under the export heading
       */
      exportDescription: '导出此钱包以备份，或在其他应用中使用',
      /**
       * Label of the button that opens the modal exporting the wallet to a file
       */
      exportWallet: '导出钱包',
      /**
       * Heading of the list of import templates
       */
      templatesTitle: '模板',
      /**
       * Under the templates heading, explaining what a template is
       */
      templatesDescription:
        '应用会记住您解读电子表格的方式，下次遇到格式相同的文件时会照此解读。模板的设计让您无需操心',
      /**
       * Tooltip of the button that renames a template, and title of the modal doing it
       */
      rename: '重命名模板',
      /**
       * Label of the button that saves the new name of a template
       */
      save: '保存',
      /**
       * Title of the error notification shown when a template could not be renamed
       */
      templateFailed: '更改模板失败',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: '现金',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: '期初余额',
      /**
       * Label of the exchange rate field of an account in another currency than the wallet's main currency: what one unit of the account's currency, interpolated as {currency}, is worth in the main currency, interpolated as {main}
       */
      rate: '1 {currency} 兑 {main} 的价值',
      /**
       * Description under the exchange rate field of the account form. Every account of the currency, interpolated as {currency}, shares one rate
       */
      rateDescription:
        '所有 {currency} 账户共用此汇率，在此更改会同时更改它们全部',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription: '以“调整”分类下的一条记录保存',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: '期初余额日期',
      /**
       * Label of the field holding what the account holds at a moment the user picks, shown while editing an account
       */
      currentBalance: '当前余额',
      /**
       * Description under the current balance field, explaining that stating one books a record under the "Adjustments" category and that leaving the field empty changes nothing
       */
      currentBalanceDescription:
        '用“调整”记录将余额调整为当前实际余额。留空则保持余额不变',
      /**
       * Label of the field holding the moment the stated current balance is counted at, shown while editing an account
       */
      currentBalanceDate: '余额截至',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: '无法保存账户',
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server
       */
      busy: '同步中',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: '离线',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server
       */
      online: '已是最新',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, but support lets it download for a while so the user can export their data. The changes made on this device don't upload
       */
      expired: '只读：无剩余时长',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, so nothing downloads or uploads
       */
      suspended: '未同步：无剩余时长',
      /**
       * Tooltip of the sync indicator in the header when the server refuses uploads because the storage of the user, or of the owner of a wallet shared with them, is full. Changes from the server still download
       */
      storageFull: '只读：存储空间已满',
      /**
       * Tooltip of the sync indicator in the header after sync hit an error that only a bug in the app explains. It stays until the app reloads
       */
      failed: '意外错误：请联系支持',
    },
    categoryPicker: {
      /**
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: '选择分类',
      /**
       * Label of the category button when several categories are picked, where {n} is how many
       */
      count: '{n} 个分类',
    },
    itemPicker: {
      /**
       * Label of a picker's button when several items are picked, where {n} is how many
       */
      count: '已选 {n} 项',
      /**
       * Shown in a picker when no item matches the search
       */
      empty: '无匹配项',
      /**
       * Button of a picker of several items that unpicks every picked item
       */
      clear: '清除',
      /**
       * Button of a picker of several items that closes it once the user picked the items they want
       */
      done: '完成',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: '图标',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: '上级',
      /**
       * Option of the category form field choosing the parent category, which puts the category at the top level, under no other
       */
      noParent: '无分类',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed: '钱包需要此分类，因此只能重命名，不能删除。',
      /**
       * Shown in the category form for the transfers category, whose name the record list does not show, so the user can change neither its name nor the fact it exists
       */
      named: '钱包需要此分类，且名称由应用决定，因此只能更改颜色和图标。',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: '无法保存分类',
    },
    categoryIconPicker: {
      /**
       * Button of the category form that opens the list of icons to choose the category's icon from. The chosen icon is shown beside it
       */
      choose: '选择',
      /**
       * Placeholder of the field searching the list of icons by their English name
       */
      search: '用英文搜索图标',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: '删除分类“{name}”？',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        '其中的所有记录和计划付款都必须移到另一个分类。请选择移到哪里。',
      /**
       * Label of the field choosing which category the records move to
       */
      destination: '移到',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: '无法删除分类',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: '账户列表',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: '管理账户',
      filter: {
        /**
         * Tooltip of an account tile. Clicking narrows the page to that one account. Holding or Shift+clicking adds it to the accounts shown
         */
        only: '仅显示此账户，长按或按住 Shift 点击可显示多个',
        /**
         * Tooltip of the only account tile the page is narrowed to, and button replacing the new account button while the page is narrowed. Both widen the page back to every account
         */
        all: '显示所有账户',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: '最新记录',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: '显示最近的记录',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: '所有账户',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: '新记录',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the box the user types text to look for in, on the records page
       */
      search: '搜索收款方或说明',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: '账户',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's categories
       */
      categories: '分类',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's labels
       */
      labels: '标签',
      /**
       * Accessible name of the control narrowing the records to money coming in or money going out
       */
      sign: '收入或支出',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which narrows to neither side. The records page starts on it
       */
      anySign: '两者',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records bringing money in
       */
      income: '收入',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records taking money out
       */
      expense: '支出',
      /**
       * Button of the records page filter putting every part of it but the span back to showing everything
       */
      clear: '清除',
    },
    colorInput: {
      /**
       * Accessible name of the colour swatch of a colour field, which opens the colour picker
       */
      choose: '选择颜色',
      /**
       * Tooltip of the button at the end of a colour field that empties it, so the default colour is used
       */
      clear: '使用默认颜色',
    },
    currencyInput: {
      /**
       * Option of the field next to the currency picker, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} 位小数',
      /**
       * Accessible name of the field next to the currency picker, setting how many decimals the amounts of that currency show
       */
      decimalsLabel: '小数位数',
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: '使用 {currency}',
    },
    rateSearchButton: {
      /**
       * Tooltip and accessible name of the button next to an exchange rate field. It opens a web search for what one unit of {from} is worth in {to}
       */
      label: '匿名查询 {from} 兑 {to} 的汇率',
    },
    recordFormModal: {
      /**
       * Title and submit button of the form when the new entry creates a debt and is a planned payment at the same time
       */
      createDebtAndPlanned: '创建债务和计划付款',
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: '转出账户',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: '转入账户',
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: '到账金额',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: '汇率',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: '必须是转账的另一方',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: '某某超市',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: '每月食品杂货',
      /**
       * Label of the field holding when a record happened
       */
      datetime: '日期和时间',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: '删除记录',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning: '此记录将在所有持有此钱包的设备上被删除。',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        '此转账的两条记录都将在所有持有此钱包的设备上被删除。',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: '无法保存记录',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: '无法删除记录',
      /**
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: '切换记录类型',
      kinds: {
        /**
         * Option of the record form field choosing the kind of record, for money coming into the wallet
         */
        income: '收入',
        /**
         * Option of the record form field choosing the kind of record, for money going out of the wallet
         */
        expense: '支出',
        /**
         * Option of the record form field choosing the kind of record, for money moving between two accounts, or in or out of the wallet without being earned or spent
         */
        transfer: '转账',
      },
      /**
       * Option of the recurrence dropdown making an entry a normal one-time entry
       */
      oneTime: '一次性',
      /**
       * Label of the field choosing the interval of a recurring entry
       */
      recurrence: '重复',
      /**
       * Option of the recurrence dropdown opening the recurrence picker, to choose how often the entry repeats
       */
      chooseRecurrence: '选择重复方式',
      /**
       * Option of the recurrence dropdown of a recurring entry, opening the recurrence picker to change how often the entry repeats
       */
      editRecurrence: '编辑重复方式',
      recurrenceFromPlanned: {
        /**
         * Description under the recurrence field when editing a record created from a planned payment, whose recurrence and auto-validation can't be changed from the record
         *
         * A link to the planned payment's page is interpolated as {page}
         */
        base: '此记录来自一笔计划付款。请在{page}更改其重复方式和自动确认',
        /**
         * Name of the link to the page of the planned payment a record was created from, interpolated in the description under the recurrence field
         */
        page: '该计划付款的页面',
      },
      /**
       * Label of the switch that lets each occurrence of a recurring payment become a record on its own once its date has passed
       */
      autoValidate: '自动确认',
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: '开始日期和时间',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp: '新的开始日期必须晚于所有已记录的付款',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: '日期和时间无效',
      /**
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: '无法使用此开始日期',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        '移动开始日期会重新安排其后的所有付款，因此它必须晚于最后一笔已记录的付款。已记录的内容不会更改。',
      /**
       * Label of the button that books the entry on a debt, and title of the modal listing the debts to pick from
       */
      linkDebt: '关联到债务',
      /**
       * Tooltip of the disabled button that books the entry on a debt, shown when the entry is a transfer, which can't be booked on a debt
       */
      linkDebtTransfer: '转账不能关联到债务',
      /**
       * Label of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebt: '新债务',
      /**
       * Tooltip of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebtTooltip: '创建新债务并将此条目关联到它',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: '债务对象：{name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: '取消关联债务',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: '编辑计划付款',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: '记录此次付款',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: '此日期已过',
      /**
       * Title of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedTitle: '余额是最新的吗？',
      /**
       * Paragraph of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedQuestion: '账户余额是否已包含这笔债务？如果没有，余额将会改变。',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt without changing the account's balance
       */
      alreadyCounted: '已计入',
      /**
       * Tooltip of the "Already counted" button of the modal asking whether the balance includes the debt
       */
      alreadyCountedTooltip: '保存债务，账户余额保持不变',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt and changes the account's balance by its amount
       */
      changeBalance: '更改余额',
      /**
       * Tooltip of the "Change the balance" button of the modal asking whether the balance includes the debt
       */
      changeBalanceTooltip: '保存债务，并按其金额更改账户余额',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        '您选择的日期已过，因此将作为普通条目记录，而不是计划付款。取消即可更改日期。',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        '此计划付款将在所有持有此钱包的设备上被删除。它已记录的条目会保留。',
    },
    recordItem: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: '来自计划付款',
    },
    recordRecurrenceModal: {
      /**
       * Title of the modal where the user chooses how often a planned payment repeats
       */
      title: '重复',
      /**
       * Label of the row choosing how many days, weeks, months or years separate two payments, as in "Every 2 months"
       */
      every: '每',
      periods: {
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few days, as in "Every 2 days"
         */
        daily: '天',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few weeks, as in "Every 2 weeks"
         */
        weekly: '周',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few months, as in "Every 2 months"
         */
        monthly: '个月',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few years, as in "Every 2 years"
         */
        yearly: '年',
      },
      /**
       * Label of the select choosing the weekdays of a weekly recurrence
       */
      weekdays: '在',
      /**
       * Option of a monthly recurrence paying on the day of the month of the start date. {day} is that day, like 15
       */
      sameDay: '每月同一天，{day} 日',
      sameWeekday: {
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the first given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        first: '每月第一个{weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the second given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        second: '每月第二个{weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the third given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        third: '每月第三个{weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the fourth given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        fourth: '每月第四个{weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the last given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        last: '每月最后一个{weekday}',
      },
      /**
       * Label of the select choosing when the recurrence stops
       */
      ending: '结束',
      endings: {
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which never stops
         */
        never: '从不',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops on a date the user picks
         */
        until: '在某个日期',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops after a number of payments the user picks
         */
        count: '在若干次付款后',
      },
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the date of the last payment of a planned payment, included
       */
      until: '最后一笔付款不晚于',
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the number of payments of a planned payment, the first one included
       */
      count: '付款次数',
      /**
       * Error shown in the recurrence modal when the date of the last payment of a planned payment comes before its start date
       */
      untilBeforeStart: '请选择晚于开始日期的日期',
      /**
       * Button closing the recurrence modal and putting the chosen recurrence in the record form
       */
      done: '完成',
    },
    plannedItem: {
      /**
       * Shown in place of the name of a planned payment that has none, which a one-off payment needs no description for
       */
      unnamed: '计划付款',
      /**
       * Shown in place of the recurrence of a planned payment that has no payment left to come
       */
      ended: '已结束',
      /**
       * Badge counting the payments of one planned payment that have come due and are waiting for the user to confirm them
       */
      waiting: '{n} 笔待处理',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: '排序',
    },
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: '退出登录？',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        '退出登录会删除此设备上的所有钱包、记录和排队中的更改。下次登录时，只有已同步到服务器的内容可用。',
      /**
       * Warning in the logout modal for an account with no paid time, which the server deletes on a date interpolated as {date}. A button below it opens the window that switches to the offline version
       */
      deletion:
        '您的账户未付费，将于 {date} 被删除，服务器上存储的所有钱包也将一并删除。若要将钱包保留在此设备上，请改为切换到离线版。',
      rotating:
        '某个钱包的密钥正在此设备上轮换。现在退出登录会损坏它。只有当您有另一台持有该钱包完整副本的受信任设备时，才能恢复。',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending: '{count} 项更改尚未上传，将会丢失。',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        '您已无权访问此设备上仍存储的 {count} 个钱包，它们将会丢失。请先保留一份副本。',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: '密钥轮换进行中...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: '密钥轮换已中断',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: '您已无权访问此钱包',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: '另一台设备上的密钥轮换进行中...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified: '由您尚未验证的人共享。请打开对方的问候链接后再使用',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          '共享者的密钥已更改。请通过新的问候链接重新验证其身份后再使用此钱包',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable: '请再向共享者发送一个问候链接，以便对方验证您的新身份',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: '打开此钱包',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: '无法打开此钱包',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: '接管密钥轮换',
        /**
         * Tooltip of the button that opens the modal to rename a wallet and change it's currency
         */
        edit: '编辑',
        /**
         * Tooltip of the button that writes a wallet to a file the user downloads, and the label of that action in the overflow menu
         */
        export: '导出',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: '复制',
        /**
         * Tooltip of the button that copies a wallet the user lost access to into a new one of their own, and the label of that action in the overflow menu
         */
        keepCopy: '保留副本',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: '由“{nickname}”与您共享',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: '创建',
      /**
       * Label of the button that submits the wallet creation form once a file was chosen, which fills the new wallet with what that file holds
       */
      import: '导入',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: '创建钱包失败',
      /**
       * Title of the error notification shown when the wallet could not be filled with what the chosen file holds
       */
      importFailed: '导入文件失败',
      /**
       * Heading of the section of the wallet creation form where a file fills the new wallet
       */
      importTitle: '导入',
      /**
       * Description under the heading of the import section of the wallet creation form, saying what choosing a file is for
       */
      importDescription: '从其他记账应用迁移，或恢复备份',
      /**
       * Name of the detected format of the chosen file, where the format is interpolated as {format} and the version of it the file was written in as {version}
       */
      formatVersion: '{format}（版本 {version}）',
      /**
       * Shown in the import box of the wallet creation form once a file is chosen, saying how many records it would add to the wallet. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '{count} 条记录',
      /**
       * Shown in the import box of the wallet creation form once a spreadsheet is chosen, saying the user picks its rows on the next page
       */
      rowsLater: '创建钱包后再选择要导入的行',
      /**
       * Tooltip of the button that forgets the chosen file, so another one can be chosen
       */
      clear: '选择其他文件',
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: '导出钱包',
      modes: {
        /**
         * Label of the tab of the export modal that exports everything in the wallet
         */
        all: '全部导出',
        /**
         * Label of the tab of the export modal that exports only the records a filter narrows the wallet to
         */
        filtered: '筛选导出',
      },
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: '钱包文件',
          /**
           * Under the wallet file choice of the export modal
           */
          description: '可由应用再次导入的完整备份',
        },
        csv: {
          /**
           * Label of the export modal's choice writing a CSV file, holding the records only
           */
          label: 'CSV',
          /**
           * Under the CSV choice of the export modal
           */
          description: '记录，可用电子表格打开',
        },
      },
      csvDescriptions: {
        /**
         * Paragraph of the export modal, shown when exporting every record of the wallet as CSV, saying what the file holds
         */
        all: '文件包含所有记录，每行一条，并写明其账户、分类和标签。与计划付款和债务的关联会丢失。',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to as CSV, saying what the file holds
         */
        filtered:
          '文件包含您在此选择的记录，每行一条，并写明其账户、分类和标签。',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: '文件包含钱包中的全部内容：所有记录、计划付款、账户、分类、标签和债务。',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to, saying what the file holds
         */
        filtered: '文件包含您在此选择的记录，以及它们涉及的所有内容。',
      },
      /**
       * Warning at the top of the export modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the file may be incomplete
       */
      incomplete:
        '此设备可能没有“{name}”的全部数据，且无法下载可能缺失的部分，因此文件可能不完整。',
      /**
       * Shown in the export modal in place of the number of records to export while the wallet is still being read
       */
      counting: '正在统计记录...',
      /**
       * Shown in the export modal, saying how many records the file would hold. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '将导出 {count} 条记录',
      /**
       * Label of the button that saves the wallet to a file
       */
      export: '导出',
      /**
       * Title of the error notification shown when the wallet could not be written to a file
       */
      failed: '导出钱包失败',
    },
    importChooserModal: {
      /**
       * Title of the modal shown in the Android app when another app opens a file with it, through "Open with" or "Share"
       */
      title: '导入文件',
      /**
       * Below the title of the modal asking which wallet to import a file into. The file's name is interpolated as {name}
       */
      description: '请选择要将“{name}”导入的钱包。',
      /**
       * Button below the list of wallets that creates a new wallet from the file
       */
      newWallet: '用此文件创建新钱包',
    },
    importDropzone: {
      /**
       * Label of the box where the user drops or chooses a file to import, in the wallet creation form and on the import page
       */
      label: '拖放或浏览文件',
      /**
       * Shown in the file import box in place of its label while the chosen file is being read. Reading a file of years of records takes a moment
       */
      reading: '正在读取文件...',
    },
    importDropzoneNote: {
      /**
       * Shown under the file import box, listing every kind of file and app we read. The list is interpolated as {formats}. Each app is spelled the way the app spells its own name
       */
      formats: '支持的格式：{formats}',
      /**
       * How an app we don't read a file from yet is named in the list of supported formats, where its name is interpolated as {format}
       */
      planned: '{format}（即将支持）',
      /**
       * Label of the link to the support page, shown under the file import box after the message saying the chosen file is of no format the app can read
       */
      support: '请求我们支持',
      failures: {
        /**
         * Shown under the file import box when no format recognises the chosen file, followed by a link to the support page
         */
        unsupported: '我们暂不支持此文件格式。',
        /**
         * Shown under the file import box when the chosen file was exported from a newer version of the app than this one
         */
        newerVersion: '此文件由更新版本的应用导出。请更新应用后再导入',
        /**
         * Shown under the file import box when the chosen file is of a format we read, but damaged, so there is nothing we can take out of it
         */
        malformed: '此文件已损坏，无法读取',
        /**
         * Shown under the file import box when the chosen file is too large for the app to read at all
         */
        tooLarge: '此文件过大，无法读取',
      },
    },
    importTemplateDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an import template. The name of the template is interpolated as {name}
       */
      title: '删除模板“{name}”？',
      /**
       * Paragraph of the modal saying what deleting an import template changes
       */
      deleting: '之前关于如何导入其文件的设置将会丢失。',
      /**
       * Title of the error notification shown when deleting the import template fails
       */
      failed: '无法删除模板',
    },
    importRowsModal: {
      /**
       * Title of the import modal, followed by the name of the current step once the chosen file is ready
       */
      title: '导入器',
      /**
       * Shown above the columns of a spreadsheet exported by the Money Manager app, pointing to its backup file, which imports with more details. ".mmbak" is the extension of that file
       */
      moneyManagerBackup:
        '此 Money Manager 表格不含周期性交易，也不含跨币种转账给账户增加的金额。请改为导入其备份文件（.mmbak），以保留全部内容。',
      steps: {
        /**
         * Title of the import modal while the user says what each column of the file holds
         */
        columns: '列',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: '账户、分类和标签',
        /**
         * Title of the import modal while the user picks the rows to import
         */
        rows: '行',
      },
      /**
       * Shown with a spinner when the import modal opens, while it gets the chosen file ready. Reading a template and the wallet's accounts, categories and labels can take a moment
       */
      preparing: '正在准备导入...',
      /**
       * Name of the current step in the title of the import modal, followed by its position. The step name is interpolated as {step}, its number as {current} and the number of steps as {total}
       */
      stepNumber: '{step}（{current}/{total}）',
      /**
       * Heading on the first step of the import modal, above the table where the user says what each column of the file holds
       */
      mappingTitle: '映射',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: '工作表',
      /**
       * Shown under the columns when a template the user saved before reads this file
       */
      templateUsed: '已用同类文件的模板读取。',
      skipped: {
        /**
         * Shown on the second step of the import modal when it opened there, because a template the user saved before read the columns
         */
        mapping: '因使用了模板，已跳过第 1 步。',
        /**
         * Shown on the third step of the import modal when it opened there, because a template the user saved before read the columns and every account, category and label
         */
        rows: '因使用了模板，已跳过第 1 步和第 2 步。',
      },
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: '自动选择分类',
      /**
       * Under the switch picking categories automatically
       */
      autoCategoriseDescription:
        '先参考您之前为同一收款方使用的分类，再按关键词判断。其他收入归入“收入”，看似购物的归入“退款”，其他支出归入“缺失”。',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: '请选择日期所在列和金额所在列。',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: '导入的账户',
      /**
       * Label of the field naming the template saved with the import
       */
      templateName: '自定义模板名称',
      /**
       * Under the template name field
       */
      templateNameDescription: '可选，便于日后识别',
      /**
       * Shown when some picked rows have no category, because the wallet has no "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      uncategorised: '为 {count} 行选择分类',
      /**
       * Label of the button going back one step
       */
      back: '上一步',
      /**
       * Label of the button going to the next step
       */
      next: '下一步',
      /**
       * Label of the button importing the picked rows. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      import: '导入 {count} 行',
      /**
       * Title of the notification shown once the rows are imported. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '已导入 {count} 行',
      /**
       * Title of the error notification shown when the file could not be read or imported
       */
      failed: '导入文件失败',
      /**
       * Title of the error notification shown when the rows were imported, but remembering how the file was read for next time failed
       */
      templateFailed: '无法记住此文件的读取方式',
      /**
       * Title of the confirmation shown when the user closes the import modal before importing
       */
      discardTitle: '放弃导入？',
      /**
       * Body of the confirmation shown when the user closes the import modal before importing
       */
      discardDescription: '您为此文件选择的列、映射和行都将丢失。',
      /**
       * Button of the confirmation that closes it and returns to the import modal
       */
      keepImporting: '继续导入',
      /**
       * Button of the confirmation that closes the import modal without importing
       */
      discard: '放弃',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Categorised, Missing, Warnings and Skipped are the names of the tabs
       */
      rowsDescription:
        '除“已跳过”外的每一行都会被导入。我们尽可能选好了分类，其余的您可以现在或稍后再改。导入前，请在“警告”中检查看起来异常的行，并在“已跳过”中检查被我们误排除的行。',
    },
    importColumns: {
      /**
       * Above the columns of the file
       */
      description:
        '我们已尝试自动选择最佳参数。请检查各列的映射是否正确。设为“忽略”的列不会被导入。',
      /**
       * Shown above a column whose file has no header, with the column's position as {position}
       */
      column: '第 {position} 列',
      roles: {
        ignore: '忽略',
        date: '日期',
        amount: '金额',
        credit: '收入金额',
        debit: '支出金额',
        payee: '收款方',
        description: '说明',
        account: '账户',
        category: '分类',
        subcategory: '子分类',
        labels: '标签',
        currency: '货币',
        kind: '收入或支出',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: '解析',
      /**
       * Heading above the switches that find the payee in the description and pick a category for each row
       */
      smartImportTitle: '智能导入选项',
      /**
       * Label of the field holding which row of the file names the columns
       */
      header: '表头行数',
      /**
       * Label of the field picking in which order the file writes dates
       */
      dateOrder: '日期格式',
      dateOrders: {
        dmy: '日在前（03.11.2026）',
        mdy: '月在前（11/03/2026）',
        ymd: '年在前（2026-11-03）',
      },
      /**
       * Label of the field picking which mark separates the cents in the file's amounts
       */
      decimal: '数字格式',
      decimals: {
        dot: '句点（1,234.50）',
        comma: '逗号（1.234,50）',
      },
      /**
       * Label of the switch that reads the payee out of the description and removes card numbers and references from it
       */
      cleanText: '将收款方与说明分开',
      /**
       * Under the switch finding the payee
       */
      cleanTextDescription:
        '将商户移到收款方字段，并从说明中去掉卡号、参考号和日期。关闭后，将直接使用上面所选的原始列作为说明，收款方为空。',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        '我们已尝试自动映射到现有项目。请检查映射是否正确。如果不存在，您可以设为新建。',
      /**
       * Heading of the accounts the file names
       */
      accounts: '账户',
      /**
       * Heading of the categories the file names
       */
      categories: '分类',
      /**
       * Heading of the labels the file names
       */
      labels: '标签',
      /**
       * Shown in place of an account name, for the rows of a file that names no account
       */
      unnamedAccount: '无账户的行',
      /**
       * Choice that creates the value in the wallet
       */
      create: '新建',
      /**
       * Choice that leaves the value out. An ignored category leaves the row to the automatic categories
       */
      ignore: '忽略',
    },
    importRows: {
      tabs: {
        categorised: '已分类',
        missing: '缺失',
        warnings: '警告',
        skipped: '已跳过',
      },
      hints: {
        categorised: '这些是根据您过去的记录和关键词选出的。如有不对，请修改。',
        missing:
          '选好分类后，该行会从此列表消失。若想稍后处理，可在记录页按“缺失”分类筛选。',
        warnings: '请查看每行的原因，并移除不想导入的行。',
        skipped: '添加您想要的行，无法读取的行除外。',
      },
      empty: {
        categorised: '还没有已分类的待导入行。',
        missing: '所有待导入行都有分类了！',
        warnings: '没有需要再看一眼的待导入行！',
        skipped: '所有行都会被导入！',
      },
      /**
       * Shown with a celebration icon under the last row of a long list
       */
      end: '到底啦！',
      /**
       * Label of the button adding every row of the skipped tab to the import
       */
      addAll: '全部加入导入',
      /**
       * Label of the button removing every row of the selected tab from the import
       */
      removeAll: '全部移出导入',
      /**
       * Accessible name of the checkbox picking a row
       */
      check: '导入此行',
      /**
       * Shown in place of the date of a row whose date could not be read
       */
      noDate: '无日期',
      statuses: {
        duplicate: '可能重复',
        imported: '已存在',
        deleted: '曾被删除',
        unreadable: '无法读取',
      },
      /**
       * Badge on a row dated in the future, imported as a planned payment that becomes a record on its date
       */
      planned: '计划中',
      /**
       * Badge on a row whose currency is not its account's
       */
      otherCurrency: '其他货币',
      /**
       * Tooltip of the badge on a row whose currency is not its account's
       */
      currencyMismatch:
        '文件中的货币与账户的货币不一致。数值将按原样导入，可能有误。',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: '编辑钱包',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: '保存',
      /**
       * Label of the field shown when the user changes the main currency of a wallet: what one unit of the new main currency, interpolated as {currency}, is worth in the previous one, interpolated as {previous}
       */
      rate: '1 {currency} 兑 {previous} 的价值',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: '重命名钱包失败',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy made by duplicating a wallet would be incomplete
       */
      title: '复制不完整的钱包？',
      /**
       * Paragraph of the duplicate modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the copy may be incomplete
       */
      incomplete:
        '此设备可能没有“{name}”的全部数据，且无法下载可能缺失的部分，因此副本可能不完整。',
      /**
       * Label of the button that duplicates the wallet despite the copy being incomplete
       */
      fork: '仍然复制',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: '共享“{name}”',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: '已知用户',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname}（版本 {version}）',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers: '请先通过问候链接将对方添加到您的已知用户。',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: '授予此已知用户所选的钱包访问权限',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: '收回此用户对钱包的访问权',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: '共享失败',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: '删除钱包',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: '退出钱包',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting: '删除“{name}”会将它及其中所有内容从此设备移除。',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        '与您共享的所有人也会失去它，并不再收到您的更改。已在设备上持有副本的人可以选择保留，对此我们无能为力。',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        '您只是移除自己对“{name}”的访问权。其所有者仍保留它，并可再次与您共享。',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: '删除失败',
    },
    walletAccessModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      titleRevoke: '撤销访问权',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user whose keys changed, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: '再次与 {nickname} 共享',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        '您取消勾选的每个人都会失去对“{name}”的访问权，它会换上新密钥。他们保留设备上已有的副本，但不再收到任何更改。',
      /**
       * Paragraph of the access modal opened by sharing again with a known user whose keys changed since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '自上次获得访问权以来，{nickname} 的密钥已更改，因此“{name}”会换上新密钥。您取消勾选的每个人都会失去访问权。',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        '请检查每位保留访问权的人的版本和验证日期。如果其中有人的版本与您验证过的不一致，请取消并通过问候链接重新验证。{more}',
      /**
       * Shown under the name of each known user in the access modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: '版本 {version}，验证于 {verifiedAt}',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: '收回所有被您取消勾选者的访问权',
      /**
       * Tooltip of the button that confirms sharing the wallet again under a new key
       */
      shareTooltip: '为钱包换上新密钥，供所有已勾选者使用',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failedRevoke: '撤销失败',
      /**
       * Title of the error notification shown when the wallet could not be shared again under a new key
       */
      failedShare: '共享失败',
    },
    walletTakeOverRotationModal: {
      /**
       * Title of the modal asking the owner to confirm taking over a key rotation another device started and never finished
       */
      title: '接管密钥轮换？',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro: '另一台设备已开始为“{name}”更换新密钥，但尚未完成。',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        '您保持勾选的每个人都会获得新密钥。请检查每个人的版本和验证日期。如果其中有人的版本与您验证过的不一致，请取消勾选：他们将失去访问权，您之后可以再次与其共享钱包。{more}',
      /**
       * Label of the button that confirms taking over the key rotation
       */
      takeOver: '接管',
      /**
       * Tooltip of the button that confirms taking over the key rotation
       */
      takeOverTooltip: '使用此设备持有的数据轮换密钥',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: '接管轮换失败',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale: '自您上次验证以来，此用户的身份已更改',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: '检查用户身份需要连接服务器',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip: '您上次为此用户选择的昵称。如果不一致，说明有问题。',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        '每次重新验证此用户，该数字都会递增。如果它减小，说明有问题。',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip: '您验证此用户此版本的日期。如果不一致，说明有问题。',
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: '移除用户？',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        '移除“{nickname}”会将其从您的已知用户中删除。您将无法再与其共享钱包，需通过新的问候链接重新验证后才能再次共享。',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        '您与“{nickname}”共享的每个钱包都会先换上新密钥，使其访问权在移除前结束。对方保留设备上已有的副本，但不再收到任何更改。钱包内容越多耗时越长，请保持此窗口打开直到完成。',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        '请检查每位保留访问权的人的版本和验证日期。如果其中有人的版本与您验证过的不一致，请先取消并通过问候链接重新验证，再移除此用户。{more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        '“{nickname}”与您共享的钱包会留在此设备上但无法使用，直到您通过新的问候链接重新验证。请勾选想从此设备移除的钱包。若保留无访问权的钱包，之后仍可复制或删除。',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: '放弃访问权并从此设备移除',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        '您的钱包仍在下载。请等待完成，以免遗漏与此用户共享的钱包。',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        '为钱包更换新密钥需要在受信任的设备上登录。请重新登录并信任此设备，才能移除此用户。',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        '为钱包更换新密钥需要连接服务器。恢复在线后即可移除此用户。',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        '您与此用户共享的某个钱包目前无法更改。请在首页查看您的钱包，然后重试。',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '正在轮换“{name}”，第 {current} 个，共 {total} 个',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '正在从此设备移除“{name}”',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '正在移除“{nickname}”',
      /**
       * Shown in the forget modal beside the progress of forgetting a known user, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '{count} 项更改等待上传',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: '移除此用户失败，对方仍是已知用户。',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        '为与此用户共享的每个钱包更换新密钥，然后将其从已知用户中移除',
    },
    shareRekeyModal: {
      /**
       * Title of the modal asking the user to give a new key to the wallets they shared with a known user whose new keys they just verified, where the name the current user gave the known user is interpolated as {nickname}
       */
      title: '再次与“{nickname}”共享',
      /**
       * Paragraph of the rekey modal explaining why the wallets need a new key, where the name the current user gave the known user is interpolated as {nickname}
       */
      intro:
        '这些钱包仍以“{nickname}”的旧密钥共享，任何持有其旧密码的人都能打开。每个钱包都会换上新密钥，供您保持勾选的所有人使用，包括“{nickname}”。钱包内容越多耗时越长，请保持此窗口打开直到完成。',
      /**
       * Paragraph of the rekey modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        '请检查每位保留访问权的人的版本和验证日期。如果其中有人的版本与您验证过的不一致，请取消并通过问候链接重新验证。{more}',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        '为钱包更换新密钥需要在受信任的设备上登录。请先重新登录并信任此设备。',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline: '为钱包更换新密钥需要连接服务器。恢复在线后即可继续。',
      /**
       * Shown in place of the confirmation when one of the wallets cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        '其中某个钱包目前无法更改。请在首页查看您的钱包，然后重试。',
      /**
       * Progress shown while a wallet is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '正在轮换“{name}”，第 {current} 个，共 {total} 个',
      /**
       * Shown in the rekey modal beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '{count} 项更改等待上传',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: '密钥轮换失败',
      /**
       * Tooltip of the button that confirms giving the wallets a new key
       */
      confirmTooltip: '为这些钱包各换上新密钥，供您保持勾选的所有人使用',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: '您的问候链接',
      description: {
        /**
         * Paragraph of the greeting link modal explaining how to hand the link over
         *
         * A link to the Naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: '请让您信任的人当面扫描此二维码，或通过{channel}把下方链接发给对方。',
        /**
         * Name of the link to the Naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
         */
        channel: '安全渠道',
      },
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: '复制链接',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: '将问候链接复制到剪贴板',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: '问候链接已复制',
      /**
       * Label of the button that opens the phone's share sheet with the greeting link, and title of that share sheet
       */
      share: '分享链接',
      /**
       * Title of the error notification shown when the phone's share sheet could not open
       */
      shareFailed: '无法分享链接',
      /**
       * Accessible name of the QR code holding the greeting link
       */
      qr: '您的问候链接二维码',
    },
    shareScanModal: {
      /**
       * Title of the modal that scans someone else's greeting link
       */
      title: '扫描问候链接',
      /**
       * Paragraph of the scanning modal explaining what to point the camera at
       */
      description: '请将相机对准您信任的人出示的二维码，或选择它的照片。',
      /**
       * Message shown when the browser has no camera interface at all, so scanning can only be done from a photo
       */
      unsupported: '此浏览器无法使用相机。请改为选择二维码的照片。',
      /**
       * Message shown when the user refused the camera permission
       */
      denied: '相机权限被拒绝。请在浏览器设置中允许，或改为选择二维码的照片。',
      /**
       * Message shown when the device has no camera to offer, or another app is holding it
       */
      unavailable: '没有可用的相机。请改为选择二维码的照片。',
      /**
       * Message shown when a QR code was read but carries something other than a greeting link
       */
      wrongCode: '该二维码不是问候链接。',
      /**
       * Message shown when the chosen photo holds no QR code we could read
       */
      noCode: '在该照片中未找到二维码。',
      /**
       * Status line shown under the camera preview while it watches for a QR code to read
       */
      scanning: '正在寻找二维码…',
      /**
       * Label of the button that picks a photo of a QR code to scan
       */
      photo: '选择照片',
    },
    navFeedback: {
      /**
       * Tooltip of the header button shown during the open beta, which opens the support page in a new tab so the user can send feedback
       */
      tooltip: '测试期间，欢迎向我们反馈！',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: '登录您的账户',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: '在此设备上退出您的账户',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: '更改语言和主题',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * A link to the Naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: '只接受您认识的人通过安全渠道传来的问候。{more}',
    },
    alertSubscription: {
      /**
       * Button of the notices about the account's paid time in the Android and iOS apps, which opens the subscription page to subscribe through Google Play or the App Store
       */
      subscribe: '订阅',
      syncReminder: {
        /**
         * Title of the notice shown on every page 3 months after a device used without an account first stored data, then once a year
         */
        title: '此设备保存着您数据的唯一副本',
        /**
         * Body of the notice shown on every page 3 months after a device used without an account first stored data, then once a year. Its buttons export every wallet and open the signup page
         */
        description:
          '若设备丢失，您的钱包也将消失。请下载备份，或创建账户，将钱包端到端加密同步到您的其他设备。',
        /**
         * Button of the notice that the device holds the only copy of its data, which exports every wallet on the device, one file each
         */
        export: '下载备份',
      },
      neverPaid: {
        /**
         * Title of the notice shown at the top of every page when the account never paid, so changes made on this device don't upload
         */
        title: '您的账户尚未激活',
        /**
         * Body of the notice shown at the top of every page when the account never paid. The day we delete the account if it still hasn't paid is interpolated as {date}
         */
        description:
          '请在 {date} 前增加时长，否则我们将删除您的账户，您会回到离线版。',
      },
      expired: {
        /**
         * Title of the notice shown at the top of every page when the paid time and the grace period after it ended, so changes made on this device don't upload. The day the paid time ended is interpolated as {date}
         */
        title: '您的时长已于 {date} 用完',
        /**
         * Body of the notice shown at the top of every page when the paid time and the grace period after it ended, so nothing syncs. The day we delete the account and the wallets it owns is interpolated as {date}
         */
        description:
          '增加时长之前，一切都不会同步。我们将在 {date} 删除您的账户及其钱包。',
      },
      readWindow: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but support lets the account download for a while so the user can get their data back
         */
        title: '您的数据已可再次访问',
        /**
         * Body of that notice. The last day the account can download is interpolated as {date}
         */
        description: '请在 {date} 前导出您的钱包，或增加时长以恢复同步。',
      },
      grace: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days
         */
        title: '您的时长已用完',
        /**
         * Body of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days. The day it stops syncing is interpolated as {date}
         */
        description: '您的账户会持续同步到 {date}。',
      },
      storageFull: {
        /**
         * Title of the notice shown at the top of every page when the account used all of its storage, so changes made on this device no longer upload
         */
        title: '您的存储空间已满',
        /**
         * Body of the notice shown at the top of every page when the account used all of its storage. Deleting data barely frees any, so only support can help
         */
        description: '给您带来不便，我们深表歉意。请联系客服以继续同步。',
        /**
         * Button of that notice, which opens the support page
         */
        action: '联系客服',
      },
      ownerStorageFull: {
        /**
         * Title of the notice shown on the pages of a wallet someone else shared with the user, when that person used all of their storage, so changes to the wallet no longer upload
         */
        title: '钱包所有者的存储空间已用完',
        /**
         * Body of that notice
         */
        description:
          '在其所有者获得更多存储空间之前，您对此钱包的更改会保留在此设备上。',
      },
    },
    copyButton: {
      /**
       * Tooltip of the button next to a value, such as an IBAN, that copies it to the clipboard
       */
      copy: '复制',
      /**
       * Tooltip of that button for a moment after it copied the value
       */
      copied: '已复制',
    },
    depositInstructionsModal: {
      /**
       * Label of the code the user has to write in the payment message or on the paper sent with cash, so we can find their payment
       */
      transactionId: '交易编号',
      /**
       * Label of the name of the bank account's holder
       */
      holder: '收款方',
      /**
       * Label of the street of the bank account holder's postal address, or of the address to send cash to
       */
      street: '街道',
      /**
       * Label of the building number of that postal address
       */
      number: '门牌号',
      /**
       * Label of the postcode of that postal address
       */
      postcode: '邮政编码',
      /**
       * Label of the city of that postal address
       */
      city: '城市',
      /**
       * Label of the country of that postal address
       */
      country: '国家',
      iban: {
        /**
         *  Tooltip of the button and title of the modal explaining how to pay a deposit by bank transfer
         */
        title: 'IBAN 付款说明',
        steps: {
          '1': '在您的网上银行中创建一笔 SEPA 转账，在瑞士则创建国内付款。',
          '2': '复制下方的信息。',
          '3': '请务必将交易编号填入附言。没有它，我们无法得知是谁付的款。',
          '4': '我们会按实际收到的金额为您的账户增加时长，并按到账当日汇率折算为 CHF。',
        },
      },
      cash: {
        /**
         * Tooltip of the button and title of the modal explaining how to pay a deposit with cash sent by mail
         */
        title: '邮寄现金说明',
        /**
         * Label of the button that prints a page to put in the envelope with the cash, showing our postal address for the envelope's window and the transaction ID
         */
        print: '打印单据',
        /**
         * Tooltip of the button that prints the slip to put in the envelope with the cash, saying which paper and envelopes it fits
         */
        printTooltip: '适用于对折或三折的 A4 纸，以及窗口在左侧或右侧的信封。',
        steps: {
          '1': '将想支付的现金金额装入信封。我们接受瑞士法郎和欧元。',
          '2': '打印下方单据，或把交易编号写在一张纸上，放入信封。如果缺少交易编号或字迹无法辨认，我们无法得知是谁付的款。',
          '3': '信封及其内容将被销毁。请勿在信封中放入其他物品。',
          '4': '请使用下方的邮寄地址寄给我们。不接受当面递交。',
          '5': '我们会按实际收到的金额为您的账户增加时长，并按到账当日汇率折算为 CHF。',
          '6': '我们无法为现金开具收据。',
        },
      },
      showAgain: '您可以在订阅页面的待处理充值中再次查看这些说明。',
    },
    depositPendingModal: {
      /**
       * Title of the modal listing the user's automatic top-ups and the ones waiting for a payment
       */
      title: '您的充值',
      /**
       * Shown at the top of the modal listing the user's deposits, above the list
       */
      description: '如需再次查看付款说明，请点击对应的现金或银行图标。',
      /**
       * Title of the error shown when a top-up could not be cancelled
       */
      cancelFailed: '无法取消充值',
    },
    depositEntry: {
      /**
       * Name of a deposit paid once, in the list of the user's deposits
       */
      oneTime: '一次性',
      /**
       * Name of a top-up paid again at an interval, in the list of the user's top-ups
       */
      recurring: '自动',
      /**
       * Badge on a one-time deposit, where the last day we keep it while no payment arrives is interpolated as {date}
       */
      expires: '{date} 到期',
      /**
       * Badge on a recurring deposit, where the day its next payment is due is interpolated as {date}
       */
      next: '下次：{date}',
      /**
       * Badge on a recurring deposit whose payment did not arrive, where the day it was due is interpolated as {date}
       */
      expired: '{date} 已到期',
      /**
       * Tooltip of the button on a Bitcoin deposit that opens its payment page again
       */
      openPaymentPage: '打开付款页面',
      status: {
        /**
         * Note on a recurring card deposit whose renewal charge failed. We try again a few times
         */
        chargeFailed: '我们无法从您的付款方式扣款。',
        /**
         * Note on a recurring bank transfer deposit whose payment did not arrive by its due day
         */
        missed: '自动付款未到账。',
        /**
         * Note on a deposit whose payment the payment provider is processing
         */
        processing: '付款正在处理中。',
        /**
         * Note on a one-time bank transfer, cash or Bitcoin deposit whose payment has not arrived yet, or on a recurring bank transfer deposit whose payment is due today
         */
        waiting: '正在等待付款到账。',
        /**
         * Note on a recurring bank transfer deposit whose first payment has not arrived yet
         */
        waitingFirst: '正在等待首笔付款到账。',
        /**
         * Note on a one-time deposit through the payment provider whose payment did not complete, such as when the user left the payment page
         */
        notReceived: '付款未到账。',
        /**
         * Note on a recurring deposit through the payment provider whose first payment did not complete, such as when the user left the payment page
         */
        firstNotReceived: '首笔付款未到账。',
      },
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the Naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: '为防止数据丢失，只能在受信任的设备上更改密码。请重新登录并勾选“{trust}”。{more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: '更改密码',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'Naito Wallet 是免费的',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining Naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: '{forever}免费。您唯一错过的是实时加密同步和共享。想要吗？创建账户，按需付费几个月都行，价格为 {price}。我们会提醒您备份、阅读安全公告，并在新版本发布时告知您。除此之外，这是整个应用里唯一会打扰您的消息。现在，尽情使用吧！',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: '永远',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      foreverTooltip: '阅读 Naito Wallet 承诺',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: '创建账户',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: '无需账户，试用 Naito Wallet',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        '在 {date} 之前，您可以无需账户使用 Naito Wallet。之后请创建账户，以保留您的钱包并在各设备间同步。',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: '时间范围',
      groups: {
        /**
         * Heading of the spans that end now, such as the last 30 days, in the span selector
         */
        durations: '时长',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: '时段',
      },
      /**
       * Name of the span covering every moment, which only the export offers
       */
      allTime: '全部时间',
      /**
       * Name of the span covering the days the user picks, in the span selector
       */
      custom: '自定义',
      /**
       * Accessible name of the field choosing the first day of a custom span
       */
      from: '开始日期',
      /**
       * Accessible name of the field choosing the last day of a custom span, which is included
       */
      to: '结束日期',
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: '更早的时段',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: '更晚的时段',
      durations: {
        /**
         * Name of a span of days ending now, where how many days it covers is interpolated as {count}. One form per plural form of the language. Keyed by Luxon's duration units, so the keys are plural
         */
        days: '最近 {count} 天',
        /**
         * Name of a span of weeks ending now, where how many weeks it covers is interpolated as {count}. One form per plural form of the language
         */
        weeks: '最近 {count} 周',
        /**
         * Name of a span of months ending now, where how many months it covers is interpolated as {count}. One form per plural form of the language
         */
        months: '最近 {count} 个月',
        /**
         * Name of a span of years ending now, where how many years it covers is interpolated as {count}. One form per plural form of the language
         */
        years: '最近 {count} 年',
      },
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: '日',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: '周',
        /**
         * Name of the calendar month as a span the list of records can cover
         */
        month: '月',
        /**
         * Name of the calendar quarter as a span the list of records can cover
         */
        quarter: '季度',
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
          current: '今天',
          /**
           * Shown when the list of records covers the day before the current one
           */
          previous: '昨天',
          /**
           * Shown when the list of records covers an earlier day, where how many days back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} 天前',
        },
        week: {
          /**
           * Shown when the list of records covers the current week
           */
          current: '本周',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: '上周',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} 周前',
        },
        month: {
          /**
           * Shown when the list of records covers the current month
           */
          current: '本月',
          /**
           * Shown when the list of records covers the month before the current one
           */
          previous: '上月',
          /**
           * Shown when the list of records covers an earlier month, where how many months back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} 个月前',
        },
        quarter: {
          /**
           * Shown when the list of records covers the current quarter
           */
          current: '本季度',
          /**
           * Shown when the list of records covers the quarter before the current one
           */
          previous: '上季度',
          /**
           * Shown when the list of records covers an earlier quarter, where how many quarters back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} 个季度前',
        },
        year: {
          /**
           * Shown when the list of records covers the current year
           */
          current: '今年',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: '去年',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} 年前',
        },
      },
    },
    statisticsBalance: {
      /**
       * Title of the chart drawing what the wallet held over the period
       */
      trend: '余额趋势',
      /**
       * Title of the chart drawing what each account held at the end of the period
       */
      perAccount: '各账户余额',
      /**
       * Shown in place of the chart drawing what each account held at the end of the period, when the filter leaves no account to draw
       */
      noAccounts: '没有可显示的账户',
    },
    statisticsCashFlow: {
      /**
       * Title of the figures and the chart comparing what came in with what went out over the period
       */
      title: '现金流',
      /**
       * Label of the money that came in over the period
       */
      income: '收入',
      /**
       * Label of the money that went out over the period
       */
      expense: '支出',
      /**
       * Title of the chart drawing what came in and what went out over the period, with the difference as a line
       */
      trend: '现金流趋势',
      /**
       * Title of the chart comparing the period with the one before it and with the same period a year ago
       */
      comparison: '对比',
      /**
       * Accessible name of the control choosing which figure the three periods are compared on
       */
      comparedOn: '对比项',
      compared: {
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what the periods were left with: what came in less what went out
         */
        net: '现金流',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what came in over the periods
         */
        income: '收入',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what went out over the periods
         */
        expense: '支出',
      },
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen
       */
      thisPeriod: '本期',
      /**
       * Name of the line of the cash flow comparison chart drawing the period before the one on screen
       */
      lastPeriod: '上期',
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen, a year earlier
       */
      lastYear: '去年',
    },
    statisticsExpenses: {
      /**
       * Title of the chart splitting the expenses of the period, which the user can open a category of
       */
      perCategory: '各分类支出',
      /**
       * Accessible name of the control choosing whether the expenses are split by category or by label
       */
      groupedBy: '分组依据',
      grouping: {
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the category each record is filed under
         */
        categories: '分类',
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the labels each record carries
         */
        labels: '标签',
      },
      /**
       * Step of the trail back to the whole period, shown before the category the user opened
       */
      everyCategory: '所有分类',
      /**
       * Step of the trail back to the whole period, shown before the label the user picked in the expenses chart split by label
       */
      everyLabel: '所有标签',
      /**
       * Title of the chart drawing what each category spent over the buckets of the period
       */
      stacks: '期间变化',
      /**
       * Title of the list of the biggest expenses of the period
       */
      highest: '最高支出',
      /**
       * Title of the chart drawing the categories that spent the most, each one on its own
       */
      main: '主要具体类别',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: '此期间没有支出',
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments of the period ahead come to, per category
       */
      payments: '下一期的付款',
      /**
       * Figure holding what every planned payment of the period ahead comes to
       */
      plannedTotal: '已计划',
      /**
       * Shown in place of the chart drawing what the planned payments of the period ahead come to, when nothing is planned for the period ahead
       */
      noPayments: '下一期没有计划',
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: '下一期末的余额',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: '现在',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead bring in
       */
      income: '计划收入',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead take out
       */
      expense: '计划支出',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts would hold once the period ahead is over
       */
      final: '期末',
    },
    statisticsReports: {
      /**
       * Title of the table holding the figures of what came in and what went out over the period
       */
      cashFlow: '现金流',
      /**
       * Column of the cash flow table of the reports, holding the records that brought money in
       */
      income: '收入',
      /**
       * Column of the cash flow table of the reports, holding the records that took money out
       */
      expense: '支出',
      /**
       * Row of the cash flow table of the reports, holding how many records brought money in and how many took it out
       */
      count: '记录',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out per day of the period, which stays a day whatever the period is
       */
      dailyAverage: '日均',
      /**
       * Row of the cash flow table of the reports, holding what one record bringing money in, and one taking it out, is worth on average
       */
      recordAverage: '每条记录',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out in total
       */
      total: '合计',
      /**
       * Figure holding what the period was left with, which is what came in less what went out
       */
      net: '现金流',
      /**
       * Title of the table holding what each category came to over the period
       */
      book: '记录簿',
      /**
       * Line of the records book table of the reports, holding what every category comes to
       */
      grandTotal: '总计',
      /**
       * Tooltip of a category row with subcategories. Tapping the row shows them
       */
      open: '展开或收起子分类',
      /**
       * Shown in the records book table of the reports in place of the income or the expenses side when no category holds anything on it
       */
      noCategories: '这一侧没有内容',
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: '删除账户“{name}”？',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: '其记录和计划付款会一并删除。',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: '无法删除账户',
    },
    labelFormModal: {
      /**
       * Placeholder of the name field of the label form
       */
      namePlaceholder: '工作',
      /**
       * Title of the error notification shown when storing the label fails
       */
      failed: '无法保存标签',
    },
    labelPicker: {
      /**
       * Shown in the dropdown of the labels field of the record form when no label has the typed name, before a preview of the label it creates and selects
       */
      create: '创建',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: '删除标签“{name}”？',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting: '它会从关联的记录和计划付款中移除。',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: '无法删除标签',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: '张三',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: '演唱会门票',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: '无法保存债务',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: '解锁用户“{username}”',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: '解锁',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: '解锁失败',
      /**
       * Tooltip of the button in the unlock modal that exports every wallet this device holds, for a user who forgot their password. The files hold only what the device downloaded, so some may be incomplete
       */
      recoverTooltip: '忘记密码了？下载此设备上您的钱包数据',
    },
    walletExportAll: {
      /**
       * Label of the button that exports every wallet on this device, once the wallets were exported. The button can't be pressed again
       */
      exported: '钱包已导出',
      /**
       * Title of the error notification shown when exporting every wallet on this device fails
       */
      failed: '导出钱包失败',
      /**
       * Title of the notification shown when the user asks to export every wallet, but this device holds none
       */
      nothing: '此设备上没有钱包',
    },
    settingsDeleteAccountModal: {
      /**
       * Notice at the top of the account deletion modal, proposing to switch to the offline version instead, which keeps the wallets on this device
       */
      offline: '想删除账户但继续离线使用应用？请改为切换到离线版！',
      /**
       * Title of the modal that confirms deleting the account
       */
      title: '删除您的账户？',
      /**
       * Item of the list of warnings in the account deletion modal, saying the deletion can't be undone
       */
      permanent: '此操作不可撤销。之后任何人都无法恢复您的账户或其钱包。',
      /**
       * Paragraph of the account deletion modal, above the button that exports every wallet. A link to the documentation about portability, named "in another app", is interpolated as {portability}
       */
      backup:
        '请先导出钱包以保留副本。您可以将它们重新导入新账户、离线使用，或{portability}使用。',
      /**
       * Name of the link to the documentation about portability, interpolated in the paragraph of the account deletion modal, which ends with "use them offline or in another app"
       */
      portability: '在其他应用中',
      /**
       * Tooltip of the link to the Naito Wallet documentation about portability
       */
      portabilityTooltip: '了解 Naito Wallet 的可移植性',
      /**
       * Label of the button in the account deletion modal that exports every wallet on this device, one file each
       */
      export: '导出所有钱包',
      /**
       * Warning in the account deletion modal after the export, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        '此设备可能没有 {names} 的全部数据，且无法下载可能缺失的部分，因此它们的文件可能不完整。',
      /**
       * Label of the button that deletes the account
       */
      delete: '删除我的账户',
    },
    subscriptionOffer: {
      /**
       * Heading of the card presenting the subscription, on the subscription page and on the paywall of the iOS app, saying there is only one plan
       */
      tagline: '统一价格',
      /**
       * Shown below the price to indicate that value added tax is included in the price
       */
      note: '含增值税',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying it includes everything the app does without an account
       */
      freeFeatures: '所有免费功能',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying the server can't read the user's data and needs no personal details
       */
      zeroTrust: '零信任，匿名',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      e2ee: '端到端加密',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      sync: '实时同步',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      share: '钱包共享',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying how much data the server stores for the account
       */
      storage: '100MB 存储空间',
      /**
       * Tooltip of the info icon beside the storage item. The icon links to the documentation explaining why 100 MB is enough storage
       */
      storageDetails: '为什么 100 MB 就够了',
    },
    subscriptionStoreOffer: {
      renewal: {
        /**
         * Paragraph under the price of the subscription in the Android app. Google requires that it says the subscription renews automatically and how to cancel it
         */
        google: '订阅会自动续订。您可随时在 Google Play 中取消。',
        /**
         * Paragraph under the price of the subscription in the iOS app. Apple requires that it says the subscription renews automatically and how to cancel it
         */
        apple:
          '订阅会自动续订。请至少在当前周期结束前 24 小时，在设备设置中取消。',
      },
      /**
       * Label of the button in the Android and iOS apps that buys the subscription
       */
      subscribe: '订阅',
      /**
       * Label of the button in the Android and iOS apps that buys the subscription when it starts with a free trial
       */
      startTrial: '开始免费试用',
      /**
       * Label of the button in the Android and iOS apps that looks for a subscription the user's Google or Apple account already holds
       */
      restore: '恢复购买',
      /**
       * Title of the error shown when the price of the subscription could not be loaded from Google Play or the App Store
       */
      productFailed: '无法加载价格',
      /**
       * Title of the error shown when buying the subscription through Google Play or the App Store failed
       */
      buyFailed: '无法完成购买',
      nothingRestored: {
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Google account
         */
        google: '您的 Google 账户下未找到订阅',
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Apple account
         */
        apple: '您的 Apple 账户下未找到订阅',
      },
    },
    subscriptionOfflineModal: {
      /**
       * Title of the modal that deletes the account and keeps its wallets on this device, to use the app without an account
       */
      title: '切换到离线版？',
    },
    subscriptionOfflineForm: {
      /**
       * Item of the list in the switch to offline modal, saying every wallet on this device stays, shared ones included, as wallets only the user has
       */
      kept: '此设备上的所有钱包都会留在这里，包括与您共享的钱包，它们将成为仅您拥有的钱包。',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account: '您的账户将被删除。您其他受信任的设备会保留各自的副本。',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        '此设备可能没有 {names} 的全部数据，且无法下载可能缺失的部分。仍可切换，以保留设备上已有的内容。',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: '切换到离线版',
    },
    settingsSupportProof: {
      /**
       * Label of the button opening the window where the user enters a code support gave them in a ticket, to prove the account is theirs
       */
      title: '向客服证明账户归属',
      /**
       * Label of the button the user presses after reading the warning about proving the account to support, to show the field for the code
       */
      continue: '我明白，继续',
      warning: {
        /**
         * Description of the warning above the form proving the account to support. Proving it lets support restore access to the data or refund paid time
         */
        description:
          'Naito One 客服只需知道哪个账户是您的，就能退还您已付的时长，或在订阅过期后让您再次下载钱包。这些情况下，客服会在工单中给您一个代码。输入它会把您的账户与该工单关联，您将不再匿名，但客服仍然看不到您的钱包。切勿输入通过其他途径得到的代码。',
      },
      /**
       * Label of the field where the user types the code support gave them
       */
      code: '客服提供的代码',
      /**
       * Label of the checkbox the user has to tick before proving the account to support
       */
      understood:
        '我明白，使用此功能会破坏账户的匿名性，但我的数据仍然只有我自己能读取。',
      /**
       * Label of the button that sends the code to prove the account to support
       */
      submit: '证明此账户是我的',
      /**
       * Notification shown once the code was accepted. Support can now see which account the ticket is about
       */
      proven: '证明已发送。请让客服人员核对。',
      /**
       * Title of the error notification when the code could not be sent
       */
      failed: '无法发送代码',
    },
    settingsBackupModal: {
      android: {
        /**
         * Title of the modal that explains Android backups before the user turns them on, in the Android app
         */
        title: 'Google 备份',
        /**
         * Paragraph of the Android backup modal saying when Android backs up and how the user gets the data back
         */
        what: 'Android 会在手机连接 Wi-Fi 充电时，大约每天将此应用的数据复制到您的 Google 账户。登录同一 Google 账户的新手机，会在设置时恢复这些数据。',
        /**
         * Paragraph of the Android backup modal saying that Google alone decides how the backup is encrypted, and pointing the user to Google's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          '备份如何存储和加密，以及谁能读取，均由 Google 决定。开启前，请阅读{help}了解其运作方式。',
        /**
         * Text of the link to Google's help page about Android backups, in the Android backup modal's encryption paragraph
         */
        help: 'Google 帮助页面',
        /**
         * Warning of the Android backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          '您需要信任 Google 和您的屏幕锁来保管此副本。它不在我们的服务条款和隐私政策范围内：适用 Google 的条款，我们无法查看、删除或恢复它。',
        /**
         * Note of the Android backup modal for phones without Google services, such as custom Android versions, which may send backups to another service
         */
        otherServices:
          '没有 Google 服务的手机可能改为备份到其他服务，采用该服务自己的加密。',
      },
      ios: {
        /**
         * Title of the modal that explains iCloud backups before the user turns them on, in the iOS app
         */
        title: 'iCloud 备份',
        /**
         * Paragraph of the iCloud backup modal saying when iOS backs up and how the user gets the data back. iOS also puts the data in backups made with a computer
         */
        what: '您的设备会在连接 Wi-Fi 充电且锁屏时，大约每天将此应用的数据复制到 iCloud，也会进入通过电脑做的备份。登录同一 Apple 账户的新设备，会在设置时恢复这些数据。',
        /**
         * Paragraph of the iCloud backup modal saying that Apple alone decides how the backup is encrypted, and pointing the user to Apple's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          '备份如何存储和加密，以及谁能读取，均由 Apple 决定。开启前，请阅读{help}了解其运作方式。',
        /**
         * Text of the link to Apple's help page about iCloud data security, in the iCloud backup modal's encryption paragraph
         */
        help: 'Apple 帮助页面',
        /**
         * Warning of the iCloud backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          '您需要信任 Apple 和您的 Apple 账户来保管此副本。它不在我们的服务条款和隐私政策范围内：适用 Apple 的条款，我们无法查看、删除或恢复它。',
      },
      /**
       * Paragraph of the backup modal saying what the backup holds. The app stores wallets on the phone without its own end-to-end encryption, and never stores the password or the keys
       */
      contents:
        '备份包含此设备所存储的钱包，不带 Naito Wallet 的端到端加密。它不包含您的密码或密钥，因此恢复后仍需要密码才能解锁账户。',
      /**
       * Button of the backup modal that turns backups on
       */
      confirm: '开启备份',
    },
    settingsPreferences: {
      /**
       * Title of the menu section that allows setting display preferences for the current device
       */
      preferences: '偏好设置',
      /**
       * Label of the setting that blurs every amount the app shows, so nobody next to the user can read them
       */
      hideAmounts: '隐藏金额',
      backup: {
        /**
         * Label of the setting, in the Android app, that lets Android copy the app's data to the user's Google account, so a new phone can restore it. Turning it on opens a modal explaining it first
         */
        android: 'Google 备份',
        /**
         * Label of the setting, in the iOS app, that lets iOS copy the app's data to the user's iCloud, so a new iPhone or iPad can restore it. Turning it on opens a modal explaining it first
         */
        ios: 'iCloud 备份',
      },
      /**
       * Label of the setting that sets the locale used specifically to display numbers
       */
      numberLocale: '数字格式区域',
      /**
       * Option of the number locale preference that formats numbers like the interface language does
       */
      defaultNumberLocale: '默认',
    },
    depositModal: {
      /**
       * Label of the field in the top-up modal choosing between a one-time and an automatic top-up
       */
      type: '类型',
      oneTime: {
        /**
         * Option of the deposit type field for a single payment
         */
        label: '一次性充值',
        /**
         * Shown under the option of the deposit type field for a single payment
         */
        description: '想付几个月都行，不会续订。',
      },
      recurring: {
        /**
         * Option of the deposit type field for a payment repeated automatically
         */
        label: '自动充值',
        /**
         * Shown under the option of the deposit type field for a payment repeated automatically
         */
        description: '按您选的间隔再次付款，可随时取消。',
      },
      /**
       * Label of the field in the deposit modal where the user enters how much to pay for a one-time deposit
       */
      amount: '金额',
      /**
       * Label of the select in the deposit modal choosing how many months pass between the payments of a recurring deposit
       */
      interval: '间隔',
      /**
       * Shown under the amount of a one-time deposit, above the day the paid time will end after the deposit. The time the amount pays for, such as "3 months", is interpolated as {added}
       */
      newExpiration: '+{added}，付费至：',
      /**
       * Shown under the interval of a recurring deposit, above the amount each payment charges. The day of the second payment is interpolated as {date}
       */
      amountBilled: '现在扣款，下次 {date}：',
      method: {
        /**
         * Label of the field in the deposit modal choosing how to pay
         */
        title: '方式',
        iban: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'IBAN',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '通过 SEPA 银行转账付款至 IBAN',
        },
        twint: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'TWINT',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '在瑞士使用 TWINT 付款',
        },
        'postfinance-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'PostFinance Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '在瑞士使用 PostFinance 账户付款',
        },
        card: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'VISA / Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '使用 VISA 或 Mastercard 付款',
        },
        btcpay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'BTCPay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '用比特币进行加密货币支付',
        },
        cash: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: '邮寄现金',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '通过邮寄向我们寄送 CHF 或 EUR 现金',
        },
      },
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when it can't make automatic top-ups
       */
      noRecurring: '不支持自动充值',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when the amount is below the minimum it takes because of its fees. The minimum, such as "CHF 10.00", is interpolated as {min}
       */
      hasMinimum: '因手续费，最低金额为 {min}',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when this server isn't set up to take it
       */
      unavailable: '不可用',
      /**
       * Shown in the top-up modal above the checkbox accepting the payment terms. We want to avoid the user loosing their account after they paid
       */
      saveCredentials: '付款前，请确保已保存您的用户名和密码。',
      acceptTerms: {
        /**
         * Label of the checkbox in the deposit modal accepting the Payment Policy and giving up the EU right of withdrawal. We credit the payment as soon as it arrives, so the user can't withdraw afterwards
         *
         * A link to the Payment Policy, named "payment terms", is interpolated as {terms}
         */
        base: '我接受{terms}，并要求立即入账，这将终止我的撤回权',
        /**
         * Name of the link to the Payment Policy, interpolated in the label of the deposit modal checkbox that starts with "I accept the payment terms"
         */
        terms: '付款条款',
      },
      /**
       * Label of the button that starts the deposit, where the name of the selected payment method is interpolated as {method}
       */
      proceed: '使用 {method} 继续',
      /**
       * Title of the error notification shown when starting a deposit failed
       */
      payFailed: '无法发起付款',
      /**
       * Shown full screen while the browser loads the payment provider's page
       */
      redirecting: '正在带您前往付款页面…',
    },
    depositResult: {
      /**
       * Shown when coming back from the payment provider after the payment failed or the user cancelled it
       */
      failed: '付款失败或已取消，未扣任何款项。',
      /**
       * Shown while waiting for the payment provider to confirm the payment
       */
      waiting: '正在等待付款确认…',
      /**
       * Shown once the payment was added to the account
       */
      credited: '已收到付款，谢谢！',
      /**
       * Shown when the payment provider didn't confirm the payment within two minutes
       */
      timeout: '付款尚未确认。如果已付款成功，稍后会显示在您的账户上。',
      /**
       * Shown when we couldn't check whether the payment arrived, for example because the server was unreachable. The payment itself may have gone through
       */
      error: '我们无法核实付款。如果已付款成功，稍后会显示在您的账户上。',
      /**
       * Shown when coming back from the Bitcoin payment page. We credit the payment once the Bitcoin network confirms it, which usually takes up to an hour
       */
      btcpay: '比特币网络确认后，您的付款会显示在账户上，通常在一小时内。',
      /**
       * Label of the button that opens the print dialog, where the user can save the payment confirmation as a PDF
       */
      save: '保存为 PDF',
      receipt: {
        /**
         * Shown under the notice when the app couldn't confirm a card, TWINT or PostFinance Pay payment. {support} is a link to the support form, with the text of `support`
         */
        base: '出于技术原因，您之后无法在应用中获取收据。如需收据，请联系{support}。',
        /**
         * Text of the link to the support form, inside `base`
         */
        support: '我们的客服',
      },
      /**
       * Title of the printed payment confirmation
       */
      printName: 'Naito Wallet 付款确认',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'Naito Wallet 付款确认 {date}',
    },
    depositConfirmation: {
      /**
       * Label of the code identifying the payment, shown on the payment confirmation
       */
      transactionId: '交易编号',
      /**
       * Label of the date and time the payment was received
       */
      date: '日期',
      /**
       * Label of the amount paid, in Swiss Francs
       */
      amount: '金额',
      /**
       * Label of the price of one month of subscription when the user paid
       */
      monthlyPrice: '每月价格',
      /**
       * Label of how much subscription time the payment adds, such as "3 months"
       */
      time: '已付时长',
      /**
       * Label of how often an automatic top-up charges the user again
       */
      renews: '续订',
      /**
       * How often an automatic top-up charges the user again. {interval} is a duration, such as "3 months"
       */
      renewsEvery: '每 {interval}',
      /**
       * Label of the dates the payment pays for
       */
      period: '付费期间',
      /**
       * The dates the payment pays for. {from} and {to} are dates
       */
      periodRange: '{from} 至 {to}',
      /**
       * Label of who received the payment: name, postal address and email
       */
      payee: '收款方',
    },
  },
} as const
