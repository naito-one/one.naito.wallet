export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'Local-first, E2EE personal finance app',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'Cannot be empty',
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'Must be checked',
  },
  general: {
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'Accessibility',
    /**
     * Label of the language selector
     */
    language: 'Language',
    /**
     * Label of the theme selector
     */
    theme: 'Theme',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'Logout',
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'Login',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Cancel',
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'Login',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'Username',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'Password',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Trust this device',
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'I forgot my password :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Create an account',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Use offline without account',
    },
    signup: {
      /**
       * Shown above the signup form and as a label of the form submit button
       */
      signup: 'Signup',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'Confirm password',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'Generate another',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'Generating...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'I read {manual} and I understand the implications of forgetting my password',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'the manual',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'I understand Naito One cannot contact me through my account for legal updates, and I take full responsability to stay informed through one of the {channels}',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: 'public channels',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Use existing account',
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'Log out?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'Logging out deletes every wallet, record and queued change from this device. Only what was synced to the server will be available next time you login.',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'A wallet is getting a new key on this device. Logging out now would corrupt it. It could only be recovered if you have another trusted device with a full copy of that wallet.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        "{count} change hasn't been uploaded yet and will be lost. | {count} changes haven't been uploaded yet and will be lost.",
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'Unlock user "{username}"',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'Unlock',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Unlocking failed',
    },
  },
} as const
