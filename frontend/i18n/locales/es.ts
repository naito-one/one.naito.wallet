export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'Control de dinero local y cifrado',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'No puede estar vacío',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: 'Debe coincidir con "{field}"',
    /**
     * Message for a string that is too short. The minimum number of characters is interpolated as {min}
     */
    minLength: 'Mín. {min} caracteres',
    /**
     * Message for a string that is too long. The maximum number of characters is interpolated as {max}
     */
    maxLength: 'Máx. {max} caracteres',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'Debe ser un número',
    /**
     * Generic message for validating a field that counts something, so it has to be a whole number of at least 1
     */
    count: 'Debe ser un número entero de al menos 1',
    /**
     * Generic message for validating a field that has to be a number above zero, such as an exchange rate
     */
    positive: 'Debe ser un número mayor que 0',
    /**
     * Message for a date of a record that comes after the current moment. Only planned payments can be in the future
     */
    notFuture: 'No puede estar en el futuro',
  },
  errors: {
    /**
     * Shown when signing up with a username another account already has
     */
    usernameTaken: 'Este nombre de usuario ya está en uso. Genere otro.',
    /**
     * Shown when a client makes too many signup, login or username requests in a short time, so the server refuses more for a while
     */
    tooManyRequests: 'Demasiados intentos. Inténtelo de nuevo en unos minutos.',
    /**
     * Shown when signing up without an invite link on a server that only takes accounts with one
     */
    registrationClosed:
      'Este servidor solo admite cuentas nuevas mediante un enlace de invitación. Pídaselo a su administrador.',
    /**
     * Shown when signing up with an invite link that was already used, has expired, or was made for another username
     */
    inviteInvalid:
      'Este enlace de invitación ya se usó, ha caducado o es para otro nombre de usuario. Pida uno nuevo.',
    /**
     * Shown when signing up during the open beta once every seat of it is taken. {date} is the launch date, when the open beta ends and signing up opens again
     */
    openBetaFull:
      'Lo sentimos, todas las plazas de la beta abierta están ocupadas. ¡Vuelva el {date}, cuando se lance naito Wallet!',
    /**
     * Shown when cancelling a Bitcoin top-up whose payment was already sent
     */
    depositPaying:
      'Este pago está en camino. Se añadirá a su cuenta cuando se confirme.',
    /**
     * Shown when logging in with a username that has no account, or with the wrong password
     */
    wrongCredentials: 'Usuario o contraseña incorrectos',
    /**
     * Shown when the server has no account for a user, such as the one a greeting link introduces
     */
    userNotFound: 'La cuenta de este usuario no existe',
    /**
     * Shown when another session of the same user is changing the keys of a wallet. Only one session can change them at a time
     */
    rotationHeldElsewhere:
      'Otra sesión está cambiando las claves de esta cartera',
    /**
     * Shown when creating an API key from a device that hasn't yet received a wallet's new key, after the wallet's key changed on another device. Trying again a moment later works
     */
    apiKeyStaleGrant:
      'La clave de una cartera cambió y este dispositivo aún se está poniendo al día. Inténtelo de nuevo en un momento.',
    /**
     * Shown when the password typed to unlock the session or to change the password is not the user's current password
     */
    wrongPassword: 'Contraseña incorrecta',
    /**
     * Shown when the user opens a greeting link they created themselves. A greeting link introduces a user to someone else
     */
    greetingIntroducesYou: 'Este enlace de saludo le presenta a usted',
    /**
     * Shown when the keys the server holds for the user a greeting link introduces are not the keys in the link. The server may be lying, so the user can't be trusted
     */
    greetingKeysMismatch:
      'Las claves que el servidor guarda de este usuario no coinciden con el enlace de saludo, así que no son de fiar',
    /**
     * Shown when the keys the server holds for a user were not signed by that user. The server may be lying, so the user can't be trusted
     */
    publishedKeysInvalid:
      'Las claves que el servidor guarda de este usuario no están firmadas por él, así que no son de fiar',
    /**
     * Shown when a known user's keys are no longer the ones the current user verified, because they changed their password or the server is lying. {nickname} is the name the current user gave them
     */
    peerKeysChanged:
      'Las claves de {nickname} cambiaron desde que las verificó. Verifíquelas de nuevo con un nuevo enlace de saludo.',
    /**
     * Shown as an error when the server refuses to share a wallet, change the password or replace a wallet's key, because the account has no time paid. Also shown in the modals that unshare or rotate wallets, as the reason their confirmation is disabled. The grace period after the paid time ends doesn't count
     */
    paymentRequired:
      'Compartir carteras y cambiar su contraseña requieren tiempo en su cuenta.',
    /**
     * Shown when the code the user typed to prove the account to support doesn't have the shape of one
     */
    proofCodeMalformed:
      'Este no es un código del soporte. Cópielo de nuevo desde su ticket.',
    /**
     * Shown when the code the user typed to prove the account to support was already used by another account
     */
    proofCodeTaken: 'Este código ya se usó. Pida uno nuevo al soporte.',
    /**
     * Shown when a request could not reach the server
     */
    network:
      'No se pudo contactar con el servidor. Compruebe su conexión e inténtelo de nuevo.',
    /**
     * Shown for any error without a more precise message, such as a bug
     */
    unknown: 'Algo salió mal',
  },
  general: {
    /**
     * Shown when the API keys couldn't be loaded, as the title of an error toast and in place of their list
     */
    apiKeysLoadFailed: 'No se pudieron cargar las claves de API',
    /**
     * Shown while the device has no network, in place of the list of API keys, and as the tooltip of a disabled control that needs the server, such as the button adding paid time to the account
     */
    unavailableOffline: 'No disponible sin conexión',
    tabs: {
      /**
       * Tab of the items still running or starting later, such as the planned payments with a payment to come or waiting for approval, or the budgets not over yet
       */
      active: 'Activos',
      /**
       * Tab of the items that are over, such as the planned payments with nothing left to come or approve, or the budgets whose last period is over
       */
      ended: 'Finalizados',
    },
    /**
     * Shown in place of the date of an imported row whose date could not be read
     */
    noDate: 'Sin fecha',
    /**
     * Label of the username field in the login and signup forms, and of the disabled field showing it in the settings
     */
    username: 'Usuario',
    debts: {
      /**
       * What a debt where the user lent money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      lent: '{payee} me debe',
      /**
       * What a debt where the user borrowed money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      borrowed: 'Debo a {payee}',
      /**
       * What a debt that is settled or was closed says, in the debts list. The payee's name is interpolated as {payee}
       */
      closed: 'Saldada con {payee}',
    },
    translationNotice: {
      /**
       * Title of the toast shown when the app opens or switches to a language no native speaker has proofread yet
       */
      title: 'Traducción en revisión',
      /**
       * Body of that toast
       */
      description:
        'Una persona nativa está revisando este idioma y se actualizará pronto. Disculpe las traducciones deficientes.',
    },
    openBetaToast: {
      /**
       * Title of the toast shown after signing up or logging in during the open beta
       */
      title: '¡Forma parte de la beta abierta!',
      /**
       * Body of the toast shown after signing up or logging in during the open beta. The feedback button is a square icon button at the top of the screen, which opens the support page. {date} is when the open beta ends
       */
      description:
        'Hasta el {date}, comunique cualquier problema o comentario con el botón de opinión de arriba a la izquierda. ¡Disfrute de naito Wallet!',
      /**
       * Title of the toast shown once after signing up during the open beta, to an account that got free months
       */
      seatTitle: '¡Gracias por ser una de las primeras personas en probarlo!',
      /**
       * Body of the toast shown once after signing up during the open beta, to an account that got free months. The feedback button is a square icon button at the top of the screen, which opens the support page. {n} is how many months the account got for free, {date} is when the open beta ends
       */
      seatDescription:
        'Como agradecimiento, su cuenta es gratis durante {n} mes. Hasta el {date}, comunique cualquier problema o comentario con el botón de opinión de arriba a la izquierda. | Como agradecimiento, su cuenta es gratis durante {n} meses. Hasta el {date}, comunique cualquier problema o comentario con el botón de opinión de arriba a la izquierda.',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'Ya está naito Wallet {version}',
      description: {
        /**
         * Body of the update toast in the Android app downloaded from GitHub
         */
        github: 'Descargue el nuevo APK desde GitHub para actualizar la app.',
        /**
         * Body of the update toast in the Android app installed from Google Play
         */
        google: 'Actualice la app en Google Play.',
        /**
         * Body of the update toast in the iOS app
         */
        apple: 'Actualice la app en la App Store.',
      },
      /**
       * Button of the update toast in the Android app downloaded from GitHub, which opens the release's page on GitHub
       */
      download: 'Descargar',
      /**
       * Button of the update toast in the store apps, which opens the app's page in the store
       */
      update: 'Actualizar',
    },
    /**
     * Tooltip of the link to the naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip:
      'Cómo compartir una cartera con seguridad: canales seguros',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'naito Wallet cifra sus datos en su navegador, por lo que necesita JavaScript. Actívelo para este sitio.',
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: 'Más acciones',
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee:
      '¿Asignar también el otro registro de "{payee}" a "{category}"? | ¿Asignar también los {count} otros registros de "{payee}" a "{category}"?',
    /**
     * Offer shown after the user picks a category for a record, when planned payments of the same {payee}, with money going the same way, would take {category} too. {what} is `plannedPayments`, or `recordsAndPlanned` when other records would too
     */
    samePayeeAlso: '¿Asignar también {what} de "{payee}" a "{category}"?',
    /**
     * In `samePayeeAlso`, the other records that would take the category. The number is interpolated as {count}
     */
    otherRecords: 'el otro registro | los {count} otros registros',
    /**
     * In `samePayeeAlso`, the planned payments that would take the category. The number is interpolated as {count}
     */
    plannedPayments: 'el pago programado | los {count} pagos programados',
    /**
     * In `samePayeeAlso`, when both other records and planned payments would take the category. {records} is `otherRecords`, {planned} is `plannedPayments`
     */
    recordsAndPlanned: '{records} y {planned}',
    /**
     * Offer shown after the user changed the spelling of a payee in the record form. Accepting renames {from} to {to} on the {count} other records, planned payments and debts spelled {from}, whatever the case, accents and punctuation. When {to} is {from} without its store number, the entries with other store numbers count too
     */
    renameSamePayee:
      '¿Cambiar también "{from}" por "{to}" en la otra entrada? | ¿Cambiar también "{from}" por "{to}" en las {count} otras entradas?',
    /**
     * Button accepting the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    acceptSamePayee: 'Sí',
    /**
     * Button dismissing the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    declineSamePayee: 'No',
    offlineTrialEnded: {
      /**
       * Title of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      title: 'Terminó su prueba sin cuenta',
      /**
       * Body of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      description:
        'Cree una cuenta o inicie sesión para seguir usando naito Wallet. Sus carteras pasarán a su cuenta, o puede recuperarlas y dejar de usar la app.',
    },
    /**
     * Label of the button that exports every wallet this device holds, one file each. Shown in the unlock modal, where it needs no password, on the paywall of the Android and iOS apps, and on their login and signup pages once their trial without an account ended
     */
    recoverData: 'Recuperar mis datos',
    /**
     * How long the free trial of the subscription lasts, on the paywall of the store apps. {n} is a number of days
     */
    freeTrial: '{n} día gratis | {n} días gratis',
    recurrences: {
      /**
       * How often a planned payment repeats, in the recurrence field of the record form and in the list of planned payments. {n} is the number of days between two payments
       */
      daily: 'Cada día | Cada {n} días',
      /**
       * How often a planned payment repeats. {n} is the number of weeks between two payments
       */
      weekly: 'Cada semana | Cada {n} semanas',
      /**
       * How often a planned payment repeats. {n} is the number of months between two payments
       */
      monthly: 'Cada mes | Cada {n} meses',
      /**
       * How often a planned payment repeats. {n} is the number of years between two payments
       */
      yearly: 'Cada año | Cada {n} años',
      /**
       * A weekly recurrence and its days. {every} is a text like "Every 2 weeks", {days} a list of weekday names like "Monday and Wednesday"
       */
      onWeekdays: '{every}, {days}',
      /**
       * A monthly recurrence and the day of the month it pays on. {every} is a text like "Every 2 months"
       */
      onDay: '{every}, el día {day}',
      /**
       * A monthly recurrence starting on the 29th or 30th. It pays on the last day of the months too short to have that day. {every} is a text like "Every 2 months"
       */
      onDayOrLast:
        '{every}, el día {day}, o el último día de los meses más cortos',
      /**
       * A monthly recurrence starting on the 31st. It pays on the last day of every month. {every} is a text like "Every 2 months"
       */
      onLastDay: '{every}, el último día',
      onWeekOfMonth: {
        /**
         * A monthly recurrence paying on the first given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        first: '{every}, el primer {weekday}',
        /**
         * A monthly recurrence paying on the second given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        second: '{every}, el segundo {weekday}',
        /**
         * A monthly recurrence paying on the third given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        third: '{every}, el tercer {weekday}',
        /**
         * A monthly recurrence paying on the fourth given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        fourth: '{every}, el cuarto {weekday}',
        /**
         * A monthly recurrence paying on the last given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        last: '{every}, el último {weekday}',
      },
      /**
       * A recurrence that ends on a date. {schedule} is a text like "Every month on day 15", {date} the last date that can have a payment
       */
      until: '{schedule}, hasta el {date}',
      /**
       * A recurrence that ends after a number of payments. {schedule} is a text like "Every month on day 15", {n} the number of payments
       */
      count: '{schedule}, una vez | {schedule}, {n} veces',
      /**
       * Shown in place of the recurrence of a planned payment that happens only once
       */
      once: 'Una vez',
    },
    /**
     * Shown in place of the category of a record or a planned payment whose category this device does not hold
     */
    unknownCategory: 'Categoría desconocida',
    /**
     * Shown in place of various dates and numbers that we don't know or can't parse
     */
    unknown: '?',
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
      title: 'Aún se están guardando sus cambios',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        'Los últimos cambios que hizo aún no están guardados en este dispositivo. Espere un momento y vuelva a salir.',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet and writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'No se consigue guardar sus cambios en este dispositivo. Los más recientes solo existen en esta pestaña, y cerrarla los perdería.',
    },
    /**
     * Label of the buttons that open the window to delete the account and keep its wallets on this device
     */
    switchOffline: 'Pasar a la versión sin conexión',
    storeOtherAccount: {
      /**
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      title: 'Esta suscripción pertenece a otra cuenta',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      description:
        'Su cuenta de la tienda ya paga otra cuenta de naito Wallet. Inicie sesión en esa cuenta o suscríbase con otra cuenta de la tienda.',
    },
    accountDeletion: {
      /**
       * Item of the list of warnings in the modals that delete the account, saying everyone the user shared their wallets with is asked whether to delete them or keep a copy
       */
      shared:
        'Todas las personas con quienes compartió sus carteras recibirán el aviso de eliminarlas o conservar una copia.',
      /**
       * Item of the list of warnings in the modals that delete the account, saying the paid time left on the account is not refunded
       */
      paidTime: 'Se perderá el tiempo que le quede en su cuenta.',
      /**
       * Label of the text field in the modals that delete the account, where the user types their username, interpolated as {username}, to enable the button
       */
      confirmUsername:
        'Para confirmar, escriba "{username}" en el cuadro de abajo',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'No se pudo eliminar su cuenta',
      paymentMethodNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        title: 'Puede que su método de pago siga guardado',
        /**
         * Description of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        description:
          'Su cuenta se ha eliminado, pero no pudimos eliminar el método de pago guardado para su pago recurrente. Seguiremos intentándolo. Contáctenos si quiere asegurarse de que nunca se vuelva a cobrar.',
      },
      subscriptionNotCancelled: {
        /**
         * Title of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        title: 'Su suscripción podría seguir renovándose',
        /**
         * Description of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        description:
          'Su cuenta se eliminó, pero Google Play no canceló su suscripción. Seguiremos intentándolo. Cancélela en Google Play para asegurarse de que no se renueve.',
      },
      /**
       * Item of the list of warnings in the modals that delete the account, shown when the account has an App Store subscription, which we can't cancel for the user
       */
      appleSubscription:
        'Eliminar su cuenta no cancela su suscripción de la App Store. Cancélela antes en los ajustes de su dispositivo.',
    },
    accountDeleted: {
      /**
       * Title of the toast shown when this device found its account deleted, such as after a year without payment, and kept the wallets as wallets without an account
       */
      title: 'Su cuenta ya no existe',
      /**
       * Description of the toast shown when this device found its account deleted and kept the wallets as wallets without an account
       */
      description:
        'Ahora usa la versión sin conexión. Sus carteras se conservaron en este dispositivo.',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'Se cerró su sesión',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'Esta sesión la terminó otro dispositivo o caducó. Inicie sesión de nuevo para continuar.',
    },
    changesRefused: {
      /**
       * Title of the toast shown when the server refused some of the user's changes for good, such as an edit to a wallet they may only read. The changes were discarded and will not be retried
       */
      title: 'Algunos cambios no se guardaron',
      /**
       * Description of the toast shown when the server refused some of the user's changes for good. {n} is how many changes were discarded
       */
      description:
        'El servidor rechazó uno de sus cambios, que se descartó. | El servidor rechazó {n} de sus cambios, que se descartaron.',
    },
    appUpdate: {
      /**
       * Title of the toast shown once a new version of the app has been downloaded in the background. It stays until the user reloads or dismisses it
       */
      title: '¡Nueva versión lista!',
      /**
       * Description of the toast offering the new version. Reloading switches every open tab of the app to it at once
       */
      description: 'Recargue para usarla.',
      /**
       * Button of the new version toast that reloads the app into the new version
       */
      reload: 'Recargar',
      /**
       * Link at the end of the new version toast's description that opens the list of changes on the naito.one website, in a new tab
       */
      changelog: 'Ver las novedades',
    },
    clockAhead: {
      /**
       * Title of the toast shown while the server refuses the user's changes because the date and time of their device are ahead of the server's. It stays until the clock is correct
       */
      title: 'El reloj de su dispositivo va adelantado',
      /**
       * Description of the toast shown while the device's clock is ahead of the server's. The changes stay on the device and are saved once the clock is correct
       */
      description:
        'Los cambios hechos en este dispositivo no se pueden guardar hasta que su fecha y hora sean correctas.',
    },
    inAppBrowser: {
      /**
       * Title of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app, which show links in a browser of their own. It stays until the user dismisses it
       */
      title: 'Abra naito Wallet en su navegador',
      /**
       * Description of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app. The menu is the one of that app, usually three dots in a corner of the screen
       */
      description:
        'Esta página está abierta dentro de otra app: lo que introduzca puede perderse y no aparecerá en su navegador. Use el menú de la esquina para abrirla en él.',
      /**
       * Button of the in-app browser toast that opens this page in the user's browser. Only shown on Android
       */
      open: 'Abrir en navegador',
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
        'Puede que se haya eliminado o que el enlace sea incorrecto. Ábrala desde la lista de sus carteras.',
    },
    walletRotating: {
      /**
       * Title of the toast shown when the user opens a wallet whose key is being replaced, on this device or another. The user is sent to the wallets overview at the same time
       */
      title: 'Esta cartera está recibiendo claves nuevas',
      /**
       * Description of the toast shown when the user opens a wallet whose key is being replaced. The user is sent to the wallets overview at the same time
       */
      description: 'Podrá abrirla de nuevo cuando termine el reemplazo.',
    },
    rotationsResumed: {
      /**
       * Title of the toast shown at startup when this device continues replacing the key of wallets, which a previous visit left unfinished, such as after a reload during a password change. It goes away once every replacement is done
       */
      title: 'Continuando el reemplazo de claves de las carteras',
      /**
       * Description of the toast shown at startup when this device continues replacing the key of wallets a previous visit left unfinished. It goes away once every replacement is done
       */
      description:
        'Se interrumpió este dispositivo mientras daba claves nuevas a las carteras. Mantenga la app abierta hasta que termine.',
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
        'Puede que se haya eliminado o que el enlace sea incorrecto. Ábrala desde la lista de deudas de la cartera.',
    },
    plannedNotFound: {
      /**
       * Title of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      title: 'Este pago programado no existe',
      /**
       * Description of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      description:
        'Puede que se haya eliminado o que el enlace sea incorrecto. Ábralo desde la lista de pagos programados de la cartera.',
    },
    budgetNotFound: {
      /**
       * Title of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      title: 'Este presupuesto no existe',
      /**
       * Description of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      description:
        'Puede que se haya eliminado o que el enlace sea incorrecto. Ábralo desde la lista de presupuestos de la cartera.',
    },
    /**
     * Placeholder and accessible name of the box the user types text to look for in, on the records and statistics pages
     */
    searchRecords: 'Buscar beneficiario o descripción',
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'Buscar',
    /**
     * Placeholder of a search field that narrows a list to what matches it, and offers to create an item named after the search when nothing matches
     */
    searchOrCreate: 'Buscar o crear',
    /**
     * Option of a filter that leaves every item in the list
     */
    all: 'Todos',
    sorts: {
      /**
       * Option ordering a list by name, from A to Z
       */
      name: 'Por nombre',
      /**
       * Option ordering a list newest first
       */
      recent: 'Más recientes',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Cancelar',
    /**
     * Label of the button that drops something for good without saving it: the changes of a form, an import, or an Apple Pay payment
     */
    discard: 'Descartar',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      'Asuma el control solo si el otro dispositivo se ha perdido. Si aún está reemplazando las claves, espere a que termine. Al asumir el control se conserva solo lo que tiene este dispositivo, más lo que aún pueda abrir en el servidor. Los cambios que solo tiene el otro dispositivo se pierden para siempre. {more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      'Entiendo que los cambios que solo tiene el otro dispositivo y las filas que ya tienen la clave nueva pero no están en este dispositivo se pierden para siempre',
    /**
     * Shown in every modal whose confirmation gives wallets a new key, such as revoking access, forgetting a user or changing the password. Re-encrypting a wallet's rows takes longer the more it holds, and closing the app stops it until it is resumed
     */
    rotationDuration:
      'Dar una clave nueva a las carteras tarda más cuanto más contienen, así que mantenga esto abierto hasta que termine.',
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
       * Access level that lets a known user see a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'Puede ver',
      /**
       * Access level that lets a known user see and change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Puede editar',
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
     * Name of every link to the naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'Más información',
    /**
     * Tooltip of every link to the naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'Comprobar usuarios conocidos',
    /**
     * Tooltip of the link to the naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'Reemplazo de claves',
    /**
     * Tooltip of the link to the naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'Sin recuperación de contraseña',
    /**
     * Name of the link to the naito.one Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: 'Términos del servicio',
    /**
     * Name of the link to the naito.one Privacy Policy, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    privacyPolicy: 'Política de privacidad',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'Cartera "{name}"',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'No hay registros que mostrar.',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'Crear cartera',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'Crear cuenta',
    /**
     * Tooltip of the buttons that open the modal creating an account: the one at the end of the accounts page and the one on a wallet's overview
     */
    createAccountTooltip:
      'Añada un lugar donde guarda su dinero, como una cuenta bancaria o efectivo',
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
     * Button opening the form of a new budget, and title of that form
     */
    createBudget: 'Crear presupuesto',
    /**
     * Button opening the form of an existing budget, and title of that form
     */
    editBudget: 'Editar presupuesto',
    /**
     * Name of a budget counting every expense, when the user gave it no name and it has no category or label
     */
    allExpenses: 'Todos los gastos',
    /**
     * Name of a budget counting every income, when the user gave it no name and it has no category or label
     */
    allIncome: 'Todos los ingresos',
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
    createRecord: 'Crear registro',
    /**
     * Label of every button that creates a planned payment: the floating button of the planned payments page, and the title and submit button of the modal it opens
     */
    createPlanned: 'Crear pago programado',
    /**
     * Tooltip of the buttons that create a record, a debt or a planned payment. Shown while they are disabled because the wallet has no account yet
     */
    requiresAccount:
      'Primero debe crear su primera cuenta para añadir registros',
    /**
     * Shown in the record list in place of the category of a transfer between two of the wallet's accounts, and used as the name of the wallet's transfers category when a wallet is created
     */
    transfer: 'Transferencia',
    /**
     * Shown in the record list in place of the category of a transfer to or from somewhere the wallet does not track
     */
    transferOutside: 'Transferencia externa',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another of the user's wallets, named {wallet}
     */
    transferToWallet: 'Transferencia a "{wallet}"',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another of the user's wallets, named {wallet}
     */
    transferFromWallet: 'Transferencia desde "{wallet}"',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferToOtherWallet: 'Transferencia a otra cartera',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferFromOtherWallet: 'Transferencia desde otra cartera',
    /**
     * Option offered on both sides of a transfer, standing for somewhere the wallet does not track, so that money can be moved in from or out to it
     */
    outside: 'Exterior',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title of the modal it opens
     */
    editRecord: 'Editar registro',
    /**
     * Label of the button that saves changes to an existing record
     */
    saveRecord: 'Guardar registro',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'Añadir un registro',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'Nombre',
    /**
     * Label of the currency field of every form that has one: the wallet and account forms
     */
    currency: 'Moneda',
    /**
     * Label of the currency field of the wallet forms. The wallet's totals are shown in this currency, converting the accounts in other currencies
     */
    mainCurrency: 'Moneda principal',
    /**
     * Description under the main currency field of the wallet forms
     */
    mainCurrencyDescription:
      'Moneda en la que se muestran totales, deudas y estadísticas. Se puede cambiar en cualquier momento. Las cuentas pueden estar en cualquier moneda',
    /**
     * Warning in the forms importing a file whose accounts are in several currencies, listed as {currencies}. An account in a currency new to the wallet is converted one to one until the user sets its exchange rate
     */
    checkRates:
      'Este archivo contiene cuentas en {currencies}. Compruebe el tipo de cambio de cada cuenta una vez importada.',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: 'Color',
    /**
     * Label of the field naming who the money goes to: in the record form while the entry takes money out, and on a debt while I owe the person, in the debt form, the record form and the split picker. Also names that field wherever the direction isn't known: the column role of an import, the preview of a cleaned payee, and the search field
     */
    payee: 'Beneficiario',
    /**
     * Label of the field naming who the money comes from: in the record form while the entry brings money in, and on a debt while the person owes me, in the debt form, the record form and the split picker
     */
    payer: 'Pagador',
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
     * Label of the category field of a record, and title of the category picker
     */
    category: 'Categoría',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'Etiquetas',
    /**
     * Shown in the dropdown of a labels field when it has no label to list. The wallet may have no labels, or the search may match no label
     */
    noLabels: 'Sin etiquetas',
    /**
     * Shown in place of the value of a field the user has not picked anything for yet
     */
    choose: 'Elegir…',
    /**
     * Title of the error notification shown when the payments that have come due could not be recorded
     */
    materialiseFailed: 'No se pudieron registrar los pagos vencidos',
    plannedTip: {
      /**
       * Title of the tip shown after the user saved their first planned payment, pointing at the menu entry that lists them
       */
      title: 'Guardado en Pagos programados',
      /**
       * Text of the tip on the "Planned payments" menu entry. Validating turns one occurrence of the planned payment into a record
       */
      body: 'Se convierte en un registro cuando usted lo registra, o por sí solo con "Validar automáticamente".',
    },
    paymentsRecorded: {
      /**
       * Title of the notification shown when the iPhone app opens and records the Apple Pay transactions the Shortcuts automation queued since. The count is interpolated as {n}, and the name of the wallet they were recorded in as {wallet}
       */
      title:
        '{n} transacción de Apple Pay registrada en "{wallet}" mientras estaba fuera | {n} transacciones de Apple Pay registradas en "{wallet}" mientras estaba fuera',
      /**
       * Button of that notification, opening the records page filtered to the recorded transactions
       */
      show: 'Mostrar',
    },
    paymentsTip: {
      /**
       * Title of the notification shown once in the iPhone app, after the user typed an expense by hand, suggesting the Apple Pay automation
       */
      title: 'Automatización de Apple Pay',
      /**
       * Text of the notification suggesting the Apple Pay automation
       */
      description:
        'Con Atajos, puede introducir las transacciones de Apple Pay en naito Wallet automáticamente.',
      /**
       * Button of that notification, opening the Apple Pay section of the settings
       */
      setUp: 'Configurar',
    },
    categoriesLabelsTip: {
      /**
       * Title of the tip shown the first time the user opens the categories page or the labels page
       */
      title: 'Categorías y etiquetas',
      /**
       * Text of the tip on the categories and labels pages. A record has one category and any number of labels
       */
      body: 'Las categorías ordenan los registros. Las etiquetas acompañan a los registros entre categorías, como un viaje, un proyecto o un hábito.',
    },
    demo: {
      kinds: {
        /**
         * Name of a demo wallet of made-up personal finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        personal: 'Personal',
        /**
         * Name of a demo wallet of a small business's made-up finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        business: 'Pequeño negocio',
      },
      /**
       * Title of the error toast shown when a demo wallet could not be created
       */
      failed: 'No se pudo crear la cartera de demostración',
    },
  },
  categories: {
    required: {
      /**
       * Name of the category of transfers between accounts
       */
      transfers: 'Transferencias',
      /**
       * Name of the category of opening balances and balance corrections
       */
      adjustments: 'Ajustes',
      /**
       * Name of the category of debt records where money leaves the wallet, such as lending or repaying
       */
      loanInterests: 'Préstamos, intereses',
      /**
       * Name of the category of debt records where money arrives, such as borrowing or being repaid
       */
      lendingRenting: 'Préstamos, alquileres',
      /**
       * Name of the category of records nobody categorised yet, such as imported ones
       */
      missing: 'Sin categorizar',
    },
    personal: {
      /**
       * Name of a category, at the root of the tree
       */
      foodDrinks: 'Comida, bebida',
      /**
       * Name of a category, under "Food, drinks"
       */
      barCafe: 'Bar, cafetería',
      /**
       * Name of a category, under "Food, drinks"
       */
      groceries: 'Supermercado',
      /**
       * Name of a category, under "Food, drinks"
       */
      restaurantFastFood: 'Restaurante, comida rápida',
      /**
       * Name of a category, at the root of the tree
       */
      shopping: 'Compras',
      /**
       * Name of a category, under "Shopping"
       */
      clothesShoes: 'Ropa, calzado',
      /**
       * Name of a category, under "Shopping"
       */
      electronicsAccessories: 'Electrónica, accesorios',
      /**
       * Name of a category, under "Shopping"
       */
      homeGarden: 'Hogar, jardín',
      /**
       * Name of a category, under "Shopping"
       */
      petsAnimals: 'Mascotas, animales',
      /**
       * Name of a category, under "Shopping"
       */
      stationeryTools: 'Papelería, herramientas',
      /**
       * Name of a category, at the root of the tree
       */
      housing: 'Vivienda',
      /**
       * Name of a category, under "Housing"
       */
      energyUtilities: 'Energía, suministros',
      /**
       * Name of a category, under "Housing"
       */
      maintenanceRepairs: 'Mantenimiento, reparaciones',
      /**
       * Name of a category, under "Housing"
       */
      mortgage: 'Hipoteca',
      /**
       * Name of a category, under "Housing"
       */
      propertyInsurance: 'Seguro de la vivienda',
      /**
       * Name of a category, under "Housing"
       */
      rent: 'Alquiler',
      /**
       * Name of a category, under "Housing"
       */
      services: 'Servicios',
      /**
       * Name of a category, at the root of the tree
       */
      transportation: 'Transporte',
      /**
       * Name of a category, under "Transportation"
       */
      businessTrips: 'Viajes de trabajo',
      /**
       * Name of a category, under "Transportation"
       */
      longDistance: 'Larga distancia',
      /**
       * Name of a category, under "Transportation"
       */
      publicTransport: 'Transporte público',
      /**
       * Name of a category, under "Transportation"
       */
      taxi: 'Taxi',
      /**
       * Name of a category, at the root of the tree
       */
      vehicle: 'Vehículo',
      /**
       * Name of a category, under "Vehicle"
       */
      fuelElectricity: 'Combustible, electricidad',
      /**
       * Name of a category, under "Vehicle"
       */
      leasing: 'Leasing',
      /**
       * Name of a category, under "Vehicle"
       */
      parking: 'Aparcamiento',
      /**
       * Name of a category, under "Vehicle"
       */
      rentals: 'Alquileres',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleInsurance: 'Seguro del vehículo',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleMaintenance: 'Mantenimiento del vehículo',
      /**
       * Name of a category, at the root of the tree
       */
      lifeEntertainment: 'Vida, ocio',
      /**
       * Name of a category, under "Life, entertainement"
       */
      activeSportFitness: 'Deporte, gimnasio',
      /**
       * Name of a category, under "Life, entertainement"
       */
      booksAudioSubscriptions: 'Libros, audio, suscripciones',
      /**
       * Name of a category, under "Life, entertainement"
       */
      charityGifts: 'Donaciones, regalos',
      /**
       * Name of a category, under "Life, entertainement"
       */
      cultureSportEvents: 'Cultura, eventos deportivos',
      /**
       * Name of a category, under "Life, entertainement"
       */
      educationDevelopment: 'Educación, desarrollo',
      /**
       * Name of a category, under "Life, entertainement"
       */
      healthCareDoctor: 'Salud, médico',
      /**
       * Name of a category, under "Life, entertainement"
       */
      hobbies: 'Aficiones',
      /**
       * Name of a category, under "Life, entertainement"
       */
      holidayTripsHotels: 'Vacaciones, viajes, hoteles',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lifeEvents: 'Acontecimientos vitales',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lotteryGambling: 'Lotería, apuestas',
      /**
       * Name of a category, under "Life, entertainement"
       */
      tvStreaming: 'TV, streaming',
      /**
       * Name of a category, under "Life, entertainement"
       */
      wellnessBeauty: 'Bienestar, belleza',
      /**
       * Name of a category, at the root of the tree
       */
      communicationPc: 'Comunicación, PC',
      /**
       * Name of a category, under "Communication, PC"
       */
      internet: 'Internet',
      /**
       * Name of a category, under "Communication, PC"
       */
      phoneCellPhone: 'Teléfono fijo, móvil',
      /**
       * Name of a category, under "Communication, PC"
       */
      postalServices: 'Servicios postales',
      /**
       * Name of a category, under "Communication, PC"
       */
      softwareAppsGames: 'Software, apps, juegos',
      /**
       * Name of a category, at the root of the tree
       */
      financialExpenses: 'Gastos financieros',
      /**
       * Name of a category, under "Financial expenses"
       */
      advisory: 'Asesoría',
      /**
       * Name of a category, under "Financial expenses"
       */
      chargesFees: 'Cargos, comisiones',
      /**
       * Name of a category, under "Financial expenses"
       */
      fines: 'Multas',
      /**
       * Name of a category, under "Financial expenses"
       */
      insurances: 'Seguros',
      /**
       * Name of a category, under "Financial expenses"
       */
      taxes: 'Impuestos',
      /**
       * Name of a category, at the root of the tree
       */
      investments: 'Inversiones',
      /**
       * Name of a category, under "Investments"
       */
      collections: 'Colecciones',
      /**
       * Name of a category, under "Investments"
       */
      financialInvestments: 'Inversiones financieras',
      /**
       * Name of a category, under "Investments"
       */
      realty: 'Inmuebles',
      /**
       * Name of a category, under "Investments"
       */
      savings: 'Ahorros',
      /**
       * Name of a category, under "Investments"
       */
      vehiclesChattels: 'Vehículos, bienes muebles',
      /**
       * Name of a category, at the root of the tree
       */
      income: 'Ingresos',
      /**
       * Name of a category, under "Income"
       */
      checksCoupons: 'Cheques, cupones',
      /**
       * Name of a category, under "Income"
       */
      duesGrants: 'Cuotas, subvenciones',
      /**
       * Name of a category, under "Income"
       */
      gifts: 'Regalos',
      /**
       * Name of a category, under "Income"
       */
      interestsDividends: 'Intereses, dividendos',
      /**
       * Name of a category, under "Income"
       */
      incomeLotteryGambling: 'Lotería, apuestas',
      /**
       * Name of a category, under "Income"
       */
      refunds: 'Reembolsos (impuestos, compras)',
      /**
       * Name of a category, under "Income"
       */
      rentalIncome: 'Ingresos por alquiler',
      /**
       * Name of a category, under "Income"
       */
      sale: 'Venta',
      /**
       * Name of a category, under "Income"
       */
      wageInvoices: 'Salario, facturas',
      /**
       * Name of a category, at the root of the tree
       */
      others: 'Otros',
    },
    business: {
      /**
       * Name of a category, at the root of the tree
       */
      salesRevenue: 'Ingresos por ventas',
      /**
       * Name of a category, under "Sales revenue"
       */
      products: 'Productos',
      /**
       * Name of a category, under "Sales revenue"
       */
      services: 'Servicios',
      /**
       * Name of a category, at the root of the tree
       */
      otherRevenue: 'Otros ingresos',
      /**
       * Name of a category, under "Other revenue"
       */
      interestCapitalGains: 'Intereses, plusvalías',
      /**
       * Name of a category, under "Other revenue"
       */
      miscellaneousRevenue: 'Ingresos varios',
      /**
       * Name of a category, under "Other revenue"
       */
      refunds: 'Reembolsos (impuestos)',
      /**
       * Name of a category, at the root of the tree
       */
      newFunding: 'Nueva financiación',
      /**
       * Name of a category, under "New funding"
       */
      newEquityInvestments: 'Nuevas aportaciones de capital',
      /**
       * Name of a category, under "New funding"
       */
      newNotesBonds: 'Nuevos pagarés, bonos',
      /**
       * Name of a category, at the root of the tree
       */
      spaceEquipment: 'Local, equipamiento',
      /**
       * Name of a category, under "Space, equipment"
       */
      equipmentRent: 'Alquiler de equipos, leasing',
      /**
       * Name of a category, under "Space, equipment"
       */
      repairsMaintenance: 'Reparaciones, mantenimiento',
      /**
       * Name of a category, under "Space, equipment"
       */
      spaceRent: 'Alquiler del local',
      /**
       * Name of a category, under "Space, equipment"
       */
      utilities: 'Suministros',
      /**
       * Name of a category, at the root of the tree
       */
      payrollTravel: 'Nóminas, viajes',
      /**
       * Name of a category, under "Payroll, travel"
       */
      contractors: 'Contratistas',
      /**
       * Name of a category, under "Payroll, travel"
       */
      educationTeamEvents: 'Formación, eventos de equipo',
      /**
       * Name of a category, under "Payroll, travel"
       */
      employees: 'Plantilla',
      /**
       * Name of a category, under "Payroll, travel"
       */
      travelExpenses: 'Gastos de viaje',
      /**
       * Name of a category, at the root of the tree
       */
      inventoryPurchase: 'Compra de existencias',
      /**
       * Name of a category, under "Inventory purchase"
       */
      goodsForSale: 'Mercancías para la venta',
      /**
       * Name of a category, under "Inventory purchase"
       */
      material: 'Material',
      /**
       * Name of a category, under "Inventory purchase"
       */
      otherSupplies: 'Otros suministros',
      /**
       * Name of a category, under "Inventory purchase"
       */
      parts: 'Piezas',
      /**
       * Name of a category, at the root of the tree
       */
      operationalServices: 'Servicios operativos',
      /**
       * Name of a category, under "Operational services"
       */
      customerServices: 'Atención al cliente',
      /**
       * Name of a category, under "Operational services"
       */
      logisticsServices: 'Servicios logísticos',
      /**
       * Name of a category, under "Operational services"
       */
      marketingSalesServices: 'Servicios de marketing y ventas',
      /**
       * Name of a category, under "Operational services"
       */
      operationsComputingServices: 'Operaciones, servicios informáticos',
      /**
       * Name of a category, under "Operational services"
       */
      otherKeyServices: 'Otros servicios clave',
      /**
       * Name of a category, at the root of the tree
       */
      otherBillsCharges: 'Otras facturas, cargos',
      /**
       * Name of a category, under "Other bills, charges"
       */
      accountingLegalServices: 'Contabilidad, servicios jurídicos',
      /**
       * Name of a category, under "Other bills, charges"
       */
      interestChargesInsurance: 'Intereses, cargos, seguros',
      /**
       * Name of a category, under "Other bills, charges"
       */
      otherAdminExpenses: 'Otros gastos administrativos',
      /**
       * Name of a category, under "Other bills, charges"
       */
      softwareTelecom: 'Software, telecomunicaciones',
      /**
       * Name of a category, under "Other bills, charges"
       */
      taxes: 'Impuestos',
      /**
       * Name of a category, at the root of the tree
       */
      loansRepayment: 'Devolución de préstamos',
      /**
       * Name of a category, under "Loans repayment"
       */
      notesBonds: 'Pagarés, bonos',
      /**
       * Name of a category, at the root of the tree
       */
      assetsPurchase: 'Compra de activos',
      /**
       * Name of a category, under "Assets purchase"
       */
      equipmentTools: 'Equipos, herramientas',
      /**
       * Name of a category, under "Assets purchase"
       */
      informationTechnology: 'Tecnología de la información',
      /**
       * Name of a category, under "Assets purchase"
       */
      licences: 'Licencias',
      /**
       * Name of a category, under "Assets purchase"
       */
      machinesVehicles: 'Máquinas, vehículos',
      /**
       * Name of a category, under "Assets purchase"
       */
      propertyFurniture: 'Inmuebles, mobiliario',
    },
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'Iniciar sesión',
      /**
       * Description search engines and link previews show for the login page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Inicie sesión para sincronizar sus carteras entre dispositivos y con quienes las comparte. Cifrado de extremo a extremo: nadie más puede leerlas.',
      form: {
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'Contraseña',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Confiar en este dispositivo',
        /**
         * Tooltip of the link to the naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
         *
         * Check official documentation name in the corresponding language
         */
        trustTooltip: 'Dispositivos de confianza y no fiables',
        /**
         * Shown under the trust checkbox in the login and signup forms when it is checked and locked, because the wallets created on this device without an account move to the account
         */
        trustForced:
          'Obligatorio para conservar las carteras que ya están en este dispositivo, que pasan a su cuenta.',
      },
      /**
       * Label of the button on the login page that opens the documentation about what the user can still do without their password. No one can reset the password, so it must not read like a password reset
       */
      recoveryOptions: 'Opciones de recuperación',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Crear una cuenta',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Usar sin conexión y sin cuenta',
      /**
       * Title of the error notification shown when logging in or unlocking fails. Its description says why
       */
      failed: 'Error al iniciar sesión',
    },
    signup: {
      /**
       * Title of the signup page, shown above the signup form. Also the label of the form's submit button, and of the button opening the signup page under the offer on the subscription page
       */
      signup: 'Registrarse',
      /**
       * Description search engines and link previews show for the signup page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Cree una cuenta sin nombre, correo ni teléfono. Sincronice y comparta sus carteras, con cifrado de extremo a extremo y almacenadas en Suiza.',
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
        /**
         * Shown under the username field in the signup form
         */
        saveUsername:
          'Guárdelo junto con su contraseña. Necesitará ambos para iniciar sesión.',
        /**
         * Label of the checkbox in the signup form and in the password change form confirming the user understands that nobody can recover their data if they forget their password
         *
         * A link to the naito Wallet documentation about it, named "Learn more", is interpolated as {more}
         */
        noRecovery:
          'Entiendo que nadie puede recuperar mis datos si olvido mi contraseña. {more}',
        /**
         * Label of the checkbox in the signup form accepting the Terms of Service and the Privacy Policy
         *
         * A link to the Terms of Service, named "Terms of Service", is interpolated as {terms}, and a link to the Privacy Policy, named "Privacy Policy", as {privacy}
         */
        acceptTerms: 'He leído y acepto los {terms} y la {privacy}',
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Usar cuenta existente',
      /**
       * Title of the error notification shown when creating the account fails. Its description says why
       */
      failed: 'Error al registrarse',
      /**
       * Title of the error notification shown when the server could not generate a username for the signup form. Its description says why
       */
      generateFailed: 'No se pudo generar un nombre de usuario',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'Inicio',
      /**
       * Title of the home page in search results, link previews and the browser tab. About 60 characters at most, since longer ones are cut
       */
      searchTitle:
        'naito Wallet: presupuesto privado, sin credenciales bancarias',
      /**
       * Description search engines and link previews show for the home page. About 155 characters at most, since longer ones are cut
       */
      description:
        'App de presupuesto privada, sin credenciales bancarias, IA ni anuncios. Importe archivos del banco y gestione deudas con amistades. Gratis en el navegador.',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip:
        'Crear una cartera nueva y vacía que solo usted pueda leer',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'Aún no hay carteras. ¡Cree la primera!',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Cartera compartida',
      /**
       * Name given to the copy made when duplicating a wallet, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (copia)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'Error al duplicar',
      tip: {
        /**
         * Title of the tip on the only wallet of the home page, shown once the user has their first wallet
         */
        title: 'Su primera cartera',
        /**
         * Text of the tip on the only wallet of the home page, inviting the user to open it
         */
        body: '¡Enhorabuena por su primera cartera! Ábrala para añadir sus cuentas.',
      },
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
        title: 'Su enlace de saludo',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'Genere un enlace para compartir, de modo que otras personas verifiquen su identidad y compartan carteras con usted',
        /**
         * Shown above the nickname field to explain where it will be seen and what it defaults to
         */
        hint: 'El nombre que verán al abrir su enlace. Por defecto, su nombre de usuario',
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
          'Crear un enlace y un código QR que le presentan con este apodo',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'Usuarios conocidos',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'Usuarios cuya identidad verificó antes',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'Todavía nadie. Abra el enlace de saludo de alguien para añadirlo, o escanee su código QR abajo.',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Añadir usuario desde un QR',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'Abrir la cámara para escanear el QR de saludo de alguien que esté con usted',
      },
      apiAccess: {
        /**
         * Heading of the share page's section about API keys, which let the user's own programs read or write some of their wallets
         */
        title: 'Acceso a la API',
        /**
         * Shown under the heading of the API access section
         */
        description:
          'Permita que programas externos interactúen con naito Wallet',
        /**
         * Label of the button that opens the page managing API keys
         */
        manage: 'Gestionar claves de API',
        /**
         * Tooltip and accessible name of the switch left of the button managing API keys. The switch turns API access on for this device. Turning it on opens a modal explaining API access first. Turning it off revokes every key
         */
        enable: 'Activar el acceso a la API',
      },
    },
    'share-api': {
      /**
       * Title of the page that manages API keys, which let a program of the user read or write some of their wallets
       */
      'share-api': 'Claves de API',
      /**
       * Shown under the title of the API keys page
       */
      description:
        'Solo para usuarios avanzados. Cree una clave para cada programa externo que necesite acceder a algunas de sus carteras. Elimine las claves que no use para proteger sus datos',
      /**
       * Shown instead of the list of API keys when the user has none
       */
      empty: 'Aún no hay claves de API',
      /**
       * Label of the button that opens the modal creating an API key
       */
      create: 'Crear clave de API',
      /**
       * Shown under an API key's name, with when a program last used it. {date} is a date and time
       */
      lastUsed: 'Último uso: {date}',
      /**
       * Shown under an API key's name when no program used it yet
       */
      neverUsed: 'Sin usar',
      /**
       * Warning on an API key that can no longer reach some of its wallets, because their key was replaced. Shown in place of when the key was last used
       */
      lost: 'Algunas carteras ya no son accesibles. Cree una clave nueva',
      /**
       * Name shown for an API key whose details can't be decrypted, which only happens if the server tampered with them
       */
      unreadable: 'Clave ilegible',
      /**
       * Label of the icon button that revokes an API key
       */
      revoke: 'Revocar',
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Saludo',
      /**
       * Shown under the title of the greeting page when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'Ya verificó a este usuario',
      /**
       * Shown under the title of the greeting page when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'Un usuario se presenta como: "{nickname}"',
      /**
       * Shown under the title of the greeting page when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'Un usuario que verificó antes se presenta como: "{nickname}"',
      /**
       * Shown under the title of the greeting page when the greeting link cannot be read
       */
      damaged: 'Este enlace de saludo está incompleto o dañado',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'Entrada anterior del mismo usuario',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'Su apodo para él',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'Su nuevo apodo para él',
      /**
       * Label of the button that stores a new known user
       */
      add: 'Añadir a usuarios conocidos',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip:
        'Verificar a este usuario y añadirlo a sus usuarios conocidos',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'Actualizar usuario conocido',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip:
        'Verificar las nuevas claves de este usuario y reemplazar su entrada',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'Usuario verificado',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription: 'Apodo: "{nickname}" (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'Error de verificación',
    },
    subscription: {
      /**
       * Title of the page where the user pays for their account, also shown as label in the nav
       */
      subscription: 'Suscripción',
      paymentsOff: {
        /**
         * Title of the alert on the subscription page when the server the app syncs with takes no payments, such as a self-hosted one
         */
        title: 'Pagos desactivados',
        /**
         * Text of the alert on the subscription page when the server takes no payments. Its accounts never expire, so the offer below is greyed out
         */
        description: 'Este servidor no admite pagos. Sus cuentas no caducan.',
      },
      /**
       * Subtitle of the subscription page
       */
      description: 'Añada tiempo a su cuenta',
      /**
       * Notice under the card presenting the subscription, saying what naito Wallet is not. Its name can be mistaken for a payment or cryptocurrency wallet
       */
      disclaimer:
        'naito Wallet es una herramienta para anotar su dinero. No es un banco, un servicio de pago ni una cartera de criptomonedas, y nunca guarda ni mueve dinero. Nada de lo que muestra es asesoramiento financiero.',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'Dejar de pagar y eliminar su cuenta. Sus carteras se quedan en este dispositivo',
      status: {
        /**
         * State of an account with paid time left, where the last paid day is interpolated as {date}
         */
        paidUntil: 'Pagado hasta el {date}',
        /**
         * State of an account whose paid time ended, where the day it ended is interpolated as {date}. Also shown during the grace period, while the account still syncs
         */
        expiredOn: 'El tiempo se agotó el {date}',
      },
      /**
       * Button under the account's state on the subscription page, shown while the user has automatic top-ups or pending payments. It opens their list
       */
      pending: 'Recargas automáticas y pendientes',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'No se pudieron cargar sus recargas',
      cancelledInStore: {
        /**
         * Alert on the subscription page, when the user cancelled their Google Play subscription. It still pays until its end
         */
        google:
          'Su suscripción de Google Play está cancelada y no se renovará.',
        /**
         * Alert on the subscription page, when the user cancelled their App Store subscription. It still pays until its end
         */
        apple:
          'Su suscripción de la App Store está cancelada y no se renovará.',
      },
      managedInStore: {
        /**
         * Alert on the subscription page of the website, when the account pays through a Google Play subscription
         */
        google:
          'Su suscripción se renueva a través de Google Play. Adminístrela o cancélela en la app de Google Play.',
        /**
         * Alert on the subscription page of the website, when the account pays through an App Store subscription
         */
        apple:
          'Su suscripción se renueva a través de la App Store. Adminístrela o cancélela en los ajustes de su dispositivo.',
      },
      offer: {
        /**
         * Shown right after the monthly price of the subscription, such as "CHF 3"
         */
        perMonth: '/mes',
        /**
         * Label of the button that opens the top-up modal. Also the title of that modal, and the action of the notice shown at the top of every page
         */
        addTime: 'Añadir tiempo',
        manage: {
          /**
           * Label of the button that opens the Google Play page where the user manages or cancels their subscription
           */
          google: 'Gestionar en Google Play',
          /**
           * Label of the button that opens the App Store page where the user manages or cancels their subscription
           */
          apple: 'Gestionar en la App Store',
        },
      },
    },
    paywall: {
      /**
       * Title of the page of the Android and iOS apps that sells the subscription, shown after signup and whenever the account has no paid time
       */
      paywall: 'Suscribirse',
      /**
       * Label of the button on the paywall that opens the modal deleting the user's account
       */
      deleteAccount: 'Eliminar cuenta',
      /**
       * Name of the link to the naito.one Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: 'Términos del servicio',
      /**
       * Name of the link to the naito.one Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'Política de privacidad',
      /**
       * Name of the link to the naito.one Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'Política de suscripciones en tiendas',
      /**
       * Name of the link to the naito.one support page, at the bottom of the paywall
       */
      support: 'Soporte',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'Ajustes',
      links: {
        /**
         * Heading of the section of the settings page that lists the pages of the naito.one website: documentation, support and legal documents
         */
        title: 'Ayuda y legal',
        /**
         * Name of the link to the naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'Documentación',
        /**
         * Name of the link to the naito.one support page, in the list of links on the settings page
         */
        support: 'Soporte',
        /**
         * Name of the link to the naito.one Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'Política de pagos',
        /**
         * Name of the link to the naito.one Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'Política de suscripciones en tiendas',
        /**
         * Name of the link to the naito.one legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
         *
         * Check official document name in the corresponding language
         */
        legalNotice: 'Aviso legal',
      },
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'Cambiar contraseña',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'Cambiar su contraseña volverá a cifrar todas sus carteras. Para recuperar el acceso, tendrá que enviar nuevos enlaces de saludo a todas las personas que comparten una cartera con usted',
        form: {
          /**
           * Shown under the disabled username field of the change password form
           */
          usernameHelp: 'El nombre de usuario no se puede cambiar',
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
            'Entiendo que si se pierde este dispositivo mientras se reemplazan mis claves, perderé el acceso a todos mis datos aunque recuerde mis contraseñas, salvo que otro dispositivo de confianza guarde los datos sin conexión. Un reemplazo de claves interrumpido siempre se puede reanudar.',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'Cambiar su contraseña requiere una sesión en un dispositivo de confianza. Inicie sesión de nuevo y confíe en este dispositivo.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'Se está reemplazando la clave de una cartera. Espere a que termine antes de cambiar su contraseña.',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}:',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'Reemplazando las claves de su cuenta...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: 'Dando una nueva clave a "{name}"...',
        /**
         * Progress shown while the rotation of a wallet another device started is taken over, before the password changes, where the name of the wallet is interpolated as {name}
         */
        takingOver: 'Asumiendo el reemplazo de claves de "{name}"...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'Contraseña cambiada',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'Error al cambiar su contraseña',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'Error al dar nuevas claves a sus carteras, reintentando',
        confirm: {
          /**
           * Title of the modal shown before the password changes, asking the user to confirm everything the key rotations need, such as who keeps access to the wallets they own
           */
          title: 'Confirmar el cambio de contraseña',
          /**
           * Paragraph of the password change confirmation, shown when API access is on. The password change deletes every API key, because someone who knew the old password could have created one
           */
          apiKeys:
            'Sus claves de API se eliminan, ya que cualquiera que conociera su contraseña anterior podría haber creado una. Después, cree claves nuevas desde la página Compartir.',
          /**
           * Title of the same modal while the password changes and the wallets get new keys, which needs nothing from the user
           */
          changing: 'Cambiando su contraseña',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'Todas las personas que deje marcadas recuperan el acceso a sus carteras con sus nuevas claves. Compruebe la versión y la fecha de verificación de cada una. Si alguna no es la versión que verificó, desmárquela: perderá el acceso, y después podrá verificarla de nuevo con un enlace de saludo y volver a compartirle la cartera. {more}',
          /**
           * Paragraph of the confirmation modal naming the wallets another device started giving a new key and never finished, whose rotation the password change takes over. The quoted names of the wallets are interpolated as {names}
           */
          takeOver:
            'Otro dispositivo empezó a reemplazar las claves de {names} y no terminó. Cambiar su contraseña asume antes ese reemplazo de claves.',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            'Otro dispositivo está reemplazando las claves de las carteras {ids}, y este dispositivo no las guarda. Siguen bloqueadas hasta que ese dispositivo termine.',
        },
      },
      deleteAccount: {
        /**
         * Label of the button on the settings page that opens the modal confirming the deletion of the account
         */
        title: 'Eliminar cuenta',
        /**
         * Tooltip of the button that opens the modal confirming the deletion of the account
         */
        description:
          'Abre una ventana para confirmar la eliminación de su cuenta y de todas las carteras que posee, con la opción de exportarlas antes.',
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
      empty: 'Aún no hay cuentas. ¡Cree la primera!',
      /**
       * Shown in place of the list when the wallet has accounts but none matches the search
       */
      noMatch: 'Ninguna cuenta coincide.',
      /**
       * Option ordering the accounts by their current balance, highest first
       */
      sortBalance: 'Por saldo',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'Registros',
      /**
       * Shown under the title of the records page in place of its dates when the page shows records of all time
       */
      allTime: 'Todo el historial',
      /**
       * Button at the bottom of the filter sheet of the records page, which opens the export modal for the records the page shows
       */
      export: 'Exportar los registros visibles',
      /**
       * Title of the alert shown on the records page after an import, until the user closes it. The number of rows imported is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '{count} fila importada | {count} filas importadas',
      /**
       * In the alert shown after an import, when some imported rows got no category, so they went under the "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedMissing:
        'No pudimos elegir una categoría para {count} de ellas. | No pudimos elegir una categoría para {count} de ellas.',
      /**
       * In the alert shown after an import, when some imported rows are transfers whose other account the file doesn't name, so they went to "Outside", meaning out of the wallet. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedOutside:
        '{count} transferencia quedó fuera de la cartera. Si fue a una de sus cuentas, edite el registro para elegirla. | {count} transferencias quedaron fuera de la cartera. Si fueron a otras de sus cuentas, edite los registros para elegirlas.',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported transfers going outside the wallet
       */
      showOutside: 'Mostrar transferencias',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported rows under the "Missing" category
       */
      showMissing: 'Mostrar faltantes',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'Estadísticas',
      tabs: {
        /**
         * Label of the tab of the statistics page showing what the wallet holds and how that moved over the period
         */
        balance: 'Saldo',
        /**
         * Label of the tab of the statistics page showing what the planned payments of the period ahead come to
         */
        projections: 'Proyecciones',
        /**
         * Label of the tab of the statistics page showing what came in and what went out over the period
         */
        cashFlow: 'Flujo de caja',
        /**
         * Label of the tab of the statistics page showing where the money of the period went
         */
        expenses: 'Gastos',
        /**
         * Label of the tab of the statistics page showing the figures of the period as tables
         */
        reports: 'Informes',
      },
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'Pagos programados',
      /**
       * Shown under the title of the planned payments page, saying the list has no span to choose: it holds every planned payment, whenever it falls due
       */
      showsAll: 'Los pagos programados de todos los periodos',
      /**
       * Shown in place of the list when the wallet has no planned payment
       */
      empty: 'Esta cartera no tiene pagos programados.',
      /**
       * Shown in place of the list when the wallet has planned payments but none matches the filter and the search
       */
      noMatch: 'Ningún pago programado coincide.',
      kinds: {
        /**
         * Option of the filter that leaves only the planned payments bringing money in
         */
        income: 'Ingresos',
        /**
         * Option of the filter that leaves only the planned payments taking money out
         */
        expense: 'Gastos',
        /**
         * Option of the filter that leaves only the planned transfers
         */
        transfer: 'Transferencias',
      },
      /**
       * Option ordering the planned payments by when they next come round, soonest first
       */
      sortNext: 'Por próxima fecha',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has planned payments but none of them is active
         */
        active: 'Ningún pago programado está activo.',
        /**
         * Shown in place of the list when the wallet has planned payments but none of them has ended
         */
        ended: 'Ningún pago programado ha finalizado.',
      },
      openTip: {
        /**
         * Title of the tip on the first planned payment of the list
         */
        title: 'Abrir un pago programado',
        /**
         * Text of the tip on the first planned payment of the list
         */
        body: 'Haga clic en un pago programado para ver sus detalles, sus próximas fechas y los registros que ya generó.',
      },
      formTip: {
        /**
         * Title of the tip on the date and repeat fields of the form, shown the first time the user creates a planned payment from this page
         */
        title: 'Una vez o repetido',
        /**
         * Text of the tip on the date and repeat fields of the form. The form is the one used for records everywhere in the app
         */
        body: 'Es el mismo formulario que el de los registros. Un pago programado puede ocurrir una vez en una fecha futura o repetirse.',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Link under the planned payment to a debt it repays or adds to, with the person's name interpolated as {payee}
       */
      debt: 'Deuda con {payee}',
      /**
       * Title of the page of one planned payment of a wallet
       */
      'wallets-walletId-planned-plannedId': 'Pago programado',
      /**
       * Label of the button turning one payment that has come due into a record
       */
      validate: 'Registrarlo',
      /**
       * Label of the button saying the user does not want one payment of a planned payment
       */
      dismiss: 'Omitir este pago',
      /**
       * Label of the button that wants a skipped payment after all
       */
      restore: 'No omitir este pago',
      /**
       * Shown under the date of a payment the user said they do not want
       */
      dismissed: 'Omitido',
      /**
       * Shown under the date of the next payment, which has not come due yet
       */
      upcoming: 'Aún por llegar',
      /**
       * Shown under the date of the next payment of a planned payment that validates itself. That payment becomes a record on its own when its date passes
       */
      upcomingAuto: 'Se registrará automáticamente',
      /**
       * Shown under the date of a payment that has come due and is waiting for the user to confirm it
       */
      waiting: 'Pendiente de su aprobación',
      /**
       * Title of the error notification shown when skipping a payment, or wanting it again, could not be stored
       */
      dismissFailed: 'No se pudo cambiar este pago',
      /**
       * Tooltip of the button that ends the recurrence of a planned payment today, so it plans nothing more
       */
      archive: 'Archivar',
      /**
       * Tooltip of the button on an archived planned payment that makes its recurrence never end again
       */
      unarchive: 'Desarchivar',
      /**
       * Title of the error notification shown when archiving or unarchiving a planned payment could not be stored
       */
      archiveFailed: 'No se pudo archivar este pago programado',
      /**
       * Body of the modal confirming that a planned payment is archived
       */
      archiveWarning:
        'La recurrencia terminará hoy. No se programará ningún pago después de hoy, los pagos ya registrados se conservan y los pendientes aún se pueden aprobar.',
      /**
       * Body of the modal confirming that an archived planned payment is unarchived
       */
      unarchiveWarning:
        'La recurrencia ya no tendrá fecha de fin, así que se volverán a programar pagos. Podría crear muchos pagos nuevos pendientes de aprobación.',
    },
    'wallets-walletId-budgets': {
      /**
       * Title of the budgets page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-budgets': 'Presupuestos',
      /**
       * Shown in place of the list when the wallet has no budget
       */
      empty: 'Esta cartera no tiene ningún presupuesto.',
      /**
       * Shown in place of the list when the wallet has budgets but none matches the filter and the search
       */
      noMatch: 'Ningún presupuesto coincide.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has budgets but all of them ended
         */
        active: 'Ningún presupuesto está activo.',
        /**
         * Shown in place of the list when the wallet has budgets but none of them ended
         */
        ended: 'Ningún presupuesto ha terminado.',
      },
      /**
       * Tooltip of the button at the end of the budgets page that opens the form of a new budget
       */
      createTooltip:
        'Fije cuánto espera gastar o recibir en una categoría o con ciertas etiquetas, de forma recurrente o para un periodo concreto',
      /**
       * Sort of the budgets by how much of the current period's amount they already spent or received
       */
      sortSpent: 'Gastado',
    },
    'wallets-walletId-budgets-budgetId': {
      /**
       * Title of the page of one budget
       */
      'wallets-walletId-budgets-budgetId': 'Presupuesto',
      /**
       * Heading of the chart of what the budget's past periods spent or received, against the amount each one expected
       */
      periods: 'Periodos anteriores',
      /**
       * Bars of the chart of the past periods: what the matching records came to in each period
       */
      spent: 'Registrado',
      /**
       * Line of the chart of the past periods: the amount each period expected
       */
      expected: 'Presupuestado',
      /**
       * Line of the chart of the past periods of a budget that rolls over: the amount each period had, with what earlier periods left or overspent
       */
      available: 'Con arrastre',
      /**
       * Button before the dates of the shown period, which shows the period before it
       */
      older: 'Periodo anterior',
      /**
       * Button after the dates of the shown period, which shows the period after it
       */
      newer: 'Periodo siguiente',
      /**
       * Heading of the planned payments the budget counts
       */
      planned: 'Pagos programados',
      /**
       * Heading of the records the budget counts in the shown period
       */
      records: 'Registros de este periodo',
      /**
       * Shown in place of the records when the shown period has none the budget counts
       */
      noRecords: 'Nada registrado en este periodo.',
      /**
       * Floating button opening the form of a new planned payment counted in the budget
       */
      planPayment: 'Programar un pago',
      /**
       * Floating button deleting the budget, and title of the modal confirming it
       */
      delete: 'Eliminar presupuesto',
      /**
       * Body of the modal confirming the deletion of a budget
       */
      deleteWarning:
        'Se eliminan el presupuesto y su historial. Sus registros se conservan.',
      /**
       * Second paragraph of the modal confirming the deletion of a budget. {link} is the endInsteadLink text, which opens the budget form
       */
      endInstead: 'Para conservar su historial, {link} en su lugar.',
      /**
       * Link of the endInstead paragraph, which closes the modal and opens the budget form
       */
      endInsteadLink: 'ponga una fecha de fin',
      /**
       * Error toast shown when the budget could not be deleted
       */
      deleteFailed: 'No se pudo eliminar el presupuesto',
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
      closed: 'Cerradas',
      tabs: {
        /**
         * Tab of the debts that are still running, lent or borrowed
         */
        open: 'Abiertas',
        /**
         * Tab of the debts that are settled or were closed
         */
        closed: 'Cerradas',
      },
      /**
       * Shown in place of the list when the wallet has no debt
       */
      empty: 'Esta cartera no tiene deudas.',
      /**
       * Shown in place of the list when the wallet has debts but none matches the filter and the search
       */
      noMatch: 'Ninguna deuda coincide.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has debts but none of them is still running
         */
        open: 'Ninguna deuda está abierta.',
        /**
         * Shown in place of the list when the wallet has debts but none of them is settled or closed
         */
        closed: 'Ninguna deuda está cerrada.',
      },
      /**
       * Tooltip of the button at the end of the debts page that opens the modal creating a debt, while the wallet has an account
       */
      createTooltip:
        'Haga un seguimiento del dinero que prestó o le prestaron hasta que se devuelva',
      /**
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt, the money lent, borrowed or paid back
       */
      lend: 'Prestar o recibir en préstamo',
      /**
       * Tooltip of the "Lend or borrow money" button of the modal opened by "Create debt"
       */
      lendTooltip:
        'Registre dinero que cambió de manos y abra una deuda para ello',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share someone owes the user
       */
      split: 'Dividir un pago',
      /**
       * Tooltip of the "Split a payment" button of the modal opened by "Create debt"
       */
      splitTooltip: 'Registre un pago que comparte con otras personas',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share the user owes for the whole amount
       */
      paidForMe: 'Alguien pagó por mí',
      /**
       * Tooltip of the "Someone paid for me" button of the modal opened by "Create debt"
       */
      paidForMeTooltip:
        'Registre un pago que alguien hizo por usted y que ahora le debe',
      /**
       * First row of the picker opened by "Split a payment" or "Someone paid for me", opening the form of a new payment instead of a recorded one
       */
      newPayment: 'Nuevo pago',
      /**
       * Title of the picker of the records that can be split, opened by "Split an existing payment"
       */
      pickRecord: 'Elija el pago',
      openTip: {
        /**
         * Title of the tip on the first debt of the list
         */
        title: 'Abrir una deuda',
        /**
         * Text of the tip on the first debt of the list
         */
        body: 'Haga clic en una deuda para ver sus registros, editarla o programar su devolución.',
      },
      formTip: {
        /**
         * Title of the tip on the record form, shown the first time the user adds a debt from this page
         */
        title: 'El mismo formulario que los registros',
        /**
         * Text of the tip on the record form opened from the debts page. The wallet overview is the wallet's home page, whose add button offers the same choices
         */
        body: 'Una deuda se compone de registros, así que a propósito es el mismo formulario. También puede añadir deudas desde la vista general de la cartera.',
      },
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
        'Todos los registros de la deuda se conservan, pero pasa a la sección "cerradas" aunque no esté saldada. Se eliminan sus devoluciones programadas, y los pagos programados divididos con esta deuda dejan de contribuir a ella. Puede reabrirla más tarde.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'La deuda vuelve a la sección "abiertas".',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'No se pudo cambiar la deuda',
      /**
       * Label of the button opening the form of a planned payment that pays the debt back, by default in full a month from now
       */
      planRepayment: 'Programar una devolución',
      /**
       * Heading of the planned payments that repay the debt or add to it, above the list of its records
       */
      planned: 'Programado',
      /**
       * Heading of the records of the debt, under its planned payments
       */
      records: 'Registros',
      /**
       * Title of the modal shown when the debt's balance just reached zero while repayments are still planned
       */
      settledTitle: 'Deuda saldada',
      /**
       * Body of the modal shown when the debt's balance just reached zero while repayments are still planned. {n} is how many are planned
       */
      settledQuestion:
        'Esta deuda está saldada, pero aún hay una devolución programada. ¿Eliminarla? | Esta deuda está saldada, pero aún hay {n} devoluciones programadas. ¿Eliminarlas?',
      /**
       * Button of the modal shown when the debt is settled, keeping the planned repayments
       */
      keepRepayments: 'Mantener',
      /**
       * Button of the modal shown when the debt is settled, deleting the planned repayments
       */
      deleteRepayments: 'Eliminar',
      /**
       * Title of the error notification shown when deleting the planned repayments of a settled debt fails
       */
      deleteRepaymentsFailed:
        'No se pudieron eliminar las devoluciones programadas',
      tip: {
        /**
         * Title of the first step of the tip on a debt's page, pointing at the button editing the debt
         */
        editTitle: 'Editar la deuda',
        /**
         * Text of the first step of the tip on a debt's page. A debt is a list of records, each with a description of its own
         */
        editBody:
          'Editar la deuda cambia su nombre y sus detalles, mientras que cada registro conserva su propia descripción.',
        /**
         * Title of the second step of the tip on a debt's page, pointing at the "Plan a repayment" button
         */
        planTitle: 'Programar una devolución',
        /**
         * Text of the second step of the tip on a debt's page, on the button that opens the form of a planned payment settling the debt
         */
        planBody:
          'Programe la devolución de lo que queda de esta deuda, de una vez o en varios pagos.',
      },
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'Categorías',
      /**
       * Tooltip of the button at the end of the categories page that opens the modal creating a category
       */
      createTooltip: 'Añada una categoría para clasificar sus registros',
      /**
       * Shown in place of the tree when no category matches the search
       */
      noMatch: 'Ninguna categoría coincide.',
      /**
       * Heading of the section at the end of the categories page listing the categories the wallet needs, such as transfers and adjustments, which can't be deleted
       */
      needed: 'Necesarias para la cartera',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'Etiquetas',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: 'Aún no hay etiquetas. ¡Cree la primera!',
      /**
       * Shown in place of the list when the wallet has labels but none matches the search
       */
      noMatch: 'Ninguna etiqueta coincide.',
      /**
       * Tooltip of the button at the end of the labels page that opens the modal creating a label
       */
      createTooltip:
        'Añada una etiqueta para marcar registros de varias categorías',
    },
    'wallets-walletId-import': {
      /**
       * Title of the page of a wallet that imports files into it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'Importar',
      /**
       * Heading of the import section
       */
      importTitle: 'Importar',
      /**
       * Shown under the disabled file drop zone of a demo wallet, a wallet of made-up data
       */
      demo: 'Los datos de una cartera de demostración son inventados, así que no se puede importar nada en ella.',
      /**
       * Under the import heading, saying which files the dropzone takes
       */
      importDescription:
        'Añada a esta cartera registros de hojas de cálculo y otras apps de control de dinero',
      /**
       * Info box at the top of the import page, pointing to the home page, where a wallet can be created from a file
       *
       * A link to the home page, named "home page", is interpolated as {home}
       */
      newWallet:
        'Para importar como una cartera nueva, use la ventana "Crear cartera" de la {home}.',
      /**
       * Name of the link to the home page, interpolated in the info box at the top of the import page
       */
      homePage: 'página de inicio',
      /**
       * Heading of the section about what the app remembers from past imports
       */
      historyTitle: 'Historial de importaciones',
      /**
       * Under the import history heading
       */
      historyDescription:
        'La app recuerda cómo configuró cada tipo de archivo, en todas sus carteras, para que el siguiente archivo igual se importe aún mejor.',
      /**
       * Label of the button that opens the modal forgetting the import history
       */
      forgetHistory: 'Olvidar el historial de importaciones',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'Efectivo',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'Saldo inicial',
      /**
       * Label of the exchange rate field of an account in another currency than the wallet's main currency: what one unit of the account's currency, interpolated as {currency}, is worth in the main currency, interpolated as {main}
       */
      rate: 'Valor de 1 {currency} en {main}',
      /**
       * Description under the exchange rate field of the account form. Every account of the currency, interpolated as {currency}, shares one rate
       */
      rateDescription:
        'Todas las cuentas en {currency} comparten este tipo de cambio, así que cambiarlo aquí lo cambia para todas',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription:
        'Se guarda como un registro de la categoría "Ajustes"',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'Fecha del saldo inicial',
      /**
       * Label of the field holding what the account holds at a moment the user picks, shown while editing an account
       */
      currentBalance: 'Saldo actual',
      /**
       * Description under the current balance field, explaining that stating one books a record under the "Adjustments" category and that leaving the field empty changes nothing
       */
      currentBalanceDescription:
        'Ajuste el saldo al saldo real actual con registros de "Ajustes". Déjelo vacío para mantener el saldo como está',
      /**
       * Label of the field holding the moment the stated current balance is counted at, shown while editing an account
       */
      currentBalanceDate: 'Saldo a fecha de',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: 'No se pudo guardar la cuenta',
      rateTip: {
        /**
         * Title of the tip on the exchange rate field, shown the first time the user picks a currency other than the wallet's main one
         */
        title: 'Tipo de cambio',
        /**
         * Text of the tip on the exchange rate field and the button beside it, which looks the rate up online
         */
        body: 'Este tipo de cambio convierte el total de la cuenta a la moneda principal, y el botón de al lado lo busca por usted de forma anónima. Puede cambiarlo en cualquier momento. Cada transferencia conserva su propio tipo de cambio personalizado desde el día en que se hizo.',
      },
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server, which the user knows as the cloud
       */
      busy: 'Sincronizando con la nube',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'Sin conexión',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server, which the user knows as the cloud
       */
      online: 'Su dispositivo y la nube están sincronizados',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, but support lets it download for a while so the user can export their data. The changes made on this device don't upload
       */
      expired: 'Solo lectura: sin tiempo',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, so nothing downloads or uploads
       */
      suspended: 'Sin sincronizar: sin tiempo',
      /**
       * Tooltip of the sync indicator in the header when the server refuses uploads because the storage of the user, or of the owner of a wallet shared with them, is full. Changes from the server still download
       */
      storageFull: 'Solo lectura: almacenamiento lleno',
      /**
       * Tooltip of the sync indicator in the header after sync hit an error that only a bug in the app explains. It stays until the app reloads
       */
      failed: 'Error inesperado: contacte con soporte',
    },
    categoryPicker: {
      /**
       * Label of the category button when several categories are picked, where {n} is how many
       */
      count: '{n} categoría | {n} categorías',
    },
    itemPicker: {
      /**
       * Label of a picker's button when several items are picked, where {n} is how many
       */
      count: '{n} seleccionado | {n} seleccionados',
      /**
       * Shown in a picker when no item matches the search
       */
      empty: 'Sin coincidencias',
      /**
       * Button of a picker of several items that unpicks every picked item
       */
      clear: 'Borrar',
      /**
       * Button of a picker of several items that closes it once the user picked the items they want
       */
      done: 'Listo',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'Icono',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'Dentro de',
      /**
       * Option of the category form field choosing the parent category, which puts the category at the top level, under no other
       */
      noParent: 'Ninguna categoría',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'La cartera necesita esta categoría, así que se puede renombrar pero no eliminar.',
      /**
       * Shown in the category form for the transfers category, whose name the record list does not show, so the user can change neither its name nor the fact it exists
       */
      named:
        'La cartera necesita esta categoría y la app le pone el nombre, así que solo se pueden cambiar su color e icono.',
      /**
       * Button beside the colour field of the category form, shown when the category's colour differs from the one of the category it sits under. Sets the colour to that one
       */
      parentColor: 'Usar el color de la categoría superior',
      /**
       * Button inside the name field of the category form, shown when the user renamed one of the categories the wallet started with. Gives it back its default name, which then follows the app's language
       */
      defaultName: 'Usar el nombre predeterminado',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'No se pudo guardar la categoría',
    },
    categoryTreeNode: {
      /**
       * Tooltip of the button on a row of the categories page that creates a category inside that one
       */
      create: 'Añadir una subcategoría',
      /**
       * Tooltip of the lock shown in place of the delete button on a category the wallet needs, such as transfers or adjustments
       */
      needed:
        'La cartera necesita esta categoría, así que no se puede eliminar',
      /**
       * Tooltip of the lock shown in place of the delete button on a category holding, somewhere under it, a category the wallet needs
       */
      holdsNeeded:
        'Contiene una categoría que la cartera necesita, así que no se puede eliminar',
    },
    categoryChipIcon: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: 'De un pago programado',
      /**
       * Screen reader text on a record that is someone's share of a record split with them. Sighted users only see an icon
       */
      share: 'Parte de un registro dividido',
    },
    categoryIconPicker: {
      /**
       * Button of the category form that opens the list of icons to choose the category's icon from. The chosen icon is shown beside it
       */
      choose: 'Elegir',
      /**
       * Placeholder of the field searching the list of icons by their English name
       */
      search: 'Buscar iconos en inglés',
      /**
       * Hint below the icons found by a search, also shown alone when none matched. It suggests searching generic and alternative words. In the translations, keep the examples in English, as the icons can only be searched for in English
       */
      broader:
        '¿No encuentra lo que busca? Pruebe con palabras genéricas o alternativas (photo en lugar de picture, bowl en lugar de food)',
    },
    budgetItem: {
      /**
       * What a budget spent or received in its current period, against what it expects. {spent} and {amount} are amounts
       */
      spent: '{spent} de {amount}',
      /**
       * Days left in the budget's current period. {n} is the number of days
       */
      daysLeft: 'Último día | Quedan {n} días',
      /**
       * Shown in place of the days left by a budget whose first period is yet to come. {date} is its start
       */
      startsOn: 'Empieza el {date}',
      /**
       * Shown in place of the days left by a budget whose last period is over. {date} is its end
       */
      endedOn: 'Terminó el {date}',
      /**
       * Badge on a budget whose periods carry what they leave or overspend into the next ones
       */
      rollsOver: 'Se arrastra',
      /**
       * Shown in place of the days left when the user looks at a past period of a budget that goes on
       */
      past: 'Periodo pasado',
      /**
       * Shown under the progress of an expense budget that spent more than it expects. {amount} is how much more
       */
      over: '{amount} de más',
      /**
       * Shown under the progress of a budget that hasn't reached what it expects. {amount} is how much is missing
       */
      left: 'Faltan {amount}',
      /**
       * Shown under the progress of an income budget that received more than it expects. {amount} is how much more
       */
      extra: '{amount} extra',
    },
    budgetFormModal: {
      kinds: {
        /**
         * Tab of the budget form for a budget counting expenses, and option of the budgets page's filter that leaves only those budgets
         */
        expense: 'Gastos',
        /**
         * Tab of the budget form for a budget counting income, and option of the budgets page's filter that leaves only those budgets
         */
        income: 'Ingresos',
      },
      /**
       * Label of the field naming the budget
       */
      name: 'Nombre',
      /**
       * Help of the name field, which may stay empty
       */
      nameHelp:
        'Opcional, por defecto el nombre de la categoría o las etiquetas',
      /**
       * Label of the field holding what the budget expects in each period
       */
      amount: 'Importe por periodo',
      /**
       * Help of the amounts of the budget, listed with the period each one starts from
       */
      amountHelp: 'Cada importe se aplica desde su periodo hasta el siguiente',
      /**
       * Switch making what a budget's period leaves or overspends add to, or take from, the periods after it
       */
      rollover: 'Arrastrar saldo',
      /**
       * Help of the switch making what a budget's period leaves or overspends carry into the periods after it, until the next amount starts
       */
      rolloverHelp:
        'Lo que sobra o se gasta de más en un periodo pasa a los siguientes, hasta el próximo importe',
      /**
       * Period an amount applies from. {date} is the start of that period
       */
      from: 'Desde el {date}',
      /**
       * Accessible name of the field choosing the period a new amount applies from
       */
      period: 'Primer periodo',
      /**
       * Button inside an amount that fills it with what the matching records came to per period while that amount applies, over the last 12 months at most
       */
      average: 'Rellenar con la media de los registros que coinciden',
      /**
       * Button removing one amount. The amount before it then applies until the next one
       */
      deleteAmount: 'Eliminar importe',
      /**
       * Button adding an amount that applies from a period the user picks
       */
      addAmount: 'Añadir un importe',
      /**
       * Label of the field choosing the category the budget counts
       */
      category: 'Categoría',
      /**
       * Choice of the category field that counts records of every category
       */
      anyCategory: 'Cualquier categoría',
      /**
       * Help of the labels field
       */
      labelsHelp: 'Cuenta los registros con al menos una de ellas',
      /**
       * Label of the field holding the start of the budget's first period
       */
      start: 'Inicio',
      /**
       * Label of the field choosing how long each period of the budget lasts
       */
      repeats: 'Periodo',
      /**
       * Choice of the period field for a budget with a single period, from its start to its end, such as a trip
       */
      once: 'Una vez, hasta la fecha de fin',
      periods: {
        /**
         * Choice of the period field. {n} is the number of days each period lasts
         */
        daily: 'Cada día | Cada {n} días',
        /**
         * Choice of the period field. {n} is the number of weeks each period lasts
         */
        weekly: 'Cada semana | Cada {n} semanas',
        /**
         * Choice of the period field. {n} is the number of months each period lasts
         */
        monthly: 'Cada mes | Cada {n} meses',
        /**
         * Choice of the period field. {n} is the number of years each period lasts
         */
        yearly: 'Cada año | Cada {n} años',
      },
      /**
       * Accessible name of the field beside the period, holding how many days, weeks, months or years each period lasts
       */
      interval: 'Duración',
      /**
       * Label of the field holding the day the budget stops, excluded
       */
      end: 'Fin',
      /**
       * Error of the end field when it is not after the start
       */
      endBeforeStart: 'Debe ser posterior al inicio',
      /**
       * Label of the field holding the amount prefilled on the records added from the budget
       */
      recordValue: 'Importe por registro',
      /**
       * Help of the amount per record field
       */
      recordValueHelp:
        'Se rellena en los registros que añada desde el presupuesto',
      /**
       * Error toast shown when the budget could not be saved
       */
      failed: 'No se pudo guardar el presupuesto',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: '¿Eliminar la categoría "{name}"?',
      /**
       * Shown in the delete modal above the list of the category's sub-categories, which are deleted with it
       */
      branch: 'También se eliminan sus subcategorías:',
      /**
       * Label of the field choosing where the records of the deleted category and its sub-categories go, when they hold records but no planned payment. {n} is the number of records
       */
      movingRecords: 'Su registro se mueve a | Sus {n} registros se mueven a',
      /**
       * Label of the field choosing where the planned payments of the deleted category and its sub-categories go, when they hold planned payments but no record. {n} is the number of planned payments
       */
      movingPlanned:
        'Su pago programado se mueve a | Sus {n} pagos programados se mueven a',
      /**
       * Label of the field choosing where the budgets of the deleted category and its sub-categories go, when they hold budgets but no record or planned payment. {n} is the number of budgets
       */
      movingBudgets:
        'Su presupuesto se mueve a | Sus {n} presupuestos se mueven a',
      /**
       * Label of the field choosing where the contents of the deleted category and its sub-categories go, when they hold several kinds of things. {contents} is a list of `records`, `planned` and `budgets`, such as "3 records and 1 budget"
       */
      movingSeveral: 'Sus {contents} se mueven a',
      /**
       * Number of records, inserted into `movingSeveral`. {n} is the number
       */
      records: '{n} registro | {n} registros',
      /**
       * Number of planned payments, inserted into `movingSeveral`. {n} is the number
       */
      planned: '{n} pago programado | {n} pagos programados',
      /**
       * Number of budgets, inserted into `movingSeveral`. {n} is the number
       */
      budgets: '{n} presupuesto | {n} presupuestos',
      /**
       * Title of the list choosing which category the records, planned payments and budgets move to
       */
      destination: 'Moverlos a',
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
         * Tooltip of an account tile. Clicking narrows the page to that one account. Holding or Shift+clicking adds it to the accounts shown
         */
        only: 'Mostrar solo esta cuenta; mantenga pulsado o use Mayús+clic para mostrar varias',
        /**
         * Tooltip of the only account tile the page is narrowed to, and button replacing the new account button while the page is narrowed. Both widen the page back to every account
         */
        all: 'Mostrar todas las cuentas',
      },
      tip: {
        /**
         * Title of the tip on the button creating an account, shown while the wallet has none
         */
        title: 'Cree su primera cuenta',
        /**
         * Text of the tip on the button creating an account, saying what an account is
         */
        body: 'Una cuenta es donde está su dinero, como una cuenta bancaria, una tarjeta o efectivo. Los registros necesitan una.',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'Últimos registros',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'Mostrar registros de los últimos',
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
      open: 'Nuevo registro',
      /**
       * Title of the question shown when the user closes, without saving, the record form the iPhone app filled from an Apple Pay payment
       */
      paymentClosedTitle: '¿Registrar esta transacción más tarde?',
      /**
       * Body of the question shown when the user closes, without saving, the record form filled from an Apple Pay payment
       */
      paymentClosedDescription:
        'Más tarde vuelve a ofrecer esta transacción de Apple Pay la próxima vez que abra la app. Descartar la elimina para siempre.',
      /**
       * Button keeping the Apple Pay payment, to offer it again the next time the app opens
       */
      later: 'Más tarde',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'Cuentas',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's categories
       */
      categories: 'Categorías',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's labels
       */
      labels: 'Etiquetas',
      /**
       * Accessible name of the tabs narrowing the records to income, expenses or transfers
       */
      kind: 'Tipo de registros',
      kinds: {
        /**
         * Tab showing every kind of record
         */
        all: 'Todos',
        /**
         * Tab showing only the records bringing money in, transfers left out
         */
        income: 'Ingresos',
        /**
         * Tab showing only the records taking money out, transfers left out
         */
        expense: 'Gastos',
        /**
         * Tab showing only the transfers, between the wallet's accounts or with the outside
         */
        transfer: 'Transferencias',
      },
    },
    colorInput: {
      /**
       * Accessible name of the colour swatch of a colour field, which opens the colour picker
       */
      choose: 'Elegir un color',
      /**
       * Tooltip of the button at the end of a colour field that empties it, so the default colour is used
       */
      clear: 'Usar el color predeterminado',
    },
    currencyInput: {
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: 'Usar {currency}',
      /**
       * Tooltip and accessible name of the button next to the currency picker, shown when the chosen currency is a custom one. It opens a modal to rename it or change its decimals
       */
      edit: 'Editar moneda',
    },
    currencyModal: {
      /**
       * Option of the decimals field in the custom currency modal, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} decimal | {count} decimales',
      /**
       * Label of the field in the custom currency modal setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'Decimales',
      /**
       * Message under the fields of the custom currency modal, when the wallet already uses that currency. The currency's name before the edit is interpolated as {currency}
       */
      shared: 'Se aplica a todo lo de esta cartera en {currency}',
      /**
       * Error under the name field of the custom currency modal, when the name is a currency the wallet already uses or a standard one. The typed name is interpolated as {currency}
       */
      exists: '{currency} ya existe. Elíjala de la lista',
      /**
       * Title of the modal adding a currency that isn't in the list, such as a cryptocurrency or loyalty points, or renaming one
       */
      title: 'Moneda personalizada',
    },
    rateSearchButton: {
      /**
       * Tooltip and accessible name of the button next to an exchange rate field. It opens a web search for what one unit of {from} is worth in {to}
       */
      label: 'Buscar de forma anónima el tipo de cambio de {from} a {to}',
    },
    recordFormModal: {
      /**
       * Title and submit button of the form when the new entry creates a debt and is a planned payment at the same time
       */
      createDebtAndPlanned: 'Crear deuda y pago programado',
      /**
       * Offer shown after the user edited a transfer whose other side is in their wallet {wallet}, when that side now has another date or amount. Accepting gives it the date, and the amount when both accounts have the same currency
       */
      matchPeer: '¿Actualizar el otro lado en "{wallet}" para que coincida?',
      /**
       * Button accepting the offer to update the other side of a transfer in another wallet
       */
      acceptMatchPeer: 'Actualizar',
      /**
       * Offer shown after the user deleted a transfer whose other side is in their wallet {wallet}, or sent it somewhere else. Accepting deletes that other side
       */
      deletePeer: '¿Eliminar también el otro lado en "{wallet}"?',
      /**
       * Button accepting the offer to delete the other side of a transfer in another wallet
       */
      acceptDeletePeer: 'Eliminar',
      /**
       * Button dismissing the offer to update or delete the other side of a transfer in another wallet
       */
      declinePeer: 'Conservar',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'Supermercado S.L.',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'Compra mensual',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: 'Eliminar registro',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'Este registro se eliminará en todos los dispositivos que tengan esta cartera.',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'Las dos mitades de esta transferencia se eliminarán, en todos los dispositivos que tengan esta cartera.',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: 'No se pudo guardar el registro',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: 'No se pudo eliminar el registro',
      /**
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'No se puede usar esta fecha de inicio',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        'Mover la fecha de inicio reprograma todos los pagos posteriores, así que debe ser posterior al último pago ya registrado. No se cambia nada de lo ya registrado.',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'Editar pago programado',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'Registrar este pago',
      /**
       * Title of the form, and label of the button opening it, when the next payment of a planned payment that validates itself is turned into a record before its date
       */
      validateEarly: 'Registrar este pago antes de tiempo',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'Esta fecha ya pasó',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        'La fecha que eligió ya pasó, así que se registrará como una entrada normal en lugar de programarse. Cancele para cambiar la fecha.',
      /**
       * Title of the modal shown when an entry added from a budget is dated outside that budget, so the budget doesn't count it
       */
      outsideBudgetTitle: 'Fuera del presupuesto',
      /**
       * Paragraph of the modal shown when an entry added from a budget is dated outside that budget
       */
      outsideBudgetWarning:
        'La fecha que eligió es anterior al inicio del presupuesto o posterior a su fin, así que el presupuesto no contará este registro. Cancele para cambiar la fecha.',
      /**
       * Title of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureTitle: 'Esta fecha está en el futuro',
      /**
       * Paragraph of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureWarning:
        'La fecha que eligió está en el futuro, así que esto será un pago programado en lugar de un registro. Cancele para cambiar la fecha.',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'Este pago programado se eliminará en todos los dispositivos que tengan esta cartera. Las entradas que ya registró se conservan.',
      /**
       * Label of the button deleting a planned payment, and title of the modal confirming it
       */
      deletePlanned: 'Eliminar pago programado',
      /**
       * Title of the error notification shown when the planned payment could not be deleted
       */
      deletePlannedFailed: 'No se pudo eliminar el pago programado',
      /**
       * Tooltip of the disabled button moving part of a record to another category, when the record is a transfer or on a debt, or when it has no amount left to move
       */
      movePartBlocked: 'No se puede mover nada',
      /**
       * Title of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardTitle: '¿Cerrar sin guardar?',
      /**
       * Body of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardWarning:
        'Ha movido parte de este registro a otra categoría, lo que redujo su importe. Si cierra sin guardar, el cambio se pierde y el registro conserva su importe original.',
      /**
       * Button of the confirmation that closes it and returns to the record form
       */
      keepEditing: 'Seguir editando',
    },
    recordMovePartModal: {
      /**
       * Hint of the amount to move: the field also takes a calculation with + - * and /, and shows its result. Keep the example as it is
       */
      calculate: 'Puede hacer cálculos, como 4.5+12',
      /**
       * Title of the modal moving part of the amount of a record to another category, and label of the button opening it
       */
      title: 'Mover parte a otra categoría',
      /**
       * Description of the modal moving part of the amount of a record to another category
       */
      description:
        'La parte pasa a ser un registro propio al guardar, con la misma fecha, cuenta y beneficiario.',
      /**
       * Under the amount field, while it holds no amount that can move. {amount} is the amount the moved part has to stay below
       */
      limit: 'Menos de {amount}',
      /**
       * Under the amount field. {amount} is what stays on the record once the part has moved
       */
      rest: '{amount} quedan en este registro',
      /**
       * Button moving the part to the category
       */
      move: 'Mover',
      tip: {
        /**
         * Title of the tip shown the first time the user opens the modal
         */
        title: '¿Mover o dividir?',
        /**
         * Text of the tip, telling moving a part apart from sharing a payment with other people. {split} is the label of the record form's button for the latter, `recordShares.add`
         */
        body: 'Mueva cuando parte de este registro deba estar en otra categoría, como calcetines y comida comprados juntos. Si en cambio comparte el gasto con alguien, cierre esto y use "{split}" en el registro.',
      },
    },
    recordFormKinds: {
      /**
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: 'Cambiar el tipo de registro',
      kinds: {
        /**
         * Option of the record form field choosing the kind of record, for money coming into the wallet
         */
        income: 'Ingreso',
        /**
         * Option of the record form field choosing the kind of record, for money going out of the wallet
         */
        expense: 'Gasto',
        /**
         * Option of the record form field choosing the kind of record, for money moving between two accounts, or in or out of the wallet without being earned or spent
         */
        transfer: 'Transferencia',
        /**
         * Option of the record form field choosing the kind of record, for an entry on a debt whose amount is fixed to bring the debt back to zero
         */
        settle: 'Saldar',
      },
    },
    recordFormAmounts: {
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'Importe recibido',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'Tipo de cambio',
      /**
       * Tooltip of the amount of the other side of a transfer to another of the user's wallets, named {wallet}, when the user clicks it. That amount can only be changed in that wallet
       */
      peerAmount: 'Cambiar este importe en "{wallet}"',
    },
    recordFormSides: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'Desde la cuenta',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'A la cuenta',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: 'Debe ser el otro lado de la transferencia',
      /**
       * Message shown under the second side of a transfer when neither side is an account of the wallet the form is open in, such as Outside and an account of another wallet
       */
      noWalletSide: 'Un lado debe ser una cuenta de esta cartera',
      /**
       * Message shown under a side of a transfer when the user picks an account of the wallet that holds the transfer's other side, while that side hasn't downloaded to this device
       */
      peerNotLoaded:
        'El otro lado en esta cartera aún no se ha descargado, inténtelo de nuevo cuando tenga conexión',
      /**
       * Message shown under the second side of a transfer that would become a planned payment, when one side is an account of another wallet
       */
      plannedOtherWallet:
        'Una transferencia programada aún no puede usar otra cartera',
      /**
       * Label above the account a transfer takes money from, when that account is in another of the user's wallets, named {wallet}
       */
      fromWallet: 'Desde {wallet}',
      /**
       * Label above the account a transfer puts money into, when that account is in another of the user's wallets, named {wallet}
       */
      toWallet: 'A "{wallet}"',
    },
    recordFormSchedule: {
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'Fecha y hora',
      /**
       * Option of the recurrence dropdown making an entry a normal one-time entry
       */
      oneTime: 'Una vez',
      /**
       * Label of the field choosing the interval of a recurring entry
       */
      recurrence: 'Recurrencia',
      /**
       * Option of the recurrence dropdown opening the recurrence picker, to choose how often the entry repeats
       */
      chooseRecurrence: 'Elegir recurrencia',
      /**
       * Option of the recurrence dropdown of a recurring entry, opening the recurrence picker to change how often the entry repeats
       */
      editRecurrence: 'Editar recurrencia',
      recurrenceFromPlanned: {
        /**
         * Description under the recurrence field when editing a record created from a planned payment, whose recurrence and auto-validation can't be changed from the record
         *
         * A link to the planned payment's page is interpolated as {page}
         */
        base: 'Este registro viene de un pago programado. Cambie su recurrencia y validación automática en {page}',
        /**
         * Name of the link to the page of the planned payment a record was created from, interpolated in the description under the recurrence field
         */
        page: 'la página del pago programado',
      },
      /**
       * Label of the switch that lets each occurrence of a recurring payment become a record on its own once its date has passed
       */
      autoValidate: 'Validar automáticamente',
      autoValidateTip: {
        /**
         * Title of the tip on the auto validate checkbox, shown the first time the user makes a record recurring
         */
        title: 'Validar automáticamente',
        /**
         * Text of the tip on the auto validate checkbox. Validating a payment turns it into a record
         */
        body: 'Sin marcar, usted registra cada pago. Marcada, cada pago se convierte en registro por sí solo al pasar su fecha. En ambos casos puede registrar un pago antes de tiempo, o editar uno que se registró automáticamente.',
      },
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'Fecha y hora de inicio',
      /**
       * Label of the field holding when a one-time planned payment is due, as long as no recurrence is chosen
       */
      futureDate: 'Fecha y hora futuras',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        'Una nueva fecha de inicio debe ser posterior a todos los pagos ya registrados',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'Fecha y hora no válidas',
    },
    recordFormDebt: {
      /**
       * Label of the button that books the entry on a debt, as money lent to or borrowed from someone, and title of the modal listing the debts to pick from
       */
      linkDebt: 'Prestar/Pedir prestado',
      /**
       * Tooltip of the disabled button that books the entry on a debt, shown when the entry is a transfer, which can't be booked on a debt
       */
      linkDebtTransfer: 'No se puede vincular una transferencia a una deuda',
      /**
       * Label of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebt: 'Nueva deuda',
      /**
       * Tooltip of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebtTooltip: 'Abrir una deuda nueva y vincular esta entrada a ella',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: 'Deuda con: {name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: 'Desvincular de la deuda',
    },
    recordShares: {
      /**
       * Label of the list of people a record is split with, each owing part of it or having paid part of it
       */
      title: 'Dividir con',
      /**
       * Button in the person picker creating a new debt with the name typed in the search, interpolated as {payee}
       */
      createDebt: 'Nueva deuda con {payee}',
      /**
       * Accessible name of the amount of a share. Its placeholder is the currency code
       */
      amount: 'Importe',
      /**
       * Option of a share where the person owes the user that amount, as they paid it for them
       */
      owesMe: 'me debe',
      /**
       * Option of a share where the user owes the person that amount, as they paid it for the user
       */
      iOwe: 'debo',
      /**
       * Button at the bottom of the person picker of a split share, which removes the share
       */
      remove: 'Quitar la parte',
      /**
       * Line under the shares giving the part of the total that is the user's own, interpolated as {amount}
       */
      part: 'Su parte: {amount}',
      /**
       * Button beside the user's part giving every share and the user's part the same amount
       */
      splitEvenly: 'Dividir a partes iguales',
      /**
       * Tooltip of the button splitting the total evenly. Warns that it replaces the amount of every share
       */
      splitEvenlyTooltip:
        'Dar a todas las personas, también a usted, la misma parte del total',
      /**
       * Button adding a person to share the record with
       */
      add: 'Dividir',
      /**
       * Short error beside the title of the shares when one has no person or no amount above zero
       */
      incomplete: 'Falta la persona o el importe',
      /**
       * Short error beside the title of the shares when two of them are with the same person
       */
      twice: 'La misma persona dos veces',
      /**
       * Short error beside the title of the shares when what others owe the user is the whole amount or more, leaving the user no part
       */
      owedTooMuch: 'Le deben demasiado',
      /**
       * Short error beside the title of the shares when what others paid for the user is more than the amount
       */
      paidTooMuch: 'Debe demasiado',
      tip: {
        /**
         * Title of the tip shown once the user split a record with someone for the first time
         */
        title: 'Dividir un registro',
        /**
         * Text of the tip on the shares of a record. "Owes me" and "I owe" are the two options of the select on each share
         */
        body: 'Pagó 90 por una cena con dos amigos que le deben un tercio cada uno: registre un gasto de 90 y añada a cada amigo por 30 en "me debe". Solo su parte cuenta en la categoría, y la deuda de cada amigo sube. "debo" cubre lo contrario, como un amigo que paga su pizza o una compra que terminará de pagar más adelante.',
      },
    },
    recordItem: {
      /**
       * Screen reader text before the full amount shown under a split record's own part, the amount a bank statement shows
       */
      total: 'Importe completo, antes de dividirlo',
    },
    recordRecurrenceModal: {
      /**
       * Title of the modal where the user chooses how often a planned payment repeats
       */
      title: 'Recurrencia',
      /**
       * Label of the row choosing how many days, weeks, months or years separate two payments, as in "Every 2 months"
       */
      every: 'Cada',
      periods: {
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few days, as in "Every 2 days"
         */
        daily: 'día | días',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few weeks, as in "Every 2 weeks"
         */
        weekly: 'semana | semanas',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few months, as in "Every 2 months"
         */
        monthly: 'mes | meses',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few years, as in "Every 2 years"
         */
        yearly: 'año | años',
      },
      /**
       * Label of the select choosing the weekdays of a weekly recurrence
       */
      weekdays: 'El',
      /**
       * Option of a monthly recurrence paying on the day of the month of the start date. {day} is that day, like 15
       */
      sameDay: 'El mismo día de cada mes, el {day}',
      sameWeekday: {
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the first given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        first: 'Cada primer {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the second given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        second: 'Cada segundo {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the third given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        third: 'Cada tercer {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the fourth given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        fourth: 'Cada cuarto {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the last given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        last: 'Cada último {weekday}',
      },
      /**
       * Label of the select choosing when the recurrence stops
       */
      ending: 'Termina',
      endings: {
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which never stops
         */
        never: 'Nunca',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops on a date the user picks
         */
        until: 'En una fecha',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops after a number of payments the user picks
         */
        count: 'Tras varios pagos',
      },
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the date of the last payment of a planned payment, included
       */
      until: 'Último pago en o antes de',
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the number of payments of a planned payment, the first one included
       */
      count: 'Número de pagos',
      /**
       * Error shown in the recurrence modal when the date of the last payment of a planned payment comes before its start date
       */
      untilBeforeStart: 'Elija una fecha posterior a la de inicio',
      /**
       * Button closing the recurrence modal and putting the chosen recurrence in the record form
       */
      done: 'Listo',
    },
    plannedItem: {
      /**
       * Shown in place of the name of a planned payment that has none, which a one-off payment needs no description for
       */
      unnamed: 'Pago programado',
      /**
       * Shown in place of the recurrence of a planned payment that has no payment left to come
       */
      ended: 'Finalizado',
      /**
       * Badge counting the payments of one planned payment that have come due and are waiting for the user to confirm them
       */
      waiting: '{n} en espera | {n} en espera',
      /**
       * Badge on a planned payment whose payments become records on their own when their date passes. The user doesn't have to approve them
       */
      autoValidates: 'Validación automática',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'Ordenar',
      /**
       * Accessible name of the handle above the filter bar, which opens and closes the drawer holding the other filters
       */
      filters: 'Filtros',
      /**
       * Button at the end of the filter bar putting every filter but the span back to showing everything, the search included
       */
      clear: 'Borrar filtros',
      /**
       * Tooltip of the button at the end of a search box that empties it
       */
      clearSearch: 'Borrar la búsqueda',
      /**
       * Tooltip and accessible name of the button standing for the search and the clear button on a phone, while the span selector takes their room. Pressing it shows them again
       */
      more: 'Buscar y borrar filtros',
    },
    persistenceModal: {
      /**
       * Title of the modal shown after login or signup in the web app, before the app asks the browser to keep its data. Some browsers then ask the user whether to allow it
       */
      title: 'Persistencia de los datos',
      /**
       * Text of the modal shown before the app asks the browser to keep its data
       */
      description:
        'Su navegador podría decidir borrar sus carteras si se queda sin espacio en disco. Para evitarlo, ahora le pediremos que conserve sus datos. Algunos navegadores le pedirán permiso cuando haga clic en continuar.',
      /**
       * Button of the modal that closes it, after which the browser may ask its question
       */
      continue: 'Continuar',
    },
    databaseRescueModal: {
      /**
       * Title of the modal shown when this device couldn't update its local database to the app's new version. The app can't be used until the user resets it
       */
      title: 'No se pueden actualizar los datos locales',
      /**
       * Text of the modal shown when this device couldn't update its local database to the app's new version
       */
      description:
        'Este dispositivo no pudo actualizar sus datos locales a esta versión de la app. Sus datos siguen ahí, pero la app no puede usarlos hasta que los restablezca.',
      /**
       * Text of the modal shown when this device couldn't update its local database, saying what to do. The reset button stays disabled until the user downloaded the backup
       */
      steps:
        'Primero descargue una copia de seguridad y después restablezca. Las carteras guardadas en el servidor se descargarán de nuevo, y la app le ofrecerá restaurar desde la copia las que no estén allí. Los cambios que aún no se habían subido solo están en la copia de seguridad.',
      /**
       * Text of the modal shown when this device couldn't update its local database and holds no wallets, so the user can reset without a backup. Replaces the two other texts
       */
      nothingToBackUp:
        'Este dispositivo no pudo actualizar sus datos locales a esta versión de la app. No hay carteras en él de las que hacer copia de seguridad, así que puede restablecer los datos ya mismo.',
      /**
       * Button opening the list of wallets to download one export file each from, before the user resets the local data. Shows a check once every wallet was downloaded
       */
      backUp: 'Descargar copia de seguridad',
      /**
       * Button deleting the local data that couldn't be updated, then reloading the app
       */
      reset: 'Restablecer datos locales',
      /**
       * Title of the error shown when the backup couldn't be made. The user can still reset
       */
      backupFailed: 'No se pudo crear la copia de seguridad',
      /**
       * Title of the error shown when the local data couldn't be deleted, usually because the app is open in another tab
       */
      resetFailed:
        'No se pudo restablecer. Cierre las demás pestañas de la app e inténtelo de nuevo',
    },
    databaseRestoreModal: {
      /**
       * Title of the modal, or of the notification, shown after the local data was reset
       */
      title: 'Datos locales restablecidos',
      /**
       * Text of the modal shown after the local data was reset, asking for the backup files to restore the wallets no account holds
       */
      description:
        'El restablecimiento funcionó. Elija los archivos de copia de seguridad que descargó para restaurar las carteras que solo estaban en este dispositivo. Las carteras guardadas en el servidor se descargan de nuevo por sí solas.',
      /**
       * Text of the notification shown after the local data was reset, when the user is logged in and no wallet needs the backup
       */
      downloading: 'Sus carteras se descargan de nuevo desde el servidor.',
      /**
       * Button opening the file picker to choose the backup files
       */
      restore: 'Restaurar desde copia',
      /**
       * Button closing the modal without restoring anything. It doesn't show again
       */
      skip: 'Omitir',
      /**
       * Notification shown once the wallets were restored from the backup
       */
      restored: '{n} cartera restaurada | {n} carteras restauradas',
      /**
       * Title of the error shown when restoring from the backup failed
       */
      failed: 'No se pudieron restaurar las carteras',
    },
    unsupportedDeviceModal: {
      /**
       * Title of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      title: 'La app se cerró inesperadamente',
      /**
       * Text of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      description:
        'Quizá la cerró demasiado rápido, o puede que su dispositivo no tenga memoria suficiente.',
      /**
       * Recommendation shown in the modal, below the text suggesting why the app closed. Firefox Mobile is the Android browser, which runs the web app on such phones
       */
      firefox:
        'Si sigue fallando, le recomendamos usar la app web en Firefox Mobile.',
      /**
       * Button of the modal, in the Android app only, opening the web app in the phone's browser
       */
      openWebApp: 'Abrir la app web',
      /**
       * Button of the modal, loading the local database again
       */
      tryAgain: 'Intentar de nuevo',
    },
    tipHost: {
      /**
       * Accessible name of the button closing a tip, which then never shows again
       */
      close: 'Cerrar el consejo',
      /**
       * Button of every tip that stops showing tips until the user turns them back on in the settings
       */
      turnOff: 'Desactivar la guía',
      /**
       * Button of a tip with several steps, going back to the previous step
       */
      back: 'Atrás',
      /**
       * Button of a tip with several steps, going to the next step
       */
      next: 'Siguiente',
      /**
       * Button of the last step of a tip, closing it for good
       */
      gotIt: 'Entendido',
      /**
       * Title of the toast shown after the user turned tips off
       */
      turnedOff: 'Guía desactivada',
      /**
       * Text of the toast shown after the user turned tips off
       */
      turnedOffDescription:
        'Puede volver a activarlo o reiniciarlo en la configuración.',
    },
    paymentUnfiledModal: {
      /**
       * Title of the modal listing the Apple Pay payments the iPhone app could not record by itself, because the user did not pick an account for them in Shortcuts or the account is gone
       */
      title: 'Transacciones de Apple Pay',
      /**
       * Below the title of the modal listing the Apple Pay payments waiting for a wallet
       */
      description: 'Elija la cartera de cada transacción para registrarla.',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the list of wallets to record it in. Also the hidden name of that list
       */
      choose: 'Elegir cartera',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the record form filled from it, when the user has a single wallet
       */
      record: 'Registrar',
      /**
       * Title of the confirmation before dropping one Apple Pay payment of the list
       */
      discardTitle: '¿Descartar esta transacción?',
      /**
       * Body of the confirmation before dropping one Apple Pay payment of the list
       */
      discardDescription: 'No se registrará ni se volverá a ofrecer.',
      /**
       * Title of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeTitle: '¿Registrar estas transacciones más tarde?',
      /**
       * Body of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeDescription:
        'Más tarde vuelve a mostrarlas la próxima vez que abra la app. Descartar todas las elimina para siempre.',
      /**
       * Button keeping every Apple Pay payment of the list, to list them again the next time the app opens
       */
      later: 'Más tarde',
      /**
       * Button dropping every Apple Pay payment of the list for good
       */
      discardAll: 'Descartar todas',
      /**
       * In place of the merchant of an Apple Pay payment, when the bank did not give one
       */
      noMerchant: 'Comercio desconocido',
      /**
       * In place of the amount of an Apple Pay payment, when the bank did not give one
       */
      noAmount: 'Sin importe',
    },
    settingsApplePay: {
      /**
       * Title of the settings section, shown in the iPhone app only, about recording Apple Pay transactions through a Shortcuts automation
       */
      title: 'Apple Pay',
      /**
       * Text under the title of the Apple Pay section, followed by a "Learn more" link
       */
      description:
        'Introduzca las transacciones de Apple Pay en naito Wallet automáticamente con Atajos.',
      /**
       * Button opening the ready-made automation in the Shortcuts app, or the steps to create it by hand. Also the title of those steps
       */
      add: 'Añadir la automatización',
      /**
       * Below the button adding the automation. Shortcuts adds every automation switched off
       */
      turnOn:
        'En Atajos, compruebe qué tarjetas la ejecutan y active la automatización.',
      steps: {
        /**
         * First step of setting up the automation. Automation, Wallet and the + are named as in the Shortcuts app
         */
        trigger: 'En Atajos, abra Automatización, toque + y elija Cartera.',
        /**
         * Second step. "Run Immediately" is named as in the Shortcuts app
         */
        cards:
          'Elija sus tarjetas, seleccione Ejecutar inmediatamente y toque Siguiente.',
        /**
         * Third step. "Add payment" and "Review payment" are the names of the app's actions in Shortcuts
         */
        action:
          'Elija la acción "Añadir pago" de naito Wallet para registrar sin avisar, o "Revisar pago" para abrir la app y validar.',
        /**
         * Fourth step. "Shortcut Input", Amount, Merchant and "Card or Pass" are named as in the Shortcuts app
         */
        fields:
          'Ajuste Importe, Comercio y Tarjeta a los del Atajo de entrada (Importe, Comercio y Tarjeta o pase), y elija la cuenta de naito Wallet.',
      },
      /**
       * Button opening the Shortcuts app
       */
      open: 'Abrir Atajos',
    },
    settingsDemoWallets: {
      /**
       * Title of the settings section creating a demo wallet, a wallet of made-up data that stays on this device
       */
      title: 'Carteras de demostración',
      /**
       * Text of the settings section creating a demo wallet, a wallet of made-up data, above one button per kind of demo wallet
       */
      description:
        'Explore la app con una cartera de datos inventados. Se queda en este dispositivo y puede eliminarla cuando quiera.',
      /**
       * Tooltip of the button of a kind of demo wallet this device already has, since there can only be one of each
       */
      exists: 'Ya tiene esta cartera de demostración',
    },
    settingsTips: {
      /**
       * Title of the settings section about the tips that explain the app the first time the user meets a feature
       */
      title: 'Guía',
      /**
       * Label of the switch turning every tip on or off
       */
      show: 'Mostrar la guía',
      /**
       * Button that shows again every tip the user already closed, and turns tips back on
       */
      showAgain: 'Reiniciar la guía',
      /**
       * Toast shown after the user asked to see every tip again. Each tip shows when the user next reaches what it explains
       */
      shownAgain: 'La guía empezará de nuevo a medida que use la app',
      /**
       * Title of the error toast shown when the tip settings could not be saved
       */
      failed: 'No se pudo guardar la configuración de los consejos',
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
        'Al cerrar sesión se eliminan de este dispositivo todas las carteras, registros y cambios en cola. La próxima vez que inicie sesión solo estará lo que se sincronizó con el servidor.',
      /**
       * Warning in the logout modal for an account with no paid time, which the server deletes on a date interpolated as {date}. A button below it opens the window that switches to the offline version
       */
      deletion:
        'Su cuenta no está pagada, así que se eliminará el {date}, con todas las carteras guardadas en el servidor. Para conservar sus carteras en este dispositivo, pase mejor a la versión sin conexión.',
      rotating:
        'Este dispositivo está reemplazando la clave de una cartera. Cerrar sesión ahora la corrompería. Solo se podría recuperar si tiene otro dispositivo de confianza con una copia completa de esa cartera.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        '{count} cambio aún no se ha subido y se perderá. | {count} cambios aún no se han subido y se perderán.',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'Ya no tiene acceso a {count} cartera que sigue guardada en este dispositivo, y se perderá. Conserve antes una copia. | Ya no tiene acceso a {count} carteras que siguen guardadas en este dispositivo, y se perderán. Conserve antes una copia.',
    },
    walletEntry: {
      /**
       * Badge next to the name of a demo wallet, a wallet of made-up data
       */
      demo: 'Demo',
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'Reemplazando las claves...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'Se interrumpió el reemplazo de claves',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'Ya no tiene acceso a esta cartera',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Otro dispositivo está reemplazando las claves...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'Compartida por alguien a quien no ha verificado. Abra un enlace de saludo suyo para usarla',
        /**
         * Shown under the name of a wallet whose sharer replaced their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'Quien la compartió reemplazó sus claves. Verifique de nuevo su identidad con un nuevo enlace de saludo para usar esta cartera',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because they replaced their own keys since it was shared with them
         */
        unreadable:
          'Envíe otro enlace de saludo a quien la compartió para que pueda verificar su nueva identidad',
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
         * Tooltip of the link of a wallet whose key is being replaced, on this device or another. It can be opened again once the replacement is done
         */
        openRotating:
          'Esta cartera se podrá abrir cuando se reemplacen sus claves',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'Asumir el reemplazo de claves',
        /**
         * Tooltip of the button that opens the modal to rename a wallet and change it's currency
         */
        edit: 'Editar',
        /**
         * Tooltip of the button that writes a wallet to a file the user downloads, and the label of that action in the overflow menu
         */
        export: 'Exportar',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'Duplicar',
        /**
         * Tooltip of the button that copies a wallet the user lost access to into a new one of their own, and the label of that action in the overflow menu
         */
        keepCopy: 'Conservar copia',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'Compartida con usted por "{nickname}"',
    },
    walletLeaveDemoModal: {
      /**
       * Title of the modal shown when the user leaves a demo wallet, a wallet of made-up data, for any other page
       */
      title: '¿Eliminar la cartera de demostración?',
      /**
       * Text of the modal shown when the user leaves a demo wallet, a wallet of made-up data, asking whether to delete it
       */
      body: 'Está saliendo de la cartera de demostración. Puede eliminarla ahora y crear otra desde los ajustes si vuelve a necesitarla.',
      /**
       * Button of the modal shown when the user leaves a demo wallet, keeping the demo wallet and going on to the page the user asked for
       */
      keep: 'Conservarla',
      /**
       * Title of the error toast shown when the demo wallet could not be deleted
       */
      failed: 'No se pudo eliminar la cartera de demostración',
    },
    walletDemoModal: {
      /**
       * Title of the modal offering a demo wallet when the user creates their first wallet
       */
      title: '¿Probar primero una cartera de demostración?',
      /**
       * Text of the modal offering a demo wallet when the user creates their first wallet. A demo wallet is a wallet of made-up data, which stays on this device
       */
      body: 'A algunas personas les resulta más fácil explorar con ejemplos. Una cartera de demostración viene con cuentas, registros y presupuestos inventados que se quedan en este dispositivo, y puede eliminarla cuando quiera.',
      /**
       * Button of the modal offering a demo wallet, declining the demo and going on to create an empty wallet
       */
      decline: 'No, crear una cartera vacía',
      /**
       * Toast shown after the user declined the demo wallet
       */
      declined:
        'Puede crear una cartera de demostración cuando quiera desde los ajustes.',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Crear',
      /**
       * Label of the button that submits the wallet creation form once a file was chosen, which fills the new wallet with what that file holds
       */
      import: 'Importar',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'No se pudo crear la cartera',
      /**
       * Title of the error notification shown when the wallet could not be filled with what the chosen file holds
       */
      importFailed: 'No se pudo importar el archivo',
      /**
       * Heading of the section of the wallet creation form where a file fills the new wallet
       */
      importTitle: 'Importar',
      /**
       * Description under the heading of the import section of the wallet creation form, saying what choosing a file is for
       */
      importDescription:
        'Pase desde otra app de control de dinero o restaure una copia de seguridad',
      /**
       * Name of the detected format of the chosen file, where the format is interpolated as {format} and the version of it the file was written in as {version}
       */
      formatVersion: '{format} (versión {version})',
      /**
       * Shown in the import box of the wallet creation form once a file is chosen, saying how many records it would add to the wallet. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '{count} registro | {count} registros',
      /**
       * Shown in the import box of the wallet creation form once a spreadsheet is chosen, saying the user picks its rows on the next page
       */
      rowsLater: 'Elija las filas a importar una vez creada la cartera',
      /**
       * Tooltip of the button that forgets the chosen file, so another one can be chosen
       */
      clear: 'Elegir otro archivo',
      /**
       * Label of the field of the wallet creation form choosing which set of categories the new wallet starts with
       */
      template: 'Categorías',
      /**
       * Under the categories field of the wallet creation form. The set can't be swapped for another once the wallet exists, only edited
       */
      templateDescription:
        'Las categorías con las que empieza la cartera. Podrá editarlas más tarde',
      /**
       * Shown in the categories field of the wallet creation form once a backup of a wallet is chosen, which brings its own categories
       */
      templateFromFile: 'Del archivo',
      templates: {
        /**
         * Option of the categories field of the wallet creation form: categories for personal finances, such as groceries or rent
         */
        personal: 'Personal',
        /**
         * Option of the categories field of the wallet creation form: categories for a business, such as sales revenue or payroll
         */
        business: 'Empresa',
        /**
         * Option of the categories field of the wallet creation form: only the few categories every wallet needs, such as transfers
         */
        empty: 'Vacía',
      },
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'Exportar cartera',
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'Archivo de cartera',
          /**
           * Under the wallet file choice of the export modal
           */
          description: 'Un archivo que la app puede volver a importar',
        },
        csv: {
          /**
           * Label of the export modal's choice writing a CSV file, holding the records only
           */
          label: 'CSV',
          /**
           * Under the CSV choice of the export modal
           */
          description: 'Los registros, para abrir en una hoja de cálculo',
        },
      },
      csvDescriptions: {
        /**
         * Paragraph of the export modal, shown when exporting every record of the wallet as CSV, saying what the file holds
         */
        all: 'El archivo contiene todos los registros, uno por fila, con su cuenta, categoría y etiquetas escritas. Se pierden los vínculos con pagos programados y deudas.',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows as CSV, saying what the file holds
         */
        filtered:
          'El archivo contiene los registros que muestra la página, uno por fila, con su cuenta, categoría y etiquetas escritas.',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'El archivo contiene todo lo de la cartera: registros, pagos programados, cuentas, categorías, etiquetas y deudas.',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows, saying what the file holds
         */
        filtered:
          'El archivo contiene los registros que muestra la página y todo aquello a lo que están vinculados.',
      },
      elsewhere: {
        all: {
          /**
           * Line at the bottom of the export modal opened from the records page, which exports only the records the page shows. A link to the wallet list, which opens the export of the whole wallet, is interpolated as {page}
           */
          base: 'Para exportar la cartera entera, vaya a {page}.',
          /**
           * Name of the link to the wallet list, interpolated at the bottom of the export modal
           */
          page: 'la lista de carteras',
        },
        filtered: {
          /**
           * Line at the bottom of the export modal that exports the whole wallet. A link to the records page is interpolated as {page}
           */
          base: 'Para exportar solo algunos registros, fíltrelos en {page} y expórtelos desde allí.',
          /**
           * Name of the link to the records page, interpolated at the bottom of the export modal
           */
          page: 'la página de registros',
        },
      },
      /**
       * Warning at the top of the export modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the file may be incomplete
       */
      incomplete:
        'Puede que este dispositivo no tenga toda "{name}" y no se pudo descargar lo que falte, así que el archivo puede estar incompleto.',
      /**
       * Shown in the export modal in place of the number of records to export while the wallet is still being read
       */
      counting: 'Contando registros...',
      /**
       * Shown in the export modal, saying how many records the file would hold. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records:
        'Se exportará {count} registro | Se exportarán {count} registros',
      /**
       * Label of the button that saves the wallet to a file
       */
      export: 'Exportar',
      /**
       * Title of the error notification shown when the wallet could not be written to a file
       */
      failed: 'No se pudo exportar la cartera',
    },
    importChooserModal: {
      /**
       * Title of the modal shown in the Android app when another app opens a file with it, through "Open with" or "Share"
       */
      title: 'Importar archivo',
      /**
       * Below the title of the modal asking which wallet to import a file into. The file's name is interpolated as {name}
       */
      description: 'Elija la cartera donde importar "{name}".',
      /**
       * Button below the list of wallets that creates a new wallet from the file
       */
      newWallet: 'Cartera nueva con este archivo',
    },
    importDropzone: {
      /**
       * Label of the box where the user drops or chooses a file to import, in the wallet creation form and on the import page
       */
      label: 'Suelte o busque un archivo',
      /**
       * Shown in the file import box in place of its label while the chosen file is being read. Reading a file of years of records takes a moment
       */
      reading: 'Leyendo el archivo...',
    },
    importDropzoneNote: {
      /**
       * Shown under the file import box, listing every kind of file and app we read. The list is interpolated as {formats}. Each app is spelled the way the app spells its own name
       */
      formats: 'Formatos admitidos: {formats}',
      /**
       * Label of the link to the support page, shown under the file import box after the message saying the chosen file is of no format the app can read
       */
      support: 'Pídanos que lo admitamos',
      failures: {
        /**
         * Shown under the file import box when no format recognises the chosen file, followed by a link to the support page
         */
        unsupported: 'Aún no conocemos este formato de archivo.',
        /**
         * Shown under the file import box when the chosen file was exported from a newer version of the app than this one
         */
        newerVersion:
          'Este archivo se exportó desde una versión más reciente de la app. Actualice la app para importarlo',
        /**
         * Shown under the file import box when the chosen file is of a format we read, but damaged, so there is nothing we can take out of it
         */
        malformed: 'Este archivo está dañado y no se puede leer',
        /**
         * Shown under the file import box when the chosen file is too large for the app to read at all
         */
        tooLarge: 'Este archivo es demasiado grande para leerlo',
      },
    },
    importHistoryModal: {
      /**
       * Title of the modal confirming that the app forgets how the user set up past imports
       */
      title: '¿Olvidar el historial de importaciones?',
      /**
       * Paragraph of the modal saying what forgetting the import history changes
       */
      description:
        'Tendrá que configurar de nuevo los próximos archivos que importe. Los registros ya importados se quedan como están.',
      /**
       * Label of the button confirming
       */
      forget: 'Olvidar',
      /**
       * Title of the error notification shown when the import history could not be forgotten
       */
      failed: 'No se pudo olvidar el historial de importaciones',
    },
    importRowsModal: {
      /**
       * Title of the import modal, followed by the name of the current step once the chosen file is ready
       */
      title: 'Importador',
      /**
       * Shown above the columns of a spreadsheet exported by the Money Manager app, pointing to its backup file, which imports with more details. ".mmbak" is the extension of that file
       */
      moneyManagerBackup:
        'Esta hoja de cálculo de Money Manager omite las transacciones recurrentes y lo que una transferencia suma a una cuenta en otra moneda. Importe mejor su archivo de copia de seguridad (.mmbak) para conservarlo todo.',
      steps: {
        /**
         * Title of the import modal while the user checks how we read the file, and answers what we couldn't detect
         */
        columns: 'Su archivo',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'Correspondencias',
        /**
         * Title of the import modal while the user turns on or off what the import does on its own, such as finding recurring payments
         */
        smart: 'Opciones inteligentes',
        /**
         * Title of the import modal while the user picks the rows to import
         */
        rows: 'Filas',
      },
      /**
       * Shown with a spinner when the import modal opens, while it gets the chosen file ready. Reading a template and the wallet's accounts, categories and labels can take a moment
       */
      preparing: 'Preparando su importación...',
      /**
       * Name of the current step in the title of the import modal, followed by its position. The step name is interpolated as {step}, its number as {current} and the number of steps as {total}
       */
      stepNumber: '{step} ({current}/{total})',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'Hoja',
      /**
       * Shown on a step of the import modal when the app filled in the earlier steps from how the user set up a similar file before
       */
      skipped:
        'Ya importó un archivo parecido antes, así que rellenamos los pasos anteriores automáticamente.',
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'Elegir categorías automáticamente',
      /**
       * Label of the switch that replaces the payee of each row by the name the wallet already uses for it, such as "Migros" for "MIGROS 4471"
       */
      walletPayees: 'Usar los beneficiarios de su cartera',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: 'Elija una columna con la fecha y otra con el importe.',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'Cuenta importada',
      /**
       * Shown when an account the import creates has a currency other than the wallet's, and the user hasn't given its exchange rate yet
       */
      needsRates: 'Indique el tipo de cambio de cada moneda nueva.',
      /**
       * Label of the button going back one step
       */
      back: 'Atrás',
      /**
       * Label of the button going to the next step
       */
      next: 'Siguiente',
      /**
       * Label of the button importing the picked rows. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      import: 'Importar {count} fila | Importar {count} filas',
      /**
       * Title of the error notification shown when the file could not be read or imported
       */
      failed: 'No se pudo importar el archivo',
      /**
       * Title of the error notification shown when the rows were imported, but remembering how the file was read for next time failed
       */
      templateFailed: 'No se pudo recordar cómo se leyó este archivo',
      /**
       * Title of the confirmation shown when the user closes the import modal before importing
       */
      discardTitle: '¿Descartar la importación?',
      /**
       * Body of the confirmation shown when the user closes the import modal before importing
       */
      discardDescription:
        'Se perderán las columnas, la asignación y las filas que eligió para este archivo.',
      /**
       * Button of the confirmation that closes it and returns to the import modal
       */
      keepImporting: 'Seguir importando',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Warnings and Skipped are the names of tabs
       */
      rowsDescription:
        'Se importarán todas las filas elegidas. Las filas que no pudimos categorizar van a "Faltantes", y puede corregirlas después de la importación. Revise Avisos por filas raras y Omitidas por filas que dejamos fuera por error.',
    },
    importCheck: {
      /**
       * Heading above the questions about the file that we could not answer by reading it
       */
      questionsTitle: 'Unas cuantas preguntas',
      which: {
        date: '¿Qué columna contiene la fecha?',
        amount: '¿Qué columna contiene el importe?',
      },
      /**
       * Placeholder of the field picking a column of the file
       */
      pickColumn: 'Elija una columna',
      /**
       * Label of the field picking how the file writes dates. Each option shows a date of the file read that way
       */
      dateOrder: '¿Qué fecha es la correcta?',
      /**
       * Label of the field picking which mark separates the cents in the file's amounts. Each option shows an amount of the file read that way
       */
      decimal: '¿Qué importe es el correcto?',
      /**
       * Heading above the first rows of the file, shown as the file writes them
       */
      previewTitle: 'Vista previa',
      /**
       * Under the heading of the preview, saying it shows only the first rows of the file, so the user can tell the file holds what they expect. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewDescription:
        'La primera {count} fila de su archivo, para comprobar que contiene lo que espera. | Las primeras {count} filas de su archivo, para comprobar que contienen lo que espera.',
      /**
       * Under the heading of the preview when the file has no more rows than the preview shows, so it lists all of them. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewAll:
        'La {count} fila de su archivo, para comprobar que contiene lo que espera. | Las {count} filas de su archivo, para comprobar que contienen lo que espera.',
      /**
       * Button showing every setting of how we read the file: the sheet, the header row, the formats and what each column holds
       */
      advanced: 'Avanzado',
    },
    importColumns: {
      /**
       * Label of the switch that offers every kind of content for each column, not only those its values look like
       */
      allRoles: 'Mostrar todos los tipos de columna',
      /**
       * Shown above a column whose file has no header, with the column's position as {position}
       */
      column: 'Columna {position}',
      roles: {
        ignore: 'Ignorar',
        date: 'Fecha',
        amount: 'Importe',
        credit: 'Entrada',
        debit: 'Salida',
        payee: 'Beneficiario',
        description: 'Descripción',
        account: 'Cuenta',
        category: 'Categoría',
        subcategory: 'Subcategoría',
        labels: 'Etiquetas',
        currency: 'Moneda',
        kind: 'Ingreso o gasto',
        transfer: 'Transferencia',
        pending: 'Pendiente',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'Lectura',
      /**
       * Label of the number field saying how many rows at the top of the file come before the records, such as a title and the row naming the columns
       */
      header: 'Filas a omitir',
      /**
       * Under the input of the number field saying how many rows at the top of the file come before the records
       */
      headerDescription:
        'Cuántas filas del principio de su archivo no son registros. La última de ellas nombra las columnas. Ponga 0 si su archivo empieza por registros.',
      /**
       * Label of the field picking in which order the file writes dates
       */
      dateOrder: 'Formato de fecha',
      dateOrders: {
        dmy: 'Primero el día (03.11.2026)',
        mdy: 'Primero el mes (11/03/2026)',
        ymd: 'Primero el año (2026-11-03)',
      },
      /**
       * Label of the field picking which mark separates the cents in the file's amounts
       */
      decimal: 'Formato de número',
      decimals: {
        dot: 'Punto (1,234.50)',
        comma: 'Coma (1.234,50)',
      },
      /**
       * Label of the switch that reads the payee out of the description and removes card numbers and references from it
       */
      cleanText: 'Separar el beneficiario de la descripción',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'Hemos emparejado los elementos de su archivo con los de su cartera. Cambie cualquier coincidencia que parezca incorrecta.',
      /**
       * Heading of the column listing the accounts, categories and labels as the file names them
       */
      inFile: 'En su archivo',
      /**
       * Heading of the column listing what each value of the file becomes in the wallet
       */
      inWallet: 'En su cartera',
      /**
       * Heading of the exchange rates of the currencies new to the wallet, which the accounts the import creates hold
       */
      ratesTitle: 'Tipos de cambio',
      /**
       * Under the heading of the exchange rates
       */
      ratesDescription:
        'Estas cuentas tienen una moneda nueva en su cartera. Indique su valor en su moneda principal para que los totales cuadren.',
      /**
       * Heading of the accounts the file names
       */
      accounts: 'Cuentas',
      /**
       * Heading of the categories the file names
       */
      categories: 'Categorías',
      /**
       * Heading of the labels the file names
       */
      labels: 'Etiquetas',
      /**
       * Shown in place of an account name, for the rows of a file that names no account
       */
      unnamedAccount: 'Filas sin cuenta',
      /**
       * Choice that creates the value in the wallet
       */
      create: 'Crearlo',
      /**
       * Choice that leaves the value out. An ignored category leaves the row to the automatic categories
       */
      ignore: 'Ignorar',
    },
    importRecurring: {
      /**
       * Label of the switch that turns the recurring payments found in the file into planned payments
       */
      label: 'Detectar pagos recurrentes',
      /**
       * Button opening the list of recurring payments found, when all are kept. The number found is interpolated as {n}
       */
      detected: '{n} detectado | {n} detectados',
      /**
       * Button opening the list of recurring payments found, when the user left some out. The number kept is interpolated as {selected}, the number found as {n}
       */
      selected: '{selected}/{n} seleccionado | {selected}/{n} seleccionados',
      /**
       * Title of the picker listing every recurring payment found, where the user picks those to keep
       */
      title: 'Pagos recurrentes',
    },
    importRecurringRow: {
      /**
       * Under a recurring payment found, in place of how often it repeats, when the user turned off the option: its payments are imported as records, without a planned payment
       */
      individual: 'Registros individuales',
      /**
       * Under a recurring payment found, how many payments it holds, interpolated as {n}, and the date of the first one as {date}
       */
      payments: '{n} pago desde {date} | {n} pagos desde {date}',
    },
    importRows: {
      tabs: {
        toImport: 'Por importar',
        warnings: 'Avisos',
        skipped: 'Omitidas',
      },
      hints: {
        toImport:
          'Elegimos categorías a partir de sus registros anteriores y de palabras clave. Cambie las que parezcan incorrectas.',
        warnings:
          'Revise el motivo de cada fila y quite las que no quiera importar.',
        skipped: 'Añada las que quiera, salvo las filas ilegibles.',
      },
      empty: {
        toImport: 'No se importará ninguna fila.',
        warnings: '¡Ninguna fila por importar necesita otra mirada!',
        skipped: '¡Se importarán todas las filas!',
      },
      /**
       * Shown with a celebration icon under the last row of a long list
       */
      end: '¡Esas eran todas!',
      /**
       * Label of the button adding every row of the skipped tab to the import
       */
      addAll: 'Añadir todas a la importación',
      /**
       * Label of the button removing every row of the selected tab from the import
       */
      removeAll: 'Quitar todas de la importación',
      /**
       * Accessible name of the checkbox picking a row
       */
      check: 'Importar esta fila',
      statuses: {
        duplicate: 'Posible duplicado',
        imported: 'Ya existe',
        deleted: 'Eliminada antes',
        unreadable: 'Ilegible',
      },
      /**
       * Badge on a row dated in the future, imported as a planned payment that becomes a record on its date
       */
      planned: 'Planificado',
      /**
       * Badge on a row paying an existing planned payment, whose name is interpolated as {planned}. Importing it confirms that payment
       */
      validates: 'Paga {planned}',
      /**
       * Under a row paying a one-time planned payment, such as a pending card payment, at another amount, followed by the amount the planned payment or its record had. The row stays unchecked so the user picks which amount to keep
       */
      changedFrom: 'Importe cambiado desde',
      /**
       * Badge on a row the bank has yet to book, such as a card payment it only reserved. It is imported as a planned payment that waits until the bank books it
       */
      pending: 'Pendiente',
      /**
       * Badge on a row that is one payment of a recurring payment the import found. It is imported as a record linked to a new planned payment
       */
      recurring: 'Recurrente',
      /**
       * Under a row that may duplicate an existing record, followed by that record's amount. The record's date is interpolated as {date}, its payee or description as {text}
       */
      duplicateOf: 'Como {date}: {text}',
      /**
       * Badge on a row whose currency is not its account's
       */
      otherCurrency: 'Otra moneda',
      /**
       * Tooltip of the badge on a row whose currency is not its account's
       */
      currencyMismatch:
        'La moneda del archivo no coincide con la de la cuenta. El valor se importará tal cual y podría ser incorrecto.',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Editar cartera',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Guardar',
      /**
       * Label of the field shown when the user changes the main currency of a wallet: what one unit of the new main currency, interpolated as {currency}, is worth in the previous one, interpolated as {previous}
       */
      rate: 'Valor de 1 {currency} en {previous}',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'No se pudo renombrar la cartera',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy made by duplicating a wallet would be incomplete
       */
      title: '¿Duplicar una cartera incompleta?',
      /**
       * Paragraph of the duplicate modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the copy may be incomplete
       */
      incomplete:
        'Puede que este dispositivo no tenga toda "{name}" y no se pudo descargar lo que falte, así que la copia puede estar incompleta.',
      /**
       * Label of the button that duplicates the wallet despite the copy being incomplete
       */
      fork: 'Duplicar de todos modos',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with known users, where the name of the wallet is interpolated as {name}
       */
      title: 'Compartir "{name}"',
      /**
       * Shown in place of the list of people a wallet is shared with, when the owner shared it with nobody
       */
      empty: 'No se ha compartido con nadie',
      /**
       * Button under the list of people a wallet is shared with, shown when every known user of the current user already has access or they have none. Opens the page where they add one
       */
      addPeer: 'Verificar un usuario nuevo',
      /**
       * Button of the share modal that gives the wallet a new key, opening a modal where the owner confirms who keeps access. Used when an API key reaching the wallet leaked
       */
      rotate: 'Reemplazar clave',
      /**
       * Tooltip of the button that gives the wallet a new key
       */
      rotateTooltip:
        'Dar una clave nueva a la cartera, por ejemplo si se filtró una clave de API que llegaba a ella',
      /**
       * Button under the list of people the wallet is shared with, opening a form to share it with one more known user
       */
      add: 'Compartir con un usuario conocido',
      /**
       * Tooltip of the icon button that takes the access of a known user to the wallet away
       */
      revoke: 'Revocar el acceso',
      /**
       * Notification shown once the owner changed the access level of a known user in the list, where the nickname of the known user is interpolated as {nickname} and the new access level, worded as general.accessLevel, as {level}
       */
      levelChanged: '{nickname}: acceso establecido en "{level}"',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'No se pudo compartir',
    },
    walletShareFormModal: {
      /**
       * Title of the modal sharing a wallet with one more known user
       */
      title: 'Compartir con un usuario conocido',
      /**
       * Placeholder of the selector naming the known user to share the wallet with, and title of its list. It only lists known users who don't have access yet
       */
      peer: 'Elija un usuario conocido',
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
        'Eliminar "{name}" la quita de este dispositivo con todo lo que contiene.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'Todas las personas con quienes la compartió también la pierden y dejan de recibir sus cambios. Quien ya tenga una copia en su dispositivo puede decidir conservarla, y no se puede hacer nada al respecto.',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'Solo quita su propio acceso a "{name}". Su propietario la conserva y puede volver a compartirla con usted.',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'No se pudo eliminar',
    },
    walletAccessModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      titleRevoke: 'Revocar acceso',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user who replaced their keys, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: 'Volver a compartir con {nickname}',
      /**
       * Paragraph of the access modal opened by replacing a wallet's key, where the name of the wallet is interpolated as {name}
       */
      rotating:
        '"{name}" recibe una clave nueva, así que una clave de API filtrada no podrá leer lo que añada a partir de ahora. Sus claves de API que llegaban a ella pierden el acceso. Todas las personas que desmarque pierden el acceso.',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when they give the wallet a new key, and label of its button that confirms it
       */
      rotate: 'Reemplazar clave',
      /**
       * Tooltip of the button that confirms giving the wallet a new key
       */
      rotateTooltip:
        'Dar una clave nueva a la cartera, para todas las personas marcadas',
      /**
       * Title of the error notification shown when the wallet's key could not be replaced
       */
      failedRotate: 'No se pudo reemplazar la clave',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'Todas las personas que desmarque pierden el acceso a "{name}", que recibe una clave nueva. Conservan la copia que ya tienen en su dispositivo y no reciben más cambios.',
      /**
       * Paragraph of the access modal opened by revoking the only person a wallet is shared with, where the name of the wallet is interpolated as {name} and the name the user gave that person as {nickname}
       */
      revokingOne:
        '"{nickname}" pierde el acceso a "{name}", que recibe una clave nueva. Conserva la copia que ya tiene en su dispositivo y no recibe más cambios.',
      /**
       * Paragraph of the access modal opened by sharing again with a known user who replaced their keys since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '{nickname} reemplazó sus claves desde la última vez que tuvo acceso, así que "{name}" recibe una clave nueva. Todas las personas que desmarque pierden el acceso.',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'Compruebe la versión y la fecha de verificación de cada persona que conserva el acceso. Si alguna no es la versión que verificó, cancele y verifíquela de nuevo con un enlace de saludo. {more}',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'Quitar el acceso a todas las personas que desmarcó',
      /**
       * Tooltip of the button that confirms sharing the wallet again under a new key
       */
      shareTooltip:
        'Dar una clave nueva a la cartera, para todas las personas marcadas',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failedRevoke: 'No se pudo revocar',
      /**
       * Title of the error notification shown when the wallet could not be shared again under a new key
       */
      failedShare: 'No se pudo compartir',
    },
    walletTakeOverRotationModal: {
      /**
       * Title of the modal asking the owner to confirm taking over a key rotation another device started and never finished
       */
      title: '¿Asumir el reemplazo de claves?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro:
        'Otro dispositivo empezó a dar una clave nueva a "{name}" y no terminó.',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'Todas las personas que deje marcadas reciben la clave nueva. Compruebe la versión y la fecha de verificación de cada una. Si alguna no es la versión que verificó, desmárquela: pierde el acceso y después podrá volver a compartirle la cartera. {more}',
      /**
       * Label of the button that confirms taking over the key rotation
       */
      takeOver: 'Asumir',
      /**
       * Tooltip of the button that confirms taking over the key rotation
       */
      takeOverTooltip:
        'Reemplazar la clave con los datos que tiene este dispositivo',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'No se pudo asumir el reemplazo de claves',
    },
    shareAccessLevel: {
      /**
       * Accessible name of the field choosing whether a known user can view or edit a wallet. Also read by screen readers as the title of its list of options on a touch screen
       */
      label: 'Nivel de acceso',
    },
    pendingUploads: {
      /**
       * Shown while a long change, such as a password change or a key replacement, waits for this device's changes to upload. The number of changes still waiting is interpolated as {count}
       */
      count:
        '{count} cambio pendiente de subir | {count} cambios pendientes de subir',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user who replaced their keys since the current user verified them
       */
      stale:
        'La identidad de este usuario cambió desde la última vez que la verificó',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable:
        'Se necesita acceso al servidor para comprobar las identidades',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'El apodo que eligió por última vez para este usuario. Si no coincide, algo no va bien.',
      /**
       * Badge showing the version of a known user, a number that counts up each time the current user verifies them again
       */
      version: 'versión {version}',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'Este número sube cada vez que vuelve a verificar a este usuario. Si alguna vez baja, algo no va bien.',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'La fecha en que verificó esta versión de este usuario. Si no coincide, algo no va bien.',
      versionTip: {
        /**
         * Title of the tip on the version badge of a known user, shown the first time the user sees someone they verified
         */
        title: 'Versión de verificación',
        /**
         * Text of the tip on the version badge of a known user. Reverifying is checking again the identity of someone who replaced their keys. A link to the documentation follows
         */
        body: 'Este número sube cada vez que vuelve a verificar a este usuario. No comparta con él si alguna vez baja, porque significa que algo no va bien.',
      },
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: '¿Olvidar al usuario?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        'Olvidar a "{nickname}" lo quita de sus usuarios conocidos. Ya no podrá compartirle carteras y tendrá que verificarlo con un nuevo enlace de saludo para poder hacerlo de nuevo.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'Cada cartera que compartió con "{nickname}" recibe antes una clave nueva, así su acceso termina antes de olvidarlo. Conserva la copia que ya tiene en su dispositivo y no recibe más cambios.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Compruebe la versión y la fecha de verificación de cada persona que conserva el acceso. Si alguna no es la versión que verificó, cancele y verifíquela de nuevo con un enlace de saludo antes de olvidar a este usuario. {more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'Las carteras que "{nickname}" compartió con usted siguen en este dispositivo y dejan de poder usarse hasta que lo verifique de nuevo con un nuevo enlace de saludo. Marque las que quiera quitar de este dispositivo. Si conserva una cartera sin acceso, aún podrá duplicarla o eliminarla después.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'Renunciar a su acceso y quitarla de este dispositivo',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'Sus carteras aún se están descargando. Espere a que termine para no perder ninguna cartera compartida con este usuario.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Dar claves nuevas a sus carteras requiere una sesión en un dispositivo de confianza. Inicie sesión de nuevo y confíe en este dispositivo para olvidar a este usuario.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Dar claves nuevas a sus carteras requiere el servidor. Podrá olvidar a este usuario cuando vuelva a tener conexión.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'Una de las carteras que compartió con este usuario no se puede cambiar ahora. Revise sus carteras en la página de inicio e inténtelo de nuevo.',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Reemplazando la clave de "{name}", {current} de {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: 'Quitando "{name}" de este dispositivo',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: 'Olvidando a "{nickname}"',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed:
        'No se pudo olvidar a este usuario, que sigue siendo un usuario conocido.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'Dar una clave nueva a cada cartera compartida con este usuario y luego quitarlo de sus usuarios conocidos',
    },
    shareRekeyModal: {
      /**
       * Title of the modal asking the user to give a new key to the wallets they shared with a known user whose new keys they just verified, where the name the current user gave the known user is interpolated as {nickname}
       */
      title: 'Volver a compartir con "{nickname}"',
      /**
       * Paragraph of the rekey modal explaining why the wallets need a new key, where the name the current user gave the known user is interpolated as {nickname}
       */
      intro:
        'Estas carteras siguen compartidas con las claves antiguas de "{nickname}", que puede abrir quien tenga su contraseña anterior. Cada una recibe una clave nueva, para todas las personas que deje marcadas, "{nickname}" incluido.',
      /**
       * Paragraph of the rekey modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Compruebe la versión y la fecha de verificación de cada persona que conserva el acceso. Si alguna no es la versión que verificó, cancele y verifíquela de nuevo con un enlace de saludo. {more}',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Dar claves nuevas a sus carteras requiere una sesión en un dispositivo de confianza. Inicie sesión de nuevo y confíe primero en este dispositivo.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Dar claves nuevas a sus carteras requiere el servidor. Podrá hacerlo cuando vuelva a tener conexión.',
      /**
       * Shown in place of the confirmation when one of the wallets cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'Una de estas carteras no se puede cambiar ahora. Revise sus carteras en la página de inicio e inténtelo de nuevo.',
      /**
       * Progress shown while a wallet is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Reemplazando la clave de "{name}", {current} de {total}',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'Error al reemplazar las claves',
      /**
       * Tooltip of the button that confirms giving the wallets a new key
       */
      confirmTooltip:
        'Dar una clave nueva a cada una de estas carteras, para todas las personas que dejó marcadas',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'Su enlace de saludo',
      description: {
        /**
         * Paragraph of the greeting link modal explaining how to hand the link over
         *
         * A link to the naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'Pida a la persona de confianza que escanee este código QR en persona, o envíele el enlace de abajo por un {channel}.',
        /**
         * Name of the link to the naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
         */
        channel: 'canal seguro',
      },
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'Copiar enlace',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'Copiar el enlace de saludo al portapapeles',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'Enlace de saludo copiado',
      /**
       * Label of the button that opens the phone's share sheet with the greeting link, and title of that share sheet
       */
      share: 'Compartir enlace',
      /**
       * Title of the error notification shown when the phone's share sheet could not open
       */
      shareFailed: 'No se pudo compartir el enlace',
      /**
       * Accessible name of the QR code holding the greeting link
       */
      qr: 'Código QR de su enlace de saludo',
    },
    shareScanModal: {
      /**
       * Title of the modal that scans someone else's greeting link
       */
      title: 'Escanear un enlace de saludo',
      /**
       * Paragraph of the scanning modal explaining what to point the camera at
       */
      description:
        'Apunte la cámara al código QR que le muestra la persona de confianza, o elija una foto de él.',
      /**
       * Message shown when the browser has no camera interface at all, so scanning can only be done from a photo
       */
      unsupported:
        'Este navegador no puede usar una cámara. Elija mejor una foto del código QR.',
      /**
       * Message shown when the user refused the camera permission
       */
      denied:
        'Se rechazó el acceso a la cámara. Permítalo en los ajustes del navegador, o elija una foto del código QR.',
      /**
       * Message shown when the device has no camera to offer, or another app is holding it
       */
      unavailable:
        'No hay ninguna cámara disponible. Elija mejor una foto del código QR.',
      /**
       * Message shown when a QR code was read but carries something other than a greeting link
       */
      wrongCode: 'Ese código QR no es un enlace de saludo.',
      /**
       * Message shown when the chosen photo holds no QR code we could read
       */
      noCode: 'No se encontró ningún código QR en esa foto.',
      /**
       * Status line shown under the camera preview while it watches for a QR code to read
       */
      scanning: 'Buscando un código QR…',
      /**
       * Label of the button that picks a photo of a QR code to scan
       */
      photo: 'Elegir una foto',
    },
    navFeedback: {
      /**
       * Tooltip of the header button shown during the open beta, which opens a modal explaining how to report a problem or send feedback
       */
      tooltip: '¡Envíenos sus comentarios durante la beta!',
      /**
       * Title of the modal the feedback button opens during the open beta
       */
      title: 'Comentarios sobre la beta',
      /**
       * First paragraph of the feedback modal, above its three steps
       */
      description:
        '¡Gracias por ayudarnos durante la beta! Justo después de que algo vaya mal:',
      /**
       * First step of the feedback modal
       */
      screenshot: 'Haga una captura de pantalla del problema.',
      /**
       * Second step of the feedback modal, above the button that downloads the debug report. The report is a file listing what the app did lately and the state of the device's data, without its content
       */
      report:
        'Si acepta revelar cuál es su cuenta, descargue el informe de depuración. No contiene ningún dato personal, pero nos permite identificar cuál es su cuenta. Puede comprobar usted mismo lo que contiene antes de enviarlo.',
      /**
       * Label of the button in the feedback modal that downloads the debug report
       */
      download: 'Descargar el informe de depuración',
      /**
       * Third step of the feedback modal, above the button opening the support page
       */
      send: 'Envíe ambos a nuestro soporte y explique qué fue mal y qué hizo.',
      wentWell:
        '¿No fue nada mal? ¡Me alegra saberlo! También puede enviarnos sus preguntas, comentarios y peticiones de funciones.',
      /**
       * Label of the button in the feedback modal that opens the support page in a new tab
       */
      contact: 'Contactar con soporte',
      /**
       * Title of the error notification shown when the debug report could not be built or saved. Its description says why
       */
      downloadFailed: 'No se pudo descargar el informe de depuración',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'Iniciar sesión en su cuenta',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'Cerrar la sesión de su cuenta en este dispositivo',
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
       * A link to the naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: 'Acepte saludos solo de personas que conozca, transmitidos por canales seguros. {more}',
    },
    alertSubscription: {
      demo: {
        /**
         * Title of the banner shown on every page of a demo wallet, a wallet of made-up data, in place of any other banner
         */
        title: 'Cartera de demostración',
        /**
         * Text of the banner shown on every page of a demo wallet, a wallet of made-up data
         */
        description: 'Sus datos son inventados para explorar la app.',
      },
      /**
       * Button of the notices about the account's paid time in the Android and iOS apps, which opens the subscription page to subscribe through Google Play or the App Store
       */
      subscribe: 'Suscribirse',
      syncReminder: {
        /**
         * Title of the notice shown on every page 3 months after a device used without an account first stored data, then once a year
         */
        title: 'Este dispositivo guarda la única copia de sus datos',
        /**
         * Body of the notice shown on every page 3 months after a device used without an account first stored data, then once a year. Its buttons export every wallet and open the signup page
         */
        description:
          'Si lo pierde, sus carteras desaparecen. Descargue una copia de seguridad o cree una cuenta para sincronizarlas con sus otros dispositivos, con cifrado de extremo a extremo.',
        /**
         * Button of the notice that the device holds the only copy of its data, which exports every wallet on the device, one file each
         */
        export: 'Descargar una copia de seguridad',
      },
      neverPaid: {
        /**
         * Title of the notice shown at the top of every page when the account never paid, so changes made on this device don't upload
         */
        title: 'Su cuenta no está activada',
        /**
         * Body of the notice shown at the top of every page when the account never paid. The day we delete the account if it still hasn't paid is interpolated as {date}
         */
        description:
          'Añada tiempo antes del {date}, o eliminaremos su cuenta y volverá a la versión sin conexión.',
      },
      expired: {
        /**
         * Title of the notice shown at the top of every page when the paid time and the grace period after it ended, so changes made on this device don't upload. The day the paid time ended is interpolated as {date}
         */
        title: 'Su tiempo se agotó el {date}',
        /**
         * Body of the notice shown at the top of every page when the paid time and the grace period after it ended, so nothing syncs. The day we delete the account and the wallets it owns is interpolated as {date}
         */
        description:
          'Nada se sincroniza hasta que añada tiempo. Eliminaremos su cuenta y sus carteras el {date}.',
      },
      readWindow: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but support lets the account download for a while so the user can get their data back
         */
        title: 'Sus datos vuelven a estar disponibles',
        /**
         * Body of that notice. The last day the account can download is interpolated as {date}
         */
        description:
          'Exporte sus carteras antes del {date}, o añada tiempo para sincronizar de nuevo.',
      },
      grace: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days
         */
        title: 'Su tiempo se agotó',
        /**
         * Body of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days. The day it stops syncing is interpolated as {date}
         */
        description: 'Su cuenta sigue sincronizando hasta el {date}.',
      },
      storageFull: {
        /**
         * Title of the notice shown at the top of every page when the account used all of its storage, so changes made on this device no longer upload
         */
        title: 'Su almacenamiento está lleno',
        /**
         * Body of the notice shown at the top of every page when the account used all of its storage. Deleting data barely frees any, so only support can help
         */
        description:
          'Sentimos las molestias. Contacte con el soporte para seguir sincronizando.',
        /**
         * Button of that notice, which opens the support page
         */
        action: 'Contactar con el soporte',
      },
      ownerStorageFull: {
        /**
         * Title of the notice shown on the pages of a wallet someone else shared with the user, when that person used all of their storage, so changes to the wallet no longer upload
         */
        title: 'El propietario de la cartera no tiene almacenamiento',
        /**
         * Body of that notice
         */
        description:
          'Sus cambios en esta cartera se quedan en este dispositivo hasta que su propietario tenga más almacenamiento.',
      },
    },
    copyButton: {
      /**
       * Tooltip of the button next to a value, such as an IBAN, that copies it to the clipboard
       */
      copy: 'Copiar',
      /**
       * Tooltip of that button for a moment after it copied the value
       */
      copied: 'Copiado',
    },
    depositInstructionsModal: {
      /**
       * Label of the code the user has to write in the payment message or on the paper sent with cash, so we can find their payment
       */
      transactionId: 'ID de transacción',
      /**
       * Label of the name of the bank account's holder
       */
      holder: 'Beneficiario',
      /**
       * Label of the street of the bank account holder's postal address, or of the address to send cash to
       */
      street: 'Calle',
      /**
       * Label of the building number of that postal address
       */
      number: 'Número',
      /**
       * Label of the postcode of that postal address
       */
      postcode: 'Código postal',
      /**
       * Label of the city of that postal address
       */
      city: 'Ciudad',
      /**
       * Label of the country of that postal address
       */
      country: 'País',
      iban: {
        /**
         *  Tooltip of the button and title of the modal explaining how to pay a deposit by bank transfer
         */
        title: 'Instrucciones del IBAN',
        steps: {
          '1': 'En su banca en línea, cree una transferencia SEPA o, en Suiza, un pago nacional.',
          '2': 'Copie los datos de abajo.',
          '3': 'Asegúrese de poner el ID de transacción como concepto. Sin él, no podemos saber quién pagó.',
          '4': 'Añadimos tiempo a su cuenta según el importe exacto recibido, convertido a CHF el día de la recepción.',
        },
      },
      cash: {
        /**
         * Tooltip of the button and title of the modal explaining how to pay a deposit with cash sent by mail
         */
        title: 'Instrucciones de efectivo por correo',
        /**
         * Label of the button that prints a page to put in the envelope with the cash, showing our postal address for the envelope's window and the transaction ID
         */
        print: 'Imprimir hoja',
        /**
         * Tooltip of the button that prints the slip to put in the envelope with the cash, saying which paper and envelopes it fits
         */
        printTooltip:
          'Para papel A4 doblado en dos o tres y sobres con ventana a la izquierda o a la derecha.',
        steps: {
          '1': 'Ponga en un sobre el importe que quiera pagar en efectivo. Aceptamos francos suizos y euros.',
          '2': 'Imprima la hoja de abajo, o escriba el ID de transacción en un papel, y métalo en el sobre. Si falta el ID de transacción o es ilegible, no podemos saber quién pagó.',
          '3': 'El sobre y su contenido se destruirán. No ponga nada más en el sobre.',
          '4': 'Use la dirección postal de abajo para enviarnos el sobre. No se admiten entregas en persona.',
          '5': 'Añadimos tiempo a su cuenta según el importe exacto recibido, convertido a CHF el día de la recepción.',
          '6': 'No podemos darle un recibo por el efectivo.',
        },
      },
      showAgain:
        'Puede volver a ver estas instrucciones en la página Suscripción, en sus recargas pendientes.',
    },
    depositPendingModal: {
      /**
       * Title of the modal listing the user's automatic top-ups and the ones waiting for a payment
       */
      title: 'Sus recargas',
      /**
       * Shown at the top of the modal listing the user's deposits, above the list
       */
      description:
        'Para volver a ver las instrucciones de pago, pulse el icono de efectivo o de banco correspondiente.',
      /**
       * Title of the error shown when a top-up could not be cancelled
       */
      cancelFailed: 'No se pudo cancelar la recarga',
    },
    depositEntry: {
      /**
       * Name of a deposit paid once, in the list of the user's deposits
       */
      oneTime: 'Única',
      /**
       * Name of a top-up paid again at an interval, in the list of the user's top-ups
       */
      recurring: 'Automática',
      /**
       * Badge on a one-time deposit, where the last day we keep it while no payment arrives is interpolated as {date}
       */
      expires: 'Caduca el {date}',
      /**
       * Badge on a recurring deposit, where the day its next payment is due is interpolated as {date}
       */
      next: 'Próxima el {date}',
      /**
       * Badge on a recurring deposit whose payment did not arrive, where the day it was due is interpolated as {date}
       */
      expired: 'Caducó el {date}',
      /**
       * Tooltip of the button on a Bitcoin deposit that opens its payment page again
       */
      openPaymentPage: 'Abrir la página de pago',
      status: {
        /**
         * Note on a recurring card or TWINT deposit whose renewal charge failed. We try again a few times
         */
        chargeFailed: 'No pudimos cobrar a su método de pago.',
        /**
         * Note on a recurring bank transfer deposit whose payment did not arrive by its due day
         */
        missed: 'El pago automático no llegó.',
        /**
         * Note on a deposit whose payment the payment provider is processing
         */
        processing: 'Se está procesando el pago.',
        /**
         * Note on a one-time bank transfer, cash or Bitcoin deposit whose payment has not arrived yet, or on a recurring bank transfer deposit whose payment is due today
         */
        waiting: 'Esperando a que llegue el pago.',
        /**
         * Note on a recurring bank transfer deposit whose first payment has not arrived yet
         */
        waitingFirst: 'Esperando a que llegue el primer pago.',
        /**
         * Note on a one-time deposit through the payment provider whose payment did not complete, such as when the user left the payment page
         */
        notReceived: 'El pago no llegó.',
        /**
         * Note on a recurring deposit through the payment provider whose first payment did not complete, such as when the user left the payment page
         */
        firstNotReceived: 'El primer pago no llegó.',
      },
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'Para evitar la pérdida de datos, solo puede cambiar su contraseña desde un dispositivo de confianza. Inicie sesión de nuevo y marque "{trust}". {more}',
      /**
       * Tooltip of the link to the naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Cambiar la contraseña',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'naito Wallet es gratis',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: 'Gratis, {forever}. Lo único que se pierde es la sincronización cifrada en tiempo real y compartir. ¿Le interesa? Cree una cuenta y pague los meses que quiera, a {price}. Le recordaremos hacer una copia de seguridad y le diremos cuándo sale una versión nueva. Aparte de eso, este es el único mensaje molesto que verá en toda la app. ¡Ahora disfrute!',
      /**
       * Name of the link to the page explaining naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'para siempre',
      /**
       * Tooltip of the link to the naito Wallet documentation about commitments
       */
      foreverTooltip: 'Leer los compromisos de naito Wallet',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'Crear una cuenta',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'Pruebe naito Wallet sin cuenta',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        'Puede usar naito Wallet sin cuenta hasta el {date}. Después, cree una cuenta para conservar sus carteras y sincronizarlas entre sus dispositivos.',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'Periodo de tiempo',
      groups: {
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'Periodos del calendario',
        /**
         * Heading of the spans as long as a calendar period but starting on a day the user picks, such as a month from the 25th, in the span selector
         */
        cycles: 'Inicio personalizado',
      },
      /**
       * Name of the span covering every moment, which only the records page offers
       */
      allTime: 'Todo el historial',
      /**
       * Name of the span covering the days the user picks, in the span selector
       */
      custom: 'Personalizado',
      /**
       * Accessible name of the field choosing the first day of a custom span
       */
      from: 'Fecha de inicio',
      /**
       * Accessible name of the field choosing the last day of a custom span, which is included
       */
      to: 'Fecha de fin',
      /**
       * Accessible name of the select next to the span selector choosing the day a span from the group "Periods from a chosen day" starts on: a weekday, a day of the month or a month
       */
      start: 'Empieza el',
      /**
       * Option of the select choosing the day of the month a span starts on, where the day is interpolated as {day}. A day past the end of a shorter month starts on its last day
       */
      startDay: 'Día {day}',
      cycles: {
        /**
         * Name of a span of one week starting on a weekday the user picks in a select next to it, in the span selector
         */
        week: 'Semana desde',
        /**
         * Name of a span of one month starting on a day of the month the user picks in a select next to it, in the span selector
         */
        month: 'Mes desde',
        /**
         * Name of a span of three months starting on a month the user picks in a select next to it, in the span selector
         */
        quarter: 'Trimestre desde',
        /**
         * Name of a span of six months starting on a month the user picks in a select next to it, in the span selector
         */
        halfyear: 'Semestre desde',
        /**
         * Name of a span of twelve months starting on a month the user picks in a select next to it, in the span selector
         */
        year: 'Año desde',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'Periodo anterior',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'Periodo posterior',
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
        halfyear: {
          /**
           * Shown when the list of records covers the current six months of a span from the group "Periods from a chosen day"
           */
          current: 'Este semestre',
          /**
           * Shown when the list of records covers the six months before the current ones
           */
          previous: 'Último semestre',
          /**
           * Shown when the list of records covers earlier six months, where how many half-years back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Hace {count} semestre | Hace {count} semestres',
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
    statisticsBalance: {
      /**
       * Title of the chart drawing what the wallet held over the period
       */
      trend: 'Evolución del saldo',
      /**
       * Title of the chart drawing what each account held at the end of the period
       */
      perAccount: 'Saldo por cuenta',
      /**
       * Shown in place of the chart drawing what each account held at the end of the period, when the filter leaves no account to draw
       */
      noAccounts: 'Ninguna cuenta que mostrar',
    },
    statisticsCashFlow: {
      /**
       * Title of the figures and the chart comparing what came in with what went out over the period
       */
      title: 'Flujo de caja',
      /**
       * Label of the money that came in over the period
       */
      income: 'Ingresos',
      /**
       * Label of the money that went out over the period
       */
      expense: 'Gastos',
      /**
       * Title of the chart drawing what came in and what went out over the period, with the difference as a line
       */
      trend: 'Evolución del flujo de caja',
      /**
       * Title of the chart comparing the period with the one before it and with the same period a year ago
       */
      comparison: 'Comparación',
      /**
       * Accessible name of the control choosing which figure the three periods are compared on
       */
      comparedOn: 'Comparar por',
      compared: {
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what the periods were left with: what came in less what went out
         */
        net: 'Flujo de caja',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what came in over the periods
         */
        income: 'Ingresos',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what went out over the periods
         */
        expense: 'Gastos',
      },
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen
       */
      thisPeriod: 'Este periodo',
      /**
       * Name of the line of the cash flow comparison chart drawing the period before the one on screen
       */
      lastPeriod: 'Periodo anterior',
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen, a year earlier
       */
      lastYear: 'Año pasado',
    },
    statisticsExpenses: {
      /**
       * Title of the chart splitting the expenses of the period, which the user can open a category of
       */
      perCategory: 'Gastos por categoría',
      /**
       * Accessible name of the control choosing whether the expenses are split by category or by label
       */
      groupedBy: 'Agrupar por',
      grouping: {
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the category each record is filed under
         */
        categories: 'Categorías',
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the labels each record carries
         */
        labels: 'Etiquetas',
      },
      /**
       * Step of the trail back to the whole period, shown before the category the user opened
       */
      everyCategory: 'Todas las categorías',
      /**
       * Step of the trail back to the whole period, shown before the label the user picked in the expenses chart split by label
       */
      everyLabel: 'Todas las etiquetas',
      /**
       * Title of the chart drawing what each category spent over the buckets of the period
       */
      stacks: 'Durante el periodo',
      /**
       * Title of the list of the biggest expenses of the period
       */
      highest: 'Mayores gastos',
      /**
       * Title of the chart drawing the categories that spent the most, each one on its own
       */
      main: 'Principales categorías específicas',
      /**
       * Title of the chart comparing what each expense budget spent over the shown period with what it expected
       */
      budgets: 'Presupuestos',
      /**
       * Bar of the budgets chart holding what the budget's records spent over the shown period
       */
      budgetSpent: 'Gastado',
      /**
       * Bar of the budgets chart holding what the budget expected over the shown period
       */
      budgetExpected: 'Presupuestado',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'No hay gastos en este periodo',
      tip: {
        /**
         * Title of the first step of the tip on the statistics page, pointing at the pie of expenses
         */
        pieTitle: 'Abrir un sector',
        /**
         * Text of the first step of the tip on the statistics page, on the pie of expenses per category
         */
        pieBody: 'Haga clic en un sector para ver sus subcategorías.',
        /**
         * Title of the second step of the tip on the statistics page, pointing at the select switching the pie between categories and labels
         */
        groupingTitle: 'Totales por etiqueta',
        /**
         * Text of the second step of the tip on the statistics page. A record has one category and any number of labels
         */
        groupingBody:
          'Cambie el gráfico a etiquetas para ver cuánto suma cada etiqueta, sea cual sea la categoría de sus registros.',
        /**
         * Title of the third step of the tip on the statistics page, pointing at the pie again
         */
        adjustmentsTitle: 'Los ajustes quedan fuera',
        /**
         * Text of the third step of the tip on the statistics page. "Adjustments" is the category of the records the app creates when the user corrects an account's balance
         */
        adjustmentsBody:
          'Los registros de ajuste, como cuando corrige el saldo actual de sus cuentas, no se cuentan en las estadísticas.',
      },
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments and budgets come to until the end of the period ahead, per category
       */
      payments: 'Pagos del próximo periodo',
      /**
       * Figure holding what every planned payment and budget comes to until the end of the period ahead
       */
      plannedTotal: 'Previsto',
      /**
       * Dataset of the payments chart holding what a budget still expects, after its records and planned payments. {name} is the name of the budget
       */
      remaining: '{name}, resto del presupuesto',
      /**
       * Dataset of the payments chart holding records outside any running budget. {name} is the name of the category
       */
      recorded: '{name}, registrado',
      /**
       * Shown in place of the chart drawing what the planned payments and budgets come to, when nothing is planned or budgeted for the period ahead
       */
      noPayments: 'Nada programado ni presupuestado para el próximo periodo',
      /**
       * Step of the trail back to every period of the payments chart, shown before the period the user opened
       */
      everyPeriod: 'Todos los periodos',
      tip: {
        /**
         * Title of the tip on the statistics page, pointing at the chart of the payments expected per period
         */
        paymentsTitle: 'Abra un periodo',
        /**
         * Text of the tip on the statistics page, on the chart of the payments expected per period
         */
        paymentsBody:
          'Haga clic en una columna para ver sus ingresos y gastos al detalle.',
      },
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'Saldo al final del próximo periodo',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'Ahora',
      /**
       * Bar of the chart drawing what the accounts held at the end of the period ahead, once that period is over, holding what they held when it started
       */
      periodStart: 'Inicio del periodo',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets bring in until then
       */
      income: 'Ingresos previstos',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets take out until then
       */
      expense: 'Gastos previstos',
      /**
       * Accessible name of the line of the payments chart holding the income minus the expenses of each bar
       */
      net: 'Neto',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts would hold once the period ahead is over
       */
      final: 'Fin del periodo',
    },
    statisticsReports: {
      /**
       * Title of the table holding the figures of what came in and what went out over the period
       */
      cashFlow: 'Flujo de caja',
      /**
       * Column of the cash flow table of the reports, holding the records that brought money in
       */
      income: 'Ingresos',
      /**
       * Column of the cash flow table of the reports, holding the records that took money out
       */
      expense: 'Gastos',
      /**
       * Row of the cash flow table of the reports, holding how many records brought money in and how many took it out
       */
      count: 'Registros',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out per day of the period, which stays a day whatever the period is
       */
      dailyAverage: 'Media diaria',
      /**
       * Row of the cash flow table of the reports, holding what one record bringing money in, and one taking it out, is worth on average
       */
      recordAverage: 'Por registro',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out in total
       */
      total: 'Total',
      /**
       * Figure holding what the period was left with, which is what came in less what went out
       */
      net: 'Flujo de caja',
      /**
       * Title of the table holding what each category came to over the period
       */
      book: 'Libro de registros',
      /**
       * Line of the records book table of the reports, holding what every category comes to
       */
      grandTotal: 'Total',
      /**
       * Tooltip of a category row with subcategories. Tapping the row shows them
       */
      open: 'Mostrar u ocultar las subcategorías',
      /**
       * Shown in the records book table of the reports in place of the income or the expenses side when no category holds anything on it
       */
      noCategories: 'Nada en este lado',
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: '¿Eliminar la cuenta "{name}"?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: 'Sus registros y pagos programados se eliminan con ella.',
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
    labelPicker: {
      /**
       * Shown in the dropdown of the labels field of the record form when no label has the typed name, before a preview of the label it creates and selects
       */
      create: 'Crear',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: '¿Eliminar la etiqueta "{name}"?',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'La quita de los registros, pagos programados y presupuestos a los que estaba asociada.',
      /**
       * Paragraph of the modal warning that deleting the label also deletes the budgets that only counted records with this label. {n} is the number of budgets
       */
      budgets:
        'También se elimina el presupuesto que solo contaba esta etiqueta. | También se eliminan los {n} presupuestos que solo contaban esta etiqueta.',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'No se pudo eliminar la etiqueta',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'Ana García',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'Entradas de concierto',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: 'No se pudo guardar la deuda',
    },
    debtItem: {
      /**
       * Line under a debt's amount giving what is left once every planned payment on the debt is recorded, interpolated as {amount}
       */
      projected: 'Tras lo programado: {amount}',
      /**
       * Line under a debt's amount giving what is left once the planned payments of the next year are recorded, when some planned payments on the debt go on longer. The amount is interpolated as {amount}
       */
      projectedYear: 'Tras 1 año: {amount}',
    },
    unlockModal: {
      /**
       * Title of the modal and label of the button that submits the unlock form
       */
      unlock: 'Desbloquear',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'No se pudo desbloquear',
      /**
       * Label of the password field. The username of the locked account is interpolated as {username}
       */
      password: 'Contraseña de "{username}"',
      /**
       * Tooltip of the button in the unlock modal that exports every wallet this device holds, for a user who forgot their password. The files hold only what the device downloaded, so some may be incomplete
       */
      recoverTooltip:
        '¿Olvidó su contraseña? Descargue lo que este dispositivo tiene de sus carteras',
    },
    walletExportAll: {
      /**
       * Label of the button that exports every wallet on this device, once the wallets were exported. The button can't be pressed again
       */
      exported: 'Carteras exportadas',
      /**
       * Title of the error notification shown when exporting every wallet on this device fails
       */
      failed: 'No se pudieron exportar las carteras',
      /**
       * Title of the notification shown when the user asks to export every wallet, but this device holds none
       */
      nothing: 'No hay carteras en este dispositivo',
    },
    walletExportListModal: {
      /**
       * Text of the modal listing every wallet, each with a button saving its export file. The modal closes once every wallet was saved
       */
      description: 'Exporte cada cartera a su propio archivo.',
      /**
       * Button of a row of the wallet list, saving that wallet's export file. Shows a check once saved
       */
      export: 'Exportar',
    },
    settingsDeleteAccountModal: {
      /**
       * Notice at the top of the account deletion modal, proposing to switch to the offline version instead, which keeps the wallets on this device
       */
      offline:
        '¿Quiere eliminar su cuenta pero seguir usando la app sin conexión? ¡Pase mejor a la versión sin conexión!',
      /**
       * Title of the modal that confirms deleting the account
       */
      title: '¿Eliminar su cuenta?',
      /**
       * Item of the list of warnings in the account deletion modal, saying the deletion can't be undone
       */
      permanent:
        'Es permanente. Nadie podrá recuperar su cuenta ni sus carteras después.',
      /**
       * Paragraph of the account deletion modal, above the button that exports every wallet. A link to the documentation about portability, named "in another app", is interpolated as {portability}
       */
      backup:
        'Exporte antes sus carteras para conservar una copia. Podrá importarlas de nuevo en una cuenta nueva, usarlas sin conexión o {portability}.',
      /**
       * Name of the link to the documentation about portability, interpolated in the paragraph of the account deletion modal, which ends with "use them offline or in another app"
       */
      portability: 'en otra app',
      /**
       * Tooltip of the link to the naito Wallet documentation about portability
       */
      portabilityTooltip: 'Leer sobre la portabilidad de naito Wallet',
      /**
       * Label of the button in the account deletion modal that opens the list of every wallet on this device, to export each to its own file
       */
      export: 'Exportar todas las carteras',
      /**
       * Warning in the account deletion modal after the export, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'Puede que este dispositivo no tenga todo de {names} y no se pudo descargar lo que falte, así que sus archivos pueden estar incompletos.',
      /**
       * Label of the button that deletes the account
       */
      delete: 'Eliminar mi cuenta',
    },
    subscriptionOffer: {
      /**
       * Heading of the card presenting the subscription, on the subscription page and on the paywall of the iOS app, saying there is only one plan
       */
      tagline: 'Precio único',
      /**
       * Shown below the price to indicate that value added tax is included in the price
       */
      note: 'IVA incluido',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying it includes everything the app does without an account
       */
      freeFeatures: 'Todas las funciones gratuitas',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying the server can't read the user's data and needs no personal details
       */
      zeroTrust: 'Confianza cero, anónimo',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      e2ee: 'Cifrado de extremo a extremo',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      sync: 'Sincronización en tiempo real',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      share: 'Carteras compartidas',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying how much data the server stores for the account
       */
      storage: '100 MB de almacenamiento',
      /**
       * Tooltip of the info icon beside the storage item. The icon links to the documentation explaining why 100 MB is enough storage
       */
      storageDetails: 'Por qué 100 MB bastan',
    },
    subscriptionStoreOffer: {
      renewal: {
        /**
         * Paragraph under the price of the subscription in the Android app. Google requires that it says the subscription renews automatically and how to cancel it
         */
        google:
          'La suscripción se renueva automáticamente. Puede cancelarla en cualquier momento en Google Play.',
        /**
         * Paragraph under the price of the subscription in the iOS app. Apple requires that it says the subscription renews automatically and how to cancel it
         */
        apple:
          'La suscripción se renueva automáticamente. Cancélela al menos 24 horas antes del fin del periodo actual en los ajustes de su dispositivo.',
      },
      /**
       * Label of the button in the Android and iOS apps that buys the subscription
       */
      subscribe: 'Suscribirse',
      /**
       * Label of the button in the Android and iOS apps that buys the subscription when it starts with a free trial
       */
      startTrial: 'Empezar prueba gratuita',
      /**
       * Label of the button in the Android and iOS apps that looks for a subscription the user's Google or Apple account already holds
       */
      restore: 'Restaurar compras',
      /**
       * Title of the error shown when the price of the subscription could not be loaded from Google Play or the App Store
       */
      productFailed: 'No se pudo cargar el precio',
      /**
       * Title of the error shown when buying the subscription through Google Play or the App Store failed
       */
      buyFailed: 'No se pudo completar la compra',
      nothingRestored: {
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Google account
         */
        google: 'No se encontró ninguna suscripción en su cuenta de Google',
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Apple account
         */
        apple: 'No se encontró ninguna suscripción en su cuenta de Apple',
      },
    },
    subscriptionOfflineModal: {
      /**
       * Title of the modal that deletes the account and keeps its wallets on this device, to use the app without an account
       */
      title: '¿Pasar a la versión sin conexión?',
    },
    subscriptionOfflineForm: {
      /**
       * Item of the list in the switch to offline modal, saying every wallet on this device stays, shared ones included, as wallets only the user has
       */
      kept: 'Todas las carteras de este dispositivo se quedan aquí, también las compartidas con usted, como carteras solo suyas.',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'Su cuenta se elimina. Sus otros dispositivos de confianza conservan su propia copia.',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'Puede que este dispositivo no tenga todo de {names} y no se pudiera descargar lo que falte. Pase de todos modos para conservar lo que tiene.',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'Pasar a sin conexión',
    },
    settingsSupportProof: {
      /**
       * Label of the button opening the window where the user enters a code support gave them in a ticket, to prove the account is theirs
       */
      title: 'Demostrar su cuenta al soporte',
      /**
       * Label of the button the user presses after reading the warning about proving the account to support, to show the field for the code
       */
      continue: 'Lo entiendo, continuar',
      warning: {
        /**
         * Description of the warning above the form proving the account to support. Proving it lets support restore access to the data or refund paid time
         */
        description:
          'El soporte de naito.one solo necesita saber cuál es su cuenta para reembolsar su tiempo pagado o para dejarle descargar de nuevo sus carteras tras caducar su suscripción. En esos casos, le dan un código en su ticket. Al introducirlo, su cuenta queda vinculada a ese ticket, así que deja de ser anónima, pero el soporte sigue sin poder ver sus carteras. Nunca introduzca un código que haya recibido de otra forma.',
      },
      /**
       * Label of the field where the user types the code support gave them
       */
      code: 'Código del soporte',
      /**
       * Label of the checkbox the user has to tick before proving the account to support
       */
      understood:
        'Entiendo que usar esta función rompe el anonimato de mi cuenta, pero que mis datos solo los puedo leer yo.',
      /**
       * Label of the button that sends the code to prove the account to support
       */
      submit: 'Demostrar que esta cuenta es mía',
      /**
       * Notification shown once the code was accepted. Support can now see which account the ticket is about
       */
      proven:
        'Se envió la prueba. Pida a su agente de soporte que la compruebe.',
      /**
       * Title of the error notification when the code could not be sent
       */
      failed: 'No se pudo enviar el código',
    },
    shareApiAccessModal: {
      /**
       * Title of the modal that explains API keys before the user turns API access on
       */
      title: 'Acceso a la API',
      /**
       * Paragraph of the API access modal saying what an API key does
       */
      what: 'Con el acceso a la API puede crear claves de API que permiten a programas externos interactuar con naito Wallet.',
      /**
       * Paragraph of the API access modal saying that the key is shown once and is as sensitive as the wallets it reaches
       */
      secret:
        'Quien tenga una de sus claves de API puede leer o escribir en las carteras que haya seleccionado. ¡Es tan delicada como su contraseña!',
      /**
       * Paragraph of the API access modal saying what revoking a key does, and that a wallet's key changing cuts the API key off it
       */
      revoke:
        'Revocar una clave de API reemplaza las claves de las carteras suyas a las que llegaba, para mantener sus datos seguros. Cuando la clave de una cartera cambia por cualquier otro motivo, sus claves de API pierden el acceso a ella y necesita crear otras nuevas.',
      /**
       * Warning of the API access modal about wallets other users shared with the current user, whose keys only their owner can change
       */
      trust:
        'Si se filtra una clave de API que llega a una cartera compartida con usted, revóquela y pida a su propietario que use "Reemplazar clave" en la ventana de compartir de la cartera. Si no, los datos pasados y futuros están en riesgo.',
      /**
       * Label of the button that closes the API access modal without turning API access on
       */
      leaveOff: 'Dejar desactivado',
      /**
       * Label of the button that turns API access on, in the API access modal
       */
      confirm: 'Activar',
    },
    apiKeyCreateModal: {
      /**
       * Warning in the modal creating an API key, against scammers asking for a key
       */
      warning:
        'El soporte de naito Wallet nunca le pedirá que cree una clave de API. Créela solo si sabe lo que hace. No se la dé nunca a una persona o un programa en los que no confíe, ya que puede ver, y posiblemente editar, todas las carteras que haya seleccionado.',
      /**
       * Title of the modal creating an API key
       */
      title: 'Crear clave de API',
      /**
       * Label of the field naming an API key
       */
      name: 'Nombre',
      /**
       * Hint under the field naming an API key
       */
      nameHint: 'Solo usted lo ve, para distinguir sus claves',
      /**
       * Heading of the list of wallets an API key can reach, in the modal creating one
       */
      wallets: 'Carteras',
      /**
       * Hint under the heading of the wallets an API key can reach. The access level of a wallet can't be higher than the user's own
       */
      walletsHint: 'Elija qué carteras puede ver o editar la clave',
      /**
       * Label of the button that creates the API key
       */
      create: 'Crear',
      /**
       * Title of the error toast when creating an API key failed
       */
      failed: 'No se pudo crear la clave de API',
    },
    apiKeyShownModal: {
      /**
       * Title of the modal showing a newly created API key
       */
      title: 'Su nueva clave de API',
      /**
       * Paragraph of the modal showing a new API key, saying it is never shown again
       */
      once: 'Cópiela ahora. No podrá volver a verla una vez que cierre.',
    },
    apiKeyWalletBadge: {
      /**
       * Tooltip of the badge of a wallet an API key can read but not change, on the API keys page
       */
      read: 'Esta clave puede ver la cartera, pero no cambiarla',
      /**
       * Tooltip of the badge of a wallet an API key can read and change, on the API keys page
       */
      write: 'Esta clave puede ver y cambiar la cartera',
      /**
       * Tooltip of the badge of a wallet an API key can no longer reach, because the wallet's key was replaced, on the API keys page
       */
      lostTooltip:
        'Esta clave perdió la cartera cuando se reemplazó su clave. Cree una clave nueva para volver a acceder a ella',
    },
    apiKeyRevokeModal: {
      /**
       * Title of the modal revoking an API key
       */
      title: 'Revocar clave de API',
      /**
       * Paragraph of the revoke modal saying what revoking does
       */
      warning: 'La clave deja de funcionar de inmediato.',
      /**
       * Title of the revoke modal when the user turns API access off, which revokes every API key
       */
      allTitle: 'Desactivar el acceso a la API',
      /**
       * Paragraph of the revoke modal when the user turns API access off, saying that every API key is revoked
       */
      allWarning:
        'Todas sus claves de API se revocan y dejan de funcionar de inmediato.',
      /**
       * Paragraph of the revoke modal introducing the list of wallets the user owns whose keys are replaced, so a copy of the API key can't open their new rows
       */
      rotates:
        'También reemplazamos las claves de estas carteras, para que quien conociera la clave de API no pueda leer lo que añada a partir de ahora:',
      /**
       * Paragraph of the revoke modal for an account without paid time, which can't replace wallet keys. The key is only deleted
       */
      unpaid:
        'Sin tiempo pagado no podemos reemplazar las claves de las carteras a las que llegaba, así que quien la copió aún puede leer sus filas nuevas si las consigue por otra vía. Solo eliminamos la clave.',
      /**
       * Paragraph of the revoke modal introducing the list of wallets others shared with the user, which the API key reached
       */
      shared:
        'Solo sus propietarios pueden reemplazar las claves de estas carteras. Si la clave de API se filtró, pídales que usen "Reemplazar clave" en la ventana de compartir de:',
      /**
       * Shown in the revoke modal while the wallets are still loading
       */
      blockedSyncing: 'Esperando a que se carguen sus carteras…',
      /**
       * Shown in the revoke modal on a device that isn't trusted, which can't change wallet keys
       */
      blockedUntrusted:
        'Cambiar las claves de las carteras requiere un dispositivo de confianza. Revoque la clave desde uno.',
      /**
       * Shown in the revoke modal while offline
       */
      blockedOffline: 'Necesita conexión para revocar una clave.',
      /**
       * Shown in the revoke modal when one of the wallets is being rotated or can't be changed right now
       */
      blockedUnavailable:
        'Una de estas carteras no se puede cambiar ahora mismo. Inténtelo de nuevo cuando esté disponible.',
      /**
       * Progress of the revoke modal while it changes a wallet's key. {name} is the wallet's name, {current} and {total} count the wallets
       */
      rotating: 'Cambiando la clave de {name} ({current}/{total})…',
      /**
       * Progress of the revoke modal while it deletes the API keys
       */
      deleting: 'Eliminando las claves…',
      /**
       * Label of the button that revokes the API key
       */
      revoke: 'Revocar',
      /**
       * Label of the button that revokes every API key and turns API access off
       */
      allRevoke: 'Desactivar',
      /**
       * Title of the error toast when revoking failed. Confirming again continues where it stopped
       */
      failed: 'No se pudo revocar la clave de API',
    },
    settingsBackupModal: {
      android: {
        /**
         * Title of the modal that explains Android backups before the user turns them on, in the Android app
         */
        title: 'Copia de seguridad de Google',
        /**
         * Paragraph of the Android backup modal saying when Android backs up and how the user gets the data back
         */
        what: 'Android copia los datos de esta app en su cuenta de Google una vez al día aproximadamente, mientras el teléfono carga con Wi-Fi. Un teléfono nuevo con la misma cuenta de Google los restaura al configurarlo.',
        /**
         * Paragraph of the Android backup modal saying that Google alone decides how the backup is encrypted, and pointing the user to Google's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'Google controla cómo se guarda y cifra la copia, y quién puede leerla. Lea cómo funciona en {help} antes de activarla.',
        /**
         * Text of the link to Google's help page about Android backups, in the Android backup modal's encryption paragraph
         */
        help: 'las páginas de ayuda de Google',
        /**
         * Warning of the Android backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'Confía esta copia a Google y al bloqueo de su pantalla. Queda fuera de nuestros términos del servicio y política de privacidad: se aplican los términos de Google, y nosotros no podemos verla, eliminarla ni restaurarla.',
        /**
         * Note of the Android backup modal for phones without Google services, such as custom Android versions, which may send backups to another service
         */
        otherServices:
          'Los teléfonos sin servicios de Google pueden hacer la copia en otro servicio, con el cifrado propio de ese servicio.',
      },
      ios: {
        /**
         * Title of the modal that explains iCloud backups before the user turns them on, in the iOS app
         */
        title: 'Copia de seguridad de iCloud',
        /**
         * Paragraph of the iCloud backup modal saying when iOS backs up and how the user gets the data back. iOS also puts the data in backups made with a computer
         */
        what: 'Su dispositivo copia los datos de esta app en iCloud una vez al día aproximadamente, mientras carga con Wi-Fi y la pantalla bloqueada, y en las copias hechas con un ordenador. Un dispositivo nuevo con el mismo ID de Apple los restaura al configurarlo.',
        /**
         * Paragraph of the iCloud backup modal saying that Apple alone decides how the backup is encrypted, and pointing the user to Apple's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'Apple controla cómo se guarda y cifra la copia, y quién puede leerla. Lea cómo funciona en {help} antes de activarla.',
        /**
         * Text of the link to Apple's help page about iCloud data security, in the iCloud backup modal's encryption paragraph
         */
        help: 'las páginas de ayuda de Apple',
        /**
         * Warning of the iCloud backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'Confía esta copia a Apple y a su ID de Apple. Queda fuera de nuestros términos del servicio y política de privacidad: se aplican los términos de Apple, y nosotros no podemos verla, eliminarla ni restaurarla.',
      },
      /**
       * Paragraph of the backup modal saying what the backup holds. The app stores wallets on the phone without its own end-to-end encryption, and never stores the password or the keys
       */
      contents:
        'La copia contiene sus carteras tal como las guarda este dispositivo, sin el cifrado de extremo a extremo de naito Wallet. No contiene su contraseña ni sus claves, así que tras restaurarla aún necesita su contraseña para desbloquear su cuenta.',
      /**
       * Button of the backup modal that turns backups on
       */
      confirm: 'Activar copias',
    },
    settingsPreferences: {
      /**
       * Title of the menu section that allows setting display preferences for the current device
       */
      preferences: 'Preferencias',
      /**
       * Label of the setting that blurs every amount the app shows, so nobody next to the user can read them
       */
      hideAmounts: 'Ocultar importes',
      backup: {
        /**
         * Label of the setting, in the Android app, that lets Android copy the app's data to the user's Google account, so a new phone can restore it. Turning it on opens a modal explaining it first
         */
        android: 'Copia de Google',
        /**
         * Label of the setting, in the iOS app, that lets iOS copy the app's data to the user's iCloud, so a new iPhone or iPad can restore it. Turning it on opens a modal explaining it first
         */
        ios: 'Copia de iCloud',
      },
      /**
       * Label of the setting that sets the locale used specifically to display numbers
       */
      numberLocale: 'Formato regional de números',
      /**
       * Option of the number locale preference that formats numbers like the interface language does
       */
      defaultNumberLocale: 'Predeterminado',
    },
    depositModal: {
      /**
       * Label of the field in the top-up modal choosing between a one-time and an automatic top-up
       */
      type: 'Tipo',
      oneTime: {
        /**
         * Option of the deposit type field for a single payment
         */
        label: 'Recarga única',
        /**
         * Shown under the option of the deposit type field for a single payment
         */
        description: 'Pague los meses que quiera. Nada se renueva.',
      },
      recurring: {
        /**
         * Option of the deposit type field for a payment repeated automatically
         */
        label: 'Recarga automática',
        /**
         * Shown under the option of the deposit type field for a payment repeated automatically
         */
        description:
          'Paga de nuevo en el intervalo que elija. Cancele cuando quiera.',
      },
      /**
       * Label of the field in the deposit modal where the user enters how much to pay for a one-time deposit
       */
      amount: 'Importe',
      /**
       * Label of the select in the deposit modal choosing how many months pass between the payments of a recurring deposit
       */
      interval: 'Intervalo',
      /**
       * Shown under the amount of a one-time deposit, above the day the paid time will end after the deposit. The time the amount pays for, such as "3 months", is interpolated as {added}
       */
      newExpiration: '+{added}, pagado hasta:',
      /**
       * Shown under the interval of a recurring deposit, above the amount each payment charges. The day of the second payment is interpolated as {date}
       */
      amountBilled: 'Se cobra ahora, próximo el {date}:',
      method: {
        /**
         * Label of the field in the deposit modal choosing how to pay
         */
        title: 'Método',
        iban: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'IBAN',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pague a un IBAN con una transferencia bancaria SEPA',
        },
        twint: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'TWINT',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pague con TWINT en Suiza',
        },
        visa: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Visa',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pagar con Visa',
        },
        mastercard: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pagar con Mastercard',
        },
        'american-express': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'American Express',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pagar con American Express',
        },
        alipay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Alipay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pagar con Alipay',
        },
        'wechat-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'WeChat Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pagar con WeChat Pay',
        },
        btcpay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'BTCPay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pague en criptomonedas con Bitcoin',
        },
        cash: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'Efectivo por correo',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Envíenos efectivo físico en CHF o EUR por correo',
        },
      },
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when it can't make automatic top-ups
       */
      noRecurring: 'No admite recargas automáticas',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when the amount is below the minimum it takes because of its fees. The minimum, such as "CHF 10.00", is interpolated as {min}
       */
      hasMinimum: 'Mínimo de {min} por las comisiones',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when this server isn't set up to take it
       */
      unavailable: 'No disponible',
      acceptTerms: {
        /**
         * Label of the checkbox in the deposit modal accepting the Payment Policy and giving up the EU right of withdrawal. We credit the payment as soon as it arrives, so the user can't withdraw afterwards
         *
         * A link to the Payment Policy, named "payment terms", is interpolated as {terms}
         */
        base: 'Acepto las {terms} y pido que mi pago se acredite de inmediato, lo que pone fin a mi derecho de desistimiento',
        /**
         * Name of the link to the Payment Policy, interpolated in the label of the deposit modal checkbox that starts with "I accept the payment terms"
         */
        terms: 'condiciones de pago',
      },
      /**
       * Label of the button that starts the deposit, where the name of the selected payment method is interpolated as {method}
       */
      proceed: 'Continuar con {method}',
      /**
       * Title of the error notification shown when starting a deposit failed
       */
      payFailed: 'No se pudo iniciar el pago',
      /**
       * Shown full screen while the browser loads the payment provider's page
       */
      redirecting: 'Llevándole a la página de pago…',
    },
    depositResult: {
      /**
       * Shown when coming back from the payment provider after the payment failed or the user cancelled it
       */
      failed: 'El pago falló o se canceló. No se cobró nada.',
      /**
       * Shown while waiting for the payment provider to confirm the payment
       */
      waiting: 'Esperando la confirmación del pago…',
      /**
       * Shown once the payment was added to the account
       */
      credited: 'Pago recibido. ¡Gracias!',
      /**
       * Shown when the payment provider didn't confirm the payment within two minutes
       */
      timeout:
        'El pago aún no está confirmado. Si se realizó, aparecerá más tarde en su cuenta.',
      /**
       * Shown when we couldn't check whether the payment arrived, for example because the server was unreachable. The payment itself may have gone through
       */
      error:
        'No pudimos comprobar el pago. Si se realizó, aparecerá más tarde en su cuenta.',
      /**
       * Shown when coming back from the Bitcoin payment page. We credit the payment once the Bitcoin network confirms it, which usually takes up to an hour
       */
      btcpay:
        'Su pago aparecerá en su cuenta cuando la red Bitcoin lo confirme, normalmente en menos de una hora.',
      /**
       * Label of the button that opens the print dialog, where the user can save the payment confirmation as a PDF
       */
      save: 'Guardar como PDF',
      receipt: {
        /**
         * Shown under the notice when the app couldn't confirm a payment made on a payment provider's page, such as by card or TWINT. {support} is a link to the support form, with the text of `support`
         */
        base: 'Por motivos técnicos, no podrá obtener un recibo más tarde en la app. Si necesita uno, pídalo a {support}.',
        /**
         * Text of the link to the support form, inside `base`
         */
        support: 'nuestro soporte',
      },
      /**
       * Title of the printed payment confirmation
       */
      printName: 'Confirmación de pago de naito Wallet',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'Confirmación de pago de naito Wallet {date}',
    },
    depositConfirmation: {
      /**
       * Label of the code identifying the payment, shown on the payment confirmation
       */
      transactionId: 'ID de transacción',
      /**
       * Label of the date and time the payment was received
       */
      date: 'Fecha',
      /**
       * Label of the amount paid, in Swiss Francs
       */
      amount: 'Importe',
      /**
       * Label of the price of one month of subscription when the user paid
       */
      monthlyPrice: 'Precio por mes',
      /**
       * Label of how much subscription time the payment adds, such as "3 months"
       */
      time: 'Tiempo pagado',
      /**
       * Label of how often an automatic top-up charges the user again
       */
      renews: 'Se renueva',
      /**
       * How often an automatic top-up charges the user again. {interval} is a duration, such as "3 months"
       */
      renewsEvery: 'Cada {interval}',
      /**
       * Label of the dates the payment pays for
       */
      period: 'Periodo pagado',
      /**
       * The dates the payment pays for. {from} and {to} are dates
       */
      periodRange: '{from} a {to}',
      /**
       * Label of who received the payment: name, postal address and email
       */
      payee: 'Pagado a',
    },
  },
  iosShortcuts: {
    addPayment: {
      /**
       * Name of the Shortcuts action that records a payment without opening the app, typically run by an automation when the user pays with a card in Apple Wallet
       */
      title: 'Añadir pago',
      /**
       * Description of the Shortcuts action that records a payment without opening the app
       */
      description: 'Registra un pago en naito Wallet sin abrir la app.',
    },
    reviewPayment: {
      /**
       * Name of the Shortcuts action that opens the app with a new record filled in from a payment, for the user to check and save
       */
      title: 'Revisar pago',
      /**
       * Description of the Shortcuts action that opens the app with a new record filled in from a payment
       */
      description:
        'Abre naito Wallet con su pago ya rellenado para que lo edite o valide.',
    },
    parameters: {
      /**
       * Label of the Shortcuts actions' field for the amount paid
       */
      amount: 'Importe',
      /**
       * Label of the Shortcuts actions' field for the currency of the amount paid
       */
      currency: 'Moneda',
      /**
       * Label of the Shortcuts actions' field for the shop or person paid
       */
      merchant: 'Comercio',
      /**
       * Label of the Shortcuts actions' field for the name of the card paid with, as Apple Wallet gives it
       */
      card: 'Tarjeta',
      /**
       * Label of the Shortcuts actions' field for the app account the payment is recorded in. Also the name Shortcuts gives to this kind of value
       */
      account: 'Cuenta',
    },
    accounts: {
      /**
       * Choice of the account field that lets the user pick the account in the app instead
       */
      other: 'Otra',
      /**
       * Name shown for an account an automation was set up with, which the app no longer lists, for example because it was deleted
       */
      unknown: 'Cuenta desconocida',
    },
  },
} as const
