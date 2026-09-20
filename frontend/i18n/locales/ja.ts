export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'ローカルファースト・E2EE の個人向け家計管理アプリ',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: '空にはできません',
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'チェックが必要です',
  },
  general: {
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'アクセシビリティ',
    /**
     * Label of the language selector
     */
    language: '言語',
    /**
     * Label of the theme selector
     */
    theme: 'テーマ',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'ログアウト',
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'ログイン',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'キャンセル',
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'ログイン',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'ユーザー名',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'パスワード',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'このデバイスを信頼する',
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'パスワードを忘れました :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'アカウントを作成',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'アカウントなしでオフラインで使う',
    },
    signup: {
      /**
       * Shown above the signup form and as a label of the form submit button
       */
      signup: '新規登録',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'パスワードの確認',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: '別の名前を生成',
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
          base: '{manual}を読み、パスワードを忘れた場合の影響を理解しました',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'マニュアル',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Naito One が法的な更新についてアカウント経由で連絡できないことを理解し、{channels}のいずれかで自ら最新情報を確認する責任を負います',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: '公開チャンネル',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: '既存のアカウントを使う',
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'ログアウトしますか？',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'ログアウトすると、このデバイスからすべてのウォレット、取引、未送信の変更が削除されます。次回ログインしたときに利用できるのは、サーバーに同期済みの内容だけです。',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'このデバイスでウォレットが新しい鍵を受け取っている最中です。いまログアウトすると、そのウォレットは壊れます。復元できるのは、そのウォレットの完全なコピーがある別の信頼済みデバイスがある場合だけです。',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        'まだアップロードされていない変更が {count} 件あり、失われます。',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'ユーザー「{username}」のロックを解除',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'ロック解除',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'ロック解除に失敗しました',
    },
  },
} as const
