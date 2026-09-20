export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'App de finanzas personales local-first y E2EE',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'No puede estar vacío',
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'Debe estar marcado',
  },
  general: {
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'Accesibilidad',
    /**
     * Label of the language selector
     */
    language: 'Idioma',
    /**
     * Label of the theme selector
     */
    theme: 'Tema',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'Cerrar sesión',
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'Iniciar sesión',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Cancelar',
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'Iniciar sesión',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'Nombre de usuario',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'Contraseña',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Confiar en este dispositivo',
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'Olvidé mi contraseña :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Crear una cuenta',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Usar sin conexión y sin cuenta',
    },
    signup: {
      /**
       * Shown above the signup form and as a label of the form submit button
       */
      signup: 'Registrarse',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'Confirmar contraseña',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'Generar otro',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'Generando...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'He leído {manual} y entiendo las consecuencias de olvidar mi contraseña',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'el manual',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Entiendo que Naito One no puede contactarme a través de mi cuenta para avisos legales, y asumo toda la responsabilidad de mantenerme al día a través de uno de los {channels}',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: 'canales públicos',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Usar una cuenta existente',
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: '¿Cerrar sesión?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'Cerrar sesión elimina de este dispositivo todas las carteras, los movimientos y los cambios pendientes. La próxima vez que inicies sesión solo estará disponible lo que se haya sincronizado con el servidor.',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'Una cartera está recibiendo una clave nueva en este dispositivo. Cerrar sesión ahora la dañaría. Solo se podría recuperar desde otro dispositivo de confianza con una copia completa de esa cartera.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        '{count} cambio todavía no se ha subido y se perderá. | {count} cambios todavía no se han subido y se perderán.',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'Desbloquear la cuenta «{username}»',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'Desbloquear',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'No se pudo desbloquear',
    },
  },
} as const
