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
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Использовать существующий аккаунт',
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
