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
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'Anmelden',
      form: {
        /**
         * Label of the username field in the login form
         */
        username: 'Benutzername',
        /**
         * Label of the password field in the login form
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
       * Label of the button that links to the signup page
       */
      createAccount: 'Konto erstellen',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Offline ohne Konto nutzen',
    },
  },
} as const
