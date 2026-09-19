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
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'Login',
      form: {
        /**
         * Label of the username field in the login form
         */
        username: 'Username',
        /**
         * Label of the password field in the login form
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
       * Label of the button that links to the signup page
       */
      createAccount: 'Create an account',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Use offline without account',
    },
  },
} as const
