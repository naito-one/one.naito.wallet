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
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'Doit être coché',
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
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'Se déconnecter',
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'Se connecter',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Annuler',
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'Se connecter',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'Identifiant',
        /**
         * Label of the password field in the login and signup forms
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
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Créer un compte',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Utiliser hors ligne sans compte',
    },
    signup: {
      /**
       * Shown above the signup form and as a label of the form submit button
       */
      signup: "S'inscrire",
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'Confirmer le mot de passe',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'En générer un autre',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'Génération...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: "J'ai lu {manual} et je comprends les conséquences d'un mot de passe oublié",
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'le manuel',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: "Je comprends que Naito One ne peut pas me contacter via mon compte pour des mises à jour légales, et je prends l'entière responsabilité de rester au courant via l'un des {channels}",
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: 'canaux publics',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Utiliser un compte existant',
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'Se déconnecter ?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'Se déconnecter supprime de cet appareil chaque portefeuille, chaque opération et chaque modification en attente. Seul ce qui a été synchronisé avec le serveur sera disponible à votre prochaine connexion.',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'Un portefeuille est en train de recevoir une nouvelle clé sur cet appareil. Se déconnecter maintenant le corromprait. Il ne pourrait être récupéré que depuis un autre appareil de confiance contenant une copie complète de ce portefeuille.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        "{count} modification n'a pas encore été envoyée et sera perdue. | {count} modifications n'ont pas encore été envoyées et seront perdues.",
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'Déverrouiller le compte « {username} »',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'Déverrouiller',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Échec du déverrouillage',
    },
  },
} as const
