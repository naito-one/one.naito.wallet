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
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: 'Debe coincidir con «{field}»',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'Debe ser un número',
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
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: 'Tus cambios se están guardando todavía',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        'Los últimos cambios aún no están guardados en este dispositivo. Espera un momento y vuelve a salir.',
      /**
       * Description used instead when writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'Guardar en este dispositivo sigue fallando. Tus cambios más recientes solo existen en esta pestaña y se perderían al cerrarla.',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'Se ha cerrado tu sesión',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'Otro dispositivo cerró esta sesión, o ha caducado. Inicia sesión otra vez para continuar.',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: 'Esta cartera no existe',
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description:
        'Puede que se haya eliminado, o que el enlace sea incorrecto. Ábrela desde la lista de tus carteras.',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: 'Esta deuda no existe',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        'Puede que se haya eliminado, o que el enlace sea incorrecto. Ábrela desde la lista de deudas de la cartera.',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Cancelar',
    /**
     * Names of the currencies an account can be held in, shown beside the currency code in the account form
     */
    currencies: {
      CHF: 'Franco suizo',
      EUR: 'Euro',
      GBP: 'Libra esterlina',
      USD: 'Dólar estadounidense',
    },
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
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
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
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: 'Confirmar',
    /**
     * Label of every button that goes back one step: the button of the greeting page and the tooltip of the back button in a wallet's header
     */
    back: 'Volver',
    /**
     * Tooltip and accessible name of the button that opens and closes the sidebar of a wallet
     */
    toggleSidebar: 'Mostrar u ocultar la barra lateral',
    /**
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'Más información',
    /**
     * Tooltip of every link to the Naito Wallet documentation about what the server can and cannot do: the one in the password change confirmation and the one in the forget user modal
     *
     * Check official documentation name in the corresponding language
     */
    threatModel: 'Modelo de amenazas',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'Cartera «{name}»',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'No hay movimientos que mostrar',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'Crear cartera',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'Crear cuenta',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: 'Editar cuenta',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: 'Crear etiqueta',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: 'Editar etiqueta',
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: 'Crear categoría',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'Editar categoría',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: 'Crear deuda',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: 'Editar deuda',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: 'Crear movimiento',
    /**
     * Label of every button that creates a transfer, which is money moved between two accounts of the wallet: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createTransfer: 'Crear transferencia',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title and submit button of the modal it opens
     */
    editRecord: 'Editar movimiento',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'Añadir un movimiento',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'Nombre',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: 'Color',
    /**
     * Label of the field naming who the money went to or came from, in the record and debt forms
     */
    payee: 'Beneficiario',
    /**
     * Label of the free text field describing a record or a debt
     */
    description: 'Descripción',
    /**
     * Label of the amount field of the record and debt forms. A negative amount is money spent and a positive one is money received
     */
    amount: 'Importe',
    /**
     * Label of the account field of the record and debt forms
     */
    account: 'Cuenta',
    /**
     * Label of the date field of the debt forms
     */
    date: 'Fecha',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'Etiquetas',
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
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
       * Title of the signup page, also shown above the signup form and as a label of the form submit button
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
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'Inicio',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'Crear una cartera vacía que solo puedas leer tú',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'Todavía no hay carteras. ¡Crea la primera!',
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
      /**
       * Title of the success notification shown when keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      offlineSuccess:
        'Sincronizando siempre «{name}» para que esté completamente disponible sin conexión',
      /**
       * Title of the success notification shown when no longer keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      notOfflineSuccess:
        'Sincronizando «{name}» solo cuando la usas. Puede faltar algún dato sin conexión',
      /**
       * Title of the error notification shown when keeping a wallet available offline, or no longer doing so, could not be stored
       */
      offlineFailed: 'No se pudo cambiar la disponibilidad sin conexión',
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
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
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'Configuración',
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'Cambiar contraseña',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'Cambiar tu contraseña volverá a cifrar todas tus carteras. Tendrás que enviar nuevos enlaces de presentación a todas las personas con quienes compartes una cartera para que recuperen el acceso',
        form: {
          /**
           * Label of the current password field in the change password form
           */
          password: 'Contraseña actual',
          /**
           * Label of the new password field in the change password form
           */
          newPassword: 'Nueva contraseña',
          /**
           * Label of the new password confirmation field in the change password form
           */
          confirmNewPassword: 'Confirmar nueva contraseña',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            'Entiendo que si pierdo este dispositivo durante el cambio de clave, perderé el acceso a todos mis datos aunque recuerde mis contraseñas, a menos que otro dispositivo de confianza tenga los datos sin conexión. Un cambio interrumpido siempre se puede reanudar.',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'Cambiar tu contraseña necesita una sesión en un dispositivo de confianza. Inicia sesión de nuevo y confía en este dispositivo.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'Una cartera está recibiendo una clave nueva. Espera a que termine antes de cambiar tu contraseña.',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}:',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'Sustituyendo las claves de tu cuenta...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: 'Dando a «{name}» una clave nueva...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'Contraseña cambiada',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'No se pudo cambiar tu contraseña',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'No se pudo dar claves nuevas a tus carteras, se intentará otra vez',
        confirm: {
          /**
           * Title of the modal asking the user to confirm who keeps access to the wallets they own
           */
          title: '¿Quién conserva el acceso?',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'Todas las personas que dejes marcadas vuelven a tener acceso a tus carteras con tus nuevas claves. Comprueba la versión y la fecha de verificación de cada una. Si alguna no es la versión que verificaste, desmárcala: perderá el acceso, y podrás volver a verificarla con un enlace de presentación y compartir la cartera con ella otra vez después. {more}',
        },
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': 'Resumen',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': 'Cuentas',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: 'Todavía no hay cuentas. ¡Crea la primera!',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'Movimientos',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'Estadísticas',
      /**
       * Shown in place of the statistics, which have no interface yet
       */
      empty: 'Las estadísticas todavía no están hechas.',
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'Pagos planificados',
      /**
       * Shown in place of the list when the wallet has no planned payment. They cannot be created yet
       */
      empty: 'Esta cartera no tiene ningún pago planificado.',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': 'Deudas',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: 'Prestado',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: 'Recibido en préstamo',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: 'Cerrada',
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': 'Deuda',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '({state})',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: 'Perdonar la deuda',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: 'Ignorar la deuda',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: 'Reabrir la deuda',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        'Todos los movimientos de la deuda se conservan, pero pasa a la sección «cerradas» aunque no esté liquidada. Podrás reabrirla más tarde.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'La deuda vuelve a la sección «abiertas».',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'No se pudo cambiar la deuda',
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'Categorías',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'Etiquetas',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: 'Todavía no hay etiquetas. ¡Crea la primera!',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'Efectivo',
      /**
       * Label of the account currency field
       */
      currency: 'Moneda',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'Saldo inicial',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription:
        'Se guarda como un movimiento en la categoría «Ajustes»',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'Fecha del saldo inicial',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: 'No se pudo guardar la cuenta',
    },
    categoryPicker: {
      /**
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: 'Elegir una categoría',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'Icono',
      /**
       * Hint below the icon field, telling the user the field takes the name of an icon
       */
      iconDescription:
        'El nombre de un icono, por ejemplo material-symbols:home-outline-rounded',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'Dentro de',
      /**
       * Option of the "Inside" field that puts the category at the top level, under no other
       */
      noParent: 'Ninguna categoría',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'La cartera necesita esta categoría. Puedes renombrarla, pero no eliminarla.',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'No se pudo guardar la categoría',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: '¿Eliminar la categoría «{name}»?',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        'Cada movimiento y cada pago planificado que contiene tiene que pasar a otra categoría. Elige a cuál.',
      /**
       * Label of the field choosing which category the records move to
       */
      destination: 'Mover a',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'No se pudo eliminar la categoría',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: 'Lista de cuentas',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: 'Gestionar cuentas',
      filter: {
        /**
         * Tooltip of an account tile while every account is shown, which narrows the page to that one account
         */
        only: 'Mostrar solo esta cuenta',
        /**
         * Tooltip of an account tile the page is not narrowed to, which adds it to the ones shown
         */
        also: 'Mostrar también esta cuenta',
        /**
         * Tooltip of an account tile the page is narrowed to, among others, which takes it out of the ones shown
         */
        stop: 'Dejar de mostrar esta cuenta',
        /**
         * Tooltip of the only account tile the page is narrowed to, which widens the page back to every account
         */
        all: 'Mostrar todas las cuentas',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'Últimos movimientos',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'Mostrar los movimientos de',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: 'Todas las cuentas',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: 'Nuevo movimiento',
    },
    recordFormModal: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'Desde la cuenta',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'A la cuenta',
      /**
       * Message shown when a transfer would move money from an account into itself
       */
      sameAccount: 'Debe ser otra cuenta',
      /**
       * Label of the category field of a record
       */
      category: 'Categoría',
      /**
       * Placeholder of the payee field
       */
      payeePlaceholder: 'Supermercado S.A.',
      /**
       * Placeholder of the description field
       */
      descriptionPlaceholder: 'Compra del mes',
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'Fecha y hora',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: 'Eliminar movimiento',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'Este movimiento se eliminará en todos los dispositivos que tengan esta cartera.',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'Las dos mitades de esta transferencia se eliminarán, en todos los dispositivos que tengan esta cartera.',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: 'No se pudo guardar el movimiento',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: 'No se pudo eliminar el movimiento',
    },
    recordItem: {
      /**
       * Shown in place of the category of a record that is one half of a transfer
       */
      transfer: 'Transferencia',
      /**
       * Shown in place of the category of a record whose category this device does not hold
       */
      unknownCategory: 'Categoría desconocida',
    },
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
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'Ya no tienes acceso a {count} cartera que sigue guardada en este dispositivo, y se perderá. Duplícala primero para conservarla. | Ya no tienes acceso a {count} carteras que siguen guardadas en este dispositivo, y se perderán. Duplícalas primero para conservarlas.',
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
         * Tooltip of the checkbox on a wallet row that keeps every row of that wallet downloaded on this device
         */
        offline:
          'Sincronizar siempre para que esté completamente disponible sin conexión. Usa más espacio, red y batería',
        /**
         * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: 'Más acciones',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'Compartida contigo por «{nickname}»',
    },
    walletCreateModal: {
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
    walletForkModal: {
      /**
       * Title of the modal warning that the copy a fork would make is incomplete
       */
      title: '¿Duplicar una cartera incompleta?',
      /**
       * Paragraph of the fork modal explaining that this device doesn't hold the whole wallet, whose name is interpolated as {name}, so the fork might be incomplete
       */
      incomplete:
        'Este dispositivo no tiene toda «{name}» y no puede descargar el resto, así que la copia será incompleta. No hay nada que puedas hacer al respecto.',
      /**
       * Label of the button that forks the wallet despite the copy being incomplete
       */
      fork: 'Duplicar de todos modos',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'Compartir «{name}»',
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
        'Toda persona que desmarques pierde el acceso a «{name}», que recibe una clave nueva. Conserva la copia que ya tiene en su dispositivo y no recibe ningún cambio más.',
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
        'La rotación de clave de «{name}» se inició en este dispositivo con una sesión que ya terminó, y sus datos esperan aquí. Continúa solo si la iniciaste en este dispositivo. Si otro dispositivo la está haciendo ahora mismo, continuar aquí bloquea esa rotación.',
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
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable:
        'Se necesita acceso al servidor para comprobar las identidades',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'El apodo que elegiste la última vez para esta persona. Si no coincide, algo no va bien.',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'Este número aumenta cada vez que vuelves a verificar a esta persona. Si alguna vez baja, algo no va bien.',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'La fecha en que verificaste esta versión de esta persona. Si no coincide, algo no va bien.',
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
        'Olvidar a «{nickname}» la quita de tus personas conocidas. Ya no puedes compartir carteras con ella, y tendrás que verificarla con un nuevo enlace de presentación antes de poder volver a hacerlo.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'Cada cartera que compartiste con «{nickname}» recibe primero una clave nueva, para que su acceso termine antes de que la olvides. Conserva la copia que ya tiene en su dispositivo y no recibe ningún cambio más. Esto tarda más cuanto más contengan esas carteras, así que mantén esto abierto hasta que termine.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Comprueba la versión y la fecha de verificación de cada persona que conserva el acceso. Si alguna no es la versión que verificaste, cancela y verifícala otra vez con un enlace de presentación antes de olvidar a esta persona. {more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'Las carteras que «{nickname}» compartió contigo permanecen en este dispositivo y dejan de poder usarse, hasta que la verifiques otra vez con un nuevo enlace de presentación. Sus claves son suyas, así que olvidarla no puede quitarle el acceso. Marca en su lugar las que quieras eliminar de este dispositivo.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'Renunciar a tu acceso y eliminarla de este dispositivo',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'Tus carteras todavía se están descargando. Espera a que termine, para no pasar por alto ninguna compartida con esta persona.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Dar claves nuevas a tus carteras necesita una sesión en un dispositivo de confianza. Inicia sesión de nuevo y confía en este dispositivo para olvidar a esta persona.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Dar claves nuevas a tus carteras necesita el servidor. Olvidar a esta persona volverá a funcionar en cuanto recuperes la conexión.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'Una de las carteras que compartiste con esta persona no se puede cambiar ahora mismo. Revisa tus carteras en la página de inicio e inténtalo otra vez.',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Dando a «{name}» una clave nueva, {current} de {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: 'Eliminando «{name}» de este dispositivo',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: 'Olvidando a «{nickname}»',
      /**
       * Shown beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '{count} cambios esperando subirse',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed:
        'No se pudo olvidar a esta persona, y sigue siendo una persona conocida.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'Dar una clave nueva a cada cartera compartida con esta persona y luego quitarla de tus personas conocidas',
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
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip:
        'Cómo compartir una cartera de forma segura: canales seguros',
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * Base text in which the label of the login page's trust checkbox is interpolated as {trust}, and the content below as a link
       */
      base: 'Para evitar la pérdida de datos, solo puedes cambiar tu contraseña desde un dispositivo de confianza. Inicia sesión otra vez y marca «{trust}». {more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Cambiar la contraseña',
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
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'Periodo',
      groups: {
        /**
         * Heading of the spans that end now, such as the last 30 days, in the span selector
         */
        durations: 'Duraciones',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'Periodos',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'Periodo anterior',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'Periodo siguiente',
      durations: {
        /**
         * Name of a span of days ending now, where how many days it covers is interpolated as {count}. One form per plural form of the language. Keyed by Luxon's duration units, so the keys are plural
         */
        days: 'Último {count} día | Últimos {count} días',
        /**
         * Name of a span of weeks ending now, where how many weeks it covers is interpolated as {count}. One form per plural form of the language
         */
        weeks: 'Última {count} semana | Últimas {count} semanas',
        /**
         * Name of a span of months ending now, where how many months it covers is interpolated as {count}. One form per plural form of the language
         */
        months: 'Último {count} mes | Últimos {count} meses',
        /**
         * Name of a span of years ending now, where how many years it covers is interpolated as {count}. One form per plural form of the language
         */
        years: 'Último {count} año | Últimos {count} años',
      },
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: 'Día',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: 'Semana',
        /**
         * Name of the calendar month as a span the list of records can cover
         */
        month: 'Mes',
        /**
         * Name of the calendar quarter as a span the list of records can cover
         */
        quarter: 'Trimestre',
        /**
         * Name of the calendar year as a span the list of records can cover
         */
        year: 'Año',
      },
      relative: {
        day: {
          /**
           * Shown when the list of records covers the current day
           */
          current: 'Hoy',
          /**
           * Shown when the list of records covers the day before the current one
           */
          previous: 'Ayer',
          /**
           * Shown when the list of records covers an earlier day, where how many days back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Hace {count} día | Hace {count} días',
        },
        week: {
          /**
           * Shown when the list of records covers the current week
           */
          current: 'Esta semana',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: 'La semana pasada',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Hace {count} semana | Hace {count} semanas',
        },
        month: {
          /**
           * Shown when the list of records covers the current month
           */
          current: 'Este mes',
          /**
           * Shown when the list of records covers the month before the current one
           */
          previous: 'El mes pasado',
          /**
           * Shown when the list of records covers an earlier month, where how many months back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Hace {count} mes | Hace {count} meses',
        },
        quarter: {
          /**
           * Shown when the list of records covers the current quarter
           */
          current: 'Este trimestre',
          /**
           * Shown when the list of records covers the quarter before the current one
           */
          previous: 'El trimestre pasado',
          /**
           * Shown when the list of records covers an earlier quarter, where how many quarters back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Hace {count} trimestre | Hace {count} trimestres',
        },
        year: {
          /**
           * Shown when the list of records covers the current year
           */
          current: 'Este año',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: 'El año pasado',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Hace {count} año | Hace {count} años',
        },
      },
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: '¿Eliminar la cuenta «{name}»?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting:
        'Sus movimientos y sus pagos planificados se eliminan con ella.',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'No se pudo eliminar la cuenta',
    },
    labelFormModal: {
      /**
       * Placeholder of the name field of the label form
       */
      namePlaceholder: 'Trabajo',
      /**
       * Title of the error notification shown when storing the label fails
       */
      failed: 'No se pudo guardar la etiqueta',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: '¿Eliminar la etiqueta «{name}»?',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'Se quita de los movimientos y los pagos planificados a los que estaba asociada.',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'No se pudo eliminar la etiqueta',
    },
    debtItem: {
      /**
       * What a debt where the user lent money says under the payee's name, where that name is interpolated as {payee}
       */
      lent: '{payee} me debe',
      /**
       * What a debt where the user borrowed money says under the payee's name, where that name is interpolated as {payee}
       */
      borrowed: 'Le debo a {payee}',
      /**
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: 'Liquidada',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'Alex Pérez',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'Entradas del concierto',
      /**
       * Description of the amount field of the debt form, saying which sign means what
       */
      valueDescription:
        'Un importe negativo presta dinero, uno positivo lo recibe prestado.',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: 'No se pudo guardar la deuda',
    },
    debtRecordFormModal: {
      /**
       * Description of the amount field of the form adding a record to a debt, where what would settle the debt is interpolated as {amount}
       */
      valueDescription: '{amount} liquida esta deuda.',
      /**
       * Placeholder of the description field of the form adding a record to a debt
       */
      descriptionPlaceholder: 'Primer reembolso',
      /**
       * Title of the error notification shown when storing the record fails
       */
      failed: 'No se pudo guardar el movimiento',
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
