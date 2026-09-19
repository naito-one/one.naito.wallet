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
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: '必须勾选',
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
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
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
       * Shown above the signup form and as a label of the form submit button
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
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: '使用已有账户',
    },
  },
} as const
