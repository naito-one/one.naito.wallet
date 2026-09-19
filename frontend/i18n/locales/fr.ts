export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'App de finances personnelles local-first et E2EE',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'Ne peut pas être vide',
  },
  general: {
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'Accessibilité',
    /**
     * Label of the language selector
     */
    language: 'Langue',
    /**
     * Label of the theme selector
     */
    theme: 'Thème',
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'Se connecter',
      form: {
        /**
         * Label of the username field in the login form
         */
        username: 'Identifiant',
        /**
         * Label of the password field in the login form
         */
        password: 'Mot de passe',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Faire confiance à cet appareil',
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: "J'ai oublié mon mot de passe :(",
      /**
       * Label of the button that links to the signup page
       */
      createAccount: 'Créer un compte',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Utiliser hors ligne sans compte',
    },
  },
} as const
