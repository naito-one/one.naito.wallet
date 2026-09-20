export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'Local-First- und E2EE-App für persönliche Finanzen',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'Darf nicht leer sein',
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'Muss angekreuzt sein',
  },
  general: {
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'Barrierefreiheit',
    /**
     * Label of the language selector
     */
    language: 'Sprache',
    /**
     * Label of the theme selector
     */
    theme: 'Design',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'Abmelden',
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'Anmelden',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Abbrechen',
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'Anmelden',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'Benutzername',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'Passwort',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Diesem Gerät vertrauen',
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'Ich habe mein Passwort vergessen :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Konto erstellen',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Offline ohne Konto nutzen',
    },
    signup: {
      /**
       * Shown above the signup form and as a label of the form submit button
       */
      signup: 'Registrieren',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'Passwort bestätigen',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'Neuen generieren',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'Wird generiert...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Ich habe {manual} gelesen und verstehe die Folgen eines vergessenen Passworts',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'das Handbuch',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Ich verstehe, dass Naito One mich über mein Konto nicht über rechtliche Änderungen informieren kann, und ich übernehme die volle Verantwortung, mich über einen der {channels} auf dem Laufenden zu halten',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: 'öffentlichen Kanäle',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Bestehendes Konto verwenden',
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'Abmelden?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'Beim Abmelden werden alle Wallets, Buchungen und ausstehenden Änderungen von diesem Gerät gelöscht. Beim nächsten Anmelden ist nur noch verfügbar, was mit dem Server synchronisiert wurde.',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'Ein Wallet erhält auf diesem Gerät gerade einen neuen Schlüssel. Jetzt abzumelden würde es beschädigen. Wiederherstellen liesse es sich nur mit einem anderen vertrauenswürdigen Gerät, das eine vollständige Kopie dieses Wallets hat.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        '{count} Änderung wurde noch nicht hochgeladen und geht verloren. | {count} Änderungen wurden noch nicht hochgeladen und gehen verloren.',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'Konto „{username}“ entsperren',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'Entsperren',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Entsperren fehlgeschlagen',
    },
  },
} as const
