export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: '本地优先、端到端加密的个人财务应用',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: '不能为空',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: '必须与「{field}」一致',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: '必须是数字',
  },
  general: {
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
      title: '你的更改仍在保存中',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description: '最近的更改尚未保存到此设备。请稍等一下，然后再离开。',
      /**
       * Description used instead when writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        '保存到此设备持续失败。你最近的更改仅存在于此标签页中，关闭它将会丢失。',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: '你已退出登录',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description: '此会话已被另一台设备终止，或已过期。请重新登录以继续。',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: '此钱包不存在',
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description: '它可能已被删除，或链接有误。请从你的钱包列表中打开它。',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: '此借贷不存在',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description: '它可能已被删除，或链接有误。请从钱包的借贷列表中打开它。',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: '取消',
    /**
     * Names of the currencies an account can be held in, shown beside the currency code in the account form
     */
    currencies: {
      CHF: '瑞士法郎',
      EUR: '欧元',
      GBP: '英镑',
      USD: '美元',
    },
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: '关闭',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: '分享',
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
    forget: '忘记',
    accessLevel: {
      /**
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: '可读',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: '可写',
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
    toggleSidebar: '展开或收起侧边栏',
    /**
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: '了解更多',
    /**
     * Tooltip of every link to the Naito Wallet documentation about what the server can and cannot do: the one in the password change confirmation and the one in the forget user modal
     *
     * Check official documentation name in the corresponding language
     */
    threatModel: '威胁模型',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: '钱包「{name}」',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: '没有可显示的交易记录',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: '创建钱包',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: '创建账户',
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
    createDebt: '创建借贷',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: '编辑借贷',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: '创建交易记录',
    /**
     * Label of every button that creates a transfer, which is money moved between two accounts of the wallet: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createTransfer: '创建转账',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title and submit button of the modal it opens
     */
    editRecord: '编辑交易记录',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: '添加交易记录',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: '名称',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: '颜色',
    /**
     * Label of the field naming who the money went to or came from, in the record and debt forms
     */
    payee: '收付方',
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
     * Label of the field attaching labels to a record or a debt
     */
    labels: '标签',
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
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: '我忘记密码了 :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: '创建账户',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: '离线使用，无需账户',
    },
    signup: {
      /**
       * Title of the signup page, also shown above the signup form and as a label of the form submit button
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
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: '我已阅读{manual}，并理解忘记密码的后果',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: '手册',
          /**
           * Tooltip of the link to the Naito Wallet user manual in the signup form
           */
          manualTooltip: '阅读 Naito Wallet 手册',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: '我理解 Naito One 无法通过我的账户就法律更新与我联系，我将自行负责通过其中一个{channels}了解最新情况',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: '公开渠道',
          /**
           * Tooltip of the link to the page listing public channels of Naito Wallet in the signup form
           */
          channelsTooltip: '查看关注 Naito Wallet 法律与产品更新的方式',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: '使用已有账户',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: '首页',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: '创建一个只有你能读取的空钱包',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: '还没有钱包。创建你的第一个吧！',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: '共享钱包',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name}（副本）',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: '复制失败',
      /**
       * Title of the success notification shown when keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      offlineSuccess: '将始终同步「{name}」，使其在离线时完全可用',
      /**
       * Title of the success notification shown when no longer keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      notOfflineSuccess: '只在使用时同步「{name}」。离线时可能缺少部分数据',
      /**
       * Title of the error notification shown when keeping a wallet available offline, or no longer doing so, could not be stored
       */
      offlineFailed: '更改离线可用性失败',
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: '分享',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: '你的问候链接',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description: '生成一个可分享的链接，让他人验证你的身份并与你分享钱包',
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
        createTooltip: '创建以此昵称介绍你的链接和二维码',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: '已知用户',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: '你此前验证过身份的用户',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty: '还没有人。打开某人的问候链接即可添加，或扫描下方的二维码。',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: '通过二维码添加用户',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip: '打开相机，扫描身边的人的问候二维码',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: '问候',
      /**
       * Shown under the title when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: '你已经验证过这位用户',
      /**
       * Shown under the title when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: '有位用户自我介绍为：「{nickname}」',
      /**
       * Shown under the title when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown: '你此前验证过的一位用户自我介绍为：「{nickname}」',
      /**
       * Shown under the title when the greeting link cannot be read
       */
      damaged: '此问候链接不完整或已损坏',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: '同一位用户的旧记录',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: '你给对方起的昵称',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: '你给对方起的新昵称',
      /**
       * Label of the button that stores a new known user
       */
      add: '添加到已知用户',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: '验证这位用户并添加到你的已知用户',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: '更新已知用户',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip: '验证这位用户的新密钥并替换其记录',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: '用户已验证',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription: '昵称：「{nickname}」（v{version}）（{verifiedAt}）',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: '验证失败',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: '设置',
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: '更改密码',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          '更改密码会重新加密你所有的钱包。你需要向所有与你共享钱包的人发送新的问候链接，让他们恢复访问权限',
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
            '我理解，如果在更换密钥期间丢失此设备，即使记得密码，我也会失去对所有数据的访问权限，除非另一台受信任的设备离线保存了数据。中断的更换随时可以继续。',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          '更改密码需要在受信任设备上的会话。请重新登录并信任此设备。',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating: '有一个钱包正在更换新密钥。请等它完成后再更改密码。',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}：',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: '正在替换你的账户密钥...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: '正在给「{name}」更换新密钥...',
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
        rotationFailed: '为你的钱包更换新密钥失败，正在重试',
        confirm: {
          /**
           * Title of the modal asking the user to confirm who keeps access to the wallets they own
           */
          title: '谁将保留访问权限？',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            '所有保持勾选的人都会在你的新密钥下重新获得对你钱包的访问权限。请检查每个人的版本和验证日期。如果其中有人不是你验证过的版本，取消勾选：他们会失去访问权限，之后你可以用问候链接重新验证他们，并再次与他们分享钱包。{more}',
        },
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
      empty: '还没有账户。创建你的第一个吧！',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': '交易记录',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': '统计',
      /**
       * Shown in place of the statistics, which have no interface yet
       */
      empty: '统计功能还没有做好。',
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': '计划付款',
      /**
       * Shown in place of the list when the wallet has no planned payment. They cannot be created yet
       */
      empty: '此钱包没有计划付款。',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': '借贷',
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
      closed: '已结束',
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': '借贷',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '（{state}）',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: '免除这笔借出',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: '忽略这笔借入',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: '重新开启这笔借贷',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        '这笔借贷的所有交易记录都会保留，但即使尚未结清，它也会移到「已结束」一栏。你之后可以重新开启它。',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: '这笔借贷会回到「进行中」一栏。',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: '无法更改这笔借贷',
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': '分类',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': '标签',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: '还没有标签。创建你的第一个吧！',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: '现金',
      /**
       * Label of the account currency field
       */
      currency: '货币',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: '初始余额',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription: '作为「调整」分类下的一条交易记录保存',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: '初始余额日期',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: '无法保存账户',
    },
    categoryPicker: {
      /**
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: '选择分类',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: '图标',
      /**
       * Hint below the icon field, telling the user the field takes the name of an icon
       */
      iconDescription: '图标名称，例如 material-symbols:home-outline-rounded',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: '所属分类',
      /**
       * Option of the "Inside" field that puts the category at the top level, under no other
       */
      noParent: '无分类',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed: '钱包需要这个分类，可以重命名，但无法删除。',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: '无法保存分类',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: '删除分类「{name}」？',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        '其中的每一条交易记录和计划付款都需要移到其他分类。请选择移到哪里。',
      /**
       * Label of the field choosing which category the records move to
       */
      destination: '移动到',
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
         * Tooltip of an account tile while every account is shown, which narrows the page to that one account
         */
        only: '只显示此账户',
        /**
         * Tooltip of an account tile the page is not narrowed to, which adds it to the ones shown
         */
        also: '同时显示此账户',
        /**
         * Tooltip of an account tile the page is narrowed to, among others, which takes it out of the ones shown
         */
        stop: '不再显示此账户',
        /**
         * Tooltip of the only account tile the page is narrowed to, which widens the page back to every account
         */
        all: '显示所有账户',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: '最近的交易记录',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: '显示的交易记录时间范围',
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
      open: '新交易记录',
    },
    recordFormModal: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: '转出账户',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: '转入账户',
      /**
       * Message shown when a transfer would move money from an account into itself
       */
      sameAccount: '必须是另一个账户',
      /**
       * Label of the category field of a record
       */
      category: '分类',
      /**
       * Placeholder of the payee field
       */
      payeePlaceholder: '某某超市',
      /**
       * Placeholder of the description field
       */
      descriptionPlaceholder: '每月采购',
      /**
       * Label of the field holding when a record happened
       */
      datetime: '日期和时间',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: '删除交易记录',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning: '此交易记录将在所有拥有该钱包的设备上删除。',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        '这笔转账的两条记录都会在所有拥有该钱包的设备上删除。',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: '无法保存交易记录',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: '无法删除交易记录',
    },
    recordItem: {
      /**
       * Shown in place of the category of a record that is one half of a transfer
       */
      transfer: '转账',
      /**
       * Shown in place of the category of a record whose category this device does not hold
       */
      unknownCategory: '未知分类',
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
        '退出登录会从此设备删除所有钱包、交易记录和待上传的更改。下次登录时，只有已同步到服务器的内容可用。',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        '有一个钱包正在此设备上更换新密钥。现在退出登录会损坏它。只有在另一台拥有该钱包完整副本的受信任设备上才能恢复。',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending: '还有 {count} 项更改尚未上传，将会丢失。',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        '你已无权访问的 {count} 个钱包仍保存在此设备上，它们将会丢失。请先复制它们以保留。',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: '正在更换密钥...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: '密钥更换被中断了',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: '你已无权访问此钱包',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: '正在另一台设备上更换密钥...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified: '由你尚未验证的人分享。打开对方的问候链接即可使用',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          '分享者的密钥已更换。请用新的问候链接再次验证对方的身份，才能使用此钱包',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable: '请再发一个问候链接给分享者，让对方验证你的新身份',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: '打开此钱包',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: '此钱包无法打开',
        /**
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: '继续更换密钥',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: '重命名',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: '复制',
        /**
         * Tooltip of the checkbox on a wallet row that keeps every row of that wallet downloaded on this device
         */
        offline: '始终同步，使其在离线时完全可用。会占用更多存储、流量和电量',
        /**
         * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: '更多操作',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: '由「{nickname}」与你分享',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: '创建',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: '创建钱包失败',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: '重命名钱包',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: '保存',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: '重命名钱包失败',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy a fork would make is incomplete
       */
      title: '复制不完整的钱包？',
      /**
       * Paragraph of the fork modal explaining that this device doesn't hold the whole wallet, whose name is interpolated as {name}, so the fork might be incomplete
       */
      incomplete:
        '此设备没有「{name}」的全部内容，也无法下载其余部分，因此复制出的副本将不完整。对此你无能为力。',
      /**
       * Label of the button that forks the wallet despite the copy being incomplete
       */
      fork: '仍然复制',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: '分享「{name}」',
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
      noPeers: '请先用某人的问候链接把他们添加到你的已知用户。',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: '给这位已知用户所选的钱包访问权限',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: '收回这位用户对钱包的访问权限',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: '分享失败',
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
      deleting: '删除「{name}」会把它及其中的所有内容从此设备移除。',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        '所有与你共享它的人也会失去它，并不再收到你的更改。已在自己设备上保有副本的人可以选择留着，对此无能为力。',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        '你只是移除自己对「{name}」的访问权限。拥有者仍然保留它，并可以再次分享给你。',
      /**
       * Tooltip of the button that confirms deleting the wallet
       */
      deleteTooltip: '为所有共享此钱包的人删除它',
      /**
       * Tooltip of the button that confirms giving up the current user's own access to the wallet
       */
      leaveTooltip: '移除你自己对此钱包的访问权限',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: '删除失败',
    },
    walletRevokeModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      title: '撤销访问权限',
      /**
       * Paragraph of the revoke modal explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      warning:
        '每位被你取消勾选的人都会失去对「{name}」的访问权限，该钱包会获得新密钥。他们保留设备上已有的副本，并不再收到任何更改。',
      /**
       * Paragraph of the revoke modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        '请检查每位保留访问权限的人的版本和验证日期。如果其中有人不是你验证过的版本，请取消，并在撤销前用问候链接重新验证对方。',
      /**
       * Shown under the name of each known user in the revoke modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: '版本 {version}，验证于 {verifiedAt}',
      /**
       * Shown in place of the version or the verification date of a known user the current user no longer has
       */
      unknown: '?',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: '收回所有被你取消勾选的人的访问权限',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failed: '撤销失败',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: '继续更换密钥？',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        '「{name}」的密钥更换是在此设备上由一个已结束的会话开始的，其数据还留在这里。只有当你是在此设备上开始它时才继续。如果另一台设备正在更换，在此继续会使那次更换停滞。',
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: '继续',
      /**
       * Tooltip of the button that confirms continuing the key rotation
       */
      continueTooltip: '在此设备上继续更换密钥',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: '继续更换密钥失败',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale: '自你上次验证以来，这位用户的身份已经变化',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: '验证用户身份需要访问服务器',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip: '你上次给这位用户起的昵称。如果不一致，说明有问题。',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        '每次你重新验证这位用户，此数字都会增加。如果它曾减少，说明有问题。',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip: '你验证这位用户此版本的日期。如果不一致，说明有问题。',
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: '忘记此用户？',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        '忘记「{nickname}」会把对方从你的已知用户中移除。你无法再与对方分享钱包，要再次分享，必须先用新的问候链接重新验证对方。',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        '你与「{nickname}」分享的每个钱包都会先获得新密钥，让对方的访问权限在你忘记他们之前结束。他们保留设备上已有的副本，并不再收到任何更改。这些钱包的内容越多，所需时间就越长，所以请保持此窗口打开直到完成。',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        '请检查每位保留访问权限的人的版本和验证日期。如果其中有人不是你验证过的版本，请取消，并在忘记此用户之前用问候链接重新验证对方。{more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        '「{nickname}」与你分享的钱包会留在此设备上，但会变得无法使用，直到你用新的问候链接再次验证对方。它们的密钥属于对方，所以忘记对方无法收回其访问权限。请改为勾选你想从此设备移除的钱包。',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: '放弃你的访问权限并将其从此设备移除',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        '你的钱包仍在下载中。请等待完成，以免错过与此用户分享的任何钱包。',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        '为你的钱包更换新密钥需要在受信任设备上的会话。请重新登录并信任此设备，以忘记此用户。',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        '为你的钱包更换新密钥需要服务器。等你重新联网后，忘记此用户就能再次使用。',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        '你与此用户分享的其中一个钱包目前无法更改。请在首页检查你的钱包，然后重试。',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '正在给「{name}」更换新密钥，第 {current} 个（共 {total} 个）',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '正在将「{name}」从此设备移除',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '正在忘记「{nickname}」',
      /**
       * Shown beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '还有 {count} 项更改等待上传',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: '忘记此用户失败，对方仍是已知用户。',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        '为与这位用户分享的每个钱包更换新密钥，然后把对方从你的已知用户中移除',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: '你的问候链接',
      /**
       * Paragraph of the greeting link modal explaining how to hand the link over
       */
      description:
        '请你信任的人当面扫描此二维码，或通过安全渠道把下面的链接发给对方。',
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: '复制链接',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: '把问候链接复制到剪贴板',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: '问候链接已复制',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: '登录你的账户',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: '在此设备上退出你的账户',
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
       * Base text in which the content below is interpolated as a link
       */
      base: '只接受你认识的人通过安全渠道发来的问候。{more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: '如何安全地分享钱包：安全渠道',
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * Base text in which the label of the login page's trust checkbox is interpolated as {trust}, and the content below as a link
       */
      base: '为防止数据丢失，你只能在受信任的设备上更改密码。请重新登录并勾选「{trust}」。{more}',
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
      title: '免费离线版说明',
      /**
       * Body of the offline notice
       *
       * Base text in which the two contents below are interpolated as links
       */
      base: '你正在使用 Naito Wallet 的离线版，它现在是、将来也永远是{source}的。除了无法同步和分享钱包之外，没有任何功能缺失或受限。如果你想启用实时端到端加密同步，同时支持 Naito Wallet 背后的团队，欢迎考虑{account}！',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments
       *
       * Content interpolated in the string above as a link
       */
      source: '免费开源',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      sourceTooltip: '阅读 Naito Wallet 的承诺',
      /**
       * Name of the link to the signup page
       *
       * Content interpolated in the base string as a link
       */
      account: '创建账户',
      /**
       * Tooltip of the link to the signup page
       */
      accountTooltip: '创建账户以同步和分享你的钱包',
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
        durations: '最近时长',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: '日历周期',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: '上一个周期',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: '下一个周期',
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
          previous: '上个月',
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
          previous: '上个季度',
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
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: '删除账户「{name}」？',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: '它的交易记录和计划付款会一并删除。',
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
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: '删除标签「{name}」？',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting: '它会从关联过的交易记录和计划付款上移除。',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: '无法删除标签',
    },
    debtItem: {
      /**
       * What a debt where the user lent money says under the payee's name, where that name is interpolated as {payee}
       */
      lent: '{payee} 欠我',
      /**
       * What a debt where the user borrowed money says under the payee's name, where that name is interpolated as {payee}
       */
      borrowed: '我欠 {payee}',
      /**
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: '已结清',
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
       * Description of the amount field of the debt form, saying which sign means what
       */
      valueDescription: '负数金额表示借出，正数金额表示借入。',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: '无法保存借贷',
    },
    debtRecordFormModal: {
      /**
       * Description of the amount field of the form adding a record to a debt, where what would settle the debt is interpolated as {amount}
       */
      valueDescription: '{amount} 可结清这笔借贷。',
      /**
       * Placeholder of the description field of the form adding a record to a debt
       */
      descriptionPlaceholder: '第一次还款',
      /**
       * Title of the error notification shown when storing the record fails
       */
      failed: '无法保存交易记录',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: '解锁账户「{username}」',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: '解锁',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: '解锁失败',
    },
  },
} as const
