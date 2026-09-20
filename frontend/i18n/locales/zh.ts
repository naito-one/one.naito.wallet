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
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: '退出登录',
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: '登录',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: '取消',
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
  components: {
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
