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
} as const
