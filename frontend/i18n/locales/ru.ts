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
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'Нужно отметить',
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
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'Войти',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Отмена',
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
     * Label of every button that deletes a wallet the current user owns, for everyone it was shared with: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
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
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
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
       * Shown above the signup form and as a label of the form submit button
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
       * Title of the page, shown as tooltip in the nav
       */
      index: 'Главная',
      /**
       * Label of the button to create a new wallet on the home page
       */
      create: 'Создать кошелёк',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'Создать пустой кошелёк, который можете читать только вы',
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
    },
    share: {
      /**
       * Title of the page, shown as tooltip in the nav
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
       * Label of the button that returns to the share page
       */
      back: 'Назад',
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
  },
  components: {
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
         * Tooltip and aria label of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: 'More actions',
      },
    },
    walletCreateModal: {
      /**
       * Title of the modal that creates a wallet
       */
      title: 'Создать кошелёк',
      /**
       * Label of the wallet name field, in the modals that create and rename a wallet
       */
      name: 'Название',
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
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'Поделиться кошельком {name}',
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
        'Каждый, с кого вы снимете отметку, теряет доступ к {name}, и кошелёк получает новый ключ. Копия, которая уже есть на его устройстве, остаётся, но новых изменений он не получает.',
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
        'Смена ключа для {name} была начата на этом устройстве сеансом, который уже закончился, и её данные ждут здесь. Продолжайте только если вы начали её на этом устройстве. Если ключ прямо сейчас меняет другое устройство, продолжение здесь остановит ту смену.',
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
        'Если забыть «{nickname}», он уйдёт из ваших известных пользователей. Вы больше не сможете делиться с ним кошельками, а кошельки, которыми он поделился с вами, перестанут работать, пока вы не проверите его снова по новой ссылке-приветствию.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip: 'Убрать этого пользователя из известных пользователей',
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
       * Name of the link to the page explaining what a secure channel is
       *
       * Content interpolated in the string above as a link
       */
      more: 'Подробнее',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Как безопасно поделиться кошельком: защищённые каналы',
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
