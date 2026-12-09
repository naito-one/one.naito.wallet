export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'Локальный зашифрованный учёт денег',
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
     * Message for a string that is too short. The minimum number of characters is interpolated as {min}
     */
    minLength: 'Минимум {min} симв.',
    /**
     * Message for a string that is too long. The maximum number of characters is interpolated as {max}
     */
    maxLength: 'Максимум {max} симв.',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'Должно быть числом',
    /**
     * Generic message for validating a field that counts something, so it has to be a whole number of at least 1
     */
    count: 'Целое число не меньше 1',
    /**
     * Generic message for validating a field that has to be a number above zero, such as an exchange rate
     */
    positive: 'Число больше 0',
  },
  errors: {
    /**
     * Shown when signing up with a username another account already has
     */
    usernameTaken: 'Это имя пользователя уже занято. Создайте другое.',
    /**
     * Shown when a client makes too many signup, login or username requests in a short time, so the server refuses more for a while
     */
    tooManyRequests: 'Слишком много попыток. Повторите через несколько минут.',
    /**
     * Shown when signing up without an invite link on a server that only takes accounts with one
     */
    registrationClosed:
      'Этот сервер создаёт аккаунты только по ссылке-приглашению. Попросите её у администратора.',
    /**
     * Shown when signing up with an invite link that was already used, has expired, or was made for another username
     */
    inviteInvalid:
      'Эта ссылка-приглашение уже использована, истекла или выдана для другого имени. Попросите новую.',
    /**
     * Shown when cancelling a Bitcoin top-up whose payment was already sent
     */
    depositPaying:
      'Платёж уже в пути. Он поступит на ваш аккаунт после подтверждения.',
    /**
     * Shown when logging in with a username that has no account, or with the wrong password
     */
    wrongCredentials: 'Неверное имя пользователя или пароль',
    /**
     * Shown when the server has no account for a user, such as the one a greeting link introduces
     */
    userNotFound: 'Аккаунта этого пользователя не существует',
    /**
     * Shown when another session of the same user is changing the keys of a wallet. Only one session can change them at a time
     */
    rotationHeldElsewhere: 'Другой сеанс меняет ключи этого кошелька',
    /**
     * Shown when the password typed to unlock the session or to change the password is not the user's current password
     */
    wrongPassword: 'Неверный пароль',
    /**
     * Shown when the user opens a greeting link they created themselves. A greeting link introduces a user to someone else
     */
    greetingIntroducesYou: 'Эта ссылка-приветствие представляет вас',
    /**
     * Shown when the keys the server holds for the user a greeting link introduces are not the keys in the link. The server may be lying, so the user can't be trusted
     */
    greetingKeysMismatch:
      'Ключи пользователя на сервере не совпадают со ссылкой-приветствием, поэтому им нельзя доверять',
    /**
     * Shown when the keys the server holds for a user were not signed by that user. The server may be lying, so the user can't be trusted
     */
    publishedKeysInvalid:
      'Ключи пользователя на сервере не подписаны им самим, поэтому им нельзя доверять',
    /**
     * Shown when a known user's keys are no longer the ones the current user verified, because they changed their password or the server is lying. {nickname} is the name the current user gave them
     */
    peerKeysChanged:
      'Ключи пользователя {nickname} изменились с момента проверки. Проверьте их снова по новой ссылке-приветствию.',
    /**
     * Shown as a warning in the password change form and the modals that share, unshare or rotate wallets while the account has no time paid, and as an error when the server refuses one of these changes for that reason. The grace period after the paid time ends doesn't count
     */
    paymentRequired:
      'Для общего доступа к кошелькам и смены пароля на аккаунте должно быть оплачено время.',
    /**
     * Shown when the code the user typed to prove the account to support doesn't have the shape of one
     */
    proofCodeMalformed:
      'Это не код от поддержки. Скопируйте его из обращения ещё раз.',
    /**
     * Shown when the code the user typed to prove the account to support was already used by another account
     */
    proofCodeTaken: 'Этот код уже использован. Попросите у поддержки новый.',
    /**
     * Shown when a request could not reach the server
     */
    network:
      'Не удалось связаться с сервером. Проверьте подключение и повторите попытку.',
    /**
     * Shown for any error without a more precise message, such as a bug
     */
    unknown: 'Что-то пошло не так',
  },
  general: {
    debts: {
      /**
       * What a debt where the user lent money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      lent: '{payee} должен мне',
      /**
       * What a debt where the user borrowed money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      borrowed: 'Я должен {payee}',
      /**
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: 'Погашен',
    },
    openBetaToast: {
      /**
       * Title of the toast shown after signing up or logging in during the open beta
       */
      title: 'Вы участвуете в открытой бете!',
      /**
       * Body of the toast shown after signing up or logging in during the open beta. The feedback button is a square icon button at the top of the screen, which opens the support page. {date} is when the open beta ends
       */
      description:
        'До {date} сообщайте о проблемах и делитесь отзывами через кнопку обратной связи вверху слева. Приятного пользования Naito Wallet!',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'Вышел Naito Wallet {version}',
      description: {
        /**
         * Body of the update toast in the Android app downloaded from GitHub
         */
        github: 'Чтобы обновить приложение, скачайте новый APK с GitHub.',
        /**
         * Body of the update toast in the Android app installed from Google Play
         */
        google: 'Обновите приложение в Google Play.',
        /**
         * Body of the update toast in the iOS app
         */
        apple: 'Обновите приложение в App Store.',
      },
      /**
       * Button of the update toast in the Android app downloaded from GitHub, which opens the release's page on GitHub
       */
      download: 'Скачать',
      /**
       * Button of the update toast in the store apps, which opens the app's page in the store
       */
      update: 'Обновить',
    },
    seatToast: {
      /**
       * Title of the toast shown once after signing up, to one of the first accounts of the open beta, which got free months
       */
      title: 'Спасибо, что вы среди первых тестировщиков!',
      /**
       * Body of the toast shown once after signing up, to one of the first accounts of the open beta. {n} is how many months the account got for free
       */
      description:
        'В благодарность ваш аккаунт бесплатен {n} месяц. | В благодарность ваш аккаунт бесплатен {n} месяца. | В благодарность ваш аккаунт бесплатен {n} месяцев.',
    },
    /**
     * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip:
      'Как безопасно делиться кошельком: защищённые каналы',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'Naito Wallet шифрует ваши данные в браузере, поэтому ему нужен JavaScript. Включите его для этого сайта.',
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: 'Другие действия',
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee:
      'Также установить категорию «{category}» для другой записи получателя «{payee}»? | Также установить категорию «{category}» для {count} других записей получателя «{payee}»? | Также установить категорию «{category}» для {count} других записей получателя «{payee}»?',
    /**
     * Button accepting the offer to give the picked category to the other records of the same payee
     */
    acceptSamePayee: 'Да',
    /**
     * Button dismissing the offer to give the picked category to the other records of the same payee
     */
    declineSamePayee: 'Нет',
    offlineTrialEnded: {
      /**
       * Title of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      title: 'Пробный период без аккаунта закончился',
      /**
       * Body of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      description:
        'Создайте аккаунт или войдите, чтобы продолжить пользоваться Naito Wallet. Ваши кошельки перейдут на аккаунт, либо вы можете восстановить их и перестать пользоваться приложением.',
    },
    /**
     * Label of the button that exports every wallet this device holds, one file each. Shown in the unlock modal, where it needs no password, on the paywall of the Android and iOS apps, and on their login and signup pages once their trial without an account ended
     */
    recoverData: 'Восстановить мои данные',
    /**
     * How long the free trial of the subscription lasts, on the paywall of the store apps. {n} is a number of days
     */
    freeTrial: '{n} день бесплатно | {n} дня бесплатно | {n} дней бесплатно',
    recurrences: {
      /**
       * How often a planned payment repeats, in the recurrence field of the record form and in the list of planned payments. {n} is the number of days between two payments
       */
      daily: 'Раз в {n} день | Раз в {n} дня | Раз в {n} дней',
      /**
       * How often a planned payment repeats. {n} is the number of weeks between two payments
       */
      weekly: 'Раз в {n} неделю | Раз в {n} недели | Раз в {n} недель',
      /**
       * How often a planned payment repeats. {n} is the number of months between two payments
       */
      monthly: 'Раз в {n} месяц | Раз в {n} месяца | Раз в {n} месяцев',
      /**
       * How often a planned payment repeats. {n} is the number of years between two payments
       */
      yearly: 'Раз в {n} год | Раз в {n} года | Раз в {n} лет',
      /**
       * A weekly recurrence and its days. {every} is a text like "Every 2 weeks", {days} a list of weekday names like "Monday and Wednesday"
       */
      onWeekdays: '{every}: {days}',
      /**
       * A monthly recurrence and the day of the month it pays on. {every} is a text like "Every 2 months"
       */
      onDay: '{every}, {day}-го числа',
      /**
       * A monthly recurrence starting on the 29th or 30th. It pays on the last day of the months too short to have that day. {every} is a text like "Every 2 months"
       */
      onDayOrLast:
        '{every}, {day}-го числа или в последний день более коротких месяцев',
      /**
       * A monthly recurrence starting on the 31st. It pays on the last day of every month. {every} is a text like "Every 2 months"
       */
      onLastDay: '{every}, в последний день месяца',
      onWeekOfMonth: {
        /**
         * A monthly recurrence paying on the first given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        first: '{every}: {weekday} первой недели',
        /**
         * A monthly recurrence paying on the second given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        second: '{every}: {weekday} второй недели',
        /**
         * A monthly recurrence paying on the third given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        third: '{every}: {weekday} третьей недели',
        /**
         * A monthly recurrence paying on the fourth given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        fourth: '{every}: {weekday} четвёртой недели',
        /**
         * A monthly recurrence paying on the last given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        last: '{every}: {weekday} последней недели',
      },
      /**
       * A recurrence that ends on a date. {schedule} is a text like "Every month on day 15", {date} the last date that can have a payment
       */
      until: '{schedule}, до {date}',
      /**
       * A recurrence that ends after a number of payments. {schedule} is a text like "Every month on day 15", {n} the number of payments
       */
      count: '{schedule}, {n} раз | {schedule}, {n} раза | {schedule}, {n} раз',
      /**
       * Shown in place of the recurrence of a planned payment that happens only once
       */
      once: 'Один раз',
    },
    /**
     * Shown in place of the category of a record or a planned payment whose category this device does not hold
     */
    unknownCategory: 'Неизвестная категория',
    /**
     * Shown in place of various dates and numbers that we don't know or can't parse
     */
    unknown: '?',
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
        'Последние изменения ещё не сохранены на этом устройстве. Немного подождите и повторите выход.',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet and writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'Сохранить изменения на устройстве не удаётся раз за разом. Последние изменения есть только в этой вкладке, и при её закрытии они пропадут.',
    },
    /**
     * Label of the buttons that open the window to delete the account and keep its wallets on this device
     */
    switchOffline: 'Перейти на офлайн-версию',
    storeOtherAccount: {
      /**
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      title: 'Эта подписка относится к другому аккаунту',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      description:
        'Ваш аккаунт в магазине уже оплачивает другой аккаунт Naito Wallet. Войдите в него или оформите подписку с другого аккаунта в магазине.',
    },
    accountDeletion: {
      /**
       * Item of the list of warnings in the modals that delete the account, saying everyone the user shared their wallets with is asked whether to delete them or keep a copy
       */
      shared:
        'Всем, с кем вы делились кошельками, предложат удалить их или оставить копию.',
      /**
       * Item of the list of warnings in the modals that delete the account, saying the paid time left on the account is not refunded
       */
      paidTime: 'Оставшееся на аккаунте время будет потеряно.',
      /**
       * Label of the text field in the modals that delete the account, where the user types their username, interpolated as {username}, to enable the button
       */
      confirmUsername: 'Для подтверждения введите «{username}» в поле ниже',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'Не удалось удалить аккаунт',
      cardNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        title: 'Ваша карта может остаться сохранённой',
        /**
         * Description of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        description:
          'Аккаунт удалён, но мы не смогли удалить карту, сохранённую для регулярных платежей. Мы продолжим попытки. Свяжитесь с нами, если хотите быть уверены, что с неё больше не спишут деньги.',
      },
      subscriptionNotCancelled: {
        /**
         * Title of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        title: 'Подписка может продлиться',
        /**
         * Description of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        description:
          'Аккаунт удалён, но Google Play не отменил вашу подписку. Мы продолжим попытки. Отмените её в Google Play, чтобы она точно не продлевалась.',
      },
      /**
       * Item of the list of warnings in the modals that delete the account, shown when the account has an App Store subscription, which we can't cancel for the user
       */
      appleSubscription:
        'Удаление аккаунта не отменяет подписку App Store. Сначала отмените её в настройках устройства.',
    },
    accountDeleted: {
      /**
       * Title of the toast shown when this device found its account deleted, such as after a year without payment, and kept the wallets as wallets without an account
       */
      title: 'Вашего аккаунта больше нет',
      /**
       * Description of the toast shown when this device found its account deleted and kept the wallets as wallets without an account
       */
      description:
        'Теперь вы пользуетесь офлайн-версией. Ваши кошельки сохранены на этом устройстве.',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'Вы вышли из аккаунта',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'Этот сеанс завершён на другом устройстве или истёк. Войдите снова, чтобы продолжить.',
    },
    changesRefused: {
      /**
       * Title of the toast shown when the server refused some of the user's changes for good, such as an edit to a wallet they may only read. The changes were discarded and will not be retried
       */
      title: 'Некоторые изменения не сохранены',
      /**
       * Description of the toast shown when the server refused some of the user's changes for good. {n} is how many changes were discarded
       */
      description:
        'Сервер отклонил {n} ваше изменение, поэтому оно отменено. | Сервер отклонил {n} ваших изменения, поэтому они отменены. | Сервер отклонил {n} ваших изменений, поэтому они отменены.',
    },
    appUpdate: {
      /**
       * Title of the toast shown once a new version of the app has been downloaded in the background. It stays until the user reloads or dismisses it
       */
      title: 'Новая версия готова!',
      /**
       * Description of the toast offering the new version. Reloading switches every open tab of the app to it at once
       */
      description: 'Перезагрузите, чтобы её использовать.',
      /**
       * Button of the new version toast that reloads the app into the new version
       */
      reload: 'Перезагрузить',
      /**
       * Link at the end of the new version toast's description that opens the list of changes on the Naito One website, in a new tab
       */
      changelog: 'Что нового',
    },
    clockAhead: {
      /**
       * Title of the toast shown while the server refuses the user's changes because the date and time of their device are ahead of the server's. It stays until the clock is correct
       */
      title: 'Часы вашего устройства спешат',
      /**
       * Description of the toast shown while the device's clock is ahead of the server's. The changes stay on the device and are saved once the clock is correct
       */
      description:
        'Изменения на этом устройстве не сохранятся, пока дата и время не будут верными.',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: 'Такого кошелька нет',
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description:
        'Возможно, он удалён или ссылка неверна. Откройте его из списка своих кошельков.',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: 'Такого долга нет',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        'Возможно, он удалён или ссылка неверна. Откройте его из списка долгов кошелька.',
    },
    plannedNotFound: {
      /**
       * Title of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      title: 'Такого планового платежа нет',
      /**
       * Description of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      description:
        'Возможно, он удалён или ссылка неверна. Откройте его из списка плановых платежей кошелька.',
    },
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'Поиск',
    /**
     * Option of a filter that leaves every item in the list
     */
    all: 'Все',
    sorts: {
      /**
       * Option ordering a list by name, from A to Z
       */
      name: 'По названию',
      /**
       * Option ordering a list newest first
       */
      recent: 'Сначала новые',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Отмена',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the Naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      'Перехватывайте, только если другое устройство потеряно. Если оно ещё меняет ключи, подождите. После перехвата останется только то, что хранится на этом устройстве, и то, что оно ещё может открыть на сервере. Изменения, которые есть только на другом устройстве, будут безвозвратно потеряны. {more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      'Я понимаю, что изменения, которые есть только на другом устройстве, и уже обновлённые строки, которых нет на этом устройстве, будут безвозвратно потеряны',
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
      read: 'Чтение',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Запись',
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
    toggleSidebar: 'Показать или скрыть боковое меню',
    /**
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'Подробнее',
    /**
     * Tooltip of every link to the Naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'Проверка известных пользователей',
    /**
     * Tooltip of the link to the Naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'Смена ключей',
    /**
     * Tooltip of the link to the Naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'Без восстановления пароля',
    /**
     * Name of the link to the Naito One Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: 'Условия использования',
    /**
     * Name of the link to the Naito One Privacy Policy, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    privacyPolicy: 'Политика конфиденциальности',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'Кошелёк «{name}»',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'Нет записей для показа.',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'Создать кошелёк',
    /**
     * Shown in place of the name of an import template the user didn't name, with the name of the sheet it reads as {sheet}
     */
    unnamedTemplate: 'Шаблон без названия ({sheet})',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'Создать счёт',
    /**
     * Tooltip of the buttons that open the modal creating an account: the one at the end of the accounts page and the one on a wallet's overview
     */
    createAccountTooltip:
      'Добавьте место, где хранятся ваши деньги, например банковский счёт или наличные',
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
    createRecord: 'Создать запись',
    /**
     * Label of every button that creates a planned payment: the floating button of the planned payments page, and the title and submit button of the modal it opens
     */
    createPlanned: 'Создать плановый платёж',
    /**
     * Tooltip of the buttons that create a record, a debt or a planned payment. Shown while they are disabled because the wallet has no account yet
     */
    requiresAccount:
      'Сначала создайте свой первый счёт, затем добавляйте записи',
    /**
     * Shown in the record list in place of the category of a transfer between two of the wallet's accounts, and used as the name of the wallet's transfers category when a wallet is created
     */
    transfer: 'Перевод',
    /**
     * Shown in the record list in place of the category of a transfer to or from somewhere the wallet does not track
     */
    transferOutside: 'Внешний перевод',
    /**
     * Option offered on both sides of a transfer, standing for somewhere the wallet does not track, so that money can be moved in from or out to it
     */
    outside: 'Вне кошелька',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title of the modal it opens
     */
    editRecord: 'Изменить запись',
    /**
     * Label of the button that saves changes to an existing record
     */
    saveRecord: 'Сохранить запись',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'Добавить запись',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'Название',
    /**
     * Label of the currency field of every form that has one: the wallet and account forms
     */
    currency: 'Валюта',
    /**
     * Label of the currency field of the wallet forms. The wallet's totals are shown in this currency, converting the accounts in other currencies
     */
    mainCurrency: 'Основная валюта',
    /**
     * Description under the main currency field of the wallet forms
     */
    mainCurrencyDescription:
      'Валюта для показа итогов, долгов и статистики. Её можно менять в любое время. Счета могут быть в любых валютах',
    /**
     * Warning in the forms importing a file whose accounts are in several currencies, listed as {currencies}. An account in a currency new to the wallet is converted one to one until the user sets its exchange rate
     */
    checkRates:
      'В этом файле есть счета в валютах: {currencies}. После импорта проверьте курс каждого счёта.',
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
     * Label of the category field of a record, and title of the category picker
     */
    category: 'Категория',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'Метки',
    /**
     * Shown in the dropdown of a labels field when it has no label to list. The wallet may have no labels, or the search may match no label
     */
    noLabels: 'Нет меток',
    /**
     * Shown in place of the value of a field the user has not picked anything for yet
     */
    choose: 'Выбрать…',
    /**
     * Title of the error notification shown when the payments that have come due could not be recorded
     */
    materialiseFailed: 'Не удалось записать наступившие платежи',
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'Вход',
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
        /**
         * Tooltip of the link to the Naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
         *
         * Check official documentation name in the corresponding language
         */
        trustTooltip: 'Доверенные и недоверенные устройства',
        /**
         * Shown under the trust checkbox in the login and signup forms when it is checked and locked, because the wallets created on this device without an account move to the account
         */
        trustForced:
          'Нужно, чтобы сохранить кошельки, уже имеющиеся на этом устройстве: они перейдут на ваш аккаунт.',
      },
      /**
       * Label of the button on the login page that opens the documentation about what the user can still do without their password. No one can reset the password, so it must not read like a password reset
       */
      recoveryOptions: 'Варианты восстановления',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Создать аккаунт',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Без аккаунта, офлайн',
      /**
       * Title of the error notification shown when logging in or unlocking fails. Its description says why
       */
      failed: 'Не удалось войти',
    },
    signup: {
      /**
       * Title of the signup page, shown above the signup form. Also the label of the form's submit button, and of the button opening the signup page under the offer on the subscription page
       */
      signup: 'Регистрация',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'Повторите пароль',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'Создать другое',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'Создаём…',
        /**
         * Shown under the username field in the signup form
         */
        saveUsername: 'Сохраните его вместе с паролем. Для входа нужны оба.',
        /**
         * Label of the checkbox in the signup form and in the password change form confirming the user understands that nobody can recover their data if they forget their password
         *
         * A link to the Naito Wallet documentation about it, named "Learn more", is interpolated as {more}
         */
        noRecovery:
          'Я понимаю, что никто не сможет восстановить мои данные, если я забуду пароль. {more}',
        /**
         * Label of the checkbox in the signup form accepting the Terms of Service and the Privacy Policy
         *
         * A link to the Terms of Service, named "Terms of Service", is interpolated as {terms}, and a link to the Privacy Policy, named "Privacy Policy", as {privacy}
         */
        acceptTerms: 'Принимаю {terms} и {privacy}',
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Войти в существующий аккаунт',
      /**
       * Title of the error notification shown when creating the account fails. Its description says why
       */
      failed: 'Не удалось зарегистрироваться',
      /**
       * Title of the error notification shown when the server could not generate a username for the signup form. Its description says why
       */
      generateFailed: 'Не удалось создать имя пользователя',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'Главная',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip:
        'Создать новый пустой кошелёк, который сможете читать только вы',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'Кошельков пока нет. Создайте первый!',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Общий кошелёк',
      /**
       * Name given to the copy made when duplicating a wallet, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (копия)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'Не удалось создать копию',
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: 'Общий доступ',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'Ваша ссылка-приветствие',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'Создайте ссылку, по которой другие смогут проверить вас и поделиться с вами кошельками',
        /**
         * Shown above the nickname field to explain where it will be seen and what it defaults to
         */
        hint: 'Имя, которое увидят открывшие вашу ссылку. По умолчанию это ваше имя пользователя',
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
          'Создать ссылку и QR-код, представляющие вас под этим псевдонимом',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'Известные пользователи',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'Пользователи, личность которых вы ранее проверили',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'Пока никого. Откройте чью-нибудь ссылку-приветствие или отсканируйте QR-код ниже.',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Добавить по QR-коду',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'Открыть камеру, чтобы отсканировать QR-код приветствия того, кто рядом с вами',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Приветствие',
      /**
       * Shown under the title of the greeting page when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'Вы уже проверили этого пользователя',
      /**
       * Shown under the title of the greeting page when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'Пользователь представляется как: «{nickname}»',
      /**
       * Shown under the title of the greeting page when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'Ранее проверенный вами пользователь представляется как: «{nickname}»',
      /**
       * Shown under the title of the greeting page when the greeting link cannot be read
       */
      damaged: 'Эта ссылка-приветствие неполная или повреждена',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'Прежняя запись об этом пользователе',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'Ваш псевдоним для него',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'Ваш новый псевдоним для него',
      /**
       * Label of the button that stores a new known user
       */
      add: 'Добавить в известные',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: 'Проверить этого пользователя и добавить в известные',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'Обновить пользователя',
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
    subscription: {
      /**
       * Title of the page where the user pays for their account, also shown as label in the nav
       */
      subscription: 'Подписка',
      paymentsOff: {
        /**
         * Title of the alert on the subscription page when the server the app syncs with takes no payments, such as a self-hosted one
         */
        title: 'Платежи отключены',
        /**
         * Text of the alert on the subscription page when the server takes no payments. Its accounts never expire, so the offer below is greyed out
         */
        description:
          'Этот сервер не принимает платежи. Его аккаунты не истекают.',
      },
      /**
       * Subtitle of the subscription page
       */
      description: 'Добавьте время на аккаунт',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'Перестать платить и удалить аккаунт. Ваши кошельки останутся на этом устройстве',
      status: {
        /**
         * Heading of the state of the user's account on the subscription page
         */
        title: 'Статус',
        /**
         * State of an account that never paid
         */
        never: 'Время закончилось',
        /**
         * State of an account that never expires and has nothing to pay
         */
        lifetime: 'Не истекает',
        /**
         * State of an account with paid time left, where the last paid day is interpolated as {date}
         */
        paidUntil: 'Оплачено до {date}',
        /**
         * State of an account whose paid time ended, where the day it ended is interpolated as {date}. Also shown during the grace period, while the account still syncs
         */
        expiredOn: 'Время закончилось {date}',
      },
      /**
       * Tooltip of the button next to the account's state on the subscription page. The button opens the list of the user's automatic top-ups and pending payments
       */
      pending: 'Показать автоматические и ожидающие пополнения',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'Не удалось загрузить ваши пополнения',
      managedInStore: {
        /**
         * Alert on the subscription page of the website, when the account pays through a Google Play subscription
         */
        google:
          'Подписка продлевается через Google Play. Управляйте ею или отмените её в приложении Google Play.',
        /**
         * Alert on the subscription page of the website, when the account pays through an App Store subscription
         */
        apple:
          'Подписка продлевается через App Store. Управляйте ею или отмените её в настройках устройства.',
      },
      offer: {
        /**
         * Shown right after the monthly price of the subscription, such as "CHF 3"
         */
        perMonth: '/мес.',
        /**
         * Label of the button that opens the top-up modal. Also the title of that modal, and the action of the notice shown at the top of every page
         */
        addTime: 'Добавить время',
        manage: {
          /**
           * Label of the button that opens the Google Play page where the user manages or cancels their subscription
           */
          google: 'Управлять в Google Play',
          /**
           * Label of the button that opens the App Store page where the user manages or cancels their subscription
           */
          apple: 'Управлять в App Store',
        },
      },
    },
    paywall: {
      /**
       * Title of the page of the Android and iOS apps that sells the subscription, shown after signup and whenever the account has no paid time
       */
      paywall: 'Подписка',
      /**
       * Label of the button on the paywall that opens the modal deleting the user's account
       */
      deleteAccount: 'Удалить аккаунт',
      /**
       * Name of the link to the Naito One Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: 'Условия использования',
      /**
       * Name of the link to the Naito One Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'Политика конфиденциальности',
      /**
       * Name of the link to the Naito One Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'Политика подписок в магазинах',
      /**
       * Name of the link to the Naito One support page, at the bottom of the paywall
       */
      support: 'Поддержка',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'Настройки',
      links: {
        /**
         * Heading of the section of the settings page that lists the pages of the Naito One website: documentation, support and legal documents
         */
        title: 'Помощь и правовая информация',
        /**
         * Name of the link to the Naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'Документация',
        /**
         * Name of the link to the Naito One support page, in the list of links on the settings page
         */
        support: 'Поддержка',
        /**
         * Name of the link to the Naito One Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'Политика платежей',
        /**
         * Name of the link to the Naito One Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'Политика подписок в магазинах',
        /**
         * Name of the link to the Naito One legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
         *
         * Check official document name in the corresponding language
         */
        legalNotice: 'Юридическая информация',
      },
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'Сменить пароль',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'Смена пароля заново зашифрует все ваши кошельки. Чтобы вернуть доступ, вам придётся отправить новые ссылки-приветствия всем, кто делится с вами кошельком',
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
          confirmNewPassword: 'Повторите новый пароль',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            'Я понимаю: если это устройство будет потеряно во время смены пароля, я лишусь доступа ко всем данным, даже если помню пароли, разве что другое доверенное устройство хранит данные офлайн. Прерванную смену всегда можно продолжить.',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'Для смены пароля нужен сеанс на доверенном устройстве. Войдите снова и отметьте это устройство как доверенное.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'Ключ одного из кошельков сейчас меняется. Дождитесь окончания, прежде чем менять пароль.',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}:',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'Заменяем ключи аккаунта…',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: 'Создаём новый ключ для «{name}»…',
        /**
         * Progress shown while the rotation of a wallet another device started is taken over, before the password changes, where the name of the wallet is interpolated as {name}
         */
        takingOver: 'Перехватываем смену ключа «{name}»…',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'Пароль изменён',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'Не удалось сменить пароль',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'Не удалось создать новые ключи для кошельков, пробуем снова',
        confirm: {
          /**
           * Title of the modal shown before the password changes, asking the user to confirm everything the key rotations need, such as who keeps access to the wallets they own
           */
          title: 'Подтвердите смену пароля',
          /**
           * Title of the same modal while the password changes and the wallets get new keys, which needs nothing from the user
           */
          changing: 'Меняем пароль',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'Все, кого вы оставите отмеченными, снова получат доступ к вашим кошелькам под новыми ключами. Проверьте версию и дату проверки каждого. Если версия не совпадает с той, которую вы проверяли, снимите отметку: доступ будет потерян, а позже вы сможете проверить человека по ссылке-приветствию и снова поделиться кошельком. {more}',
          /**
           * Paragraph of the confirmation modal naming the wallets another device started giving a new key and never finished, whose rotation the password change takes over. The quoted names of the wallets are interpolated as {names}
           */
          takeOver:
            'Другое устройство начало менять ключи {names} и не закончило. Смена пароля сначала перехватит эту операцию.',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            'Другое устройство меняет ключи кошельков {ids}, а это устройство их не хранит. Они останутся заблокированными, пока то устройство не закончит.',
        },
      },
      deleteAccount: {
        /**
         * Label of the button on the settings page that opens the modal confirming the deletion of the account
         */
        title: 'Удалить аккаунт',
        /**
         * Tooltip of the button that opens the modal confirming the deletion of the account
         */
        description:
          'Открыть окно подтверждения удаления аккаунта и всех ваших кошельков, с возможностью сначала их экспортировать.',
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
      /**
       * Shown in place of the list when the wallet has accounts but none matches the search
       */
      noMatch: 'Нет подходящих счетов.',
      /**
       * Option ordering the accounts by their current balance, highest first
       */
      sortBalance: 'По балансу',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'Записи',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'Статистика',
      tabs: {
        /**
         * Label of the tab of the statistics page showing what the wallet holds and how that moved over the period
         */
        balance: 'Баланс',
        /**
         * Label of the tab of the statistics page showing what the planned payments of the period ahead come to
         */
        projections: 'Прогноз',
        /**
         * Label of the tab of the statistics page showing what came in and what went out over the period
         */
        cashFlow: 'Денежный поток',
        /**
         * Label of the tab of the statistics page showing where the money of the period went
         */
        expenses: 'Расходы',
        /**
         * Label of the tab of the statistics page showing the figures of the period as tables
         */
        reports: 'Отчёты',
      },
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'Плановые платежи',
      /**
       * Shown in place of the list when the wallet has no planned payment
       */
      empty: 'В этом кошельке нет плановых платежей.',
      /**
       * Shown in place of the list when the wallet has planned payments but none matches the filter and the search
       */
      noMatch: 'Нет подходящих плановых платежей.',
      kinds: {
        /**
         * Option of the filter that leaves only the planned payments bringing money in
         */
        income: 'Доходы',
        /**
         * Option of the filter that leaves only the planned payments taking money out
         */
        expense: 'Расходы',
        /**
         * Option of the filter that leaves only the planned transfers
         */
        transfer: 'Переводы',
      },
      /**
       * Option ordering the planned payments by when they next come round, soonest first
       */
      sortNext: 'По ближайшей дате',
      tabs: {
        /**
         * Tab of the planned payments that still have a payment to come or one waiting for the user's approval
         */
        active: 'Активные',
        /**
         * Tab of the planned payments whose schedule is over and that have no payment waiting for the user's approval
         */
        ended: 'Завершённые',
      },
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has planned payments but none of them is active
         */
        active: 'Нет активных плановых платежей.',
        /**
         * Shown in place of the list when the wallet has planned payments but none of them has ended
         */
        ended: 'Нет завершённых плановых платежей.',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Title of the page of one planned payment of a wallet
       */
      'wallets-walletId-planned-plannedId': 'Плановый платёж',
      /**
       * Label of the button turning one payment that has come due into a record
       */
      validate: 'Записать',
      /**
       * Label of the button saying the user does not want one payment of a planned payment
       */
      dismiss: 'Пропустить платёж',
      /**
       * Label of the button that wants a skipped payment after all
       */
      restore: 'Вернуть платёж',
      /**
       * Shown under the date of a payment the user said they do not want
       */
      dismissed: 'Пропущен',
      /**
       * Shown under the date of the next payment, which has not come due yet
       */
      upcoming: 'Ожидается',
      /**
       * Shown under the date of a payment that has come due and is waiting for the user to confirm it
       */
      waiting: 'Ждёт вашего подтверждения',
      /**
       * Title of the error notification shown when skipping a payment, or wanting it again, could not be stored
       */
      dismissFailed: 'Не удалось изменить платёж',
      /**
       * Tooltip of the button that ends the recurrence of a planned payment today, so it plans nothing more
       */
      archive: 'В архив',
      /**
       * Tooltip of the button on an archived planned payment that makes its recurrence never end again
       */
      unarchive: 'Из архива',
      /**
       * Title of the error notification shown when archiving or unarchiving a planned payment could not be stored
       */
      archiveFailed: 'Не удалось архивировать плановый платёж',
      /**
       * Body of the modal confirming that a planned payment is archived
       */
      archiveWarning:
        'Повторение закончится сегодня. После сегодняшнего дня платежи планироваться не будут, уже записанные платежи сохранятся, а ожидающие можно будет подтвердить.',
      /**
       * Body of the modal confirming that an archived planned payment is unarchived
       */
      unarchiveWarning:
        'У повторения больше не будет даты окончания, поэтому платежи снова будут планироваться. Может появиться много новых платежей, ожидающих подтверждения.',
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
      tabs: {
        /**
         * Tab of the debts that are still running, lent or borrowed
         */
        open: 'Открытые',
        /**
         * Tab of the debts that are settled or were closed
         */
        closed: 'Закрытые',
      },
      /**
       * Shown in place of the list when the wallet has no debt
       */
      empty: 'В этом кошельке нет долгов.',
      /**
       * Shown in place of the list when the wallet has debts but none matches the filter and the search
       */
      noMatch: 'Нет подходящих долгов.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has debts but none of them is still running
         */
        open: 'Нет открытых долгов.',
        /**
         * Shown in place of the list when the wallet has debts but none of them is settled or closed
         */
        closed: 'Нет закрытых долгов.',
      },
      /**
       * Tooltip of the button at the end of the debts page that opens the modal creating a debt, while the wallet has an account
       */
      createTooltip:
        'Отслеживайте деньги, которые вы одолжили или взяли в долг, пока их не вернут',
      /**
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt
       */
      fromNewRecord: 'Из новой записи',
      /**
       * Tooltip of the "From a new record" button of the modal opened by "Create debt"
       */
      fromNewRecordTooltip:
        'Записать одолженные или взятые деньги сейчас и открыть для них долг',
      /**
       * Button of the modal opened by "Create debt". Goes to the list of records, where the user links one of them to a new debt
       */
      fromExistingRecord: 'Из существующей записи',
      /**
       * Tooltip of the "From an existing record" button of the modal opened by "Create debt"
       */
      fromExistingRecordTooltip:
        'Выберите уже созданную запись и откройте для неё долг',
      /**
       * Title of the notification shown on the list of records after the user chose to create a debt from an existing record
       */
      pickRecordTitle: 'Выберите запись',
      /**
       * Text of the notification shown on the list of records after the user chose to create a debt from an existing record. "Link to a debt" and "New debt" are the labels of the buttons in the record's form
       */
      pickRecordHelp:
        'Откройте запись, с которой начинается долг, выберите «Привязать к долгу», затем «Новый долг».',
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
      ignore: 'Не учитывать долг',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: 'Открыть долг снова',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        'Все записи долга останутся, но он перейдёт в раздел «Закрытые», хотя не погашен. Позже его можно открыть снова.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'Долг вернётся в раздел «Открытые».',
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
      /**
       * Tooltip of the button at the end of the categories page that opens the modal creating a category
       */
      createTooltip: 'Добавьте категорию, чтобы сортировать записи',
      /**
       * Shown in place of the tree when no category matches the search
       */
      noMatch: 'Нет подходящих категорий.',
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
      /**
       * Shown in place of the list when the wallet has labels but none matches the search
       */
      noMatch: 'Нет подходящих меток.',
      /**
       * Tooltip of the button at the end of the labels page that opens the modal creating a label
       */
      createTooltip:
        'Добавьте метку, чтобы отмечать записи из разных категорий',
    },
    'wallets-walletId-import': {
      /**
       * Title of the page of a wallet that imports files into it and exports it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'Импорт и экспорт',
      /**
       * Heading of the import section
       */
      importTitle: 'Импорт',
      /**
       * Under the import heading, saying which files the dropzone takes
       */
      importDescription:
        'Добавляйте в этот кошелёк записи из таблиц и других приложений для учёта денег',
      /**
       * Info box at the top of the import page, pointing to the home page, where a wallet can be created from a file
       *
       * A link to the home page, named "home page", is interpolated as {home}
       */
      newWallet:
        'Чтобы импортировать как новый кошелёк, используйте окно «Создать кошелёк» на {home}.',
      /**
       * Name of the link to the home page, interpolated in the info box at the top of the import page
       */
      homePage: 'главной странице',
      /**
       * Heading of the export section
       */
      exportTitle: 'Экспорт',
      /**
       * Under the export heading
       */
      exportDescription:
        'Экспортируйте кошелёк для резервной копии или для другого приложения',
      /**
       * Label of the button that opens the modal exporting the wallet to a file
       */
      exportWallet: 'Экспортировать кошелёк',
      /**
       * Heading of the list of import templates
       */
      templatesTitle: 'Шаблоны',
      /**
       * Under the templates heading, explaining what a template is
       */
      templatesDescription:
        'Приложение запоминает, как вы прочитали таблицу, и следующий файл с такой же структурой читается так же. Шаблоны устроены так, чтобы вам не приходилось о них думать',
      /**
       * Tooltip of the button that renames a template, and title of the modal doing it
       */
      rename: 'Переименовать шаблон',
      /**
       * Label of the button that saves the new name of a template
       */
      save: 'Сохранить',
      /**
       * Title of the error notification shown when a template could not be renamed
       */
      templateFailed: 'Не удалось изменить шаблон',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'Наличные',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'Начальный баланс',
      /**
       * Label of the exchange rate field of an account in another currency than the wallet's main currency: what one unit of the account's currency, interpolated as {currency}, is worth in the main currency, interpolated as {main}
       */
      rate: 'Стоимость 1 {currency} в {main}',
      /**
       * Description under the exchange rate field of the account form. Every account of the currency, interpolated as {currency}, shares one rate
       */
      rateDescription:
        'Все счета в {currency} используют этот курс, поэтому его изменение здесь меняет курс для всех',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription:
        'Хранится как запись в категории «Корректировки»',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'Дата начального баланса',
      /**
       * Label of the field holding what the account holds at a moment the user picks, shown while editing an account
       */
      currentBalance: 'Текущий баланс',
      /**
       * Description under the current balance field, explaining that stating one books a record under the "Adjustments" category and that leaving the field empty changes nothing
       */
      currentBalanceDescription:
        'Приведите баланс к реальному с помощью записей «Корректировки». Оставьте пустым, чтобы баланс не менялся',
      /**
       * Label of the field holding the moment the stated current balance is counted at, shown while editing an account
       */
      currentBalanceDate: 'Баланс на',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: 'Не удалось сохранить счёт',
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server
       */
      busy: 'Синхронизация',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'Офлайн',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server
       */
      online: 'Всё синхронизировано',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, but support lets it download for a while so the user can export their data. The changes made on this device don't upload
       */
      expired: 'Только чтение: время закончилось',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, so nothing downloads or uploads
       */
      suspended: 'Нет синхронизации: время закончилось',
      /**
       * Tooltip of the sync indicator in the header when the server refuses uploads because the storage of the user, or of the owner of a wallet shared with them, is full. Changes from the server still download
       */
      storageFull: 'Только чтение: хранилище заполнено',
      /**
       * Tooltip of the sync indicator in the header after sync hit an error that only a bug in the app explains. It stays until the app reloads
       */
      failed: 'Непредвиденная ошибка: обратитесь в поддержку',
    },
    categoryPicker: {
      /**
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: 'Выберите категорию',
      /**
       * Label of the category button when several categories are picked, where {n} is how many
       */
      count: '{n} категория | {n} категории | {n} категорий',
    },
    itemPicker: {
      /**
       * Label of a picker's button when several items are picked, where {n} is how many
       */
      count:
        'Выбран {n} элемент | Выбрано {n} элемента | Выбрано {n} элементов',
      /**
       * Shown in a picker when no item matches the search
       */
      empty: 'Ничего не найдено',
      /**
       * Button of a picker of several items that unpicks every picked item
       */
      clear: 'Сбросить',
      /**
       * Button of a picker of several items that closes it once the user picked the items they want
       */
      done: 'Готово',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'Значок',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'Внутри',
      /**
       * Option of the category form field choosing the parent category, which puts the category at the top level, under no other
       */
      noParent: 'Без категории',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'Кошельку нужна эта категория, поэтому её можно переименовать, но нельзя удалить.',
      /**
       * Shown in the category form for the transfers category, whose name the record list does not show, so the user can change neither its name nor the fact it exists
       */
      named:
        'Кошельку нужна эта категория, а название задаёт приложение, поэтому можно изменить только цвет и значок.',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'Не удалось сохранить категорию',
    },
    categoryIconPicker: {
      /**
       * Button of the category form that opens the list of icons to choose the category's icon from. The chosen icon is shown beside it
       */
      choose: 'Выбрать',
      /**
       * Placeholder of the field searching the list of icons by their English name
       */
      search: 'Поиск значков по английскому названию',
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
        'Каждую запись и плановый платёж в ней нужно перенести в другую категорию. Выберите, куда.',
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
      manage: 'Управление счетами',
      filter: {
        /**
         * Tooltip of an account tile. Clicking narrows the page to that one account. Holding or Shift+clicking adds it to the accounts shown
         */
        only: 'Показать только этот счёт; удерживайте или нажмите с Shift, чтобы показать несколько',
        /**
         * Tooltip of the only account tile the page is narrowed to, and button replacing the new account button while the page is narrowed. Both widen the page back to every account
         */
        all: 'Показать все счета',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'Последние записи',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'Показать записи за последние',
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
      open: 'Новая запись',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the box the user types text to look for in, on the records page
       */
      search: 'Поиск по получателю или описанию',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'Счета',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's categories
       */
      categories: 'Категории',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's labels
       */
      labels: 'Метки',
      /**
       * Accessible name of the control narrowing the records to money coming in or money going out
       */
      sign: 'Доходы или расходы',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which narrows to neither side. The records page starts on it
       */
      anySign: 'Оба',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records bringing money in
       */
      income: 'Доходы',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records taking money out
       */
      expense: 'Расходы',
      /**
       * Button of the records page filter putting every part of it but the span back to showing everything
       */
      clear: 'Сбросить',
    },
    colorInput: {
      /**
       * Accessible name of the colour swatch of a colour field, which opens the colour picker
       */
      choose: 'Выбрать цвет',
      /**
       * Tooltip of the button at the end of a colour field that empties it, so the default colour is used
       */
      clear: 'Использовать цвет по умолчанию',
    },
    currencyInput: {
      /**
       * Option of the field next to the currency picker, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} знак | {count} знака | {count} знаков',
      /**
       * Accessible name of the field next to the currency picker, setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'Знаков после запятой',
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: 'Использовать {currency}',
    },
    rateSearchButton: {
      /**
       * Tooltip and accessible name of the button next to an exchange rate field. It opens a web search for what one unit of {from} is worth in {to}
       */
      label: 'Анонимно узнать курс {from} к {to}',
    },
    recordFormModal: {
      /**
       * Title and submit button of the form when the new entry creates a debt and is a planned payment at the same time
       */
      createDebtAndPlanned: 'Создать долг и плановый платёж',
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'Со счёта',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'На счёт',
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'Полученная сумма',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'Курс обмена',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: 'Должна быть другая сторона перевода',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'Магазин «Продукты»',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'Продукты на месяц',
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'Дата и время',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: 'Удалить запись',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'Эта запись будет удалена на всех устройствах с этим кошельком.',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'Обе части этого перевода будут удалены на всех устройствах с этим кошельком.',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: 'Не удалось сохранить запись',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: 'Не удалось удалить запись',
      /**
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: 'Сменить тип записи',
      kinds: {
        /**
         * Option of the record form field choosing the kind of record, for money coming into the wallet
         */
        income: 'Доход',
        /**
         * Option of the record form field choosing the kind of record, for money going out of the wallet
         */
        expense: 'Расход',
        /**
         * Option of the record form field choosing the kind of record, for money moving between two accounts, or in or out of the wallet without being earned or spent
         */
        transfer: 'Перевод',
      },
      /**
       * Option of the recurrence dropdown making an entry a normal one-time entry
       */
      oneTime: 'Разовая',
      /**
       * Label of the field choosing the interval of a recurring entry
       */
      recurrence: 'Повторение',
      /**
       * Option of the recurrence dropdown opening the recurrence picker, to choose how often the entry repeats
       */
      chooseRecurrence: 'Выбрать повторение',
      /**
       * Option of the recurrence dropdown of a recurring entry, opening the recurrence picker to change how often the entry repeats
       */
      editRecurrence: 'Изменить повторение',
      recurrenceFromPlanned: {
        /**
         * Description under the recurrence field when editing a record created from a planned payment, whose recurrence and auto-validation can't be changed from the record
         *
         * A link to the planned payment's page is interpolated as {page}
         */
        base: 'Эта запись создана из планового платежа. Повторение и автоподтверждение меняются на {page}',
        /**
         * Name of the link to the page of the planned payment a record was created from, interpolated in the description under the recurrence field
         */
        page: 'странице планового платежа',
      },
      /**
       * Label of the switch that lets each occurrence of a recurring payment become a record on its own once its date has passed
       */
      autoValidate: 'Автоподтверждение',
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'Дата и время начала',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        'Новая дата начала должна быть позже всех уже записанных платежей',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'Недопустимые дата и время',
      /**
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'Эту дату начала использовать нельзя',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        'Перенос даты начала перепланирует все последующие платежи, поэтому она должна быть позже последнего записанного платежа. Уже записанное не меняется.',
      /**
       * Label of the button that books the entry on a debt, and title of the modal listing the debts to pick from
       */
      linkDebt: 'Привязать к долгу',
      /**
       * Tooltip of the disabled button that books the entry on a debt, shown when the entry is a transfer, which can't be booked on a debt
       */
      linkDebtTransfer: 'Перевод нельзя привязать к долгу',
      /**
       * Label of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebt: 'Новый долг',
      /**
       * Tooltip of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebtTooltip: 'Открыть новый долг и привязать к нему эту запись',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: 'Долг: {name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: 'Отвязать от долга',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'Изменить плановый платёж',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'Записать этот платёж',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'Эта дата уже прошла',
      /**
       * Title of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedTitle: 'Баланс актуален?',
      /**
       * Paragraph of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedQuestion:
        'Учтён ли этот долг в балансе счёта? Если нет, баланс изменится.',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt without changing the account's balance
       */
      alreadyCounted: 'Уже учтён',
      /**
       * Tooltip of the "Already counted" button of the modal asking whether the balance includes the debt
       */
      alreadyCountedTooltip: 'Сохранить долг, не меняя баланс счёта',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt and changes the account's balance by its amount
       */
      changeBalance: 'Изменить баланс',
      /**
       * Tooltip of the "Change the balance" button of the modal asking whether the balance includes the debt
       */
      changeBalanceTooltip:
        'Сохранить долг и изменить баланс счёта на его сумму',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        'Выбранная дата уже прошла, поэтому запись будет создана как обычная, а не плановая. Отмените, чтобы изменить дату.',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'Этот плановый платёж будет удалён на всех устройствах с этим кошельком. Уже созданные им записи сохранятся.',
    },
    recordItem: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: 'Из планового платежа',
    },
    recordRecurrenceModal: {
      /**
       * Title of the modal where the user chooses how often a planned payment repeats
       */
      title: 'Повторение',
      /**
       * Label of the row choosing how many days, weeks, months or years separate two payments, as in "Every 2 months"
       */
      every: 'Раз в',
      periods: {
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few days, as in "Every 2 days"
         */
        daily: 'день | дня | дней',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few weeks, as in "Every 2 weeks"
         */
        weekly: 'неделю | недели | недель',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few months, as in "Every 2 months"
         */
        monthly: 'месяц | месяца | месяцев',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few years, as in "Every 2 years"
         */
        yearly: 'год | года | лет',
      },
      /**
       * Label of the select choosing the weekdays of a weekly recurrence
       */
      weekdays: 'Дни',
      /**
       * Option of a monthly recurrence paying on the day of the month of the start date. {day} is that day, like 15
       */
      sameDay: 'Каждый месяц, {day}-го числа',
      sameWeekday: {
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the first given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        first: '{weekday} первой недели',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the second given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        second: '{weekday} второй недели',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the third given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        third: '{weekday} третьей недели',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the fourth given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        fourth: '{weekday} четвёртой недели',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the last given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        last: '{weekday} последней недели',
      },
      /**
       * Label of the select choosing when the recurrence stops
       */
      ending: 'Окончание',
      endings: {
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which never stops
         */
        never: 'Никогда',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops on a date the user picks
         */
        until: 'В указанную дату',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops after a number of payments the user picks
         */
        count: 'После числа платежей',
      },
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the date of the last payment of a planned payment, included
       */
      until: 'Последний платёж не позднее',
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the number of payments of a planned payment, the first one included
       */
      count: 'Число платежей',
      /**
       * Error shown in the recurrence modal when the date of the last payment of a planned payment comes before its start date
       */
      untilBeforeStart: 'Выберите дату после даты начала',
      /**
       * Button closing the recurrence modal and putting the chosen recurrence in the record form
       */
      done: 'Готово',
    },
    plannedItem: {
      /**
       * Shown in place of the name of a planned payment that has none, which a one-off payment needs no description for
       */
      unnamed: 'Плановый платёж',
      /**
       * Shown in place of the recurrence of a planned payment that has no payment left to come
       */
      ended: 'Завершён',
      /**
       * Badge counting the payments of one planned payment that have come due and are waiting for the user to confirm them
       */
      waiting: '{n} ожидает | {n} ожидают | {n} ожидают',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'Сортировка',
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
        'При выходе с этого устройства удалятся все кошельки, записи и изменения в очереди. При следующем входе будет доступно только то, что синхронизировано с сервером.',
      /**
       * Warning in the logout modal for an account with no paid time, which the server deletes on a date interpolated as {date}. A button below it opens the window that switches to the offline version
       */
      deletion:
        'Ваш аккаунт не оплачен, поэтому он будет удалён {date} вместе со всеми кошельками на сервере. Чтобы сохранить кошельки на этом устройстве, лучше перейдите на офлайн-версию.',
      rotating:
        'Ключ кошелька сейчас меняется на этом устройстве. Выход сейчас повредит его. Восстановить его можно только с другого доверенного устройства с полной копией кошелька.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        '{count} изменение не загружено и будет потеряно. | {count} изменения не загружены и будут потеряны. | {count} изменений не загружено и будет потеряно.',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'У вас больше нет доступа к {count} кошельку, который ещё хранится на этом устройстве, и он будет потерян. Сначала сохраните его копию. | У вас больше нет доступа к {count} кошелькам, которые ещё хранятся на этом устройстве, и они будут потеряны. Сначала сохраните их копии. | У вас больше нет доступа к {count} кошелькам, которые ещё хранятся на этом устройстве, и они будут потеряны. Сначала сохраните их копии.',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'Идёт смена ключа…',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'Смена ключа прервана',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'У вас больше нет доступа к этому кошельку',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Идёт смена ключа на другом устройстве…',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'Доступ дал пользователь, которого вы не проверяли. Откройте его ссылку-приветствие, чтобы пользоваться кошельком',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'Ключи пользователя, давшего доступ, изменились. Проверьте его снова по новой ссылке-приветствию, чтобы пользоваться кошельком',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          'Отправьте новую ссылку-приветствие тому, кто дал доступ, чтобы он мог проверить вашу новую личность',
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
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'Перехватить смену ключа',
        /**
         * Tooltip of the button that opens the modal to rename a wallet and change it's currency
         */
        edit: 'Изменить',
        /**
         * Tooltip of the button that writes a wallet to a file the user downloads, and the label of that action in the overflow menu
         */
        export: 'Экспорт',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'Дублировать',
        /**
         * Tooltip of the button that copies a wallet the user lost access to into a new one of their own, and the label of that action in the overflow menu
         */
        keepCopy: 'Сохранить копию',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'Доступ от «{nickname}»',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Создать',
      /**
       * Label of the button that submits the wallet creation form once a file was chosen, which fills the new wallet with what that file holds
       */
      import: 'Импортировать',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'Не удалось создать кошелёк',
      /**
       * Title of the error notification shown when the wallet could not be filled with what the chosen file holds
       */
      importFailed: 'Не удалось импортировать файл',
      /**
       * Heading of the section of the wallet creation form where a file fills the new wallet
       */
      importTitle: 'Импорт',
      /**
       * Description under the heading of the import section of the wallet creation form, saying what choosing a file is for
       */
      importDescription:
        'Перейдите из другого приложения для учёта денег или восстановите резервную копию',
      /**
       * Name of the detected format of the chosen file, where the format is interpolated as {format} and the version of it the file was written in as {version}
       */
      formatVersion: '{format} (версия {version})',
      /**
       * Shown in the import box of the wallet creation form once a file is chosen, saying how many records it would add to the wallet. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '{count} запись | {count} записи | {count} записей',
      /**
       * Shown in the import box of the wallet creation form once a spreadsheet is chosen, saying the user picks its rows on the next page
       */
      rowsLater: 'Строки для импорта выберете после создания кошелька',
      /**
       * Tooltip of the button that forgets the chosen file, so another one can be chosen
       */
      clear: 'Выбрать другой файл',
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'Экспорт кошелька',
      modes: {
        /**
         * Label of the tab of the export modal that exports everything in the wallet
         */
        all: 'Экспортировать всё',
        /**
         * Label of the tab of the export modal that exports only the records a filter narrows the wallet to
         */
        filtered: 'С фильтром',
      },
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'Файл кошелька',
          /**
           * Under the wallet file choice of the export modal
           */
          description:
            'Полная резервная копия, которую приложение сможет импортировать снова',
        },
        csv: {
          /**
           * Label of the export modal's choice writing a CSV file, holding the records only
           */
          label: 'CSV',
          /**
           * Under the CSV choice of the export modal
           */
          description: 'Только записи, для открытия в таблице',
        },
      },
      csvDescriptions: {
        /**
         * Paragraph of the export modal, shown when exporting every record of the wallet as CSV, saying what the file holds
         */
        all: 'В файле все записи, по одной в строке, с названиями счёта, категории и меток. Связи с плановыми платежами и долгами теряются.',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to as CSV, saying what the file holds
         */
        filtered:
          'В файле записи, которые вы выберете здесь, по одной в строке, с названиями счёта, категории и меток.',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'В файле всё из кошелька: все записи, плановые платежи, счета, категории, метки и долги.',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to, saying what the file holds
         */
        filtered:
          'В файле записи, которые вы выберете здесь, и всё, что в них упоминается.',
      },
      /**
       * Warning at the top of the export modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the file may be incomplete
       */
      incomplete:
        'Это устройство может хранить не весь кошелёк «{name}» и не смогло загрузить недостающее, поэтому файл может быть неполным.',
      /**
       * Shown in the export modal in place of the number of records to export while the wallet is still being read
       */
      counting: 'Считаем записи…',
      /**
       * Shown in the export modal, saying how many records the file would hold. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records:
        'Будет экспортирована {count} запись | Будут экспортированы {count} записи | Будет экспортировано {count} записей',
      /**
       * Label of the button that saves the wallet to a file
       */
      export: 'Экспортировать',
      /**
       * Title of the error notification shown when the wallet could not be written to a file
       */
      failed: 'Не удалось экспортировать кошелёк',
    },
    importChooserModal: {
      /**
       * Title of the modal shown in the Android app when another app opens a file with it, through "Open with" or "Share"
       */
      title: 'Импорт файла',
      /**
       * Below the title of the modal asking which wallet to import a file into. The file's name is interpolated as {name}
       */
      description: 'Выберите кошелёк, в который импортировать «{name}».',
      /**
       * Button below the list of wallets that creates a new wallet from the file
       */
      newWallet: 'Новый кошелёк из этого файла',
    },
    importDropzone: {
      /**
       * Label of the box where the user drops or chooses a file to import, in the wallet creation form and on the import page
       */
      label: 'Перетащите файл или выберите',
      /**
       * Shown in the file import box in place of its label while the chosen file is being read. Reading a file of years of records takes a moment
       */
      reading: 'Читаем файл…',
    },
    importDropzoneNote: {
      /**
       * Shown under the file import box, listing every kind of file and app we read. The list is interpolated as {formats}. Each app is spelled the way the app spells its own name
       */
      formats: 'Поддерживаемые форматы: {formats}',
      /**
       * How an app we don't read a file from yet is named in the list of supported formats, where its name is interpolated as {format}
       */
      planned: '{format} (скоро)',
      /**
       * Label of the link to the support page, shown under the file import box after the message saying the chosen file is of no format the app can read
       */
      support: 'Попросите добавить поддержку',
      failures: {
        /**
         * Shown under the file import box when no format recognises the chosen file, followed by a link to the support page
         */
        unsupported: 'Этот формат файла нам пока неизвестен.',
        /**
         * Shown under the file import box when the chosen file was exported from a newer version of the app than this one
         */
        newerVersion:
          'Файл экспортирован из более новой версии приложения. Обновите приложение, чтобы импортировать его',
        /**
         * Shown under the file import box when the chosen file is of a format we read, but damaged, so there is nothing we can take out of it
         */
        malformed: 'Файл повреждён и не читается',
        /**
         * Shown under the file import box when the chosen file is too large for the app to read at all
         */
        tooLarge: 'Файл слишком большой для чтения',
      },
    },
    importTemplateDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an import template. The name of the template is interpolated as {name}
       */
      title: 'Удалить шаблон «{name}»?',
      /**
       * Paragraph of the modal saying what deleting an import template changes
       */
      deleting:
        'Прежние решения о том, как импортировать его файлы, будут потеряны.',
      /**
       * Title of the error notification shown when deleting the import template fails
       */
      failed: 'Не удалось удалить шаблон',
    },
    importRowsModal: {
      /**
       * Title of the import modal, followed by the name of the current step once the chosen file is ready
       */
      title: 'Импорт',
      /**
       * Shown above the columns of a spreadsheet exported by the Money Manager app, pointing to its backup file, which imports with more details. ".mmbak" is the extension of that file
       */
      moneyManagerBackup:
        'В этой таблице Money Manager нет повторяющихся операций и сумм, зачисленных на счёт в другой валюте при переводе. Чтобы сохранить всё, импортируйте вместо неё файл резервной копии (.mmbak).',
      steps: {
        /**
         * Title of the import modal while the user says what each column of the file holds
         */
        columns: 'Столбцы',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'Счета, категории и метки',
        /**
         * Title of the import modal while the user picks the rows to import
         */
        rows: 'Строки',
      },
      /**
       * Shown with a spinner when the import modal opens, while it gets the chosen file ready. Reading a template and the wallet's accounts, categories and labels can take a moment
       */
      preparing: 'Готовим импорт…',
      /**
       * Name of the current step in the title of the import modal, followed by its position. The step name is interpolated as {step}, its number as {current} and the number of steps as {total}
       */
      stepNumber: '{step} ({current}/{total})',
      /**
       * Heading on the first step of the import modal, above the table where the user says what each column of the file holds
       */
      mappingTitle: 'Сопоставление',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'Лист',
      /**
       * Shown under the columns when a template the user saved before reads this file
       */
      templateUsed: 'Файл прочитан по шаблону для таких файлов.',
      skipped: {
        /**
         * Shown on the second step of the import modal when it opened there, because a template the user saved before read the columns
         */
        mapping: 'Шаг 1 пропущен, так как использован шаблон.',
        /**
         * Shown on the third step of the import modal when it opened there, because a template the user saved before read the columns and every account, category and label
         */
        rows: 'Шаги 1 и 2 пропущены, так как использован шаблон.',
      },
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'Выбирать категории автоматически',
      /**
       * Under the switch picking categories automatically
       */
      autoCategoriseDescription:
        'По категориям, которые вы раньше использовали для того же получателя, затем по ключевым словам. Прочие поступления попадают в «Доходы» или в «Возвраты», если похожи на покупку, а прочие расходы — в «Не указано».',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: 'Выберите столбец с датой и столбец с суммой.',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'Импортированный счёт',
      /**
       * Label of the field naming the template saved with the import
       */
      templateName: 'Название шаблона',
      /**
       * Under the template name field
       */
      templateNameDescription: 'Необязательно, чтобы потом узнать его',
      /**
       * Shown when some picked rows have no category, because the wallet has no "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      uncategorised:
        'Выберите категорию для {count} строки | Выберите категорию для {count} строк | Выберите категорию для {count} строк',
      /**
       * Label of the button going back one step
       */
      back: 'Назад',
      /**
       * Label of the button going to the next step
       */
      next: 'Далее',
      /**
       * Label of the button importing the picked rows. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      import:
        'Импортировать {count} строку | Импортировать {count} строки | Импортировать {count} строк',
      /**
       * Title of the notification shown once the rows are imported. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported:
        'Импортирована {count} строка | Импортированы {count} строки | Импортировано {count} строк',
      /**
       * Title of the error notification shown when the file could not be read or imported
       */
      failed: 'Не удалось импортировать файл',
      /**
       * Title of the error notification shown when the rows were imported, but remembering how the file was read for next time failed
       */
      templateFailed: 'Не удалось запомнить, как прочитан этот файл',
      /**
       * Title of the confirmation shown when the user closes the import modal before importing
       */
      discardTitle: 'Отменить импорт?',
      /**
       * Body of the confirmation shown when the user closes the import modal before importing
       */
      discardDescription:
        'Выбранные для этого файла столбцы, сопоставление и строки будут потеряны.',
      /**
       * Button of the confirmation that closes it and returns to the import modal
       */
      keepImporting: 'Продолжить импорт',
      /**
       * Button of the confirmation that closes the import modal without importing
       */
      discard: 'Отменить',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Categorised, Missing, Warnings and Skipped are the names of the tabs
       */
      rowsDescription:
        'Будут импортированы все строки, кроме пропущенных. Мы подобрали категорию, где смогли, а остальное можно исправить сейчас или позже. Перед импортом проверьте вкладку «Предупреждения» со странными строками и «Пропущено» со строками, которые мы могли исключить по ошибке.',
    },
    importColumns: {
      /**
       * Above the columns of the file
       */
      description:
        'Мы постарались автоматически выбрать лучшие параметры. Проверьте, верно ли сопоставлены столбцы. Столбцы со значением «Игнорировать» не импортируются.',
      /**
       * Shown above a column whose file has no header, with the column's position as {position}
       */
      column: 'Столбец {position}',
      roles: {
        ignore: 'Игнорировать',
        date: 'Дата',
        amount: 'Сумма',
        credit: 'Поступление',
        debit: 'Списание',
        payee: 'Получатель',
        description: 'Описание',
        account: 'Счёт',
        category: 'Категория',
        subcategory: 'Подкатегория',
        labels: 'Метки',
        currency: 'Валюта',
        kind: 'Доход или расход',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'Разбор',
      /**
       * Heading above the switches that find the payee in the description and pick a category for each row
       */
      smartImportTitle: 'Умный импорт',
      /**
       * Label of the field holding which row of the file names the columns
       */
      header: 'Строки заголовка',
      /**
       * Label of the field picking in which order the file writes dates
       */
      dateOrder: 'Формат даты',
      dateOrders: {
        dmy: 'Сначала день (03.11.2026)',
        mdy: 'Сначала месяц (11/03/2026)',
        ymd: 'Сначала год (2026-11-03)',
      },
      /**
       * Label of the field picking which mark separates the cents in the file's amounts
       */
      decimal: 'Формат чисел',
      decimals: {
        dot: 'Точка (1,234.50)',
        comma: 'Запятая (1.234,50)',
      },
      /**
       * Label of the switch that reads the payee out of the description and removes card numbers and references from it
       */
      cleanText: 'Отделить получателя от описания',
      /**
       * Under the switch finding the payee
       */
      cleanTextDescription:
        'Переносит продавца в поле получателя. Также убирает из описания номера карт, служебные коды и даты. Если выключено, в описание попадает исходный столбец, выбранный выше, а получатель остаётся пустым.',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'Мы постарались автоматически сопоставить элементы с существующими. Проверьте, верно ли это сделано. Если их нет, можно создать новые.',
      /**
       * Heading of the accounts the file names
       */
      accounts: 'Счета',
      /**
       * Heading of the categories the file names
       */
      categories: 'Категории',
      /**
       * Heading of the labels the file names
       */
      labels: 'Метки',
      /**
       * Shown in place of an account name, for the rows of a file that names no account
       */
      unnamedAccount: 'Строки без счёта',
      /**
       * Choice that creates the value in the wallet
       */
      create: 'Создать',
      /**
       * Choice that leaves the value out. An ignored category leaves the row to the automatic categories
       */
      ignore: 'Игнорировать',
    },
    importRows: {
      tabs: {
        categorised: 'С категорией',
        missing: 'Не указано',
        warnings: 'Предупреждения',
        skipped: 'Пропущено',
      },
      hints: {
        categorised:
          'Мы выбрали их по вашим прошлым записям и ключевым словам. Измените те, что кажутся неверными.',
        missing:
          'Когда вы выберете категорию, строка исчезнет из этого списка. Чтобы сделать это позже, отфильтруйте страницу записей по категории «Не указано».',
        warnings:
          'Проверьте причину у каждой строки и уберите те, что не хотите импортировать.',
        skipped: 'Добавьте нужные, кроме нечитаемых строк.',
      },
      empty: {
        categorised: 'Ни у одной строки для импорта пока нет категории.',
        missing: 'У каждой строки для импорта есть категория!',
        warnings: 'Ни одна строка для импорта не требует повторной проверки!',
        skipped: 'Все строки будут импортированы!',
      },
      /**
       * Shown with a celebration icon under the last row of a long list
       */
      end: 'Это были последние!',
      /**
       * Label of the button adding every row of the skipped tab to the import
       */
      addAll: 'Добавить все в импорт',
      /**
       * Label of the button removing every row of the selected tab from the import
       */
      removeAll: 'Убрать все из импорта',
      /**
       * Accessible name of the checkbox picking a row
       */
      check: 'Импортировать эту строку',
      /**
       * Shown in place of the date of a row whose date could not be read
       */
      noDate: 'Нет даты',
      statuses: {
        duplicate: 'Возможный дубликат',
        imported: 'Уже существует',
        deleted: 'Удалено ранее',
        unreadable: 'Не читается',
      },
      /**
       * Badge on a row dated in the future, imported as a planned payment that becomes a record on its date
       */
      planned: 'Запланировано',
      /**
       * Badge on a row whose currency is not its account's
       */
      otherCurrency: 'Другая валюта',
      /**
       * Tooltip of the badge on a row whose currency is not its account's
       */
      currencyMismatch:
        'Валюта из файла не совпадает с валютой счёта. Значение будет импортировано как есть и может быть неверным.',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Изменить кошелёк',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Сохранить',
      /**
       * Label of the field shown when the user changes the main currency of a wallet: what one unit of the new main currency, interpolated as {currency}, is worth in the previous one, interpolated as {previous}
       */
      rate: 'Стоимость 1 {currency} в {previous}',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'Не удалось переименовать кошелёк',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy made by duplicating a wallet would be incomplete
       */
      title: 'Дублировать неполный кошелёк?',
      /**
       * Paragraph of the duplicate modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the copy may be incomplete
       */
      incomplete:
        'Это устройство может хранить не весь кошелёк «{name}» и не смогло загрузить недостающее, поэтому копия может быть неполной.',
      /**
       * Label of the button that duplicates the wallet despite the copy being incomplete
       */
      fork: 'Всё равно дублировать',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'Поделиться «{name}»',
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
        'Сначала добавьте человека в известные пользователи по его ссылке-приветствию.',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip:
        'Дать этому известному пользователю выбранный доступ к кошельку',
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
        'При удалении «{name}» он и всё, что в нём, исчезнет с этого устройства.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'Все, с кем вы им поделились, тоже потеряют его и перестанут получать ваши изменения. Те, у кого уже есть копия на устройстве, могут оставить её себе, и повлиять на это нельзя.',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'Вы убираете только свой доступ к «{name}». Он остаётся у владельца, который может снова поделиться им с вами.',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'Не удалось удалить',
    },
    walletAccessModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      titleRevoke: 'Отзыв доступа',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user whose keys changed, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: 'Снова поделиться с {nickname}',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'Все, у кого вы снимете отметку, потеряют доступ к «{name}», и он получит новый ключ. У них останется копия, уже лежащая на устройстве, но новых изменений они не получат.',
      /**
       * Paragraph of the access modal opened by sharing again with a known user whose keys changed since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        'Ключи {nickname} изменились с момента последнего доступа, поэтому «{name}» получит новый ключ. Все, у кого вы снимете отметку, потеряют к нему доступ.',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'Проверьте версию и дату проверки каждого, кто сохраняет доступ. Если версия не совпадает с той, которую вы проверяли, отмените и проверьте человека заново по ссылке-приветствию. {more}',
      /**
       * Shown under the name of each known user in the access modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'Версия {version}, проверено {verifiedAt}',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'Забрать доступ у всех, у кого вы сняли отметку',
      /**
       * Tooltip of the button that confirms sharing the wallet again under a new key
       */
      shareTooltip: 'Выдать кошельку новый ключ для всех отмеченных',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failedRevoke: 'Не удалось отозвать доступ',
      /**
       * Title of the error notification shown when the wallet could not be shared again under a new key
       */
      failedShare: 'Не удалось поделиться',
    },
    walletTakeOverRotationModal: {
      /**
       * Title of the modal asking the owner to confirm taking over a key rotation another device started and never finished
       */
      title: 'Перехватить смену ключа?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro: 'Другое устройство начало менять ключ «{name}» и не закончило.',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'Все, кого вы оставите отмеченными, получат новый ключ. Проверьте версию и дату проверки каждого. Если версия не совпадает с той, которую вы проверяли, снимите отметку: доступ будет потерян, а позже вы сможете снова поделиться кошельком. {more}',
      /**
       * Label of the button that confirms taking over the key rotation
       */
      takeOver: 'Перехватить',
      /**
       * Tooltip of the button that confirms taking over the key rotation
       */
      takeOverTooltip:
        'Сменить ключ, используя данные, которые хранит это устройство',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'Не удалось перехватить смену ключа',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale: 'Личность этого пользователя изменилась с момента вашей проверки',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'Для проверки личности пользователей нужен доступ к серверу',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'Псевдоним, который вы выбрали для этого пользователя в последний раз. Если он не совпадает, что-то не так.',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'Это число растёт при каждой повторной проверке пользователя. Если оно уменьшилось, что-то не так.',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'Дата, когда вы проверили эту версию пользователя. Если она не совпадает, что-то не так.',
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
        'Если забыть «{nickname}», этот пользователь исчезнет из ваших известных. Вы больше не сможете делиться с ним кошельками, пока не проверите его по новой ссылке-приветствию.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'Каждый кошелёк, которым вы поделились с «{nickname}», сначала получит новый ключ, чтобы доступ закончился до того, как вы забудете пользователя. У него останется копия, уже лежащая на устройстве, но новых изменений он не получит. Чем больше в кошельках данных, тем дольше это длится, поэтому не закрывайте окно до конца.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Проверьте версию и дату проверки каждого, кто сохраняет доступ. Если версия не совпадает с той, которую вы проверяли, отмените и проверьте человека заново по ссылке-приветствию, прежде чем забывать этого пользователя. {more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'Кошельки, полученные от «{nickname}», останутся на этом устройстве, но станут недоступны, пока вы не проверите пользователя снова по новой ссылке-приветствию. Отметьте те, которые нужно убрать с этого устройства. Если оставить кошелёк без доступа, его всё равно можно будет дублировать или удалить позже.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'Отказаться от доступа и убрать с этого устройства',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'Ваши кошельки ещё загружаются. Дождитесь окончания, чтобы не пропустить ни один кошелёк, которым вы делились с этим пользователем.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Для смены ключей кошельков нужен сеанс на доверенном устройстве. Войдите снова и отметьте это устройство как доверенное, чтобы забыть этого пользователя.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Для смены ключей кошельков нужен сервер. Забыть пользователя можно будет, когда вы снова окажетесь онлайн.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'Один из кошельков, которыми вы делились с этим пользователем, сейчас нельзя изменить. Проверьте кошельки на главной странице и повторите попытку.',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Смена ключа «{name}», {current} из {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: 'Убираем «{name}» с этого устройства',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: 'Забываем «{nickname}»',
      /**
       * Shown in the forget modal beside the progress of forgetting a known user, where the number of local changes still to upload is interpolated as {count}
       */
      pending:
        '{count} изменение ждёт загрузки | {count} изменения ждут загрузки | {count} изменений ждут загрузки',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'Не удалось забыть пользователя, он остаётся в известных.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'Выдать новый ключ каждому кошельку, которым вы делились с этим пользователем, затем убрать его из известных',
    },
    shareRekeyModal: {
      /**
       * Title of the modal asking the user to give a new key to the wallets they shared with a known user whose new keys they just verified, where the name the current user gave the known user is interpolated as {nickname}
       */
      title: 'Снова поделиться с «{nickname}»',
      /**
       * Paragraph of the rekey modal explaining why the wallets need a new key, where the name the current user gave the known user is interpolated as {nickname}
       */
      intro:
        'Эти кошельки всё ещё доступны по старым ключам «{nickname}», и их может открыть любой, у кого есть старый пароль. Каждый получит новый ключ для всех, кого вы оставите отмеченными, включая «{nickname}». Чем больше в кошельках данных, тем дольше это длится, поэтому не закрывайте окно до конца.',
      /**
       * Paragraph of the rekey modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Проверьте версию и дату проверки каждого, кто сохраняет доступ. Если версия не совпадает с той, которую вы проверяли, отмените и проверьте человека заново по ссылке-приветствию. {more}',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Для смены ключей кошельков нужен сеанс на доверенном устройстве. Сначала войдите снова и отметьте это устройство как доверенное.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Для смены ключей кошельков нужен сервер. Это снова заработает, когда вы окажетесь онлайн.',
      /**
       * Shown in place of the confirmation when one of the wallets cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'Один из этих кошельков сейчас нельзя изменить. Проверьте кошельки на главной странице и повторите попытку.',
      /**
       * Progress shown while a wallet is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Смена ключа «{name}», {current} из {total}',
      /**
       * Shown in the rekey modal beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending:
        '{count} изменение ждёт загрузки | {count} изменения ждут загрузки | {count} изменений ждут загрузки',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'Не удалось сменить ключ',
      /**
       * Tooltip of the button that confirms giving the wallets a new key
       */
      confirmTooltip:
        'Выдать каждому из этих кошельков новый ключ для всех, кого вы оставили отмеченными',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'Ваша ссылка-приветствие',
      description: {
        /**
         * Paragraph of the greeting link modal explaining how to hand the link over
         *
         * A link to the Naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'Пусть человек, которому вы доверяете, отсканирует этот QR-код при встрече, или отправьте ему ссылку ниже по {channel}.',
        /**
         * Name of the link to the Naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
         */
        channel: 'защищённому каналу',
      },
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'Копировать ссылку',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'Скопировать ссылку-приветствие в буфер обмена',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'Ссылка-приветствие скопирована',
      /**
       * Label of the button that opens the phone's share sheet with the greeting link, and title of that share sheet
       */
      share: 'Поделиться ссылкой',
      /**
       * Title of the error notification shown when the phone's share sheet could not open
       */
      shareFailed: 'Не удалось поделиться ссылкой',
      /**
       * Accessible name of the QR code holding the greeting link
       */
      qr: 'QR-код вашей ссылки-приветствия',
    },
    shareScanModal: {
      /**
       * Title of the modal that scans someone else's greeting link
       */
      title: 'Сканирование ссылки-приветствия',
      /**
       * Paragraph of the scanning modal explaining what to point the camera at
       */
      description:
        'Наведите камеру на QR-код, который показывает вам доверенный человек, или выберите его фото.',
      /**
       * Message shown when the browser has no camera interface at all, so scanning can only be done from a photo
       */
      unsupported:
        'Этот браузер не может использовать камеру. Выберите фото QR-кода.',
      /**
       * Message shown when the user refused the camera permission
       */
      denied:
        'Доступ к камере отклонён. Разрешите его в настройках браузера или выберите фото QR-кода.',
      /**
       * Message shown when the device has no camera to offer, or another app is holding it
       */
      unavailable: 'Камера недоступна. Выберите фото QR-кода.',
      /**
       * Message shown when a QR code was read but carries something other than a greeting link
       */
      wrongCode: 'Этот QR-код не является ссылкой-приветствием.',
      /**
       * Message shown when the chosen photo holds no QR code we could read
       */
      noCode: 'На этом фото не найден QR-код.',
      /**
       * Status line shown under the camera preview while it watches for a QR code to read
       */
      scanning: 'Ищем QR-код…',
      /**
       * Label of the button that picks a photo of a QR code to scan
       */
      photo: 'Выбрать фото',
    },
    navFeedback: {
      /**
       * Tooltip of the header button shown during the open beta, which opens the support page in a new tab so the user can send feedback
       */
      tooltip: 'Отправьте нам отзыв во время беты!',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'Войти в аккаунт',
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
       * A link to the Naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: 'Принимайте приветствия только от знакомых людей и только по защищённым каналам. {more}',
    },
    alertSubscription: {
      /**
       * Button of the notices about the account's paid time in the Android and iOS apps, which opens the subscription page to subscribe through Google Play or the App Store
       */
      subscribe: 'Оформить подписку',
      syncReminder: {
        /**
         * Title of the notice shown on every page 3 months after a device used without an account first stored data, then once a year
         */
        title: 'Единственная копия ваших данных хранится на этом устройстве',
        /**
         * Body of the notice shown on every page 3 months after a device used without an account first stored data, then once a year. Its buttons export every wallet and open the signup page
         */
        description:
          'Если вы его потеряете, кошельки пропадут. Скачайте резервную копию или создайте аккаунт, чтобы синхронизировать кошельки с другими устройствами со сквозным шифрованием.',
        /**
         * Button of the notice that the device holds the only copy of its data, which exports every wallet on the device, one file each
         */
        export: 'Скачать резервную копию',
      },
      neverPaid: {
        /**
         * Title of the notice shown at the top of every page when the account never paid, so changes made on this device don't upload
         */
        title: 'Ваш аккаунт не активирован',
        /**
         * Body of the notice shown at the top of every page when the account never paid. The day we delete the account if it still hasn't paid is interpolated as {date}
         */
        description:
          'Добавьте время до {date}, иначе мы удалим аккаунт, и вы вернётесь к офлайн-версии.',
      },
      expired: {
        /**
         * Title of the notice shown at the top of every page when the paid time and the grace period after it ended, so changes made on this device don't upload. The day the paid time ended is interpolated as {date}
         */
        title: 'Время закончилось {date}',
        /**
         * Body of the notice shown at the top of every page when the paid time and the grace period after it ended, so nothing syncs. The day we delete the account and the wallets it owns is interpolated as {date}
         */
        description:
          'Ничего не синхронизируется, пока вы не добавите время. Мы удалим ваш аккаунт и кошельки {date}.',
      },
      readWindow: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but support lets the account download for a while so the user can get their data back
         */
        title: 'Ваши данные снова доступны',
        /**
         * Body of that notice. The last day the account can download is interpolated as {date}
         */
        description:
          'Экспортируйте кошельки до {date} или добавьте время, чтобы снова синхронизировать.',
      },
      grace: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days
         */
        title: 'Время закончилось',
        /**
         * Body of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days. The day it stops syncing is interpolated as {date}
         */
        description: 'Ваш аккаунт синхронизируется до {date}.',
      },
      storageFull: {
        /**
         * Title of the notice shown at the top of every page when the account used all of its storage, so changes made on this device no longer upload
         */
        title: 'Хранилище заполнено',
        /**
         * Body of the notice shown at the top of every page when the account used all of its storage. Deleting data barely frees any, so only support can help
         */
        description:
          'Приносим извинения за неудобства. Свяжитесь с поддержкой, чтобы продолжить синхронизацию.',
        /**
         * Button of that notice, which opens the support page
         */
        action: 'Связаться с поддержкой',
      },
      ownerStorageFull: {
        /**
         * Title of the notice shown on the pages of a wallet someone else shared with the user, when that person used all of their storage, so changes to the wallet no longer upload
         */
        title: 'У владельца кошелька закончилось место',
        /**
         * Body of that notice
         */
        description:
          'Ваши изменения в этом кошельке останутся на устройстве, пока у владельца не появится больше места.',
      },
    },
    copyButton: {
      /**
       * Tooltip of the button next to a value, such as an IBAN, that copies it to the clipboard
       */
      copy: 'Копировать',
      /**
       * Tooltip of that button for a moment after it copied the value
       */
      copied: 'Скопировано',
    },
    depositInstructionsModal: {
      /**
       * Label of the code the user has to write in the payment message or on the paper sent with cash, so we can find their payment
       */
      transactionId: 'ID транзакции',
      /**
       * Label of the name of the bank account's holder
       */
      holder: 'Получатель',
      /**
       * Label of the street of the bank account holder's postal address, or of the address to send cash to
       */
      street: 'Улица',
      /**
       * Label of the building number of that postal address
       */
      number: 'Дом',
      /**
       * Label of the postcode of that postal address
       */
      postcode: 'Индекс',
      /**
       * Label of the city of that postal address
       */
      city: 'Город',
      /**
       * Label of the country of that postal address
       */
      country: 'Страна',
      iban: {
        /**
         *  Tooltip of the button and title of the modal explaining how to pay a deposit by bank transfer
         */
        title: 'Инструкции по IBAN',
        steps: {
          '1': 'В интернет-банке создайте кредитовый перевод SEPA или, в Швейцарии, внутренний платёж.',
          '2': 'Скопируйте данные ниже.',
          '3': 'Обязательно укажите ID транзакции в назначении платежа. Без него мы не узнаем, кто заплатил.',
          '4': 'Мы добавляем время на ваш аккаунт по точной полученной сумме, пересчитанной в CHF на день поступления.',
        },
      },
      cash: {
        /**
         * Tooltip of the button and title of the modal explaining how to pay a deposit with cash sent by mail
         */
        title: 'Инструкции для наличных по почте',
        /**
         * Label of the button that prints a page to put in the envelope with the cash, showing our postal address for the envelope's window and the transaction ID
         */
        print: 'Распечатать бланк',
        /**
         * Tooltip of the button that prints the slip to put in the envelope with the cash, saying which paper and envelopes it fits
         */
        printTooltip:
          'Для бумаги A4, сложенной вдвое или втрое, и конвертов с окном слева или справа.',
        steps: {
          '1': 'Положите в конверт сумму, которую хотите оплатить наличными. Мы принимаем швейцарские франки и евро.',
          '2': 'Распечатайте бланк ниже или напишите ID транзакции на листке и положите в конверт. Если ID транзакции нет или он неразборчив, мы не узнаем, кто заплатил.',
          '3': 'Конверт и его содержимое будут уничтожены. Больше ничего в конверт не кладите.',
          '4': 'Отправьте нам конверт по почтовому адресу ниже. Личная доставка невозможна.',
          '5': 'Мы добавляем время на ваш аккаунт по точной полученной сумме, пересчитанной в CHF на день поступления.',
          '6': 'Квитанцию за наличные мы выдать не можем.',
        },
      },
      showAgain:
        'Эти инструкции снова доступны на странице «Подписка», в ожидающих пополнениях.',
    },
    depositPendingModal: {
      /**
       * Title of the modal listing the user's automatic top-ups and the ones waiting for a payment
       */
      title: 'Ваши пополнения',
      /**
       * Shown at the top of the modal listing the user's deposits, above the list
       */
      description:
        'Чтобы снова показать инструкции по оплате, нажмите на значок наличных или банка.',
      /**
       * Title of the error shown when a top-up could not be cancelled
       */
      cancelFailed: 'Не удалось отменить пополнение',
    },
    depositEntry: {
      /**
       * Name of a deposit paid once, in the list of the user's deposits
       */
      oneTime: 'Разовое',
      /**
       * Name of a top-up paid again at an interval, in the list of the user's top-ups
       */
      recurring: 'Автоматическое',
      /**
       * Badge on a one-time deposit, where the last day we keep it while no payment arrives is interpolated as {date}
       */
      expires: 'Истекает {date}',
      /**
       * Badge on a recurring deposit, where the day its next payment is due is interpolated as {date}
       */
      next: 'Следующее: {date}',
      /**
       * Badge on a recurring deposit whose payment did not arrive, where the day it was due is interpolated as {date}
       */
      expired: 'Срок истёк {date}',
      /**
       * Tooltip of the button on a Bitcoin deposit that opens its payment page again
       */
      openPaymentPage: 'Открыть страницу оплаты',
      status: {
        /**
         * Note on a recurring card deposit whose renewal charge failed. We try again a few times
         */
        chargeFailed: 'Не удалось списать средства с вашего способа оплаты.',
        /**
         * Note on a recurring bank transfer deposit whose payment did not arrive by its due day
         */
        missed: 'Автоматический платёж не поступил.',
        /**
         * Note on a deposit whose payment the payment provider is processing
         */
        processing: 'Платёж обрабатывается.',
        /**
         * Note on a one-time bank transfer, cash or Bitcoin deposit whose payment has not arrived yet, or on a recurring bank transfer deposit whose payment is due today
         */
        waiting: 'Ожидаем поступления платежа.',
        /**
         * Note on a recurring bank transfer deposit whose first payment has not arrived yet
         */
        waitingFirst: 'Ожидаем поступления первого платежа.',
        /**
         * Note on a one-time deposit through the payment provider whose payment did not complete, such as when the user left the payment page
         */
        notReceived: 'Платёж не поступил.',
        /**
         * Note on a recurring deposit through the payment provider whose first payment did not complete, such as when the user left the payment page
         */
        firstNotReceived: 'Первый платёж не поступил.',
      },
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the Naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'Чтобы не потерять данные, менять пароль можно только с доверенного устройства. Войдите снова и отметьте «{trust}». {more}',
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
      title: 'Naito Wallet бесплатен',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining Naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: 'Бесплатно и {forever}. Вы лишены только синхронизации и общего доступа с шифрованием в реальном времени. Хотите их? Создайте аккаунт и оплачивайте столько месяцев, сколько нужно, по {price}. Мы напомним вам сделать резервную копию, прочитать объявления о безопасности и сообщим о выходе новой версии. Во всём остальном это единственное навязчивое сообщение во всём приложении. А теперь пользуйтесь!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'навсегда',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      foreverTooltip: 'Прочитать обязательства Naito Wallet',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'Создать аккаунт',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'Попробуйте Naito Wallet без аккаунта',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        'Naito Wallet можно использовать без аккаунта до {date}. После этого создайте аккаунт, чтобы сохранить кошельки и синхронизировать их между устройствами.',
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
        durations: 'Длительность',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'Периоды',
      },
      /**
       * Name of the span covering every moment, which only the export offers
       */
      allTime: 'За всё время',
      /**
       * Name of the span covering the days the user picks, in the span selector
       */
      custom: 'Свой',
      /**
       * Accessible name of the field choosing the first day of a custom span
       */
      from: 'Дата начала',
      /**
       * Accessible name of the field choosing the last day of a custom span, which is included
       */
      to: 'Дата окончания',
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
    statisticsBalance: {
      /**
       * Title of the chart drawing what the wallet held over the period
       */
      trend: 'Динамика баланса',
      /**
       * Title of the chart drawing what each account held at the end of the period
       */
      perAccount: 'Баланс по счетам',
      /**
       * Shown in place of the chart drawing what each account held at the end of the period, when the filter leaves no account to draw
       */
      noAccounts: 'Нет счетов для показа',
    },
    statisticsCashFlow: {
      /**
       * Title of the figures and the chart comparing what came in with what went out over the period
       */
      title: 'Денежный поток',
      /**
       * Label of the money that came in over the period
       */
      income: 'Доходы',
      /**
       * Label of the money that went out over the period
       */
      expense: 'Расходы',
      /**
       * Title of the chart drawing what came in and what went out over the period, with the difference as a line
       */
      trend: 'Динамика денежного потока',
      /**
       * Title of the chart comparing the period with the one before it and with the same period a year ago
       */
      comparison: 'Сравнение',
      /**
       * Accessible name of the control choosing which figure the three periods are compared on
       */
      comparedOn: 'Сравнивать по',
      compared: {
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what the periods were left with: what came in less what went out
         */
        net: 'Денежный поток',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what came in over the periods
         */
        income: 'Доходы',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what went out over the periods
         */
        expense: 'Расходы',
      },
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen
       */
      thisPeriod: 'Этот период',
      /**
       * Name of the line of the cash flow comparison chart drawing the period before the one on screen
       */
      lastPeriod: 'Прошлый период',
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen, a year earlier
       */
      lastYear: 'Год назад',
    },
    statisticsExpenses: {
      /**
       * Title of the chart splitting the expenses of the period, which the user can open a category of
       */
      perCategory: 'Расходы по категориям',
      /**
       * Accessible name of the control choosing whether the expenses are split by category or by label
       */
      groupedBy: 'Группировать по',
      grouping: {
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the category each record is filed under
         */
        categories: 'Категориям',
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the labels each record carries
         */
        labels: 'Меткам',
      },
      /**
       * Step of the trail back to the whole period, shown before the category the user opened
       */
      everyCategory: 'Все категории',
      /**
       * Step of the trail back to the whole period, shown before the label the user picked in the expenses chart split by label
       */
      everyLabel: 'Все метки',
      /**
       * Title of the chart drawing what each category spent over the buckets of the period
       */
      stacks: 'За период',
      /**
       * Title of the list of the biggest expenses of the period
       */
      highest: 'Крупнейшие расходы',
      /**
       * Title of the chart drawing the categories that spent the most, each one on its own
       */
      main: 'Основные конкретные категории',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'Нет расходов за этот период',
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments of the period ahead come to, per category
       */
      payments: 'Платежи на следующий период',
      /**
       * Figure holding what every planned payment of the period ahead comes to
       */
      plannedTotal: 'Запланировано',
      /**
       * Shown in place of the chart drawing what the planned payments of the period ahead come to, when nothing is planned for the period ahead
       */
      noPayments: 'На следующий период ничего не запланировано',
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'Баланс в конце следующего периода',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'Сейчас',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead bring in
       */
      income: 'Плановые доходы',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead take out
       */
      expense: 'Плановые расходы',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts would hold once the period ahead is over
       */
      final: 'Конец периода',
    },
    statisticsReports: {
      /**
       * Title of the table holding the figures of what came in and what went out over the period
       */
      cashFlow: 'Денежный поток',
      /**
       * Column of the cash flow table of the reports, holding the records that brought money in
       */
      income: 'Доходы',
      /**
       * Column of the cash flow table of the reports, holding the records that took money out
       */
      expense: 'Расходы',
      /**
       * Row of the cash flow table of the reports, holding how many records brought money in and how many took it out
       */
      count: 'Записи',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out per day of the period, which stays a day whatever the period is
       */
      dailyAverage: 'В среднем за день',
      /**
       * Row of the cash flow table of the reports, holding what one record bringing money in, and one taking it out, is worth on average
       */
      recordAverage: 'На запись',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out in total
       */
      total: 'Итого',
      /**
       * Figure holding what the period was left with, which is what came in less what went out
       */
      net: 'Денежный поток',
      /**
       * Title of the table holding what each category came to over the period
       */
      book: 'Книга записей',
      /**
       * Line of the records book table of the reports, holding what every category comes to
       */
      grandTotal: 'Итого',
      /**
       * Tooltip of a category row with subcategories. Tapping the row shows them
       */
      open: 'Показать или скрыть подкатегории',
      /**
       * Shown in the records book table of the reports in place of the income or the expenses side when no category holds anything on it
       */
      noCategories: 'Здесь пусто',
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: 'Удалить счёт «{name}»?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: 'Его записи и плановые платежи тоже будут удалены.',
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
    labelPicker: {
      /**
       * Shown in the dropdown of the labels field of the record form when no label has the typed name, before a preview of the label it creates and selects
       */
      create: 'Создать',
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
        'Она будет убрана из записей и плановых платежей, к которым была привязана.',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'Не удалось удалить метку',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'Анна Иванова',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'Билеты на концерт',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: 'Не удалось сохранить долг',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'Разблокировать пользователя «{username}»',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'Разблокировать',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Не удалось разблокировать',
      /**
       * Tooltip of the button in the unlock modal that exports every wallet this device holds, for a user who forgot their password. The files hold only what the device downloaded, so some may be incomplete
       */
      recoverTooltip:
        'Забыли пароль? Скачайте то, что это устройство хранит из ваших кошельков',
    },
    walletExportAll: {
      /**
       * Label of the button that exports every wallet on this device, once the wallets were exported. The button can't be pressed again
       */
      exported: 'Кошельки экспортированы',
      /**
       * Title of the error notification shown when exporting every wallet on this device fails
       */
      failed: 'Не удалось экспортировать кошельки',
      /**
       * Title of the notification shown when the user asks to export every wallet, but this device holds none
       */
      nothing: 'На этом устройстве нет кошельков',
    },
    settingsDeleteAccountModal: {
      /**
       * Notice at the top of the account deletion modal, proposing to switch to the offline version instead, which keeps the wallets on this device
       */
      offline:
        'Хотите удалить аккаунт, но пользоваться приложением офлайн? Перейдите на офлайн-версию!',
      /**
       * Title of the modal that confirms deleting the account
       */
      title: 'Удалить аккаунт?',
      /**
       * Item of the list of warnings in the account deletion modal, saying the deletion can't be undone
       */
      permanent:
        'Это навсегда. Никто не сможет восстановить ваш аккаунт и его кошельки.',
      /**
       * Paragraph of the account deletion modal, above the button that exports every wallet. A link to the documentation about portability, named "in another app", is interpolated as {portability}
       */
      backup:
        'Сначала экспортируйте кошельки, чтобы сохранить копию. Их можно снова импортировать в новый аккаунт, использовать офлайн или {portability}.',
      /**
       * Name of the link to the documentation about portability, interpolated in the paragraph of the account deletion modal, which ends with "use them offline or in another app"
       */
      portability: 'в другом приложении',
      /**
       * Tooltip of the link to the Naito Wallet documentation about portability
       */
      portabilityTooltip: 'Прочитать о переносе данных из Naito Wallet',
      /**
       * Label of the button in the account deletion modal that exports every wallet on this device, one file each
       */
      export: 'Экспортировать все кошельки',
      /**
       * Warning in the account deletion modal after the export, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'Это устройство могло сохранить не всё из {names} и не смогло загрузить недостающее, поэтому файлы могут быть неполными.',
      /**
       * Label of the button that deletes the account
       */
      delete: 'Удалить мой аккаунт',
    },
    subscriptionOffer: {
      /**
       * Heading of the card presenting the subscription, on the subscription page and on the paywall of the iOS app, saying there is only one plan
       */
      tagline: 'Единая цена',
      /**
       * Shown below the price to indicate that value added tax is included in the price
       */
      note: 'НДС включён',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying it includes everything the app does without an account
       */
      freeFeatures: 'Все бесплатные функции',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying the server can't read the user's data and needs no personal details
       */
      zeroTrust: 'Нулевое доверие, анонимно',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      e2ee: 'Сквозное шифрование',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      sync: 'Синхронизация в реальном времени',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      share: 'Общий доступ к кошелькам',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying how much data the server stores for the account
       */
      storage: '100 МБ хранилища',
      /**
       * Tooltip of the info icon beside the storage item. The icon links to the documentation explaining why 100 MB is enough storage
       */
      storageDetails: 'Почему 100 МБ достаточно',
    },
    subscriptionStoreOffer: {
      renewal: {
        /**
         * Paragraph under the price of the subscription in the Android app. Google requires that it says the subscription renews automatically and how to cancel it
         */
        google:
          'Подписка продлевается автоматически. Отменить её можно в любой момент в Google Play.',
        /**
         * Paragraph under the price of the subscription in the iOS app. Apple requires that it says the subscription renews automatically and how to cancel it
         */
        apple:
          'Подписка продлевается автоматически. Отмените её не позднее чем за 24 часа до конца текущего периода в настройках устройства.',
      },
      /**
       * Label of the button in the Android and iOS apps that buys the subscription
       */
      subscribe: 'Оформить подписку',
      /**
       * Label of the button in the Android and iOS apps that buys the subscription when it starts with a free trial
       */
      startTrial: 'Начать бесплатный период',
      /**
       * Label of the button in the Android and iOS apps that looks for a subscription the user's Google or Apple account already holds
       */
      restore: 'Восстановить покупки',
      /**
       * Title of the error shown when the price of the subscription could not be loaded from Google Play or the App Store
       */
      productFailed: 'Не удалось загрузить цену',
      /**
       * Title of the error shown when buying the subscription through Google Play or the App Store failed
       */
      buyFailed: 'Не удалось завершить покупку',
      nothingRestored: {
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Google account
         */
        google: 'В вашем аккаунте Google подписка не найдена',
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Apple account
         */
        apple: 'В вашем аккаунте Apple подписка не найдена',
      },
    },
    subscriptionOfflineModal: {
      /**
       * Title of the modal that deletes the account and keeps its wallets on this device, to use the app without an account
       */
      title: 'Перейти на офлайн-версию?',
    },
    subscriptionOfflineForm: {
      /**
       * Item of the list in the switch to offline modal, saying every wallet on this device stays, shared ones included, as wallets only the user has
       */
      kept: 'Все кошельки на этом устройстве остаются здесь, включая те, которыми с вами поделились, как кошельки только для вас.',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'Ваш аккаунт удаляется. На других доверенных устройствах остаются их копии.',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'Это устройство могло сохранить не всё из {names} и не смогло загрузить недостающее. Всё равно перейдите, чтобы оставить то, что есть.',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'Перейти на офлайн',
    },
    settingsSupportProof: {
      /**
       * Label of the button opening the window where the user enters a code support gave them in a ticket, to prove the account is theirs
       */
      title: 'Подтвердить аккаунт для поддержки',
      /**
       * Label of the button the user presses after reading the warning about proving the account to support, to show the field for the code
       */
      continue: 'Понятно, продолжить',
      warning: {
        /**
         * Description of the warning above the form proving the account to support. Proving it lets support restore access to the data or refund paid time
         */
        description:
          'Поддержке Naito One нужно знать, какой аккаунт ваш, чтобы вернуть оплаченное время или снова дать скачать кошельки после окончания подписки. В этих случаях вы получите код в обращении. Введя его, вы свяжете аккаунт с обращением и перестанете быть анонимны, но поддержка по-прежнему не увидит ваши кошельки. Никогда не вводите код, полученный иным способом.',
      },
      /**
       * Label of the field where the user types the code support gave them
       */
      code: 'Код от поддержки',
      /**
       * Label of the checkbox the user has to tick before proving the account to support
       */
      understood:
        'Я понимаю, что эта функция нарушает анонимность моего аккаунта, но мои данные остаются читаемыми только мной.',
      /**
       * Label of the button that sends the code to prove the account to support
       */
      submit: 'Подтвердить, что аккаунт мой',
      /**
       * Notification shown once the code was accepted. Support can now see which account the ticket is about
       */
      proven:
        'Подтверждение отправлено. Попросите сотрудника поддержки проверить его.',
      /**
       * Title of the error notification when the code could not be sent
       */
      failed: 'Не удалось отправить код',
    },
    settingsBackupModal: {
      android: {
        /**
         * Title of the modal that explains Android backups before the user turns them on, in the Android app
         */
        title: 'Резервная копия Google',
        /**
         * Paragraph of the Android backup modal saying when Android backs up and how the user gets the data back
         */
        what: 'Android копирует данные этого приложения в ваш аккаунт Google примерно раз в сутки, пока телефон заряжается по Wi-Fi. Новый телефон с тем же аккаунтом Google восстановит их при настройке.',
        /**
         * Paragraph of the Android backup modal saying that Google alone decides how the backup is encrypted, and pointing the user to Google's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'Google сам решает, как хранится и шифруется копия и кто может её читать. Прежде чем включать, прочитайте, как это работает, в {help}.',
        /**
         * Text of the link to Google's help page about Android backups, in the Android backup modal's encryption paragraph
         */
        help: 'справке Google',
        /**
         * Warning of the Android backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'Эту копию вы доверяете Google и блокировке экрана. Она вне наших условий использования и политики конфиденциальности: действуют условия Google, а мы не можем её увидеть, удалить или восстановить.',
        /**
         * Note of the Android backup modal for phones without Google services, such as custom Android versions, which may send backups to another service
         */
        otherServices:
          'Телефоны без сервисов Google могут копировать данные в другой сервис с его собственным шифрованием.',
      },
      ios: {
        /**
         * Title of the modal that explains iCloud backups before the user turns them on, in the iOS app
         */
        title: 'Резервная копия iCloud',
        /**
         * Paragraph of the iCloud backup modal saying when iOS backs up and how the user gets the data back. iOS also puts the data in backups made with a computer
         */
        what: 'Устройство копирует данные этого приложения в iCloud примерно раз в сутки, пока оно заряжается по Wi-Fi с заблокированным экраном, а также в копии, созданные через компьютер. Новое устройство с тем же Apple Account восстановит их при настройке.',
        /**
         * Paragraph of the iCloud backup modal saying that Apple alone decides how the backup is encrypted, and pointing the user to Apple's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'Apple сама решает, как хранится и шифруется копия и кто может её читать. Прежде чем включать, прочитайте, как это работает, в {help}.',
        /**
         * Text of the link to Apple's help page about iCloud data security, in the iCloud backup modal's encryption paragraph
         */
        help: 'справке Apple',
        /**
         * Warning of the iCloud backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'Эту копию вы доверяете Apple и своему Apple Account. Она вне наших условий использования и политики конфиденциальности: действуют условия Apple, а мы не можем её увидеть, удалить или восстановить.',
      },
      /**
       * Paragraph of the backup modal saying what the backup holds. The app stores wallets on the phone without its own end-to-end encryption, and never stores the password or the keys
       */
      contents:
        'В копии лежат ваши кошельки в том виде, в каком их хранит устройство, без сквозного шифрования Naito Wallet. Пароля и ключей в ней нет, поэтому после восстановления пароль всё равно понадобится для разблокировки аккаунта.',
      /**
       * Button of the backup modal that turns backups on
       */
      confirm: 'Включить копии',
    },
    settingsPreferences: {
      /**
       * Title of the menu section that allows setting display preferences for the current device
       */
      preferences: 'Настройки',
      /**
       * Label of the setting that blurs every amount the app shows, so nobody next to the user can read them
       */
      hideAmounts: 'Скрывать суммы',
      backup: {
        /**
         * Label of the setting, in the Android app, that lets Android copy the app's data to the user's Google account, so a new phone can restore it. Turning it on opens a modal explaining it first
         */
        android: 'Резервная копия Google',
        /**
         * Label of the setting, in the iOS app, that lets iOS copy the app's data to the user's iCloud, so a new iPhone or iPad can restore it. Turning it on opens a modal explaining it first
         */
        ios: 'Резервная копия iCloud',
      },
      /**
       * Label of the setting that sets the locale used specifically to display numbers
       */
      numberLocale: 'Региональный формат чисел',
      /**
       * Option of the number locale preference that formats numbers like the interface language does
       */
      defaultNumberLocale: 'По умолчанию',
    },
    depositModal: {
      /**
       * Label of the field in the top-up modal choosing between a one-time and an automatic top-up
       */
      type: 'Тип',
      oneTime: {
        /**
         * Option of the deposit type field for a single payment
         */
        label: 'Разовое пополнение',
        /**
         * Shown under the option of the deposit type field for a single payment
         */
        description:
          'Платите за сколько угодно месяцев. Ничего не продлевается.',
      },
      recurring: {
        /**
         * Option of the deposit type field for a payment repeated automatically
         */
        label: 'Автопополнение',
        /**
         * Shown under the option of the deposit type field for a payment repeated automatically
         */
        description:
          'Платит снова через выбранный интервал. Отмена в любой момент.',
      },
      /**
       * Label of the field in the deposit modal where the user enters how much to pay for a one-time deposit
       */
      amount: 'Сумма',
      /**
       * Label of the select in the deposit modal choosing how many months pass between the payments of a recurring deposit
       */
      interval: 'Интервал',
      /**
       * Shown under the amount of a one-time deposit, above the day the paid time will end after the deposit. The time the amount pays for, such as "3 months", is interpolated as {added}
       */
      newExpiration: '+{added}, оплачено до:',
      /**
       * Shown under the interval of a recurring deposit, above the amount each payment charges. The day of the second payment is interpolated as {date}
       */
      amountBilled: 'Списано сейчас, следующее {date}:',
      method: {
        /**
         * Label of the field in the deposit modal choosing how to pay
         */
        title: 'Способ',
        iban: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'IBAN',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Оплата на IBAN банковским переводом SEPA',
        },
        twint: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'TWINT',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Оплата через TWINT в Швейцарии',
        },
        'postfinance-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'PostFinance Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Оплата счётом PostFinance в Швейцарии',
        },
        card: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'VISA / Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Оплата картой VISA или Mastercard',
        },
        btcpay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'BTCPay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Оплата криптовалютой Bitcoin',
        },
        cash: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'Наличные по почте',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Отправьте нам наличные CHF или EUR по почте',
        },
      },
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when it can't make automatic top-ups
       */
      noRecurring: 'Не поддерживает автопополнение',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when the amount is below the minimum it takes because of its fees. The minimum, such as "CHF 10.00", is interpolated as {min}
       */
      hasMinimum: 'Минимум {min} из-за комиссий',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when this server isn't set up to take it
       */
      unavailable: 'Недоступно',
      /**
       * Shown in the top-up modal above the checkbox accepting the payment terms. We want to avoid the user loosing their account after they paid
       */
      saveCredentials:
        'Перед оплатой убедитесь, что сохранили имя пользователя и пароль.',
      acceptTerms: {
        /**
         * Label of the checkbox in the deposit modal accepting the Payment Policy and giving up the EU right of withdrawal. We credit the payment as soon as it arrives, so the user can't withdraw afterwards
         *
         * A link to the Payment Policy, named "payment terms", is interpolated as {terms}
         */
        base: 'Я принимаю {terms} и прошу зачислить платёж сразу, что лишает меня права на отказ',
        /**
         * Name of the link to the Payment Policy, interpolated in the label of the deposit modal checkbox that starts with "I accept the payment terms"
         */
        terms: 'условия оплаты',
      },
      /**
       * Label of the button that starts the deposit, where the name of the selected payment method is interpolated as {method}
       */
      proceed: 'Продолжить с {method}',
      /**
       * Title of the error notification shown when starting a deposit failed
       */
      payFailed: 'Не удалось начать оплату',
      /**
       * Shown full screen while the browser loads the payment provider's page
       */
      redirecting: 'Переходим на страницу оплаты…',
    },
    depositResult: {
      /**
       * Shown when coming back from the payment provider after the payment failed or the user cancelled it
       */
      failed: 'Платёж не прошёл или был отменён. Ничего не списано.',
      /**
       * Shown while waiting for the payment provider to confirm the payment
       */
      waiting: 'Ждём подтверждения платежа…',
      /**
       * Shown once the payment was added to the account
       */
      credited: 'Платёж получен. Спасибо!',
      /**
       * Shown when the payment provider didn't confirm the payment within two minutes
       */
      timeout:
        'Платёж пока не подтверждён. Если он прошёл, позже появится в вашем аккаунте.',
      /**
       * Shown when we couldn't check whether the payment arrived, for example because the server was unreachable. The payment itself may have gone through
       */
      error:
        'Не удалось проверить платёж. Если он прошёл, позже появится в вашем аккаунте.',
      /**
       * Shown when coming back from the Bitcoin payment page. We credit the payment once the Bitcoin network confirms it, which usually takes up to an hour
       */
      btcpay:
        'Платёж появится в вашем аккаунте, когда сеть Bitcoin его подтвердит, обычно в течение часа.',
      /**
       * Label of the button that opens the print dialog, where the user can save the payment confirmation as a PDF
       */
      save: 'Сохранить как PDF',
      receipt: {
        /**
         * Shown under the notice when the app couldn't confirm a card, TWINT or PostFinance Pay payment. {support} is a link to the support form, with the text of `support`
         */
        base: 'По техническим причинам позже получить квитанцию в приложении не удастся. Если она нужна, обратитесь в {support}.',
        /**
         * Text of the link to the support form, inside `base`
         */
        support: 'нашу поддержку',
      },
      /**
       * Title of the printed payment confirmation
       */
      printName: 'Подтверждение платежа Naito Wallet',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'Подтверждение платежа Naito Wallet {date}',
    },
    depositConfirmation: {
      /**
       * Label of the code identifying the payment, shown on the payment confirmation
       */
      transactionId: 'ID транзакции',
      /**
       * Label of the date and time the payment was received
       */
      date: 'Дата',
      /**
       * Label of the amount paid, in Swiss Francs
       */
      amount: 'Сумма',
      /**
       * Label of the price of one month of subscription when the user paid
       */
      monthlyPrice: 'Цена за месяц',
      /**
       * Label of how much subscription time the payment adds, such as "3 months"
       */
      time: 'Оплаченное время',
      /**
       * Label of how often an automatic top-up charges the user again
       */
      renews: 'Продлевается',
      /**
       * How often an automatic top-up charges the user again. {interval} is a duration, such as "3 months"
       */
      renewsEvery: 'Каждые {interval}',
      /**
       * Label of the dates the payment pays for
       */
      period: 'Оплаченный период',
      /**
       * The dates the payment pays for. {from} and {to} are dates
       */
      periodRange: 'с {from} по {to}',
      /**
       * Label of who received the payment: name, postal address and email
       */
      payee: 'Получатель платежа',
    },
  },
} as const
