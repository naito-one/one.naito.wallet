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
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: 'Cerrar',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: 'Compartir',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: 'Revocar',
    /**
     * Label of every button that deletes a wallet the current user owns, for everyone it was shared with: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    delete: 'Eliminar',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: 'Salir',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: 'Olvidar',
    accessLevel: {
      /**
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'Puede leer',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Puede escribir',
    },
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
          /**
           * Tooltip of the link to the Naito Wallet user manual in the signup form
           */
          manualTooltip: 'Leer el manual de Naito Wallet',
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
          /**
           * Tooltip of the link to the page listing public channels of Naito Wallet in the signup form
           */
          channelsTooltip:
            'Ver cómo seguir los avisos legales y las novedades de Naito Wallet',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Usar una cuenta existente',
    },
    index: {
      /**
       * Title of the page, shown as tooltip in the nav
       */
      index: 'Inicio',
      /**
       * Label of the button to create a new wallet on the home page
       */
      create: 'Crear cartera',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'Crear una cartera vacía que solo puedas leer tú',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Cartera compartida',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (copia)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'No se pudo duplicar',
    },
    share: {
      /**
       * Title of the page, shown as tooltip in the nav
       */
      share: 'Compartir',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'Tu enlace de presentación',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'Genera un enlace para compartir, de modo que otras personas verifiquen tu identidad y compartan carteras contigo',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'Apodo',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'Obtener enlace',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip:
          'Crear un enlace y un código QR que te presenten con este apodo',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'Personas conocidas',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'Personas cuya identidad ya has verificado',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'Todavía nadie. Abre el enlace de presentación de alguien para añadirle, o escanea su código QR abajo.',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Añadir desde un código QR',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'Abrir la cámara para escanear el código QR de presentación de alguien que está contigo',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Presentación',
      /**
       * Shown under the title when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'Ya has verificado a esta persona',
      /**
       * Shown under the title when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'Alguien se presenta como: «{nickname}»',
      /**
       * Shown under the title when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'Una persona que ya verificaste se presenta como: «{nickname}»',
      /**
       * Shown under the title when the greeting link cannot be read
       */
      damaged: 'Este enlace de presentación está incompleto o dañado',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'Entrada anterior de la misma persona',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'Tu apodo para esta persona',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'Tu nuevo apodo para esta persona',
      /**
       * Label of the button that stores a new known user
       */
      add: 'Añadir a personas conocidas',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip:
        'Verificar a esta persona y añadirla a tus personas conocidas',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'Actualizar la entrada',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip:
        'Verificar las nuevas claves de esta persona y reemplazar su entrada',
      /**
       * Label of the button that returns to the share page
       */
      back: 'Volver',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'Identidad verificada',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription: 'Apodo: «{nickname}» (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'No se pudo verificar',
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
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'Rotación de clave en curso...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'La rotación de clave se interrumpió',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'Ya no tienes acceso a esta cartera',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Rotación de clave en curso en otro dispositivo...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'Compartida por alguien a quien no has verificado. Abre un enlace de presentación suyo para usarla',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'Las claves de quien la compartió han cambiado. Verifica su identidad otra vez con un nuevo enlace de presentación para usar esta cartera',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          'Envía otro enlace de presentación a quien la compartió, para que verifique tu nueva identidad',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: 'Abrir esta cartera',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: 'Esta cartera no se puede abrir',
        /**
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: 'Continuar la rotación',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: 'Renombrar',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'Duplicar',
        /**
         * Tooltip and aria label of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: 'More actions',
      },
    },
    walletCreateModal: {
      /**
       * Title of the modal that creates a wallet
       */
      title: 'Crear cartera',
      /**
       * Label of the wallet name field, in the modals that create and rename a wallet
       */
      name: 'Nombre',
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Crear',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'No se pudo crear la cartera',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Renombrar cartera',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Guardar',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'No se pudo renombrar la cartera',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'Compartir {name}',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: 'Persona conocida',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname} (versión {version})',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers:
        'Primero añade a alguien a tus personas conocidas con su enlace de presentación.',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: 'Dar a esta persona el acceso elegido a la cartera',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'Quitar a esta persona el acceso a la cartera',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'No se pudo compartir',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'Eliminar cartera',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'Salir de la cartera',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting:
        'Eliminar «{name}» la quita de este dispositivo con todo lo que contiene.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'Todas las personas con quienes la compartiste también la pierden y dejan de recibir tus cambios. Quien ya tenga una copia en su dispositivo puede decidir conservarla, y no hay nada que hacer al respecto.',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'Solo estás quitando tu propio acceso a «{name}». Quien la posee la conserva y puede volver a compartirla contigo.',
      /**
       * Tooltip of the button that confirms deleting the wallet
       */
      deleteTooltip:
        'Eliminar esta cartera para todas las personas con quienes está compartida',
      /**
       * Tooltip of the button that confirms giving up the current user's own access to the wallet
       */
      leaveTooltip: 'Quitar tu propio acceso a esta cartera',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'No se pudo eliminar',
    },
    walletRevokeModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      title: 'Revocar acceso',
      /**
       * Paragraph of the revoke modal explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'Toda persona que desmarques pierde el acceso a {name}, que recibe una clave nueva. Conserva la copia que ya tiene en su dispositivo y no recibe ningún cambio más.',
      /**
       * Paragraph of the revoke modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Comprueba la versión y la fecha de verificación de cada persona que conserva el acceso. Si alguna no es la versión que verificaste, cancela y verifícala otra vez con un enlace de presentación antes de revocar.',
      /**
       * Shown under the name of each known user in the revoke modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'Versión {version}, verificada el {verifiedAt}',
      /**
       * Shown in place of the version or the verification date of a known user the current user no longer has
       */
      unknown: '?',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'Quitar el acceso a todas las personas que has desmarcado',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failed: 'No se pudo revocar',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: '¿Continuar la rotación de clave?',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'La rotación de clave de {name} se inició en este dispositivo con una sesión que ya terminó, y sus datos esperan aquí. Continúa solo si la iniciaste en este dispositivo. Si otro dispositivo la está haciendo ahora mismo, continuar aquí bloquea esa rotación.',
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: 'Continuar',
      /**
       * Tooltip of the button that confirms continuing the key rotation
       */
      continueTooltip: 'Continuar la rotación de clave en este dispositivo',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: 'No se pudo continuar la rotación',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale:
        'La identidad de esta persona cambió desde la última vez que la verificaste',
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: '¿Olvidar a esta persona?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        'Olvidar a «{nickname}» la quita de tus personas conocidas. Ya no puedes compartir carteras con ella, y las carteras que compartió contigo dejan de poder usarse, hasta que la verifiques otra vez con un nuevo enlace de presentación.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip: 'Quitar a esta persona de tus personas conocidas',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'Tu enlace de presentación',
      /**
       * Paragraph of the greeting link modal explaining how to hand the link over
       */
      description:
        'Pide a la persona en quien confías que escanee este código QR en persona, o envíale el enlace de abajo por un canal seguro.',
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'Copiar enlace',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'Copiar el enlace de presentación al portapapeles',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'Enlace de presentación copiado',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'Iniciar sesión en tu cuenta',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'Cerrar sesión de tu cuenta en este dispositivo',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: 'Cambiar el idioma y el tema',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * Base text in which the content below is interpolated as a link
       */
      base: 'Acepta presentaciones solo de personas que conoces y transmitidas por canales seguros. {more}',
      /**
       * Name of the link to the page explaining what a secure channel is
       *
       * Content interpolated in the string above as a link
       */
      more: 'Más información',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip:
        'Cómo compartir una cartera de forma segura: canales seguros',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'Aviso sobre la versión offline gratuita',
      /**
       * Body of the offline notice
       *
       * Base text in which the two contents below are interpolated as links
       */
      base: 'Estás usando la versión offline de Naito Wallet, que es y será siempre {source}. No falta ninguna función ni hay límites, salvo que no puedes sincronizar ni compartir tus carteras. Si quieres activar la sincronización en tiempo real con cifrado de extremo a extremo y apoyar a las personas detrás de Naito Wallet, ¡piensa en {account}!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments
       *
       * Content interpolated in the string above as a link
       */
      source: 'libre y de código abierto',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      sourceTooltip: 'Leer los compromisos de Naito Wallet',
      /**
       * Name of the link to the signup page
       *
       * Content interpolated in the base string as a link
       */
      account: 'crear una cuenta',
      /**
       * Tooltip of the link to the signup page
       */
      accountTooltip:
        'Crear una cuenta para sincronizar y compartir tus carteras',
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
