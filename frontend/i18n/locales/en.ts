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
} as const
