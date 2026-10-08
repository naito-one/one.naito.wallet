export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'Local-first приложение для личных финансов с E2EE',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'Не может быть пустым',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: 'Должно совпадать с «{field}»',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'Должно быть числом',
  },
  general: {
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'Доступность',
    /**
     * Label of the language selector
     */
    language: 'Язык',
    /**
     * Label of the theme selector
     */
    theme: 'Тема',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'Выйти',
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: 'Ваши изменения ещё сохраняются',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        'Последние изменения пока не сохранены на этом устройстве. Подождите немного и попробуйте уйти снова.',
      /**
       * Description used instead when writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'Сохранение на это устройство продолжает давать сбой. Ваши последние изменения существуют только в этой вкладке и будут потеряны при её закрытии.',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'Вы вышли из системы',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'Эта сессия была завершена на другом устройстве или истекла. Войдите снова, чтобы продолжить.',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: 'Такого кошелька не существует',
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description:
        'Возможно, он был удалён или ссылка неверна. Откройте его из списка своих кошельков.',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: 'Такого долга не существует',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        'Возможно, он был удалён или ссылка неверна. Откройте его из списка долгов кошелька.',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Отмена',
    /**
     * Names of the currencies an account can be held in, shown beside the currency code in the account form
     */
    currencies: {
      CHF: 'Швейцарский франк',
      EUR: 'Евро',
      GBP: 'Фунт стерлингов',
      USD: 'Доллар США',
    },
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: 'Закрыть',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: 'Поделиться',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: 'Отозвать',
    /**
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
     */
    delete: 'Удалить',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: 'Покинуть',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: 'Забыть',
    accessLevel: {
      /**
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'Может читать',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Может изменять',
    },
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: 'Подтвердить',
    /**
     * Label of every button that goes back one step: the button of the greeting page and the tooltip of the back button in a wallet's header
     */
    back: 'Назад',
    /**
     * Tooltip and accessible name of the button that opens and closes the sidebar of a wallet
     */
    toggleSidebar: 'Показать или скрыть боковую панель',
    /**
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'Подробнее',
    /**
     * Tooltip of every link to the Naito Wallet documentation about what the server can and cannot do: the one in the password change confirmation and the one in the forget user modal
     *
     * Check official documentation name in the corresponding language
     */
    threatModel: 'Модель угроз',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'Кошелёк «{name}»',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'Нет операций для показа',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'Создать кошелёк',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'Создать счёт',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: 'Изменить счёт',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: 'Создать метку',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: 'Изменить метку',
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: 'Создать категорию',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'Изменить категорию',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: 'Создать долг',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: 'Изменить долг',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: 'Создать операцию',
    /**
     * Label of every button that creates a transfer, which is money moved between two accounts of the wallet: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createTransfer: 'Создать перевод',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title and submit button of the modal it opens
     */
    editRecord: 'Изменить операцию',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'Добавить операцию',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'Название',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: 'Цвет',
    /**
     * Label of the field naming who the money went to or came from, in the record and debt forms
     */
    payee: 'Получатель',
    /**
     * Label of the free text field describing a record or a debt
     */
    description: 'Описание',
    /**
     * Label of the amount field of the record and debt forms. A negative amount is money spent and a positive one is money received
     */
    amount: 'Сумма',
    /**
     * Label of the account field of the record and debt forms
     */
    account: 'Счёт',
    /**
     * Label of the date field of the debt forms
     */
    date: 'Дата',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'Метки',
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'Войти',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'Имя пользователя',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'Пароль',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Доверять этому устройству',
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'Я не помню свой пароль :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Создать аккаунт',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Использовать офлайн без аккаунта',
    },
    signup: {
      /**
       * Title of the signup page, also shown above the signup form and as a label of the form submit button
       */
      signup: 'Регистрация',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'Подтвердите пароль',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'Сгенерировать другое',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'Генерация...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Я понимаю последствия забытого пароля и подтверждаю, что {manual} прочитано',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'руководство',
          /**
           * Tooltip of the link to the Naito Wallet user manual in the signup form
           */
          manualTooltip: 'Прочитать руководство Naito Wallet',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Я понимаю, что Naito One не может связаться со мной через мой аккаунт по поводу юридических изменений, и беру на себя полную ответственность следить за новостями через один из {channels}',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: 'публичных каналов',
          /**
           * Tooltip of the link to the page listing public channels of Naito Wallet in the signup form
           */
          channelsTooltip:
            'Посмотреть, как следить за юридическими и продуктовыми новостями Naito Wallet',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Использовать существующий аккаунт',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'Главная',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'Создать пустой кошелёк, который можете читать только вы',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'Кошельков пока нет. Создайте первый!',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Общий кошелёк',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (копия)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'Не удалось дублировать',
      /**
       * Title of the success notification shown when keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      offlineSuccess:
        '«{name}» теперь всегда синхронизируется, чтобы быть полностью доступным офлайн',
      /**
       * Title of the success notification shown when no longer keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      notOfflineSuccess:
        '«{name}» синхронизируется только при использовании. Офлайн некоторых данных может не быть',
      /**
       * Title of the error notification shown when keeping a wallet available offline, or no longer doing so, could not be stored
       */
      offlineFailed: 'Не удалось изменить доступность офлайн',
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: 'Поделиться',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'Ваша ссылка-приветствие',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'Создайте ссылку, которой можно поделиться, чтобы другие проверили вашу личность и делились кошельками с вами',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'Псевдоним',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'Получить ссылку',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip:
          'Создать ссылку и QR-код, которые представляют вас под этим псевдонимом',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'Известные пользователи',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'Пользователи, чьи личности вы уже проверили',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'Пока никого. Откройте чью-нибудь ссылку-приветствие, чтобы добавить, или отсканируйте QR-код ниже.',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Добавить по QR-коду',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'Открыть камеру и отсканировать QR-код приветствия того, кто рядом с вами',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Приветствие',
      /**
       * Shown under the title when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'Вы уже проверили этого пользователя',
      /**
       * Shown under the title when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'Пользователь представляется как: «{nickname}»',
      /**
       * Shown under the title when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'Пользователь, которого вы уже проверили, представляется как: «{nickname}»',
      /**
       * Shown under the title when the greeting link cannot be read
       */
      damaged: 'Эта ссылка-приветствие неполная или повреждена',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'Прежняя запись о том же пользователе',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'Ваш псевдоним для этого человека',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'Ваш новый псевдоним для этого человека',
      /**
       * Label of the button that stores a new known user
       */
      add: 'Добавить в известных пользователей',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip:
        'Проверить этого пользователя и добавить его в известных пользователей',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'Обновить запись',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip:
        'Проверить новые ключи этого пользователя и заменить его запись',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'Пользователь проверен',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription:
        'Псевдоним: «{nickname}» (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'Не удалось проверить',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'Настройки',
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'Изменить пароль',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'При смене пароля все ваши кошельки будут зашифрованы заново. Вам нужно будет отправить новые ссылки-приветствия всем, кто делится с вами кошельком, чтобы они восстановили доступ',
        form: {
          /**
           * Label of the current password field in the change password form
           */
          password: 'Текущий пароль',
          /**
           * Label of the new password field in the change password form
           */
          newPassword: 'Новый пароль',
          /**
           * Label of the new password confirmation field in the change password form
           */
          confirmNewPassword: 'Подтвердите новый пароль',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            'Я понимаю, что при потере этого устройства во время смены пароля я потеряю доступ ко всем своим данным, даже если помню пароли, если только другое доверенное устройство не хранит данные офлайн. Прерванную смену всегда можно продолжить.',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'Для смены пароля нужна сессия на доверенном устройстве. Войдите снова и доверьтесь этому устройству.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'Кошелёк получает новый ключ. Подождите, пока это закончится, прежде чем менять пароль.',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}:',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'Замена ключей вашего аккаунта...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: 'Кошелёк «{name}» получает новый ключ...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'Пароль изменён',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'Не удалось изменить пароль',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'Не удалось дать вашим кошелькам новые ключи, повторная попытка',
        confirm: {
          /**
           * Title of the modal asking the user to confirm who keeps access to the wallets they own
           */
          title: 'Кто сохранит доступ?',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'Все, кого вы оставите отмеченными, снова получат доступ к вашим кошелькам под новыми ключами. Проверьте версию и дату проверки каждого. Если у кого-то версия не та, которую вы проверяли, снимите отметку: он потеряет доступ, и позже вы можете проверить его снова по ссылке-приветствию и поделиться кошельком снова. {more}',
        },
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': 'Обзор',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': 'Счета',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: 'Счетов пока нет. Создайте первый!',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'Операции',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'Статистика',
      /**
       * Shown in place of the statistics, which have no interface yet
       */
      empty: 'Статистика пока не сделана.',
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'Запланированные платежи',
      /**
       * Shown in place of the list when the wallet has no planned payment. They cannot be created yet
       */
      empty: 'В этом кошельке нет запланированных платежей.',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': 'Долги',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: 'Дано в долг',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: 'Взято в долг',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: 'Закрыто',
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': 'Долг',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '({state})',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: 'Простить долг',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: 'Игнорировать долг',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: 'Открыть долг снова',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        'Все операции по долгу остаются, но он переходит в раздел «закрытые», даже если не погашен. Позже вы можете открыть его снова.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'Долг возвращается в раздел «открытые».',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'Не удалось изменить долг',
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'Категории',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'Метки',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: 'Меток пока нет. Создайте первую!',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'Наличные',
      /**
       * Label of the account currency field
       */
      currency: 'Валюта',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'Начальный баланс',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription:
        'Сохраняется как операция в категории «Корректировки»',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'Дата начального баланса',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: 'Не удалось сохранить счёт',
    },
    categoryPicker: {
      /**
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: 'Выберите категорию',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'Значок',
      /**
       * Hint below the icon field, telling the user the field takes the name of an icon
       */
      iconDescription:
        'Название значка, например material-symbols:home-outline-rounded',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'Внутри',
      /**
       * Option of the "Inside" field that puts the category at the top level, under no other
       */
      noParent: 'Без категории',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'Этой категории кошелёк не может лишиться. Её можно переименовать, но не удалить.',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'Не удалось сохранить категорию',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'Удалить категорию «{name}»?',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        'Каждую операцию и каждый запланированный платёж в ней нужно перенести в другую категорию. Выберите, в какую.',
      /**
       * Label of the field choosing which category the records move to
       */
      destination: 'Перенести в',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'Не удалось удалить категорию',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: 'Список счетов',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: 'Управлять счетами',
      filter: {
        /**
         * Tooltip of an account tile while every account is shown, which narrows the page to that one account
         */
        only: 'Показать только этот счёт',
        /**
         * Tooltip of an account tile the page is not narrowed to, which adds it to the ones shown
         */
        also: 'Показать также этот счёт',
        /**
         * Tooltip of an account tile the page is narrowed to, among others, which takes it out of the ones shown
         */
        stop: 'Больше не показывать этот счёт',
        /**
         * Tooltip of the only account tile the page is narrowed to, which widens the page back to every account
         */
        all: 'Показать все счета',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'Последние операции',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'Показать операции за',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: 'Все счета',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: 'Новая операция',
    },
    recordFormModal: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'Со счёта',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'На счёт',
      /**
       * Message shown when a transfer would move money from an account into itself
       */
      sameAccount: 'Должен быть другой счёт',
      /**
       * Label of the category field of a record
       */
      category: 'Категория',
      /**
       * Placeholder of the payee field
       */
      payeePlaceholder: 'Супермаркет',
      /**
       * Placeholder of the description field
       */
      descriptionPlaceholder: 'Продукты за месяц',
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'Дата и время',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: 'Удалить операцию',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'Эта операция будет удалена на всех устройствах, где есть этот кошелёк.',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'Обе половины этого перевода будут удалены на всех устройствах, где есть этот кошелёк.',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: 'Не удалось сохранить операцию',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: 'Не удалось удалить операцию',
    },
    recordItem: {
      /**
       * Shown in place of the category of a record that is one half of a transfer
       */
      transfer: 'Перевод',
      /**
       * Shown in place of the category of a record whose category this device does not hold
       */
      unknownCategory: 'Неизвестная категория',
    },
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'Выйти?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'При выходе с этого устройства удаляются все кошельки, все операции и все изменения в очереди. При следующем входе будет доступно только то, что синхронизировано с сервером.',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'На этом устройстве кошелёк получает новый ключ. Выход сейчас повредит его. Восстановить его можно будет только с другого доверенного устройства с полной копией этого кошелька.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        '{count} изменение ещё не выгружено и будет потеряно. | {count} изменения ещё не выгружены и будут потеряны. | {count} изменений ещё не выгружено и будет потеряно.',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'У вас больше нет доступа к {count} кошельку, который всё ещё хранится на этом устройстве, и он будет потерян. Сначала продублируйте его, чтобы сохранить. | У вас больше нет доступа к {count} кошелькам, которые всё ещё хранятся на этом устройстве, и они будут потеряны. Сначала продублируйте их, чтобы сохранить. | У вас больше нет доступа к {count} кошелькам, которые всё ещё хранятся на этом устройстве, и они будут потеряны. Сначала продублируйте их, чтобы сохранить.',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'Идёт смена ключа...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'Смена ключа была прервана',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'У вас больше нет доступа к этому кошельку',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Смена ключа идёт на другом устройстве...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'Кошелёк отправлен тем, кого вы не проверили. Откройте ссылку-приветствие от этого человека, чтобы пользоваться им',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'Ключи того, кто поделился, изменились. Проверьте личность этого человека снова по новой ссылке-приветствию, чтобы пользоваться этим кошельком',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          'Отправьте тому, кто поделился, новую ссылку-приветствие, чтобы он проверил вашу новую личность',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: 'Открыть этот кошелёк',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: 'Этот кошелёк нельзя открыть',
        /**
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: 'Продолжить смену ключа',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: 'Переименовать',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'Дублировать',
        /**
         * Tooltip of the checkbox on a wallet row that keeps every row of that wallet downloaded on this device
         */
        offline:
          'Всегда синхронизировать, чтобы быть полностью доступным офлайн. Использует больше места, трафика и заряда батареи',
        /**
         * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: 'Дополнительные действия',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'Поделился с вами «{nickname}»',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Создать',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'Не удалось создать кошелёк',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Переименовать кошелёк',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Сохранить',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'Не удалось переименовать кошелёк',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy a fork would make is incomplete
       */
      title: 'Дублировать неполный кошелёк?',
      /**
       * Paragraph of the fork modal explaining that this device doesn't hold the whole wallet, whose name is interpolated as {name}, so the fork might be incomplete
       */
      incomplete:
        'На этом устройстве нет всего «{name}», и остальное скачать не удаётся, поэтому дубликат будет неполным. С этим ничего не сделать.',
      /**
       * Label of the button that forks the wallet despite the copy being incomplete
       */
      fork: 'Всё равно дублировать',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'Поделиться кошельком «{name}»',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: 'Известный пользователь',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname} (версия {version})',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers:
        'Сначала добавьте кого-нибудь в известных пользователей по его ссылке-приветствию.',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: 'Дать этому пользователю выбранный доступ к кошельку',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'Забрать у этого пользователя доступ к кошельку',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'Не удалось поделиться',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'Удалить кошелёк',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'Покинуть кошелёк',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting:
        'Удаление «{name}» убирает его и всё внутри с этого устройства.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'Все, с кем вы им поделились, тоже теряют его и больше не получают ваши изменения. Кто уже имеет копию на своём устройстве, может решить оставить её, и с этим ничего не сделать.',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'Вы убираете только свой доступ к «{name}». Владелец сохраняет кошелёк и может снова поделиться им с вами.',
      /**
       * Tooltip of the button that confirms deleting the wallet
       */
      deleteTooltip: 'Удалить этот кошелёк у всех, с кем он общий',
      /**
       * Tooltip of the button that confirms giving up the current user's own access to the wallet
       */
      leaveTooltip: 'Убрать свой доступ к этому кошельку',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'Не удалось удалить',
    },
    walletRevokeModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      title: 'Отозвать доступ',
      /**
       * Paragraph of the revoke modal explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'Каждый, с кого вы снимете отметку, теряет доступ к «{name}», и кошелёк получает новый ключ. Копия, которая уже есть на его устройстве, остаётся, но новых изменений он не получает.',
      /**
       * Paragraph of the revoke modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Проверьте версию и дату проверки у всех, кто сохраняет доступ. Если у кого-то версия не та, которую вы проверяли, отмените и проверьте его снова по ссылке-приветствию, прежде чем отзывать доступ.',
      /**
       * Shown under the name of each known user in the revoke modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'Версия {version}, проверено {verifiedAt}',
      /**
       * Shown in place of the version or the verification date of a known user the current user no longer has
       */
      unknown: '?',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'Забрать доступ у всех, с кого вы сняли отметку',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failed: 'Не удалось отозвать доступ',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: 'Продолжить смену ключа?',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'Смена ключа для «{name}» была начата на этом устройстве сеансом, который уже закончился, и её данные ждут здесь. Продолжайте только если вы начали её на этом устройстве. Если ключ прямо сейчас меняет другое устройство, продолжение здесь остановит ту смену.',
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: 'Продолжить',
      /**
       * Tooltip of the button that confirms continuing the key rotation
       */
      continueTooltip: 'Продолжить смену ключа на этом устройстве',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: 'Не удалось продолжить смену ключа',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale:
        'Личность этого пользователя изменилась с момента вашей последней проверки',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'Для проверки личности пользователей нужен доступ к серверу',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'Псевдоним, который вы в последний раз выбрали для этого человека. Если он не совпадает, что-то не так.',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'Это число увеличивается каждый раз, когда вы повторно проверяете этого пользователя. Если оно вдруг уменьшится, что-то не так.',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'Дата, когда вы проверили эту версию этого пользователя. Если она не совпадает, что-то не так.',
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'Забыть пользователя?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        'Если забыть «{nickname}», он уйдёт из ваших известных пользователей. Вы больше не сможете делиться с ним кошельками, а чтобы снова смогли, вам нужно будет проверить его по новой ссылке-приветствию.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'Каждый кошелёк, которым вы поделились с «{nickname}», сначала получит новый ключ, чтобы его доступ закончился, прежде чем вы его забудете. Копия, которая уже есть на его устройстве, остаётся, но новых изменений он не получает. Это займёт больше времени, чем больше в этих кошельках данных, так что держите это окно открытым, пока процесс не завершится.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Проверьте версию и дату проверки у всех, кто сохраняет доступ. Если у кого-то версия не та, которую вы проверяли, отмените и проверьте его снова по ссылке-приветствию, прежде чем забыть этого пользователя. {more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'Кошельки, которыми с вами поделился «{nickname}», остаются на этом устройстве и становятся непригодными для использования, пока вы не проверите его снова по новой ссылке-приветствию. Их ключи принадлежат ему, так что забыть его не лишит его доступа. Вместо этого отметьте те, которые хотите убрать с этого устройства.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'Отказаться от доступа и убрать его с этого устройства',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'Ваши кошельки ещё загружаются. Подождите, пока это закончится, чтобы не пропустить ни один кошелёк, которым поделился этот пользователь.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Чтобы дать вашим кошелькам новые ключи, нужна сессия на доверенном устройстве. Войдите снова и доверьтесь этому устройству, чтобы забыть этого пользователя.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Чтобы дать вашим кошелькам новые ключи, нужен сервер. Забыть этого пользователя снова получится, когда вы вернётесь онлайн.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'Один из кошельков, которыми вы поделились с этим пользователем, сейчас нельзя изменить. Проверьте свои кошельки на главной странице и попробуйте снова.',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Кошелёк «{name}» получает новый ключ, {current} из {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: 'Удаление «{name}» с этого устройства',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: 'Забываем «{nickname}»',
      /**
       * Shown beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '{count} изменений ожидают выгрузки',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed:
        'Не удалось забыть этого пользователя, он всё ещё в известных пользователях.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'Дать новый ключ каждому кошельку, которым вы поделились с этим пользователем, и затем убрать его из известных пользователей',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'Ваша ссылка-приветствие',
      /**
       * Paragraph of the greeting link modal explaining how to hand the link over
       */
      description:
        'Попросите человека, которому вы доверяете, отсканировать этот QR-код лично, или отправьте ему ссылку ниже по защищённому каналу.',
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'Скопировать ссылку',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'Скопировать ссылку-приветствие в буфер обмена',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'Ссылка-приветствие скопирована',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'Войти в свой аккаунт',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'Выйти из аккаунта на этом устройстве',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: 'Изменить язык и тему',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * Base text in which the content below is interpolated as a link
       */
      base: 'Принимайте приветствия только от людей, которых вы знаете, и только по защищённым каналам. {more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Как безопасно поделиться кошельком: защищённые каналы',
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * Base text in which the label of the login page's trust checkbox is interpolated as {trust}, and the content below as a link
       */
      base: 'Чтобы не допустить потери данных, вы можете менять пароль только с доверенного устройства. Войдите снова и отметьте «{trust}». {more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Смена пароля',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'О бесплатной офлайн-версии',
      /**
       * Body of the offline notice
       *
       * Base text in which the two contents below are interpolated as links
       */
      base: 'Вы используете офлайн-версию Naito Wallet, которая {source} и навсегда такой останется. Ни одна функция не отсутствует и не ограничена, кроме синхронизации и обмена кошельками. Если вы хотите включить синхронизацию в реальном времени со сквозным шифрованием и поддержать людей, которые делают Naito Wallet, подумайте о том, чтобы {account}!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments
       *
       * Content interpolated in the string above as a link
       */
      source: 'бесплатна и с открытым исходным кодом',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      sourceTooltip: 'Прочитать обязательства Naito Wallet',
      /**
       * Name of the link to the signup page
       *
       * Content interpolated in the base string as a link
       */
      account: 'создать аккаунт',
      /**
       * Tooltip of the link to the signup page
       */
      accountTooltip:
        'Создать аккаунт, чтобы синхронизировать кошельки и делиться ими',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'Период',
      groups: {
        /**
         * Heading of the spans that end now, such as the last 30 days, in the span selector
         */
        durations: 'Промежутки',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'Периоды',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'Предыдущий период',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'Следующий период',
      durations: {
        /**
         * Name of a span of days ending now, where how many days it covers is interpolated as {count}. One form per plural form of the language. Keyed by Luxon's duration units, so the keys are plural
         */
        days: 'Последний {count} день | Последние {count} дня | Последние {count} дней',
        /**
         * Name of a span of weeks ending now, where how many weeks it covers is interpolated as {count}. One form per plural form of the language
         */
        weeks:
          'Последняя {count} неделя | Последние {count} недели | Последние {count} недель',
        /**
         * Name of a span of months ending now, where how many months it covers is interpolated as {count}. One form per plural form of the language
         */
        months:
          'Последний {count} месяц | Последние {count} месяца | Последние {count} месяцев',
        /**
         * Name of a span of years ending now, where how many years it covers is interpolated as {count}. One form per plural form of the language
         */
        years:
          'Последний {count} год | Последние {count} года | Последние {count} лет',
      },
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: 'День',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: 'Неделя',
        /**
         * Name of the calendar month as a span the list of records can cover
         */
        month: 'Месяц',
        /**
         * Name of the calendar quarter as a span the list of records can cover
         */
        quarter: 'Квартал',
        /**
         * Name of the calendar year as a span the list of records can cover
         */
        year: 'Год',
      },
      relative: {
        day: {
          /**
           * Shown when the list of records covers the current day
           */
          current: 'Сегодня',
          /**
           * Shown when the list of records covers the day before the current one
           */
          previous: 'Вчера',
          /**
           * Shown when the list of records covers an earlier day, where how many days back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} день назад | {count} дня назад | {count} дней назад',
        },
        week: {
          /**
           * Shown when the list of records covers the current week
           */
          current: 'Эта неделя',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: 'Прошлая неделя',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} неделю назад | {count} недели назад | {count} недель назад',
        },
        month: {
          /**
           * Shown when the list of records covers the current month
           */
          current: 'Этот месяц',
          /**
           * Shown when the list of records covers the month before the current one
           */
          previous: 'Прошлый месяц',
          /**
           * Shown when the list of records covers an earlier month, where how many months back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} месяц назад | {count} месяца назад | {count} месяцев назад',
        },
        quarter: {
          /**
           * Shown when the list of records covers the current quarter
           */
          current: 'Этот квартал',
          /**
           * Shown when the list of records covers the quarter before the current one
           */
          previous: 'Прошлый квартал',
          /**
           * Shown when the list of records covers an earlier quarter, where how many quarters back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} квартал назад | {count} квартала назад | {count} кварталов назад',
        },
        year: {
          /**
           * Shown when the list of records covers the current year
           */
          current: 'Этот год',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: 'Прошлый год',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} год назад | {count} года назад | {count} лет назад',
        },
      },
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: 'Удалить счёт «{name}»?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting:
        'Его операции и запланированные платежи удаляются вместе с ним.',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'Не удалось удалить счёт',
    },
    labelFormModal: {
      /**
       * Placeholder of the name field of the label form
       */
      namePlaceholder: 'Работа',
      /**
       * Title of the error notification shown when storing the label fails
       */
      failed: 'Не удалось сохранить метку',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: 'Удалить метку «{name}»?',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'Она убирается с операций и запланированных платежей, к которым была привязана.',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'Не удалось удалить метку',
    },
    debtItem: {
      /**
       * What a debt where the user lent money says under the payee's name, where that name is interpolated as {payee}
       */
      lent: '{payee} должен мне',
      /**
       * What a debt where the user borrowed money says under the payee's name, where that name is interpolated as {payee}
       */
      borrowed: 'Я должен {payee}',
      /**
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: 'Погашен',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'Иван Иванов',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'Билеты на концерт',
      /**
       * Description of the amount field of the debt form, saying which sign means what
       */
      valueDescription:
        'Отрицательная сумма даёт деньги в долг, положительная берёт их в долг.',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: 'Не удалось сохранить долг',
    },
    debtRecordFormModal: {
      /**
       * Description of the amount field of the form adding a record to a debt, where what would settle the debt is interpolated as {amount}
       */
      valueDescription: '{amount} полностью погашает этот долг.',
      /**
       * Placeholder of the description field of the form adding a record to a debt
       */
      descriptionPlaceholder: 'Первый платёж',
      /**
       * Title of the error notification shown when storing the record fails
       */
      failed: 'Не удалось сохранить операцию',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'Разблокировать аккаунт «{username}»',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'Разблокировать',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Не удалось разблокировать',
    },
  },
} as const
