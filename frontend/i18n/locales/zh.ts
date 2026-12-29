export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'naito Wallet',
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
    /**
     * Message for a date of a record that comes after the current moment. Only planned payments can be in the future
     */
    notFuture: '不能是未来的日期',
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
     * Shown when signing up during the open beta once every seat of it is taken. {date} is the launch date, when the open beta ends and signing up opens again
     */
    openBetaFull:
      '很抱歉，公开测试的名额已满。请在 {date} naito Wallet 正式上线时再来！',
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
     * Shown when creating an API key from a device that hasn't yet received a wallet's new key, after the wallet's key changed on another device. Trying again a moment later works
     */
    apiKeyStaleGrant: '某个钱包的密钥已更改，此设备仍在同步。请稍后再试。',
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
     * Shown as an error when the server refuses to share a wallet, change the password or replace a wallet's key, because the account has no time paid. Also shown in the modals that unshare or rotate wallets, as the reason their confirmation is disabled. The grace period after the paid time ends doesn't count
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
    /**
     * Shown when the API keys couldn't be loaded, as the title of an error toast and in place of their list
     */
    apiKeysLoadFailed: '无法加载 API 密钥',
    /**
     * Shown while the device has no network, in place of the list of API keys, and as the tooltip of a disabled control that needs the server, such as the button adding paid time to the account
     */
    unavailableOffline: '离线时不可用',
    tabs: {
      /**
       * Tab of the items still running or starting later, such as the planned payments with a payment to come or waiting for approval, or the budgets not over yet
       */
      active: '进行中',
      /**
       * Tab of the items that are over, such as the planned payments with nothing left to come or approve, or the budgets whose last period is over
       */
      ended: '已结束',
    },
    /**
     * Shown in place of the date of an imported row whose date could not be read
     */
    noDate: '无日期',
    /**
     * Label of the username field in the login and signup forms, and of the disabled field showing it in the settings
     */
    username: '用户名',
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
       * What a debt that is settled or was closed says, in the debts list. The payee's name is interpolated as {payee}
       */
      closed: '已与{payee}结清',
    },
    translationNotice: {
      /**
       * Title of the toast shown when the app opens or switches to a language no native speaker has proofread yet
       */
      title: '翻译审校中',
      /**
       * Body of that toast
       */
      description:
        '母语人士正在审校此语言，很快会更新。对于翻译不佳之处，我们深表歉意。',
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
        '直到 {date}，欢迎通过左上角的反馈按钮报告问题或留下意见。祝您使用 naito Wallet 愉快！',
      /**
       * Title of the toast shown once after signing up during the open beta, to an account that got free months
       */
      seatTitle: '感谢您成为我们最早的测试者之一！',
      /**
       * Body of the toast shown once after signing up during the open beta, to an account that got free months. The feedback button is a square icon button at the top of the screen, which opens the support page. {n} is how many months the account got for free, {date} is when the open beta ends
       */
      seatDescription:
        '作为感谢，您的账户可免费使用 {n} 个月。在 {date} 之前，欢迎通过左上角的反馈按钮报告问题或留下意见。',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'naito Wallet {version} 已发布',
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
    /**
     * Tooltip of the link to the naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip: '如何安全地共享钱包：安全渠道',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'naito Wallet 在浏览器中加密您的数据，因此需要 JavaScript。请为此网站启用它。',
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: '更多操作',
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee: '是否也将“{payee}”的其他 {count} 条记录设为“{category}”？',
    /**
     * Offer shown after the user picks a category for a record, when planned payments of the same {payee}, with money going the same way, would take {category} too. {what} is `plannedPayments`, or `recordsAndPlanned` when other records would too
     */
    samePayeeAlso: '是否也将来自“{payee}”的{what}设为“{category}”？',
    /**
     * In `samePayeeAlso`, the other records that would take the category. The number is interpolated as {count}
     */
    otherRecords: '其他 {count} 条记录',
    /**
     * In `samePayeeAlso`, the planned payments that would take the category. The number is interpolated as {count}
     */
    plannedPayments: '{count} 笔计划付款',
    /**
     * In `samePayeeAlso`, when both other records and planned payments would take the category. {records} is `otherRecords`, {planned} is `plannedPayments`
     */
    recordsAndPlanned: '{records}和{planned}',
    /**
     * Offer shown after the user changed the spelling of a payee in the record form. Accepting renames {from} to {to} on the {count} other records, planned payments and debts spelled {from}, whatever the case, accents and punctuation. When {to} is {from} without its store number, the entries with other store numbers count too
     */
    renameSamePayee: '是否也将其他 {count} 个条目中的“{from}”改为“{to}”？',
    /**
     * Button accepting the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    acceptSamePayee: '是',
    /**
     * Button dismissing the offer to give the picked category, or the new spelling, to the other records of the same payee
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
        '请创建账户或登录以继续使用 naito Wallet。您的钱包将转入您的账户，您也可以恢复它们并停止使用本应用。',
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
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      title: '此订阅属于另一个账户',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      description:
        '您的商店账户已在为另一个 naito Wallet 账户付费。请登录那个账户，或使用另一个商店账户订阅。',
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
      paymentMethodNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        title: '您的付款方式可能仍被保存',
        /**
         * Description of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        description:
          '您的账户已删除，但我们未能删除为定期付款保存的付款方式。我们会继续尝试。如需确保不再被扣款，请联系我们。',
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
       * Link at the end of the new version toast's description that opens the list of changes on the naito.one website, in a new tab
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
    inAppBrowser: {
      /**
       * Title of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app, which show links in a browser of their own. It stays until the user dismisses it
       */
      title: '请在浏览器中打开 naito Wallet',
      /**
       * Description of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app. The menu is the one of that app, usually three dots in a corner of the screen
       */
      description:
        '此页面是在其他应用内打开的，您在这里输入的内容可能会丢失，也不会出现在您的浏览器中。请通过角落里的菜单在浏览器中打开。',
      /**
       * Button of the in-app browser toast that opens this page in the user's browser. Only shown on Android
       */
      open: '在浏览器中打开',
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
    walletRotating: {
      /**
       * Title of the toast shown when the user opens a wallet whose key is being replaced, on this device or another. The user is sent to the wallets overview at the same time
       */
      title: '此钱包正在更换新密钥',
      /**
       * Description of the toast shown when the user opens a wallet whose key is being replaced. The user is sent to the wallets overview at the same time
       */
      description: '更换完成后即可再次打开。',
    },
    rotationsResumed: {
      /**
       * Title of the toast shown at startup when this device continues replacing the key of wallets, which a previous visit left unfinished, such as after a reload during a password change. It goes away once every replacement is done
       */
      title: '继续为钱包更换密钥',
      /**
       * Description of the toast shown at startup when this device continues replacing the key of wallets a previous visit left unfinished. It goes away once every replacement is done
       */
      description:
        '此设备为钱包更换新密钥的过程中断。请保持应用打开，直到完成为止。',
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
    budgetNotFound: {
      /**
       * Title of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      title: '此预算不存在',
      /**
       * Description of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      description: '它可能已被删除，或链接有误。请改为从钱包的预算列表中打开。',
    },
    /**
     * Placeholder and accessible name of the box the user types text to look for in, on the records and statistics pages
     */
    searchRecords: '搜索收款方或说明',
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: '搜索',
    /**
     * Placeholder of a search field that narrows a list to what matches it, and offers to create an item named after the search when nothing matches
     */
    searchOrCreate: '搜索或创建',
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
     * Label of the button that drops something for good without saving it: the changes of a form, an import, or an Apple Pay payment
     */
    discard: '放弃',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      '仅当另一台设备已丢失时才接管。如果它仍在更换密钥，请等待它完成。接管只会保留此设备持有的内容，以及它仍能从服务器打开的内容。只存在于另一台设备上的更改将永久丢失。{more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      '我明白，只存在于另一台设备上的更改，以及已有新密钥但不在此设备上的数据行，将永久丢失',
    /**
     * Shown in every modal whose confirmation gives wallets a new key, such as revoking access, forgetting a user or changing the password. Re-encrypting a wallet's rows takes longer the more it holds, and closing the app stops it until it is resumed
     */
    rotationDuration:
      '钱包里的内容越多，更换新密钥所需的时间就越长，请保持打开直到完成。',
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
       * Access level that lets a known user see a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: '可查看',
      /**
       * Access level that lets a known user see and change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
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
     * Name of every link to the naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: '了解更多',
    /**
     * Tooltip of every link to the naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: '检查已知用户',
    /**
     * Tooltip of the link to the naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: '密钥更换',
    /**
     * Tooltip of the link to the naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: '无法找回密码',
    /**
     * Name of the link to the naito.one Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: '服务条款',
    /**
     * Name of the link to the naito.one Privacy Policy, in the signup form and in the list of links on the settings page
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
     * Button opening the form of a new budget, and title of that form
     */
    createBudget: '创建预算',
    /**
     * Button opening the form of an existing budget, and title of that form
     */
    editBudget: '编辑预算',
    /**
     * Name of a budget counting every expense, when the user gave it no name and it has no category or label
     */
    allExpenses: '全部支出',
    /**
     * Name of a budget counting every income, when the user gave it no name and it has no category or label
     */
    allIncome: '全部收入',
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
     * Shown in the record list in place of the category of a transfer sending money to another of the user's wallets, named {wallet}
     */
    transferToWallet: '转账至“{wallet}”',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another of the user's wallets, named {wallet}
     */
    transferFromWallet: '来自“{wallet}”的转账',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferToOtherWallet: '转账至其他钱包',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferFromOtherWallet: '来自其他钱包的转账',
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
     * Label of the field naming who the money goes to: in the record form while the entry takes money out, and on a debt while I owe the person, in the debt form, the record form and the split picker. Also names that field wherever the direction isn't known: the column role of an import, the preview of a cleaned payee, and the search field
     */
    payee: '收款方',
    /**
     * Label of the field naming who the money comes from: in the record form while the entry brings money in, and on a debt while the person owes me, in the debt form, the record form and the split picker
     */
    payer: '付款方',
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
    plannedTip: {
      /**
       * Title of the tip shown after the user saved their first planned payment, pointing at the menu entry that lists them
       */
      title: '已保存在“计划付款”下',
      /**
       * Text of the tip on the "Planned payments" menu entry. Validating turns one occurrence of the planned payment into a record
       */
      body: '您确认后它就会变成一条记录；开启“自动确认”后则会自动生成。',
    },
    paymentsRecorded: {
      /**
       * Title of the notification shown when the iPhone app opens and records the Apple Pay transactions the Shortcuts automation queued since. The count is interpolated as {n}, and the name of the wallet they were recorded in as {wallet}
       */
      title: '您离开期间，已在“{wallet}”中记录 {n} 笔 Apple Pay 交易',
      /**
       * Button of that notification, opening the records page filtered to the recorded transactions
       */
      show: '查看',
    },
    paymentsTip: {
      /**
       * Title of the notification shown once in the iPhone app, after the user typed an expense by hand, suggesting the Apple Pay automation
       */
      title: 'Apple Pay 自动化',
      /**
       * Text of the notification suggesting the Apple Pay automation
       */
      description: '借助快捷指令，可将 Apple Pay 交易自动录入 naito Wallet。',
      /**
       * Button of that notification, opening the Apple Pay section of the settings
       */
      setUp: '去设置',
    },
    categoriesLabelsTip: {
      /**
       * Title of the tip shown the first time the user opens the categories page or the labels page
       */
      title: '分类和标签',
      /**
       * Text of the tip on the categories and labels pages. A record has one category and any number of labels
       */
      body: '分类用于归整记录。标签则可以跨分类跟随记录，比如一次旅行、一个项目或一种习惯。',
    },
    demo: {
      kinds: {
        /**
         * Name of a demo wallet of made-up personal finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        personal: '个人',
        /**
         * Name of a demo wallet of a small business's made-up finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        business: '小型企业',
      },
      /**
       * Title of the error toast shown when a demo wallet could not be created
       */
      failed: '无法创建演示钱包',
    },
  },
  categories: {
    required: {
      /**
       * Name of the category of transfers between accounts
       */
      transfers: '转账',
      /**
       * Name of the category of opening balances and balance corrections
       */
      adjustments: '调整',
      /**
       * Name of the category of debt records where money leaves the wallet, such as lending or repaying
       */
      loanInterests: '贷款、利息',
      /**
       * Name of the category of debt records where money arrives, such as borrowing or being repaid
       */
      lendingRenting: '借入、租出',
      /**
       * Name of the category of records nobody categorised yet, such as imported ones
       */
      missing: '未分类',
    },
    personal: {
      /**
       * Name of a category, at the root of the tree
       */
      foodDrinks: '餐饮',
      /**
       * Name of a category, under "Food, drinks"
       */
      barCafe: '酒吧、咖啡馆',
      /**
       * Name of a category, under "Food, drinks"
       */
      groceries: '日常采购',
      /**
       * Name of a category, under "Food, drinks"
       */
      restaurantFastFood: '餐厅、快餐',
      /**
       * Name of a category, at the root of the tree
       */
      shopping: '购物',
      /**
       * Name of a category, under "Shopping"
       */
      clothesShoes: '服饰、鞋靴',
      /**
       * Name of a category, under "Shopping"
       */
      electronicsAccessories: '电子产品、配件',
      /**
       * Name of a category, under "Shopping"
       */
      homeGarden: '家居、园艺',
      /**
       * Name of a category, under "Shopping"
       */
      petsAnimals: '宠物、动物',
      /**
       * Name of a category, under "Shopping"
       */
      stationeryTools: '文具、工具',
      /**
       * Name of a category, at the root of the tree
       */
      housing: '住房',
      /**
       * Name of a category, under "Housing"
       */
      energyUtilities: '能源、水电',
      /**
       * Name of a category, under "Housing"
       */
      maintenanceRepairs: '维护、维修',
      /**
       * Name of a category, under "Housing"
       */
      mortgage: '房贷',
      /**
       * Name of a category, under "Housing"
       */
      propertyInsurance: '财产保险',
      /**
       * Name of a category, under "Housing"
       */
      rent: '房租',
      /**
       * Name of a category, under "Housing"
       */
      services: '服务',
      /**
       * Name of a category, at the root of the tree
       */
      transportation: '交通',
      /**
       * Name of a category, under "Transportation"
       */
      businessTrips: '出差',
      /**
       * Name of a category, under "Transportation"
       */
      longDistance: '长途',
      /**
       * Name of a category, under "Transportation"
       */
      publicTransport: '公共交通',
      /**
       * Name of a category, under "Transportation"
       */
      taxi: '出租车',
      /**
       * Name of a category, at the root of the tree
       */
      vehicle: '车辆',
      /**
       * Name of a category, under "Vehicle"
       */
      fuelElectricity: '燃油、电费',
      /**
       * Name of a category, under "Vehicle"
       */
      leasing: '租赁',
      /**
       * Name of a category, under "Vehicle"
       */
      parking: '停车',
      /**
       * Name of a category, under "Vehicle"
       */
      rentals: '租车',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleInsurance: '车辆保险',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleMaintenance: '车辆保养',
      /**
       * Name of a category, at the root of the tree
       */
      lifeEntertainment: '生活、娱乐',
      /**
       * Name of a category, under "Life, entertainement"
       */
      activeSportFitness: '运动、健身',
      /**
       * Name of a category, under "Life, entertainement"
       */
      booksAudioSubscriptions: '图书、音频、订阅',
      /**
       * Name of a category, under "Life, entertainement"
       */
      charityGifts: '慈善、礼品',
      /**
       * Name of a category, under "Life, entertainement"
       */
      cultureSportEvents: '文化、体育活动',
      /**
       * Name of a category, under "Life, entertainement"
       */
      educationDevelopment: '教育、进修',
      /**
       * Name of a category, under "Life, entertainement"
       */
      healthCareDoctor: '医疗保健',
      /**
       * Name of a category, under "Life, entertainement"
       */
      hobbies: '兴趣爱好',
      /**
       * Name of a category, under "Life, entertainement"
       */
      holidayTripsHotels: '假期、旅行、酒店',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lifeEvents: '人生大事',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lotteryGambling: '彩票、博彩',
      /**
       * Name of a category, under "Life, entertainement"
       */
      tvStreaming: '电视、流媒体',
      /**
       * Name of a category, under "Life, entertainement"
       */
      wellnessBeauty: '养生、美容',
      /**
       * Name of a category, at the root of the tree
       */
      communicationPc: '通信、电脑',
      /**
       * Name of a category, under "Communication, PC"
       */
      internet: '网络',
      /**
       * Name of a category, under "Communication, PC"
       */
      phoneCellPhone: '电话、手机',
      /**
       * Name of a category, under "Communication, PC"
       */
      postalServices: '邮政服务',
      /**
       * Name of a category, under "Communication, PC"
       */
      softwareAppsGames: '软件、应用、游戏',
      /**
       * Name of a category, at the root of the tree
       */
      financialExpenses: '财务支出',
      /**
       * Name of a category, under "Financial expenses"
       */
      advisory: '咨询',
      /**
       * Name of a category, under "Financial expenses"
       */
      chargesFees: '手续费、费用',
      /**
       * Name of a category, under "Financial expenses"
       */
      fines: '罚款',
      /**
       * Name of a category, under "Financial expenses"
       */
      insurances: '保险',
      /**
       * Name of a category, under "Financial expenses"
       */
      taxes: '税费',
      /**
       * Name of a category, at the root of the tree
       */
      investments: '投资',
      /**
       * Name of a category, under "Investments"
       */
      collections: '收藏品',
      /**
       * Name of a category, under "Investments"
       */
      financialInvestments: '金融投资',
      /**
       * Name of a category, under "Investments"
       */
      realty: '不动产',
      /**
       * Name of a category, under "Investments"
       */
      savings: '储蓄',
      /**
       * Name of a category, under "Investments"
       */
      vehiclesChattels: '车辆、动产',
      /**
       * Name of a category, at the root of the tree
       */
      income: '收入',
      /**
       * Name of a category, under "Income"
       */
      checksCoupons: '支票、优惠券',
      /**
       * Name of a category, under "Income"
       */
      duesGrants: '会费、补助',
      /**
       * Name of a category, under "Income"
       */
      gifts: '礼金',
      /**
       * Name of a category, under "Income"
       */
      interestsDividends: '利息、股息',
      /**
       * Name of a category, under "Income"
       */
      incomeLotteryGambling: '彩票、博彩',
      /**
       * Name of a category, under "Income"
       */
      refunds: '退款（税款、购物）',
      /**
       * Name of a category, under "Income"
       */
      rentalIncome: '租金收入',
      /**
       * Name of a category, under "Income"
       */
      sale: '出售',
      /**
       * Name of a category, under "Income"
       */
      wageInvoices: '工资、发票',
      /**
       * Name of a category, at the root of the tree
       */
      others: '其他',
    },
    business: {
      /**
       * Name of a category, at the root of the tree
       */
      salesRevenue: '销售收入',
      /**
       * Name of a category, under "Sales revenue"
       */
      products: '产品',
      /**
       * Name of a category, under "Sales revenue"
       */
      services: '服务',
      /**
       * Name of a category, at the root of the tree
       */
      otherRevenue: '其他收入',
      /**
       * Name of a category, under "Other revenue"
       */
      interestCapitalGains: '利息、资本收益',
      /**
       * Name of a category, under "Other revenue"
       */
      miscellaneousRevenue: '杂项收入',
      /**
       * Name of a category, under "Other revenue"
       */
      refunds: '退款（税款）',
      /**
       * Name of a category, at the root of the tree
       */
      newFunding: '新增资金',
      /**
       * Name of a category, under "New funding"
       */
      newEquityInvestments: '新增股权投资',
      /**
       * Name of a category, under "New funding"
       */
      newNotesBonds: '新增票据、债券',
      /**
       * Name of a category, at the root of the tree
       */
      spaceEquipment: '场地、设备',
      /**
       * Name of a category, under "Space, equipment"
       */
      equipmentRent: '设备租赁',
      /**
       * Name of a category, under "Space, equipment"
       */
      repairsMaintenance: '维修、保养',
      /**
       * Name of a category, under "Space, equipment"
       */
      spaceRent: '场地租金',
      /**
       * Name of a category, under "Space, equipment"
       */
      utilities: '水电费',
      /**
       * Name of a category, at the root of the tree
       */
      payrollTravel: '薪酬、差旅',
      /**
       * Name of a category, under "Payroll, travel"
       */
      contractors: '外包人员',
      /**
       * Name of a category, under "Payroll, travel"
       */
      educationTeamEvents: '培训、团队活动',
      /**
       * Name of a category, under "Payroll, travel"
       */
      employees: '员工',
      /**
       * Name of a category, under "Payroll, travel"
       */
      travelExpenses: '差旅费',
      /**
       * Name of a category, at the root of the tree
       */
      inventoryPurchase: '库存采购',
      /**
       * Name of a category, under "Inventory purchase"
       */
      goodsForSale: '待售商品',
      /**
       * Name of a category, under "Inventory purchase"
       */
      material: '材料',
      /**
       * Name of a category, under "Inventory purchase"
       */
      otherSupplies: '其他物资',
      /**
       * Name of a category, under "Inventory purchase"
       */
      parts: '零部件',
      /**
       * Name of a category, at the root of the tree
       */
      operationalServices: '运营服务',
      /**
       * Name of a category, under "Operational services"
       */
      customerServices: '客户服务',
      /**
       * Name of a category, under "Operational services"
       */
      logisticsServices: '物流服务',
      /**
       * Name of a category, under "Operational services"
       */
      marketingSalesServices: '营销、销售服务',
      /**
       * Name of a category, under "Operational services"
       */
      operationsComputingServices: '运维、计算服务',
      /**
       * Name of a category, under "Operational services"
       */
      otherKeyServices: '其他关键服务',
      /**
       * Name of a category, at the root of the tree
       */
      otherBillsCharges: '其他账单、费用',
      /**
       * Name of a category, under "Other bills, charges"
       */
      accountingLegalServices: '会计、法律服务',
      /**
       * Name of a category, under "Other bills, charges"
       */
      interestChargesInsurance: '利息、手续费、保险',
      /**
       * Name of a category, under "Other bills, charges"
       */
      otherAdminExpenses: '其他行政支出',
      /**
       * Name of a category, under "Other bills, charges"
       */
      softwareTelecom: '软件、电信',
      /**
       * Name of a category, under "Other bills, charges"
       */
      taxes: '税费',
      /**
       * Name of a category, at the root of the tree
       */
      loansRepayment: '贷款还款',
      /**
       * Name of a category, under "Loans repayment"
       */
      notesBonds: '票据、债券',
      /**
       * Name of a category, at the root of the tree
       */
      assetsPurchase: '资产购置',
      /**
       * Name of a category, under "Assets purchase"
       */
      equipmentTools: '设备、工具',
      /**
       * Name of a category, under "Assets purchase"
       */
      informationTechnology: '信息技术',
      /**
       * Name of a category, under "Assets purchase"
       */
      licences: '许可证',
      /**
       * Name of a category, under "Assets purchase"
       */
      machinesVehicles: '机器、车辆',
      /**
       * Name of a category, under "Assets purchase"
       */
      propertyFurniture: '房产、家具',
    },
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: '登录',
      /**
       * Description search engines and link previews show for the login page. About 155 characters at most, since longer ones are cut
       */
      description:
        '登录后，可在您的设备之间以及与共享对象同步钱包。端到端加密，除您之外无人能读取，我们也不例外。',
      form: {
        /**
         * Label of the password field in the login and signup forms
         */
        password: '密码',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: '信任此设备',
        /**
         * Tooltip of the link to the naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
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
      /**
       * Description search engines and link previews show for the signup page. About 155 characters at most, since longer ones are cut
       */
      description:
        '创建账户无需姓名、邮箱或手机号。同步并共享您的钱包，端到端加密，数据存储在瑞士。',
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
         * A link to the naito Wallet documentation about it, named "Learn more", is interpolated as {more}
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
       * Title of the home page in search results, link previews and the browser tab. About 60 characters at most, since longer ones are cut
       */
      searchTitle: 'naito Wallet：私密预算应用，无需银行登录',
      /**
       * Description search engines and link previews show for the home page. About 155 characters at most, since longer ones are cut
       */
      description:
        '私密的预算与支出记账应用，无需银行登录，无 AI，无广告。导入银行文件，管理与朋友之间的债务。可在浏览器中免费使用。',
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
      tip: {
        /**
         * Title of the tip on the only wallet of the home page, shown once the user has their first wallet
         */
        title: '您的第一个钱包',
        /**
         * Text of the tip on the only wallet of the home page, inviting the user to open it
         */
        body: '恭喜您拥有第一个钱包！打开它即可添加账户。',
      },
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
      apiAccess: {
        /**
         * Heading of the share page's section about API keys, which let the user's own programs read or write some of their wallets
         */
        title: 'API 访问',
        /**
         * Shown under the heading of the API access section
         */
        description: '让外部程序与 naito Wallet 交互',
        /**
         * Label of the button that opens the page managing API keys
         */
        manage: '管理 API 密钥',
        /**
         * Tooltip and accessible name of the switch left of the button managing API keys. The switch turns API access on for this device. Turning it on opens a modal explaining API access first. Turning it off revokes every key
         */
        enable: '启用 API 访问',
      },
    },
    'share-api': {
      /**
       * Title of the page that manages API keys, which let a program of the user read or write some of their wallets
       */
      'share-api': 'API 密钥',
      /**
       * Shown under the title of the API keys page
       */
      description:
        '仅限高级用户。为每个需要访问您部分钱包的外部程序创建一个密钥。请移除不再使用的密钥，以保护您的数据安全',
      /**
       * Shown instead of the list of API keys when the user has none
       */
      empty: '还没有 API 密钥',
      /**
       * Label of the button that opens the modal creating an API key
       */
      create: '创建 API 密钥',
      /**
       * Shown under an API key's name, with when a program last used it. {date} is a date and time
       */
      lastUsed: '上次使用：{date}',
      /**
       * Shown under an API key's name when no program used it yet
       */
      neverUsed: '从未使用',
      /**
       * Warning on an API key that can no longer reach some of its wallets, because their key was replaced. Shown in place of when the key was last used
       */
      lost: '部分钱包已无法访问。请创建新密钥',
      /**
       * Name shown for an API key whose details can't be decrypted, which only happens if the server tampered with them
       */
      unreadable: '无法读取的密钥',
      /**
       * Label of the icon button that revokes an API key
       */
      revoke: '撤销',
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
       * Notice under the card presenting the subscription, saying what naito Wallet is not. Its name can be mistaken for a payment or cryptocurrency wallet
       */
      disclaimer:
        'naito Wallet 是一款记录资金的工具。它不是银行、支付服务或加密货币钱包，也从不持有或转移资金。它显示的内容不构成任何财务建议。',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip: '停止付费并删除账户。您的钱包会保留在此设备上',
      status: {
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
       * Button under the account's state on the subscription page, shown while the user has automatic top-ups or pending payments. It opens their list
       */
      pending: '自动充值和待处理充值',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: '无法加载您的充值',
      cancelledInStore: {
        /**
         * Alert on the subscription page, when the user cancelled their Google Play subscription. It still pays until its end
         */
        google: '您的 Google Play 订阅已取消，不会再续订。',
        /**
         * Alert on the subscription page, when the user cancelled their App Store subscription. It still pays until its end
         */
        apple: '您的 App Store 订阅已取消，不会再续订。',
      },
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
       * Name of the link to the naito.one Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: '服务条款',
      /**
       * Name of the link to the naito.one Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: '隐私政策',
      /**
       * Name of the link to the naito.one Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: '应用商店订阅政策',
      /**
       * Name of the link to the naito.one support page, at the bottom of the paywall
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
         * Heading of the section of the settings page that lists the pages of the naito.one website: documentation, support and legal documents
         */
        title: '帮助与法律',
        /**
         * Name of the link to the naito Wallet documentation, in the list of links on the settings page
         */
        docs: '文档',
        /**
         * Name of the link to the naito.one support page, in the list of links on the settings page
         */
        support: '支持',
        /**
         * Name of the link to the naito.one Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: '付款政策',
        /**
         * Name of the link to the naito.one Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: '应用商店订阅政策',
        /**
         * Name of the link to the naito.one legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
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
           * Shown under the disabled username field of the change password form
           */
          usernameHelp: '用户名无法更改',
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
            '我明白，如果此设备在更换密钥期间丢失，即使我记得密码，也会失去对所有数据的访问，除非另一台受信任的设备离线保存了这些数据。中断的密钥更换随时可以继续。',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          '更改密码需要在受信任的设备上登录。请重新登录并信任此设备。',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating: '某个钱包的密钥正在更换。请等待完成后再更改密码。',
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
        takingOver: '正在接管“{name}”的密钥更换...',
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
           * Paragraph of the password change confirmation, shown when API access is on. The password change deletes every API key, because someone who knew the old password could have created one
           */
          apiKeys:
            '您的 API 密钥将被删除，因为任何知道旧密码的人都可能创建过密钥。之后请在“共享”页面创建新密钥。',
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
            '另一台设备已开始为 {names} 更换密钥但尚未完成。更改密码会先接管这次密钥更换。',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            '另一台设备正在为钱包 {ids} 更换密钥，而此设备没有存储它们。在那台设备完成之前，它们会保持锁定。',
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
      /**
       * Shown under the title of the records page in place of its dates when the page shows records of all time
       */
      allTime: '全部时间',
      /**
       * Button at the bottom of the filter sheet of the records page, which opens the export modal for the records the page shows
       */
      export: '导出可见记录',
      /**
       * Title of the alert shown on the records page after an import, until the user closes it. The number of rows imported is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '已导入 {count} 行',
      /**
       * In the alert shown after an import, when some imported rows got no category, so they went under the "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedMissing: '无法为其中 {count} 行选择分类。',
      /**
       * In the alert shown after an import, when some imported rows are transfers whose other account the file doesn't name, so they went to "Outside", meaning out of the wallet. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedOutside:
        '{count} 笔转账转到了钱包之外。如果它们转入了您的其他账户，请编辑这些记录以选择账户。',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported transfers going outside the wallet
       */
      showOutside: '显示转账',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported rows under the "Missing" category
       */
      showMissing: '显示缺失项',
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
       * Shown under the title of the planned payments page, saying the list has no span to choose: it holds every planned payment, whenever it falls due
       */
      showsAll: '全部期间的计划付款',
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
      openTip: {
        /**
         * Title of the tip on the first planned payment of the list
         */
        title: '打开计划付款',
        /**
         * Text of the tip on the first planned payment of the list
         */
        body: '点击一条计划付款，即可查看其详情、即将到来的日期，以及它已经生成的记录。',
      },
      formTip: {
        /**
         * Title of the tip on the date and repeat fields of the form, shown the first time the user creates a planned payment from this page
         */
        title: '一次性或重复',
        /**
         * Text of the tip on the date and repeat fields of the form. The form is the one used for records everywhere in the app
         */
        body: '它与记录的表格相同。计划付款可以只发生一次、定在未来某天，也可以重复。',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Link under the planned payment to a debt it repays or adds to, with the person's name interpolated as {payee}
       */
      debt: '与 {payee} 的债务',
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
       * Shown under the date of the next payment of a planned payment that validates itself. That payment becomes a record on its own when its date passes
       */
      upcomingAuto: '将自动记录',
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
    'wallets-walletId-budgets': {
      /**
       * Title of the budgets page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-budgets': '预算',
      /**
       * Shown in place of the list when the wallet has no budget
       */
      empty: '此钱包没有预算。',
      /**
       * Shown in place of the list when the wallet has budgets but none matches the filter and the search
       */
      noMatch: '没有匹配的预算。',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has budgets but all of them ended
         */
        active: '没有进行中的预算。',
        /**
         * Shown in place of the list when the wallet has budgets but none of them ended
         */
        ended: '没有已结束的预算。',
      },
      /**
       * Tooltip of the button at the end of the budgets page that opens the form of a new budget
       */
      createTooltip:
        '设定您在某个分类或某些标签下预计支出或收入的金额，可重复或限定在某一期间',
      /**
       * Sort of the budgets by how much of the current period's amount they already spent or received
       */
      sortSpent: '已支出',
    },
    'wallets-walletId-budgets-budgetId': {
      /**
       * Title of the page of one budget
       */
      'wallets-walletId-budgets-budgetId': '预算',
      /**
       * Heading of the chart of what the budget's past periods spent or received, against the amount each one expected
       */
      periods: '过往期间',
      /**
       * Bars of the chart of the past periods: what the matching records came to in each period
       */
      spent: '已记录',
      /**
       * Line of the chart of the past periods: the amount each period expected
       */
      expected: '预算',
      /**
       * Line of the chart of the past periods of a budget that rolls over: the amount each period had, with what earlier periods left or overspent
       */
      available: '含结转',
      /**
       * Button before the dates of the shown period, which shows the period before it
       */
      older: '上一期间',
      /**
       * Button after the dates of the shown period, which shows the period after it
       */
      newer: '下一期间',
      /**
       * Heading of the planned payments the budget counts
       */
      planned: '计划付款',
      /**
       * Heading of the records the budget counts in the shown period
       */
      records: '本期记录',
      /**
       * Shown in place of the records when the shown period has none the budget counts
       */
      noRecords: '本期没有记录。',
      /**
       * Floating button opening the form of a new planned payment counted in the budget
       */
      planPayment: '计划一笔付款',
      /**
       * Floating button deleting the budget, and title of the modal confirming it
       */
      delete: '删除预算',
      /**
       * Body of the modal confirming the deletion of a budget
       */
      deleteWarning: '预算及其历史记录将被删除，其记录会保留。',
      /**
       * Second paragraph of the modal confirming the deletion of a budget. {link} is the endInsteadLink text, which opens the budget form
       */
      endInstead: '若要保留其历史记录，请改为{link}。',
      /**
       * Link of the endInstead paragraph, which closes the modal and opens the budget form
       */
      endInsteadLink: '设置结束日期',
      /**
       * Error toast shown when the budget could not be deleted
       */
      deleteFailed: '无法删除预算',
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
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt, the money lent, borrowed or paid back
       */
      lend: '借出或借入钱款',
      /**
       * Tooltip of the "Lend or borrow money" button of the modal opened by "Create debt"
       */
      lendTooltip: '记录一笔实际收付的钱，并为其开启一笔债务',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share someone owes the user
       */
      split: '分摊付款',
      /**
       * Tooltip of the "Split a payment" button of the modal opened by "Create debt"
       */
      splitTooltip: '记录一笔您与他人共同承担的付款',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share the user owes for the whole amount
       */
      paidForMe: '他人为我付款',
      /**
       * Tooltip of the "Someone paid for me" button of the modal opened by "Create debt"
       */
      paidForMeTooltip: '记录一笔他人为您支付的款项，您现在欠对方这笔钱',
      /**
       * First row of the picker opened by "Split a payment" or "Someone paid for me", opening the form of a new payment instead of a recorded one
       */
      newPayment: '新建付款',
      /**
       * Title of the picker of the records that can be split, opened by "Split an existing payment"
       */
      pickRecord: '选择付款',
      openTip: {
        /**
         * Title of the tip on the first debt of the list
         */
        title: '打开债务',
        /**
         * Text of the tip on the first debt of the list
         */
        body: '点击一笔债务，即可查看其记录、编辑它或安排还款。',
      },
      formTip: {
        /**
         * Title of the tip on the record form, shown the first time the user adds a debt from this page
         */
        title: '与记录相同的表格',
        /**
         * Text of the tip on the record form opened from the debts page. The wallet overview is the wallet's home page, whose add button offers the same choices
         */
        body: '债务由记录组成，所以刻意使用同一个表格。您也可以从钱包概览添加债务。',
      },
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
        '该债务的所有记录都会保留，但即使尚未结清，它也会移到“已关闭”分区。其计划还款将被删除，与此债务分摊的计划付款也不再对其产生影响。您可以稍后重新开启。',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: '该债务将移回“未结清”分区。',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: '无法更改债务',
      /**
       * Label of the button opening the form of a planned payment that pays the debt back, by default in full a month from now
       */
      planRepayment: '计划还款',
      /**
       * Heading of the planned payments that repay the debt or add to it, above the list of its records
       */
      planned: '计划中',
      /**
       * Heading of the records of the debt, under its planned payments
       */
      records: '记录',
      /**
       * Title of the modal shown when the debt's balance just reached zero while repayments are still planned
       */
      settledTitle: '债务已结清',
      /**
       * Body of the modal shown when the debt's balance just reached zero while repayments are still planned. {n} is how many are planned
       */
      settledQuestion: '此债务已结清，但仍有 {n} 笔计划还款。要删除它们吗？',
      /**
       * Button of the modal shown when the debt is settled, keeping the planned repayments
       */
      keepRepayments: '保留',
      /**
       * Button of the modal shown when the debt is settled, deleting the planned repayments
       */
      deleteRepayments: '删除',
      /**
       * Title of the error notification shown when deleting the planned repayments of a settled debt fails
       */
      deleteRepaymentsFailed: '无法删除计划还款',
      tip: {
        /**
         * Title of the first step of the tip on a debt's page, pointing at the button editing the debt
         */
        editTitle: '编辑债务',
        /**
         * Text of the first step of the tip on a debt's page. A debt is a list of records, each with a description of its own
         */
        editBody: '编辑债务会更改它的名称和详情，而每条记录保留各自的说明。',
        /**
         * Title of the second step of the tip on a debt's page, pointing at the "Plan a repayment" button
         */
        planTitle: '计划还款',
        /**
         * Text of the second step of the tip on a debt's page, on the button that opens the form of a planned payment settling the debt
         */
        planBody: '安排偿还此债务剩余的部分，可以一次付清，也可以分几笔付款。',
      },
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
      /**
       * Heading of the section at the end of the categories page listing the categories the wallet needs, such as transfers and adjustments, which can't be deleted
       */
      needed: '钱包需要的分类',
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
       * Title of the page of a wallet that imports files into it, also shown as label in the sidebar
       */
      'wallets-walletId-import': '导入',
      /**
       * Heading of the import section
       */
      importTitle: '导入',
      /**
       * Shown under the disabled file drop zone of a demo wallet, a wallet of made-up data
       */
      demo: '演示钱包的数据是虚构的，因此无法导入内容。',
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
       * Heading of the section about what the app remembers from past imports
       */
      historyTitle: '导入历史',
      /**
       * Under the import history heading
       */
      historyDescription:
        '应用会记住您在各个钱包中为每种文件所做的设置，这样下次导入同类文件时会更加智能。',
      /**
       * Label of the button that opens the modal forgetting the import history
       */
      forgetHistory: '忘记导入历史',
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
      rateTip: {
        /**
         * Title of the tip on the exchange rate field, shown the first time the user picks a currency other than the wallet's main one
         */
        title: '汇率',
        /**
         * Text of the tip on the exchange rate field and the button beside it, which looks the rate up online
         */
        body: '此汇率用于将账户总额换算为主货币，旁边的按钮会为您匿名查询汇率。您可以随时更改。每笔转账都会保留其创建当天的自定义汇率。',
      },
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server, which the user knows as the cloud
       */
      busy: '正在与云端同步',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: '离线',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server, which the user knows as the cloud
       */
      online: '您的设备与云端已同步',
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
       * Button beside the colour field of the category form, shown when the category's colour differs from the one of the category it sits under. Sets the colour to that one
       */
      parentColor: '使用上级的颜色',
      /**
       * Button inside the name field of the category form, shown when the user renamed one of the categories the wallet started with. Gives it back its default name, which then follows the app's language
       */
      defaultName: '使用默认名称',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: '无法保存分类',
    },
    categoryTreeNode: {
      /**
       * Tooltip of the button on a row of the categories page that creates a category inside that one
       */
      create: '添加子分类',
      /**
       * Tooltip of the lock shown in place of the delete button on a category the wallet needs, such as transfers or adjustments
       */
      needed: '钱包需要此分类，因此无法删除',
      /**
       * Tooltip of the lock shown in place of the delete button on a category holding, somewhere under it, a category the wallet needs
       */
      holdsNeeded: '其中包含钱包需要的分类，因此无法删除',
    },
    categoryChipIcon: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: '来自计划付款',
      /**
       * Screen reader text on a record that is someone's share of a record split with them. Sighted users only see an icon
       */
      share: '分摊记录的份额',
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
      /**
       * Hint below the icons found by a search, also shown alone when none matched. It suggests searching generic and alternative words. In the translations, keep the examples in English, as the icons can only be searched for in English
       */
      broader:
        '没找到想要的图标？可以试试更通用的词或换个说法（photo 而不是 picture，bowl 而不是 food）',
    },
    budgetItem: {
      /**
       * What a budget spent or received in its current period, against what it expects. {spent} and {amount} are amounts
       */
      spent: '已支出 {spent}，共 {amount}',
      /**
       * Days left in the budget's current period. {n} is the number of days
       */
      daysLeft: '还剩 {n} 天',
      /**
       * Shown in place of the days left by a budget whose first period is yet to come. {date} is its start
       */
      startsOn: '始于 {date}',
      /**
       * Shown in place of the days left by a budget whose last period is over. {date} is its end
       */
      endedOn: '结束于 {date}',
      /**
       * Badge on a budget whose periods carry what they leave or overspend into the next ones
       */
      rollsOver: '结转',
      /**
       * Shown in place of the days left when the user looks at a past period of a budget that goes on
       */
      past: '过往期间',
      /**
       * Shown under the progress of an expense budget that spent more than it expects. {amount} is how much more
       */
      over: '超出 {amount}',
      /**
       * Shown under the progress of a budget that hasn't reached what it expects. {amount} is how much is missing
       */
      left: '还剩 {amount}',
      /**
       * Shown under the progress of an income budget that received more than it expects. {amount} is how much more
       */
      extra: '多出 {amount}',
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
        income: '收入',
      },
      /**
       * Label of the field naming the budget
       */
      name: '名称',
      /**
       * Help of the name field, which may stay empty
       */
      nameHelp: '可选，默认为分类名称或标签',
      /**
       * Label of the field holding what the budget expects in each period
       */
      amount: '每期金额',
      /**
       * Help of the amounts of the budget, listed with the period each one starts from
       */
      amountHelp: '每个金额从其所属期间生效，直到下一个金额',
      /**
       * Switch making what a budget's period leaves or overspends add to, or take from, the periods after it
       */
      rollover: '结转',
      /**
       * Help of the switch making what a budget's period leaves or overspends carry into the periods after it, until the next amount starts
       */
      rolloverHelp:
        '每个期间的结余或超支会结转到之后的期间，直到下一个金额生效',
      /**
       * Period an amount applies from. {date} is the start of that period
       */
      from: '自 {date} 起',
      /**
       * Accessible name of the field choosing the period a new amount applies from
       */
      period: '首个期间',
      /**
       * Button inside an amount that fills it with what the matching records came to per period while that amount applies, over the last 12 months at most
       */
      average: '填入匹配记录的平均值',
      /**
       * Button removing one amount. The amount before it then applies until the next one
       */
      deleteAmount: '删除金额',
      /**
       * Button adding an amount that applies from a period the user picks
       */
      addAmount: '添加金额',
      /**
       * Label of the field choosing the category the budget counts
       */
      category: '分类',
      /**
       * Choice of the category field that counts records of every category
       */
      anyCategory: '任意分类',
      /**
       * Help of the labels field
       */
      labelsHelp: '统计带有其中至少一个标签的记录',
      /**
       * Label of the field holding the start of the budget's first period
       */
      start: '开始',
      /**
       * Label of the field choosing how long each period of the budget lasts
       */
      repeats: '期间',
      /**
       * Choice of the period field for a budget with a single period, from its start to its end, such as a trip
       */
      once: '一次性，直到结束日期',
      periods: {
        /**
         * Choice of the period field. {n} is the number of days each period lasts
         */
        daily: '每 {n} 天',
        /**
         * Choice of the period field. {n} is the number of weeks each period lasts
         */
        weekly: '每 {n} 周',
        /**
         * Choice of the period field. {n} is the number of months each period lasts
         */
        monthly: '每 {n} 个月',
        /**
         * Choice of the period field. {n} is the number of years each period lasts
         */
        yearly: '每 {n} 年',
      },
      /**
       * Accessible name of the field beside the period, holding how many days, weeks, months or years each period lasts
       */
      interval: '时长',
      /**
       * Label of the field holding the day the budget stops, excluded
       */
      end: '结束',
      /**
       * Error of the end field when it is not after the start
       */
      endBeforeStart: '必须晚于开始日期',
      /**
       * Label of the field holding the amount prefilled on the records added from the budget
       */
      recordValue: '每条记录的金额',
      /**
       * Help of the amount per record field
       */
      recordValueHelp: '从预算添加记录时会预先填入',
      /**
       * Error toast shown when the budget could not be saved
       */
      failed: '无法保存预算',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: '删除分类“{name}”？',
      /**
       * Shown in the delete modal above the list of the category's sub-categories, which are deleted with it
       */
      branch: '其子分类也会一并删除：',
      /**
       * Label of the field choosing where the records of the deleted category and its sub-categories go, when they hold records but no planned payment. {n} is the number of records
       */
      movingRecords: '其 {n} 条记录将移到',
      /**
       * Label of the field choosing where the planned payments of the deleted category and its sub-categories go, when they hold planned payments but no record. {n} is the number of planned payments
       */
      movingPlanned: '其 {n} 条计划付款将移到',
      /**
       * Label of the field choosing where the budgets of the deleted category and its sub-categories go, when they hold budgets but no record or planned payment. {n} is the number of budgets
       */
      movingBudgets: '其 {n} 个预算将移到',
      /**
       * Label of the field choosing where the contents of the deleted category and its sub-categories go, when they hold several kinds of things. {contents} is a list of `records`, `planned` and `budgets`, such as "3 records and 1 budget"
       */
      movingSeveral: '其{contents}将移到',
      /**
       * Number of records, inserted into `movingSeveral`. {n} is the number
       */
      records: '{n} 条记录',
      /**
       * Number of planned payments, inserted into `movingSeveral`. {n} is the number
       */
      planned: '{n} 条计划付款',
      /**
       * Number of budgets, inserted into `movingSeveral`. {n} is the number
       */
      budgets: '{n} 个预算',
      /**
       * Title of the list choosing which category the records, planned payments and budgets move to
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
      tip: {
        /**
         * Title of the tip on the button creating an account, shown while the wallet has none
         */
        title: '创建您的第一个账户',
        /**
         * Text of the tip on the button creating an account, saying what an account is
         */
        body: '账户是存放钱的地方，比如银行账户、银行卡或现金。记录必须属于一个账户。',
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
      /**
       * Title of the question shown when the user closes, without saving, the record form the iPhone app filled from an Apple Pay payment
       */
      paymentClosedTitle: '稍后再记录这笔交易？',
      /**
       * Body of the question shown when the user closes, without saving, the record form filled from an Apple Pay payment
       */
      paymentClosedDescription:
        '选择“稍后”，下次打开应用时会再次提示这笔 Apple Pay 交易；选择“放弃”则永久丢弃。',
      /**
       * Button keeping the Apple Pay payment, to offer it again the next time the app opens
       */
      later: '稍后',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: '账户',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's categories
       */
      categories: '分类',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's labels
       */
      labels: '标签',
      /**
       * Accessible name of the tabs narrowing the records to income, expenses or transfers
       */
      kind: '记录类型',
      kinds: {
        /**
         * Tab showing every kind of record
         */
        all: '全部',
        /**
         * Tab showing only the records bringing money in, transfers left out
         */
        income: '收入',
        /**
         * Tab showing only the records taking money out, transfers left out
         */
        expense: '支出',
        /**
         * Tab showing only the transfers, between the wallet's accounts or with the outside
         */
        transfer: '转账',
      },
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
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: '使用 {currency}',
      /**
       * Tooltip and accessible name of the button next to the currency picker, shown when the chosen currency is a custom one. It opens a modal to rename it or change its decimals
       */
      edit: '编辑货币',
    },
    currencyModal: {
      /**
       * Option of the decimals field in the custom currency modal, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} 位小数',
      /**
       * Label of the field in the custom currency modal setting how many decimals the amounts of that currency show
       */
      decimalsLabel: '小数位数',
      /**
       * Message under the fields of the custom currency modal, when the wallet already uses that currency. The currency's name before the edit is interpolated as {currency}
       */
      shared: '适用于此钱包中所有以 {currency} 计的内容',
      /**
       * Error under the name field of the custom currency modal, when the name is a currency the wallet already uses or a standard one. The typed name is interpolated as {currency}
       */
      exists: '{currency} 已存在。请从列表中选择',
      /**
       * Title of the modal adding a currency that isn't in the list, such as a cryptocurrency or loyalty points, or renaming one
       */
      title: '自定义货币',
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
       * Offer shown after the user edited a transfer whose other side is in their wallet {wallet}, when that side now has another date or amount. Accepting gives it the date, and the amount when both accounts have the same currency
       */
      matchPeer: '是否同步更新“{wallet}”中的另一方？',
      /**
       * Button accepting the offer to update the other side of a transfer in another wallet
       */
      acceptMatchPeer: '更新',
      /**
       * Offer shown after the user deleted a transfer whose other side is in their wallet {wallet}, or sent it somewhere else. Accepting deletes that other side
       */
      deletePeer: '是否也删除“{wallet}”中的另一方？',
      /**
       * Button accepting the offer to delete the other side of a transfer in another wallet
       */
      acceptDeletePeer: '删除',
      /**
       * Button dismissing the offer to update or delete the other side of a transfer in another wallet
       */
      declinePeer: '保留',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: '某某超市',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: '每月食品杂货',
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
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: '无法使用此开始日期',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        '移动开始日期会重新安排其后的所有付款，因此它必须晚于最后一笔已记录的付款。已记录的内容不会更改。',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: '编辑计划付款',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: '记录此次付款',
      /**
       * Title of the form, and label of the button opening it, when the next payment of a planned payment that validates itself is turned into a record before its date
       */
      validateEarly: '提前记录此次付款',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: '此日期已过',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        '您选择的日期已过，因此将作为普通条目记录，而不是计划付款。取消即可更改日期。',
      /**
       * Title of the modal shown when an entry added from a budget is dated outside that budget, so the budget doesn't count it
       */
      outsideBudgetTitle: '超出预算范围',
      /**
       * Paragraph of the modal shown when an entry added from a budget is dated outside that budget
       */
      outsideBudgetWarning:
        '您选择的日期在预算开始之前或结束之后，因此预算不会计入此条目。取消即可更改日期。',
      /**
       * Title of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureTitle: '此日期在未来',
      /**
       * Paragraph of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureWarning:
        '您选择的日期在未来，因此这将成为计划付款而不是记录。取消即可更改日期。',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        '此计划付款将在所有持有此钱包的设备上被删除。它已记录的条目会保留。',
      /**
       * Label of the button deleting a planned payment, and title of the modal confirming it
       */
      deletePlanned: '删除计划付款',
      /**
       * Title of the error notification shown when the planned payment could not be deleted
       */
      deletePlannedFailed: '无法删除计划付款',
      /**
       * Tooltip of the disabled button moving part of a record to another category, when the record is a transfer or on a debt, or when it has no amount left to move
       */
      movePartBlocked: '没有可移动的金额',
      /**
       * Title of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardTitle: '不保存就关闭？',
      /**
       * Body of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardWarning:
        '您已将此记录的一部分移至其他分类，它的金额因此减少了。如果不保存就关闭，这次移动将丢失，记录会保持原来的金额。',
      /**
       * Button of the confirmation that closes it and returns to the record form
       */
      keepEditing: '继续编辑',
    },
    recordMovePartModal: {
      /**
       * Hint of the amount to move: the field also takes a calculation with + - * and /, and shows its result. Keep the example as it is
       */
      calculate: '可以输入算式，例如 4.5+12',
      /**
       * Title of the modal moving part of the amount of a record to another category, and label of the button opening it
       */
      title: '将部分移至其他分类',
      /**
       * Description of the modal moving part of the amount of a record to another category
       */
      description:
        '保存后，这部分会成为一条单独的记录，日期、账户和收款方保持相同。',
      /**
       * Under the amount field, while it holds no amount that can move. {amount} is the amount the moved part has to stay below
       */
      limit: '须小于 {amount}',
      /**
       * Under the amount field. {amount} is what stays on the record once the part has moved
       */
      rest: '此记录保留 {amount}',
      /**
       * Button moving the part to the category
       */
      move: '移动',
      tip: {
        /**
         * Title of the tip shown the first time the user opens the modal
         */
        title: '移动还是分摊？',
        /**
         * Text of the tip, telling moving a part apart from sharing a payment with other people. {split} is the label of the record form's button for the latter, `recordShares.add`
         */
        body: '当此记录的一部分应归入其他分类时，请使用移动，例如一起购买的袜子和食品杂货。如果这笔支出是与他人分担的，请关闭此窗口，改用记录中的“{split}”。',
      },
    },
    recordFormKinds: {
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
        /**
         * Option of the record form field choosing the kind of record, for an entry on a debt whose amount is fixed to bring the debt back to zero
         */
        settle: '结清',
      },
    },
    recordFormAmounts: {
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: '到账金额',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: '汇率',
      /**
       * Tooltip of the amount of the other side of a transfer to another of the user's wallets, named {wallet}, when the user clicks it. That amount can only be changed in that wallet
       */
      peerAmount: '请在“{wallet}”中更改此金额',
    },
    recordFormSides: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: '转出账户',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: '转入账户',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: '必须是转账的另一方',
      /**
       * Message shown under the second side of a transfer when neither side is an account of the wallet the form is open in, such as Outside and an account of another wallet
       */
      noWalletSide: '其中一方必须是此钱包的账户',
      /**
       * Message shown under a side of a transfer when the user picks an account of the wallet that holds the transfer's other side, while that side hasn't downloaded to this device
       */
      peerNotLoaded: '此钱包中的另一方尚未下载，请联网后重试',
      /**
       * Message shown under the second side of a transfer that would become a planned payment, when one side is an account of another wallet
       */
      plannedOtherWallet: '计划转账暂不支持其他钱包',
      /**
       * Label above the account a transfer takes money from, when that account is in another of the user's wallets, named {wallet}
       */
      fromWallet: '来自 {wallet}',
      /**
       * Label above the account a transfer puts money into, when that account is in another of the user's wallets, named {wallet}
       */
      toWallet: '转入“{wallet}”',
    },
    recordFormSchedule: {
      /**
       * Label of the field holding when a record happened
       */
      datetime: '日期和时间',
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
      autoValidateTip: {
        /**
         * Title of the tip on the auto validate checkbox, shown the first time the user makes a record recurring
         */
        title: '自动确认',
        /**
         * Text of the tip on the auto validate checkbox. Validating a payment turns it into a record
         */
        body: '不勾选时，每笔付款都由您自己确认；勾选后，每笔付款在日期过后会自动记入账目。无论哪种方式，您都可以提前确认一笔付款，也可以编辑已自动确认的付款。',
      },
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: '开始日期和时间',
      /**
       * Label of the field holding when a one-time planned payment is due, as long as no recurrence is chosen
       */
      futureDate: '未来的日期和时间',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp: '新的开始日期必须晚于所有已记录的付款',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: '日期和时间无效',
    },
    recordFormDebt: {
      /**
       * Label of the button that books the entry on a debt, as money lent to or borrowed from someone, and title of the modal listing the debts to pick from
       */
      linkDebt: '借出/借入',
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
    },
    recordShares: {
      /**
       * Label of the list of people a record is split with, each owing part of it or having paid part of it
       */
      title: '分摊对象',
      /**
       * Button in the person picker creating a new debt with the name typed in the search, interpolated as {payee}
       */
      createDebt: '与 {payee} 的新债务',
      /**
       * Accessible name of the amount of a share. Its placeholder is the currency code
       */
      amount: '金额',
      /**
       * Option of a share where the person owes the user that amount, as they paid it for them
       */
      owesMe: '欠我',
      /**
       * Option of a share where the user owes the person that amount, as they paid it for the user
       */
      iOwe: '我欠',
      /**
       * Button at the bottom of the person picker of a split share, which removes the share
       */
      remove: '移除分摊',
      /**
       * Line under the shares giving the part of the total that is the user's own, interpolated as {amount}
       */
      part: '您的份额：{amount}',
      /**
       * Button beside the user's part giving every share and the user's part the same amount
       */
      splitEvenly: '平均分摊',
      /**
       * Tooltip of the button splitting the total evenly. Warns that it replaces the amount of every share
       */
      splitEvenlyTooltip: '让包括您在内的每个人分到相同的份额',
      /**
       * Button adding a person to share the record with
       */
      add: '分摊',
      /**
       * Short error beside the title of the shares when one has no person or no amount above zero
       */
      incomplete: '缺少对方或金额',
      /**
       * Short error beside the title of the shares when two of them are with the same person
       */
      twice: '同一个人出现了两次',
      /**
       * Short error beside the title of the shares when what others owe the user is the whole amount or more, leaving the user no part
       */
      owedTooMuch: '欠您的份额过高',
      /**
       * Short error beside the title of the shares when what others paid for the user is more than the amount
       */
      paidTooMuch: '代付的份额过高',
      tip: {
        /**
         * Title of the tip shown once the user split a record with someone for the first time
         */
        title: '分摊记录',
        /**
         * Text of the tip on the shares of a record. "Owes me" and "I owe" are the two options of the select on each share
         */
        body: '您和两位朋友吃饭付了 90，他们各欠您三分之一：记一笔 90 的支出，再在“欠我”下为每位朋友加上 30。分类中只计入您的份额，每位朋友的债务则会增加。“我欠”则相反，比如朋友替您付了披萨，或您稍后才付清的一笔消费。',
      },
    },
    recordItem: {
      /**
       * Screen reader text before the full amount shown under a split record's own part, the amount a bank statement shows
       */
      total: '分摊前的全额',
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
      /**
       * Badge on a planned payment whose payments become records on their own when their date passes. The user doesn't have to approve them
       */
      autoValidates: '自动确认',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: '排序',
      /**
       * Accessible name of the handle above the filter bar, which opens and closes the drawer holding the other filters
       */
      filters: '筛选',
      /**
       * Button at the end of the filter bar putting every filter but the span back to showing everything, the search included
       */
      clear: '清除筛选',
      /**
       * Tooltip of the button at the end of a search box that empties it
       */
      clearSearch: '清除搜索',
      /**
       * Tooltip and accessible name of the button standing for the search and the clear button on a phone, while the span selector takes their room. Pressing it shows them again
       */
      more: '搜索和清除筛选',
    },
    persistenceModal: {
      /**
       * Title of the modal shown after login or signup in the web app, before the app asks the browser to keep its data. Some browsers then ask the user whether to allow it
       */
      title: '数据持久化',
      /**
       * Text of the modal shown before the app asks the browser to keep its data
       */
      description:
        '如果磁盘空间不足，您的浏览器可能会删除您的钱包。为避免这种情况，我们现在会请求浏览器持久保存您的数据。点击“继续”后，部分浏览器会征求您的许可。',
      /**
       * Button of the modal that closes it, after which the browser may ask its question
       */
      continue: '继续',
    },
    databaseRescueModal: {
      /**
       * Title of the modal shown when this device couldn't update its local database to the app's new version. The app can't be used until the user resets it
       */
      title: '无法更新本地数据',
      /**
       * Text of the modal shown when this device couldn't update its local database to the app's new version
       */
      description:
        '此设备无法将本地数据更新到当前版本的应用。您的数据仍在，但重置之前应用无法使用它。',
      /**
       * Text of the modal shown when this device couldn't update its local database, saying what to do. The reset button stays disabled until the user downloaded the backup
       */
      steps:
        '请先下载备份，再重置。服务器上存储的钱包会重新下载，不在服务器上的钱包可由应用从备份中恢复。尚未上传的更改只存在于备份中。',
      /**
       * Text of the modal shown when this device couldn't update its local database and holds no wallets, so the user can reset without a backup. Replaces the two other texts
       */
      nothingToBackUp:
        '此设备无法将本地数据更新到当前版本的应用。此设备上没有需要备份的钱包，因此您可以直接重置数据。',
      /**
       * Button opening the list of wallets to download one export file each from, before the user resets the local data. Shows a check once every wallet was downloaded
       */
      backUp: '下载备份',
      /**
       * Button deleting the local data that couldn't be updated, then reloading the app
       */
      reset: '重置本地数据',
      /**
       * Title of the error shown when the backup couldn't be made. The user can still reset
       */
      backupFailed: '无法创建备份',
      /**
       * Title of the error shown when the local data couldn't be deleted, usually because the app is open in another tab
       */
      resetFailed: '无法重置。请关闭应用的其他标签页后重试',
    },
    databaseRestoreModal: {
      /**
       * Title of the modal, or of the notification, shown after the local data was reset
       */
      title: '本地数据已重置',
      /**
       * Text of the modal shown after the local data was reset, asking for the backup files to restore the wallets no account holds
       */
      description:
        '重置成功。请选择您下载的备份文件，以恢复仅存在于此设备上的钱包。服务器上存储的钱包会自动重新下载。',
      /**
       * Text of the notification shown after the local data was reset, when the user is logged in and no wallet needs the backup
       */
      downloading: '您的钱包正在从服务器重新下载。',
      /**
       * Button opening the file picker to choose the backup files
       */
      restore: '从备份恢复',
      /**
       * Button closing the modal without restoring anything. It doesn't show again
       */
      skip: '跳过',
      /**
       * Notification shown once the wallets were restored from the backup
       */
      restored: '已恢复 {n} 个钱包',
      /**
       * Title of the error shown when restoring from the backup failed
       */
      failed: '无法恢复钱包',
    },
    unsupportedDeviceModal: {
      /**
       * Title of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      title: '应用意外关闭了',
      /**
       * Text of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      description: '可能是您关得太快了，也可能是设备内存不足。',
      /**
       * Recommendation shown in the modal, below the text suggesting why the app closed. Firefox Mobile is the Android browser, which runs the web app on such phones
       */
      firefox: '如果一直失败，建议您在 Firefox 手机版中使用网页版应用。',
      /**
       * Button of the modal, in the Android app only, opening the web app in the phone's browser
       */
      openWebApp: '打开网页版应用',
      /**
       * Button of the modal, loading the local database again
       */
      tryAgain: '重试',
    },
    tipHost: {
      /**
       * Accessible name of the button closing a tip, which then never shows again
       */
      close: '关闭提示',
      /**
       * Button of every tip that stops showing tips until the user turns them back on in the settings
       */
      turnOff: '关闭导览',
      /**
       * Button of a tip with several steps, going back to the previous step
       */
      back: '上一步',
      /**
       * Button of a tip with several steps, going to the next step
       */
      next: '下一步',
      /**
       * Button of the last step of a tip, closing it for good
       */
      gotIt: '知道了',
      /**
       * Title of the toast shown after the user turned tips off
       */
      turnedOff: '导览已关闭',
      /**
       * Text of the toast shown after the user turned tips off
       */
      turnedOffDescription: '您可以在设置中重新开启或重新开始导览。',
    },
    paymentUnfiledModal: {
      /**
       * Title of the modal listing the Apple Pay payments the iPhone app could not record by itself, because the user did not pick an account for them in Shortcuts or the account is gone
       */
      title: 'Apple Pay 交易',
      /**
       * Below the title of the modal listing the Apple Pay payments waiting for a wallet
       */
      description: '为每笔交易选择钱包，即可记录。',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the list of wallets to record it in. Also the hidden name of that list
       */
      choose: '选择钱包',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the record form filled from it, when the user has a single wallet
       */
      record: '记录',
      /**
       * Title of the confirmation before dropping one Apple Pay payment of the list
       */
      discardTitle: '放弃这笔交易？',
      /**
       * Body of the confirmation before dropping one Apple Pay payment of the list
       */
      discardDescription: '它将不会被记录，也不会再次提示。',
      /**
       * Title of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeTitle: '稍后再记录这些交易？',
      /**
       * Body of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeDescription:
        '选择“稍后”，下次打开应用时会再次列出；选择“全部放弃”则永久丢弃。',
      /**
       * Button keeping every Apple Pay payment of the list, to list them again the next time the app opens
       */
      later: '稍后',
      /**
       * Button dropping every Apple Pay payment of the list for good
       */
      discardAll: '全部放弃',
      /**
       * In place of the merchant of an Apple Pay payment, when the bank did not give one
       */
      noMerchant: '未知商户',
      /**
       * In place of the amount of an Apple Pay payment, when the bank did not give one
       */
      noAmount: '无金额',
    },
    settingsApplePay: {
      /**
       * Title of the settings section, shown in the iPhone app only, about recording Apple Pay transactions through a Shortcuts automation
       */
      title: 'Apple Pay',
      /**
       * Text under the title of the Apple Pay section, followed by a "Learn more" link
       */
      description: '通过快捷指令，将 Apple Pay 交易自动录入 naito Wallet。',
      /**
       * Button opening the ready-made automation in the Shortcuts app, or the steps to create it by hand. Also the title of those steps
       */
      add: '添加自动化',
      /**
       * Below the button adding the automation. Shortcuts adds every automation switched off
       */
      turnOn: '请在快捷指令中确认运行的卡片，然后开启该自动化。',
      steps: {
        /**
         * First step of setting up the automation. Automation, Wallet and the + are named as in the Shortcuts app
         */
        trigger: '在快捷指令中打开“自动化”，点按 +，然后选择“钱包”。',
        /**
         * Second step. "Run Immediately" is named as in the Shortcuts app
         */
        cards: '选择您的卡片，选择“立即运行”，然后点按“下一步”。',
        /**
         * Third step. "Add payment" and "Review payment" are the names of the app's actions in Shortcuts
         */
        action:
          '选择 naito Wallet 操作“添加付款”以静默记录，或选择“查看付款”以打开应用并确认。',
        /**
         * Fourth step. "Shortcut Input", Amount, Merchant and "Card or Pass" are named as in the Shortcuts app
         */
        fields:
          '将“金额”、“商户”和“卡片”设为快捷指令输入的“金额”、“商户”和“卡片或通行证”，并选择 naito Wallet 账户。',
      },
      /**
       * Button opening the Shortcuts app
       */
      open: '打开快捷指令',
    },
    settingsDemoWallets: {
      /**
       * Title of the settings section creating a demo wallet, a wallet of made-up data that stays on this device
       */
      title: '演示钱包',
      /**
       * Text of the settings section creating a demo wallet, a wallet of made-up data, above one button per kind of demo wallet
       */
      description:
        '用一个虚构数据的钱包来体验应用。它只保存在此设备上，您可以随时删除。',
      /**
       * Tooltip of the button of a kind of demo wallet this device already has, since there can only be one of each
       */
      exists: '您已经有这个演示钱包了',
    },
    settingsTips: {
      /**
       * Title of the settings section about the tips that explain the app the first time the user meets a feature
       */
      title: '导览',
      /**
       * Label of the switch turning every tip on or off
       */
      show: '显示导览',
      /**
       * Button that shows again every tip the user already closed, and turns tips back on
       */
      showAgain: '重新开始导览',
      /**
       * Toast shown after the user asked to see every tip again. Each tip shows when the user next reaches what it explains
       */
      shownAgain: '随着您使用应用，导览会重新开始',
      /**
       * Title of the error toast shown when the tip settings could not be saved
       */
      failed: '无法保存提示设置',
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
        '此设备正在为某个钱包更换密钥。现在退出登录会损坏它。只有当您有另一台持有该钱包完整副本的受信任设备时，才能恢复。',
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
      /**
       * Badge next to the name of a demo wallet, a wallet of made-up data
       */
      demo: '演示',
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: '正在更换密钥...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: '密钥更换已中断',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: '您已无权访问此钱包',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: '另一台设备正在更换密钥...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified: '由您尚未验证的人共享。请打开对方的问候链接后再使用',
        /**
         * Shown under the name of a wallet whose sharer replaced their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          '共享者的密钥已更换。请通过新的问候链接重新验证其身份后再使用此钱包',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because they replaced their own keys since it was shared with them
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
         * Tooltip of the link of a wallet whose key is being replaced, on this device or another. It can be opened again once the replacement is done
         */
        openRotating: '此钱包的密钥更换完成后即可打开',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: '接管密钥更换',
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
    walletLeaveDemoModal: {
      /**
       * Title of the modal shown when the user leaves a demo wallet, a wallet of made-up data, for any other page
       */
      title: '删除演示钱包？',
      /**
       * Text of the modal shown when the user leaves a demo wallet, a wallet of made-up data, asking whether to delete it
       */
      body: '您即将离开演示钱包。可以现在删除它，需要时再从设置中创建一个。',
      /**
       * Button of the modal shown when the user leaves a demo wallet, keeping the demo wallet and going on to the page the user asked for
       */
      keep: '保留',
      /**
       * Title of the error toast shown when the demo wallet could not be deleted
       */
      failed: '无法删除演示钱包',
    },
    walletDemoModal: {
      /**
       * Title of the modal offering a demo wallet when the user creates their first wallet
       */
      title: '先试试演示钱包？',
      /**
       * Text of the modal offering a demo wallet when the user creates their first wallet. A demo wallet is a wallet of made-up data, which stays on this device
       */
      body: '有些人觉得通过示例更容易上手。演示钱包里是虚构的账户、记录和预算，只保存在此设备上，您可以随时删除。',
      /**
       * Button of the modal offering a demo wallet, declining the demo and going on to create an empty wallet
       */
      decline: '不用，创建空钱包',
      /**
       * Toast shown after the user declined the demo wallet
       */
      declined: '您可以随时在设置中创建演示钱包。',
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
      /**
       * Label of the field of the wallet creation form choosing which set of categories the new wallet starts with
       */
      template: '分类',
      /**
       * Under the categories field of the wallet creation form. The set can't be swapped for another once the wallet exists, only edited
       */
      templateDescription: '钱包初始使用的分类，之后可以编辑',
      /**
       * Shown in the categories field of the wallet creation form once a backup of a wallet is chosen, which brings its own categories
       */
      templateFromFile: '来自文件',
      templates: {
        /**
         * Option of the categories field of the wallet creation form: categories for personal finances, such as groceries or rent
         */
        personal: '个人',
        /**
         * Option of the categories field of the wallet creation form: categories for a business, such as sales revenue or payroll
         */
        business: '企业',
        /**
         * Option of the categories field of the wallet creation form: only the few categories every wallet needs, such as transfers
         */
        empty: '空白',
      },
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: '导出钱包',
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: '钱包文件',
          /**
           * Under the wallet file choice of the export modal
           */
          description: '应用可以再次导入的文件',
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
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows as CSV, saying what the file holds
         */
        filtered:
          '文件包含此页面显示的记录，每行一条，并写明其账户、分类和标签。',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: '文件包含钱包中的全部内容：所有记录、计划付款、账户、分类、标签和债务。',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows, saying what the file holds
         */
        filtered: '文件包含此页面显示的记录，以及它们关联的所有内容。',
      },
      elsewhere: {
        all: {
          /**
           * Line at the bottom of the export modal opened from the records page, which exports only the records the page shows. A link to the wallet list, which opens the export of the whole wallet, is interpolated as {page}
           */
          base: '若要导出整个钱包，请前往{page}。',
          /**
           * Name of the link to the wallet list, interpolated at the bottom of the export modal
           */
          page: '钱包列表',
        },
        filtered: {
          /**
           * Line at the bottom of the export modal that exports the whole wallet. A link to the records page is interpolated as {page}
           */
          base: '若只想导出部分记录，请在{page}上筛选，然后从那里导出。',
          /**
           * Name of the link to the records page, interpolated at the bottom of the export modal
           */
          page: '记录页面',
        },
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
    importHistoryModal: {
      /**
       * Title of the modal confirming that the app forgets how the user set up past imports
       */
      title: '忘记导入历史？',
      /**
       * Paragraph of the modal saying what forgetting the import history changes
       */
      description: '之后导入文件时，您需要重新设置。已导入的记录保持不变。',
      /**
       * Label of the button confirming
       */
      forget: '忘记',
      /**
       * Title of the error notification shown when the import history could not be forgotten
       */
      failed: '无法忘记导入历史',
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
         * Title of the import modal while the user checks how we read the file, and answers what we couldn't detect
         */
        columns: '您的文件',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: '匹配',
        /**
         * Title of the import modal while the user turns on or off what the import does on its own, such as finding recurring payments
         */
        smart: '智能选项',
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
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: '工作表',
      /**
       * Shown on a step of the import modal when the app filled in the earlier steps from how the user set up a similar file before
       */
      skipped: '您以前导入过类似的文件，因此我们已自动填好前面的步骤。',
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: '自动选择分类',
      /**
       * Label of the switch that replaces the payee of each row by the name the wallet already uses for it, such as "Migros" for "MIGROS 4471"
       */
      walletPayees: '使用您钱包中的收款方名称',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: '请选择日期所在列和金额所在列。',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: '导入的账户',
      /**
       * Shown when an account the import creates has a currency other than the wallet's, and the user hasn't given its exchange rate yet
       */
      needsRates: '请为每种新货币填写汇率。',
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
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Warnings and Skipped are the names of tabs
       */
      rowsDescription:
        '所有选中的行都会被导入。我们无法归类的行会放入“缺失”，您可以在导入后再修改。请在“警告”中检查看起来异常的行，在“已跳过”中检查被我们误排除的行。',
    },
    importCheck: {
      /**
       * Heading above the questions about the file that we could not answer by reading it
       */
      questionsTitle: '几个问题',
      which: {
        date: '哪一列是日期？',
        amount: '哪一列是金额？',
      },
      /**
       * Placeholder of the field picking a column of the file
       */
      pickColumn: '选择一列',
      /**
       * Label of the field picking how the file writes dates. Each option shows a date of the file read that way
       */
      dateOrder: '哪个日期是正确的？',
      /**
       * Label of the field picking which mark separates the cents in the file's amounts. Each option shows an amount of the file read that way
       */
      decimal: '哪个金额是正确的？',
      /**
       * Heading above the first rows of the file, shown as the file writes them
       */
      previewTitle: '预览',
      /**
       * Under the heading of the preview, saying it shows only the first rows of the file, so the user can tell the file holds what they expect. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewDescription: '您文件的前 {count} 行，方便您确认内容是否符合预期。',
      /**
       * Under the heading of the preview when the file has no more rows than the preview shows, so it lists all of them. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewAll: '您文件中的 {count} 行，请检查内容是否符合预期。',
      /**
       * Button showing every setting of how we read the file: the sheet, the header row, the formats and what each column holds
       */
      advanced: '高级',
    },
    importColumns: {
      /**
       * Label of the switch that offers every kind of content for each column, not only those its values look like
       */
      allRoles: '显示所有列类型',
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
        transfer: '转账',
        pending: '待入账',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: '解析',
      /**
       * Label of the number field saying how many rows at the top of the file come before the records, such as a title and the row naming the columns
       */
      header: '跳过的行数',
      /**
       * Under the input of the number field saying how many rows at the top of the file come before the records
       */
      headerDescription:
        '您文件顶部有多少行不是记录。其中最后一行用于命名各列。如果文件直接从记录开始，请填 0。',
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
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        '我们已将文件中的项目与您的钱包匹配。如有匹配不正确，请更改。',
      /**
       * Heading of the column listing the accounts, categories and labels as the file names them
       */
      inFile: '文件中的名称',
      /**
       * Heading of the column listing what each value of the file becomes in the wallet
       */
      inWallet: '钱包中的对应',
      /**
       * Heading of the exchange rates of the currencies new to the wallet, which the accounts the import creates hold
       */
      ratesTitle: '汇率',
      /**
       * Under the heading of the exchange rates
       */
      ratesDescription:
        '这些账户持有您钱包中尚未使用的货币。请填写它以主货币计算的价值，以便汇总。',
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
    importRecurring: {
      /**
       * Label of the switch that turns the recurring payments found in the file into planned payments
       */
      label: '识别重复付款',
      /**
       * Button opening the list of recurring payments found, when all are kept. The number found is interpolated as {n}
       */
      detected: '已识别 {n} 项',
      /**
       * Button opening the list of recurring payments found, when the user left some out. The number kept is interpolated as {selected}, the number found as {n}
       */
      selected: '已选 {selected}/{n} 项',
      /**
       * Title of the picker listing every recurring payment found, where the user picks those to keep
       */
      title: '重复付款',
    },
    importRecurringRow: {
      /**
       * Under a recurring payment found, in place of how often it repeats, when the user turned off the option: its payments are imported as records, without a planned payment
       */
      individual: '单独的记录',
      /**
       * Under a recurring payment found, how many payments it holds, interpolated as {n}, and the date of the first one as {date}
       */
      payments: '自 {date} 起共 {n} 笔付款',
    },
    importRows: {
      tabs: {
        toImport: '待导入',
        warnings: '警告',
        skipped: '已跳过',
      },
      hints: {
        toImport:
          '我们根据您过去的记录和关键词选择了分类。如有不正确的，请更改。',
        warnings: '请查看每行的原因，并移除不想导入的行。',
        skipped: '添加您想要的行，无法读取的行除外。',
      },
      empty: {
        toImport: '没有将被导入的行。',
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
       * Badge on a row paying an existing planned payment, whose name is interpolated as {planned}. Importing it confirms that payment
       */
      validates: '支付 {planned}',
      /**
       * Under a row paying a one-time planned payment, such as a pending card payment, at another amount, followed by the amount the planned payment or its record had. The row stays unchecked so the user picks which amount to keep
       */
      changedFrom: '金额原为',
      /**
       * Badge on a row the bank has yet to book, such as a card payment it only reserved. It is imported as a planned payment that waits until the bank books it
       */
      pending: '待入账',
      /**
       * Badge on a row that is one payment of a recurring payment the import found. It is imported as a record linked to a new planned payment
       */
      recurring: '重复付款',
      /**
       * Under a row that may duplicate an existing record, followed by that record's amount. The record's date is interpolated as {date}, its payee or description as {text}
       */
      duplicateOf: '与 {date} 相似：{text}',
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
       * Title of the modal that shares a wallet with known users, where the name of the wallet is interpolated as {name}
       */
      title: '共享“{name}”',
      /**
       * Shown in place of the list of people a wallet is shared with, when the owner shared it with nobody
       */
      empty: '未与任何人共享',
      /**
       * Button under the list of people a wallet is shared with, shown when every known user of the current user already has access or they have none. Opens the page where they add one
       */
      addPeer: '验证新用户',
      /**
       * Button of the share modal that gives the wallet a new key, opening a modal where the owner confirms who keeps access. Used when an API key reaching the wallet leaked
       */
      rotate: '更换密钥',
      /**
       * Tooltip of the button that gives the wallet a new key
       */
      rotateTooltip: '为钱包换上新密钥，例如在可访问它的 API 密钥泄露之后',
      /**
       * Button under the list of people the wallet is shared with, opening a form to share it with one more known user
       */
      add: '与已知用户共享',
      /**
       * Tooltip of the icon button that takes the access of a known user to the wallet away
       */
      revoke: '撤销访问权',
      /**
       * Notification shown once the owner changed the access level of a known user in the list, where the nickname of the known user is interpolated as {nickname} and the new access level, worded as general.accessLevel, as {level}
       */
      levelChanged: '{nickname}：访问权已设为“{level}”',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: '共享失败',
    },
    walletShareFormModal: {
      /**
       * Title of the modal sharing a wallet with one more known user
       */
      title: '与已知用户共享',
      /**
       * Placeholder of the selector naming the known user to share the wallet with, and title of its list. It only lists known users who don't have access yet
       */
      peer: '选择已知用户',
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
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user who replaced their keys, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: '再次与 {nickname} 共享',
      /**
       * Paragraph of the access modal opened by replacing a wallet's key, where the name of the wallet is interpolated as {name}
       */
      rotating:
        '“{name}”将换上新密钥，这样泄露的 API 密钥就无法读取您之后添加的内容。可访问它的 API 密钥将失去访问权。您取消勾选的每个人也会失去访问权。',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when they give the wallet a new key, and label of its button that confirms it
       */
      rotate: '更换密钥',
      /**
       * Tooltip of the button that confirms giving the wallet a new key
       */
      rotateTooltip: '为所有已勾选的人换上新的钱包密钥',
      /**
       * Title of the error notification shown when the wallet's key could not be replaced
       */
      failedRotate: '更换密钥失败',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        '您取消勾选的每个人都会失去对“{name}”的访问权，它会换上新密钥。他们保留设备上已有的副本，但不再收到任何更改。',
      /**
       * Paragraph of the access modal opened by revoking the only person a wallet is shared with, where the name of the wallet is interpolated as {name} and the name the user gave that person as {nickname}
       */
      revokingOne:
        '“{nickname}”将失去对“{name}”的访问权，后者会换上新密钥。对方保留设备上已有的副本，但不再收到任何更改。',
      /**
       * Paragraph of the access modal opened by sharing again with a known user who replaced their keys since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '自上次获得访问权以来，{nickname} 已更换密钥，因此“{name}”会换上新密钥。您取消勾选的每个人都会失去访问权。',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        '请检查每位保留访问权的人的版本和验证日期。如果其中有人的版本与您验证过的不一致，请取消并通过问候链接重新验证。{more}',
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
      title: '接管密钥更换？',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro: '另一台设备已开始为“{name}”更换新密钥，但尚未完成。',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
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
      takeOverTooltip: '使用此设备持有的数据更换密钥',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: '接管密钥更换失败',
    },
    shareAccessLevel: {
      /**
       * Accessible name of the field choosing whether a known user can view or edit a wallet. Also read by screen readers as the title of its list of options on a touch screen
       */
      label: '访问级别',
    },
    pendingUploads: {
      /**
       * Shown while a long change, such as a password change or a key replacement, waits for this device's changes to upload. The number of changes still waiting is interpolated as {count}
       */
      count: '{count} 项更改等待上传',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user who replaced their keys since the current user verified them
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
       * Badge showing the version of a known user, a number that counts up each time the current user verifies them again
       */
      version: '版本 {version}',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        '每次重新验证此用户，该数字都会递增。如果它减小，说明有问题。',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip: '您验证此用户此版本的日期。如果不一致，说明有问题。',
      versionTip: {
        /**
         * Title of the tip on the version badge of a known user, shown the first time the user sees someone they verified
         */
        title: '验证版本',
        /**
         * Text of the tip on the version badge of a known user. Reverifying is checking again the identity of someone who replaced their keys. A link to the documentation follows
         */
        body: '每次重新验证此用户，该数字都会递增。如果它减小，说明有问题，请不要再与其共享。',
      },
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
        '您与“{nickname}”共享的每个钱包都会先换上新密钥，使其访问权在移除前结束。对方保留设备上已有的副本，但不再收到任何更改。',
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
      rotating: '正在更换“{name}”的密钥，第 {current} 个，共 {total} 个',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '正在从此设备移除“{name}”',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '正在移除“{nickname}”',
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
        '这些钱包仍以“{nickname}”的旧密钥共享，任何持有其旧密码的人都能打开。每个钱包都会换上新密钥，供您保持勾选的所有人使用，包括“{nickname}”。',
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
      rotating: '正在更换“{name}”的密钥，第 {current} 个，共 {total} 个',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: '密钥更换失败',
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
         * A link to the naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: '请让您信任的人当面扫描此二维码，或通过{channel}把下方链接发给对方。',
        /**
         * Name of the link to the naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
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
       * Tooltip of the header button shown during the open beta, which opens a modal explaining how to report a problem or send feedback
       */
      tooltip: '测试期间，欢迎向我们反馈！',
      /**
       * Title of the modal the feedback button opens during the open beta
       */
      title: '测试反馈',
      /**
       * First paragraph of the feedback modal, above its three steps
       */
      description: '感谢您在测试期间帮助我们！遇到问题时，请立即：',
      /**
       * First step of the feedback modal
       */
      screenshot: '截取问题的屏幕截图。',
      /**
       * Second step of the feedback modal, above the button that downloads the debug report. The report is a file listing what the app did lately and the state of the device's data, without its content
       */
      report:
        '如果您愿意让我们知道是哪个账户，请下载调试报告。报告不含任何个人数据，但我们可以据此确定您的账户。发送前请自行查看其中的内容。',
      /**
       * Label of the button in the feedback modal that downloads the debug report
       */
      download: '下载调试报告',
      /**
       * Third step of the feedback modal, above the button opening the support page
       */
      send: '将两者一起发送给我们的客服，并说明出了什么问题以及您做了什么。',
      wentWell:
        '一切顺利？很高兴听到！也欢迎随时向我们发送问题、反馈和功能建议！',
      /**
       * Label of the button in the feedback modal that opens the support page in a new tab
       */
      contact: '联系客服',
      /**
       * Title of the error notification shown when the debug report could not be built or saved. Its description says why
       */
      downloadFailed: '无法下载调试报告',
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
       * A link to the naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: '只接受您认识的人通过安全渠道传来的问候。{more}',
    },
    alertSubscription: {
      demo: {
        /**
         * Title of the banner shown on every page of a demo wallet, a wallet of made-up data, in place of any other banner
         */
        title: '演示钱包',
        /**
         * Text of the banner shown on every page of a demo wallet, a wallet of made-up data
         */
        description: '其中的数据是虚构的，用于体验应用。',
      },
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
         * Note on a recurring card or TWINT deposit whose renewal charge failed. We try again a few times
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
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: '为防止数据丢失，只能在受信任的设备上更改密码。请重新登录并勾选“{trust}”。{more}',
      /**
       * Tooltip of the link to the naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: '更改密码',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'naito Wallet 是免费的',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: '{forever}免费。您唯一错过的是实时加密同步和共享。想要吗？创建账户，按需付费几个月都行，价格为 {price}。我们会提醒您备份，并在新版本发布时告知您。除此之外，这是整个应用里唯一会打扰您的消息。现在，尽情使用吧！',
      /**
       * Name of the link to the page explaining naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: '永远',
      /**
       * Tooltip of the link to the naito Wallet documentation about commitments
       */
      foreverTooltip: '阅读 naito Wallet 承诺',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: '创建账户',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: '无需账户，试用 naito Wallet',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        '在 {date} 之前，您可以无需账户使用 naito Wallet。之后请创建账户，以保留您的钱包并在各设备间同步。',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: '时间范围',
      groups: {
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: '日历时段',
        /**
         * Heading of the spans as long as a calendar period but starting on a day the user picks, such as a month from the 25th, in the span selector
         */
        cycles: '自定义起始日',
      },
      /**
       * Name of the span covering every moment, which only the records page offers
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
       * Accessible name of the select next to the span selector choosing the day a span from the group "Periods from a chosen day" starts on: a weekday, a day of the month or a month
       */
      start: '起始于',
      /**
       * Option of the select choosing the day of the month a span starts on, where the day is interpolated as {day}. A day past the end of a shorter month starts on its last day
       */
      startDay: '{day} 日',
      cycles: {
        /**
         * Name of a span of one week starting on a weekday the user picks in a select next to it, in the span selector
         */
        week: '每周自',
        /**
         * Name of a span of one month starting on a day of the month the user picks in a select next to it, in the span selector
         */
        month: '每月自',
        /**
         * Name of a span of three months starting on a month the user picks in a select next to it, in the span selector
         */
        quarter: '每季度自',
        /**
         * Name of a span of six months starting on a month the user picks in a select next to it, in the span selector
         */
        halfyear: '每半年自',
        /**
         * Name of a span of twelve months starting on a month the user picks in a select next to it, in the span selector
         */
        year: '每年自',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: '更早的时段',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: '更晚的时段',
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
        halfyear: {
          /**
           * Shown when the list of records covers the current six months of a span from the group "Periods from a chosen day"
           */
          current: '本半年',
          /**
           * Shown when the list of records covers the six months before the current ones
           */
          previous: '上半年',
          /**
           * Shown when the list of records covers earlier six months, where how many half-years back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} 个半年前',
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
       * Title of the chart comparing what each expense budget spent over the shown period with what it expected
       */
      budgets: '预算',
      /**
       * Bar of the budgets chart holding what the budget's records spent over the shown period
       */
      budgetSpent: '已支出',
      /**
       * Bar of the budgets chart holding what the budget expected over the shown period
       */
      budgetExpected: '预算',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: '此期间没有支出',
      tip: {
        /**
         * Title of the first step of the tip on the statistics page, pointing at the pie of expenses
         */
        pieTitle: '展开扇区',
        /**
         * Text of the first step of the tip on the statistics page, on the pie of expenses per category
         */
        pieBody: '点击一个扇区，查看其子分类。',
        /**
         * Title of the second step of the tip on the statistics page, pointing at the select switching the pie between categories and labels
         */
        groupingTitle: '按标签汇总',
        /**
         * Text of the second step of the tip on the statistics page. A record has one category and any number of labels
         */
        groupingBody:
          '将饼图切换为按标签显示，即可看到每个标签的合计，无论其记录属于哪个分类。',
        /**
         * Title of the third step of the tip on the statistics page, pointing at the pie again
         */
        adjustmentsTitle: '调整不计入其中',
        /**
         * Text of the third step of the tip on the statistics page. "Adjustments" is the category of the records the app creates when the user corrects an account's balance
         */
        adjustmentsBody:
          '调整记录（例如当您修正账户的当前余额时生成的那种）不会计入统计。',
      },
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments and budgets come to until the end of the period ahead, per category
       */
      payments: '下一期的付款',
      /**
       * Figure holding what every planned payment and budget comes to until the end of the period ahead
       */
      plannedTotal: '预计',
      /**
       * Dataset of the payments chart holding what a budget still expects, after its records and planned payments. {name} is the name of the budget
       */
      remaining: '{name}，预算剩余',
      /**
       * Dataset of the payments chart holding records outside any running budget. {name} is the name of the category
       */
      recorded: '{name}，已记录',
      /**
       * Shown in place of the chart drawing what the planned payments and budgets come to, when nothing is planned or budgeted for the period ahead
       */
      noPayments: '下一期没有计划或预算',
      /**
       * Step of the trail back to every period of the payments chart, shown before the period the user opened
       */
      everyPeriod: '全部期间',
      tip: {
        /**
         * Title of the tip on the statistics page, pointing at the chart of the payments expected per period
         */
        paymentsTitle: '打开一个期间',
        /**
         * Text of the tip on the statistics page, on the chart of the payments expected per period
         */
        paymentsBody: '点击一列，即可查看该期间收入和支出的详情。',
      },
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: '下一期末的余额',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: '现在',
      /**
       * Bar of the chart drawing what the accounts held at the end of the period ahead, once that period is over, holding what they held when it started
       */
      periodStart: '期初',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets bring in until then
       */
      income: '预计收入',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets take out until then
       */
      expense: '预计支出',
      /**
       * Accessible name of the line of the payments chart holding the income minus the expenses of each bar
       */
      net: '净额',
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
      deleting: '它会从关联的记录、计划付款和预算中移除。',
      /**
       * Paragraph of the modal warning that deleting the label also deletes the budgets that only counted records with this label. {n} is the number of budgets
       */
      budgets: '仅统计此标签的 {n} 个预算也会一并删除。',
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
    debtItem: {
      /**
       * Line under a debt's amount giving what is left once every planned payment on the debt is recorded, interpolated as {amount}
       */
      projected: '计划后：{amount}',
      /**
       * Line under a debt's amount giving what is left once the planned payments of the next year are recorded, when some planned payments on the debt go on longer. The amount is interpolated as {amount}
       */
      projectedYear: '1 年后：{amount}',
    },
    unlockModal: {
      /**
       * Title of the modal and label of the button that submits the unlock form
       */
      unlock: '解锁',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: '解锁失败',
      /**
       * Label of the password field. The username of the locked account is interpolated as {username}
       */
      password: '“{username}”的密码',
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
    walletExportListModal: {
      /**
       * Text of the modal listing every wallet, each with a button saving its export file. The modal closes once every wallet was saved
       */
      description: '将每个钱包导出为单独的文件。',
      /**
       * Button of a row of the wallet list, saving that wallet's export file. Shows a check once saved
       */
      export: '导出',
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
       * Tooltip of the link to the naito Wallet documentation about portability
       */
      portabilityTooltip: '了解 naito Wallet 的可移植性',
      /**
       * Label of the button in the account deletion modal that opens the list of every wallet on this device, to export each to its own file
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
          'naito.one 客服只需知道哪个账户是您的，就能退还您已付的时长，或在订阅过期后让您再次下载钱包。这些情况下，客服会在工单中给您一个代码。输入它会把您的账户与该工单关联，您将不再匿名，但客服仍然看不到您的钱包。切勿输入通过其他途径得到的代码。',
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
    shareApiAccessModal: {
      /**
       * Title of the modal that explains API keys before the user turns API access on
       */
      title: 'API 访问',
      /**
       * Paragraph of the API access modal saying what an API key does
       */
      what: '启用 API 访问后，您可以创建 API 密钥，让外部程序与 naito Wallet 交互。',
      /**
       * Paragraph of the API access modal saying that the key is shown once and is as sensitive as the wallets it reaches
       */
      secret:
        '任何持有您 API 密钥的人都可以读取或写入您所选的钱包，因此它和您的密码一样敏感！',
      /**
       * Paragraph of the API access modal saying what revoking a key does, and that a wallet's key changing cuts the API key off it
       */
      revoke:
        '撤销 API 密钥时，会更换它可访问的、由您拥有的钱包的密钥，以保护您的数据。钱包的密钥因其他原因更改时，您的 API 密钥会失去对它的访问权，需要重新创建。',
      /**
       * Warning of the API access modal about wallets other users shared with the current user, whose keys only their owner can change
       */
      trust:
        '如果可访问他人与您共享的钱包的 API 密钥泄露，请撤销它，并请所有者在该钱包的共享窗口中使用“更换密钥”。否则，过去和未来的数据都有风险。',
      /**
       * Label of the button that closes the API access modal without turning API access on
       */
      leaveOff: '保持关闭',
      /**
       * Label of the button that turns API access on, in the API access modal
       */
      confirm: '启用',
    },
    apiKeyCreateModal: {
      /**
       * Warning in the modal creating an API key, against scammers asking for a key
       */
      warning:
        'naito Wallet 客服绝不会要求您创建 API 密钥。只有在清楚自己在做什么时才创建。切勿把它交给您不信任的人或程序，因为它可以查看（也可能编辑）您选择的每个钱包。',
      /**
       * Title of the modal creating an API key
       */
      title: '创建 API 密钥',
      /**
       * Label of the field naming an API key
       */
      name: '名称',
      /**
       * Hint under the field naming an API key
       */
      nameHint: '仅您可见，用来区分您的密钥',
      /**
       * Heading of the list of wallets an API key can reach, in the modal creating one
       */
      wallets: '钱包',
      /**
       * Hint under the heading of the wallets an API key can reach. The access level of a wallet can't be higher than the user's own
       */
      walletsHint: '选择此密钥可以查看或编辑的钱包',
      /**
       * Label of the button that creates the API key
       */
      create: '创建',
      /**
       * Title of the error toast when creating an API key failed
       */
      failed: '无法创建 API 密钥',
    },
    apiKeyShownModal: {
      /**
       * Title of the modal showing a newly created API key
       */
      title: '您的新 API 密钥',
      /**
       * Paragraph of the modal showing a new API key, saying it is never shown again
       */
      once: '请现在复制。关闭后将无法再次显示。',
    },
    apiKeyWalletBadge: {
      /**
       * Tooltip of the badge of a wallet an API key can read but not change, on the API keys page
       */
      read: '此密钥可以查看该钱包，但不能更改',
      /**
       * Tooltip of the badge of a wallet an API key can read and change, on the API keys page
       */
      write: '此密钥可以查看并更改该钱包',
      /**
       * Tooltip of the badge of a wallet an API key can no longer reach, because the wallet's key was replaced, on the API keys page
       */
      lostTooltip:
        '钱包密钥更换后，此密钥已失去对该钱包的访问权。请创建新密钥以再次访问',
    },
    apiKeyRevokeModal: {
      /**
       * Title of the modal revoking an API key
       */
      title: '撤销 API 密钥',
      /**
       * Paragraph of the revoke modal saying what revoking does
       */
      warning: '此密钥将立即失效。',
      /**
       * Title of the revoke modal when the user turns API access off, which revokes every API key
       */
      allTitle: '关闭 API 访问',
      /**
       * Paragraph of the revoke modal when the user turns API access off, saying that every API key is revoked
       */
      allWarning: '您的所有 API 密钥都将被撤销并立即失效。',
      /**
       * Paragraph of the revoke modal introducing the list of wallets the user owns whose keys are replaced, so a copy of the API key can't open their new rows
       */
      rotates:
        '我们还会更换这些钱包的密钥，这样知道该 API 密钥的人就无法读取您之后添加的内容：',
      /**
       * Paragraph of the revoke modal for an account without paid time, which can't replace wallet keys. The key is only deleted
       */
      unpaid:
        '没有剩余时长时，我们无法更换它可访问的钱包的密钥，因此复制过该密钥的人若通过其他途径获得新记录，仍可读取。我们只会删除此密钥。',
      /**
       * Paragraph of the revoke modal introducing the list of wallets others shared with the user, which the API key reached
       */
      shared:
        '只有所有者能更换这些钱包的密钥。如果该 API 密钥已泄露，请他们在以下钱包的共享窗口中使用“更换密钥”：',
      /**
       * Shown in the revoke modal while the wallets are still loading
       */
      blockedSyncing: '正在等待钱包加载…',
      /**
       * Shown in the revoke modal on a device that isn't trusted, which can't change wallet keys
       */
      blockedUntrusted:
        '更换钱包密钥需要受信任的设备。请在受信任的设备上撤销此密钥。',
      /**
       * Shown in the revoke modal while offline
       */
      blockedOffline: '撤销密钥需要联网。',
      /**
       * Shown in the revoke modal when one of the wallets is being rotated or can't be changed right now
       */
      blockedUnavailable: '其中一个钱包暂时无法更改。请待其可用后再试。',
      /**
       * Progress of the revoke modal while it changes a wallet's key. {name} is the wallet's name, {current} and {total} count the wallets
       */
      rotating: '正在更换 {name} 的密钥（{current}/{total}）…',
      /**
       * Progress of the revoke modal while it deletes the API keys
       */
      deleting: '正在删除密钥…',
      /**
       * Label of the button that revokes the API key
       */
      revoke: '撤销',
      /**
       * Label of the button that revokes every API key and turns API access off
       */
      allRevoke: '关闭',
      /**
       * Title of the error toast when revoking failed. Confirming again continues where it stopped
       */
      failed: '无法撤销 API 密钥',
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
        '备份包含此设备所存储的钱包，不带 naito Wallet 的端到端加密。它不包含您的密码或密钥，因此恢复后仍需要密码才能解锁账户。',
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
        visa: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Visa',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '使用 Visa 付款',
        },
        mastercard: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '使用 Mastercard 付款',
        },
        'american-express': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'American Express',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '使用 American Express 付款',
        },
        alipay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Alipay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '使用支付宝付款',
        },
        'wechat-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'WeChat Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: '使用微信支付付款',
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
         * Shown under the notice when the app couldn't confirm a payment made on a payment provider's page, such as by card or TWINT. {support} is a link to the support form, with the text of `support`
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
      printName: 'naito Wallet 付款确认',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'naito Wallet 付款确认 {date}',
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
  iosShortcuts: {
    addPayment: {
      /**
       * Name of the Shortcuts action that records a payment without opening the app, typically run by an automation when the user pays with a card in Apple Wallet
       */
      title: '添加付款',
      /**
       * Description of the Shortcuts action that records a payment without opening the app
       */
      description: '无需打开应用，即可在 naito Wallet 中记录一笔付款。',
    },
    reviewPayment: {
      /**
       * Name of the Shortcuts action that opens the app with a new record filled in from a payment, for the user to check and save
       */
      title: '查看付款',
      /**
       * Description of the Shortcuts action that opens the app with a new record filled in from a payment
       */
      description: '打开 naito Wallet 并预填您的付款信息，供您编辑或确认。',
    },
    parameters: {
      /**
       * Label of the Shortcuts actions' field for the amount paid
       */
      amount: '金额',
      /**
       * Label of the Shortcuts actions' field for the currency of the amount paid
       */
      currency: '货币',
      /**
       * Label of the Shortcuts actions' field for the shop or person paid
       */
      merchant: '商户',
      /**
       * Label of the Shortcuts actions' field for the name of the card paid with, as Apple Wallet gives it
       */
      card: '卡片',
      /**
       * Label of the Shortcuts actions' field for the app account the payment is recorded in. Also the name Shortcuts gives to this kind of value
       */
      account: '账户',
    },
    accounts: {
      /**
       * Choice of the account field that lets the user pick the account in the app instead
       */
      other: '其他',
      /**
       * Name shown for an account an automation was set up with, which the app no longer lists, for example because it was deleted
       */
      unknown: '未知账户',
    },
  },
} as const
