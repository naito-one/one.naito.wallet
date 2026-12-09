export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'Local-first, verschlüsselte Geldverwaltung',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'Darf nicht leer sein',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: 'Muss mit „{field}“ übereinstimmen',
    /**
     * Message for a string that is too short. The minimum number of characters is interpolated as {min}
     */
    minLength: 'Mind. {min} Zeichen',
    /**
     * Message for a string that is too long. The maximum number of characters is interpolated as {max}
     */
    maxLength: 'Max. {max} Zeichen',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'Muss eine Zahl sein',
    /**
     * Generic message for validating a field that counts something, so it has to be a whole number of at least 1
     */
    count: 'Muss eine ganze Zahl ab 1 sein',
    /**
     * Generic message for validating a field that has to be a number above zero, such as an exchange rate
     */
    positive: 'Muss eine Zahl über 0 sein',
  },
  errors: {
    /**
     * Shown when signing up with a username another account already has
     */
    usernameTaken:
      'Dieser Benutzername ist schon vergeben. Erzeugen Sie einen anderen.',
    /**
     * Shown when a client makes too many signup, login or username requests in a short time, so the server refuses more for a while
     */
    tooManyRequests:
      'Zu viele Versuche. Versuchen Sie es in ein paar Minuten erneut.',
    /**
     * Shown when signing up without an invite link on a server that only takes accounts with one
     */
    registrationClosed:
      'Dieser Server nimmt neue Konten nur über einen Einladungslink an. Fragen Sie die Administration nach einem.',
    /**
     * Shown when signing up with an invite link that was already used, has expired, or was made for another username
     */
    inviteInvalid:
      'Dieser Einladungslink wurde schon verwendet, ist abgelaufen oder gehört zu einem anderen Benutzernamen. Fragen Sie nach einem neuen.',
    /**
     * Shown when cancelling a Bitcoin top-up whose payment was already sent
     */
    depositPaying:
      'Diese Zahlung ist unterwegs. Sie wird Ihrem Konto gutgeschrieben, sobald sie bestätigt ist.',
    /**
     * Shown when logging in with a username that has no account, or with the wrong password
     */
    wrongCredentials: 'Benutzername oder Passwort falsch',
    /**
     * Shown when the server has no account for a user, such as the one a greeting link introduces
     */
    userNotFound: 'Dieses Nutzerkonto existiert nicht',
    /**
     * Shown when another session of the same user is changing the keys of a wallet. Only one session can change them at a time
     */
    rotationHeldElsewhere:
      'Eine andere Sitzung ändert gerade die Schlüssel dieses Wallets',
    /**
     * Shown when the password typed to unlock the session or to change the password is not the user's current password
     */
    wrongPassword: 'Falsches Passwort',
    /**
     * Shown when the user opens a greeting link they created themselves. A greeting link introduces a user to someone else
     */
    greetingIntroducesYou: 'Dieser Begrüßungslink stellt Sie vor',
    /**
     * Shown when the keys the server holds for the user a greeting link introduces are not the keys in the link. The server may be lying, so the user can't be trusted
     */
    greetingKeysMismatch:
      'Die Schlüssel, die der Server für diese Person speichert, passen nicht zum Begrüßungslink, daher sind sie nicht vertrauenswürdig',
    /**
     * Shown when the keys the server holds for a user were not signed by that user. The server may be lying, so the user can't be trusted
     */
    publishedKeysInvalid:
      'Die Schlüssel, die der Server für diese Person speichert, sind nicht von ihr signiert, daher sind sie nicht vertrauenswürdig',
    /**
     * Shown when a known user's keys are no longer the ones the current user verified, because they changed their password or the server is lying. {nickname} is the name the current user gave them
     */
    peerKeysChanged:
      'Die Schlüssel von {nickname} haben sich seit Ihrer Prüfung geändert. Prüfen Sie sie erneut mit einem neuen Begrüßungslink.',
    /**
     * Shown as a warning in the password change form and the modals that share, unshare or rotate wallets while the account has no time paid, and as an error when the server refuses one of these changes for that reason. The grace period after the paid time ends doesn't count
     */
    paymentRequired:
      'Wallets teilen und Ihr Passwort ändern erfordern Laufzeit auf Ihrem Konto.',
    /**
     * Shown when the code the user typed to prove the account to support doesn't have the shape of one
     */
    proofCodeMalformed:
      'Das ist kein Code vom Support. Kopieren Sie ihn erneut aus Ihrem Ticket.',
    /**
     * Shown when the code the user typed to prove the account to support was already used by another account
     */
    proofCodeTaken:
      'Dieser Code wurde schon verwendet. Fragen Sie den Support nach einem neuen.',
    /**
     * Shown when a request could not reach the server
     */
    network:
      'Server nicht erreichbar. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.',
    /**
     * Shown for any error without a more precise message, such as a bug
     */
    unknown: 'Etwas ist schiefgelaufen',
  },
  general: {
    debts: {
      /**
       * What a debt where the user lent money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      lent: '{payee} schuldet mir',
      /**
       * What a debt where the user borrowed money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      borrowed: 'Ich schulde {payee}',
      /**
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: 'Beglichen',
    },
    openBetaToast: {
      /**
       * Title of the toast shown after signing up or logging in during the open beta
       */
      title: 'Sie sind Teil der offenen Beta!',
      /**
       * Body of the toast shown after signing up or logging in during the open beta. The feedback button is a square icon button at the top of the screen, which opens the support page. {date} is when the open beta ends
       */
      description:
        'Bis {date} freuen wir uns über Fehlermeldungen und Kommentare über den Feedback-Button oben links. Viel Spaß mit Naito Wallet!',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'Naito Wallet {version} ist da',
      description: {
        /**
         * Body of the update toast in the Android app downloaded from GitHub
         */
        github:
          'Laden Sie die neue APK von GitHub herunter, um die App zu aktualisieren.',
        /**
         * Body of the update toast in the Android app installed from Google Play
         */
        google: 'Aktualisieren Sie die App in Google Play.',
        /**
         * Body of the update toast in the iOS app
         */
        apple: 'Aktualisieren Sie die App im App Store.',
      },
      /**
       * Button of the update toast in the Android app downloaded from GitHub, which opens the release's page on GitHub
       */
      download: 'Herunterladen',
      /**
       * Button of the update toast in the store apps, which opens the app's page in the store
       */
      update: 'Aktualisieren',
    },
    seatToast: {
      /**
       * Title of the toast shown once after signing up, to one of the first accounts of the open beta, which got free months
       */
      title: 'Danke, dass Sie zu unseren ersten Tester:innen gehören!',
      /**
       * Body of the toast shown once after signing up, to one of the first accounts of the open beta. {n} is how many months the account got for free
       */
      description:
        'Als Dankeschön ist Ihr Konto {n} Monat kostenlos. | Als Dankeschön ist Ihr Konto {n} Monate kostenlos.',
    },
    /**
     * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip: 'So teilen Sie ein Wallet sicher: Sichere Kanäle',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'Naito Wallet verschlüsselt Ihre Daten in Ihrem Browser und braucht daher JavaScript. Bitte aktivieren Sie es für diese Seite.',
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: 'Weitere Aktionen',
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee:
      'Auch die andere Buchung von „{payee}“ auf „{category}“ setzen? | Auch die {count} anderen Buchungen von „{payee}“ auf „{category}“ setzen?',
    /**
     * Button accepting the offer to give the picked category to the other records of the same payee
     */
    acceptSamePayee: 'Ja',
    /**
     * Button dismissing the offer to give the picked category to the other records of the same payee
     */
    declineSamePayee: 'Nein',
    offlineTrialEnded: {
      /**
       * Title of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      title: 'Ihre Testphase ohne Konto ist beendet',
      /**
       * Body of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      description:
        'Erstellen Sie ein Konto oder melden Sie sich an, um Naito Wallet weiter zu nutzen. Ihre Wallets ziehen in Ihr Konto um, oder Sie sichern sie und hören auf, die App zu nutzen.',
    },
    /**
     * Label of the button that exports every wallet this device holds, one file each. Shown in the unlock modal, where it needs no password, on the paywall of the Android and iOS apps, and on their login and signup pages once their trial without an account ended
     */
    recoverData: 'Meine Daten sichern',
    /**
     * How long the free trial of the subscription lasts, on the paywall of the store apps. {n} is a number of days
     */
    freeTrial: '{n} Tag gratis | {n} Tage gratis',
    recurrences: {
      /**
       * How often a planned payment repeats, in the recurrence field of the record form and in the list of planned payments. {n} is the number of days between two payments
       */
      daily: 'Jeden Tag | Alle {n} Tage',
      /**
       * How often a planned payment repeats. {n} is the number of weeks between two payments
       */
      weekly: 'Jede Woche | Alle {n} Wochen',
      /**
       * How often a planned payment repeats. {n} is the number of months between two payments
       */
      monthly: 'Jeden Monat | Alle {n} Monate',
      /**
       * How often a planned payment repeats. {n} is the number of years between two payments
       */
      yearly: 'Jedes Jahr | Alle {n} Jahre',
      /**
       * A weekly recurrence and its days. {every} is a text like "Every 2 weeks", {days} a list of weekday names like "Monday and Wednesday"
       */
      onWeekdays: '{every} am {days}',
      /**
       * A monthly recurrence and the day of the month it pays on. {every} is a text like "Every 2 months"
       */
      onDay: '{every} am {day}.',
      /**
       * A monthly recurrence starting on the 29th or 30th. It pays on the last day of the months too short to have that day. {every} is a text like "Every 2 months"
       */
      onDayOrLast: '{every} am {day}. oder am letzten Tag kürzerer Monate',
      /**
       * A monthly recurrence starting on the 31st. It pays on the last day of every month. {every} is a text like "Every 2 months"
       */
      onLastDay: '{every} am letzten Tag',
      onWeekOfMonth: {
        /**
         * A monthly recurrence paying on the first given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        first: '{every} am ersten {weekday}',
        /**
         * A monthly recurrence paying on the second given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        second: '{every} am zweiten {weekday}',
        /**
         * A monthly recurrence paying on the third given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        third: '{every} am dritten {weekday}',
        /**
         * A monthly recurrence paying on the fourth given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        fourth: '{every} am vierten {weekday}',
        /**
         * A monthly recurrence paying on the last given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        last: '{every} am letzten {weekday}',
      },
      /**
       * A recurrence that ends on a date. {schedule} is a text like "Every month on day 15", {date} the last date that can have a payment
       */
      until: '{schedule}, bis {date}',
      /**
       * A recurrence that ends after a number of payments. {schedule} is a text like "Every month on day 15", {n} the number of payments
       */
      count: '{schedule}, einmal | {schedule}, {n} Mal',
      /**
       * Shown in place of the recurrence of a planned payment that happens only once
       */
      once: 'Einmalig',
    },
    /**
     * Shown in place of the category of a record or a planned payment whose category this device does not hold
     */
    unknownCategory: 'Unbekannte Kategorie',
    /**
     * Shown in place of various dates and numbers that we don't know or can't parse
     */
    unknown: '?',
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
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: 'Ihre Änderungen werden noch gespeichert',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        'Ihre letzten Änderungen sind noch nicht auf diesem Gerät gespeichert. Warten Sie einen Moment und verlassen Sie die Seite dann erneut.',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet and writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'Das Speichern Ihrer Änderungen auf diesem Gerät schlägt immer wieder fehl. Ihre letzten Änderungen existieren nur in diesem Tab, und beim Schließen gehen sie verloren.',
    },
    /**
     * Label of the buttons that open the window to delete the account and keep its wallets on this device
     */
    switchOffline: 'Zur Offline-Version wechseln',
    storeOtherAccount: {
      /**
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      title: 'Dieses Abo gehört zu einem anderen Konto',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      description:
        'Ihr Store-Konto bezahlt bereits ein anderes Naito-Wallet-Konto. Melden Sie sich bei diesem Konto an oder abonnieren Sie mit einem anderen Store-Konto.',
    },
    accountDeletion: {
      /**
       * Item of the list of warnings in the modals that delete the account, saying everyone the user shared their wallets with is asked whether to delete them or keep a copy
       */
      shared:
        'Alle, mit denen Sie Wallets geteilt haben, werden gefragt, ob sie diese löschen oder eine Kopie behalten möchten.',
      /**
       * Item of the list of warnings in the modals that delete the account, saying the paid time left on the account is not refunded
       */
      paidTime: 'Die verbleibende Laufzeit Ihres Kontos geht verloren.',
      /**
       * Label of the text field in the modals that delete the account, where the user types their username, interpolated as {username}, to enable the button
       */
      confirmUsername:
        'Geben Sie zur Bestätigung „{username}“ in das Feld unten ein',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'Konto konnte nicht gelöscht werden',
      cardNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        title: 'Ihre Karte ist möglicherweise noch gespeichert',
        /**
         * Description of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        description:
          'Ihr Konto ist gelöscht, aber wir konnten die für Ihre wiederkehrende Zahlung gespeicherte Karte nicht löschen. Wir versuchen es weiter. Kontaktieren Sie uns, wenn Sie sichergehen möchten, dass sie nie wieder belastet wird.',
      },
      subscriptionNotCancelled: {
        /**
         * Title of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        title: 'Ihr Abo verlängert sich möglicherweise noch',
        /**
         * Description of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        description:
          'Ihr Konto ist gelöscht, aber Google Play hat Ihr Abo nicht gekündigt. Wir versuchen es weiter. Kündigen Sie es in Google Play, um sicherzugehen, dass es sich nie verlängert.',
      },
      /**
       * Item of the list of warnings in the modals that delete the account, shown when the account has an App Store subscription, which we can't cancel for the user
       */
      appleSubscription:
        'Das Löschen Ihres Kontos kündigt Ihr App-Store-Abo nicht. Kündigen Sie es zuerst in den Einstellungen Ihres Geräts.',
    },
    accountDeleted: {
      /**
       * Title of the toast shown when this device found its account deleted, such as after a year without payment, and kept the wallets as wallets without an account
       */
      title: 'Ihr Konto existiert nicht mehr',
      /**
       * Description of the toast shown when this device found its account deleted and kept the wallets as wallets without an account
       */
      description:
        'Sie nutzen jetzt die Offline-Version. Ihre Wallets wurden auf diesem Gerät behalten.',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'Sie wurden abgemeldet',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'Diese Sitzung wurde von einem anderen Gerät beendet oder ist abgelaufen. Melden Sie sich erneut an, um fortzufahren.',
    },
    changesRefused: {
      /**
       * Title of the toast shown when the server refused some of the user's changes for good, such as an edit to a wallet they may only read. The changes were discarded and will not be retried
       */
      title: 'Einige Änderungen wurden nicht gespeichert',
      /**
       * Description of the toast shown when the server refused some of the user's changes for good. {n} is how many changes were discarded
       */
      description:
        'Der Server hat eine Ihrer Änderungen abgelehnt, daher wurde sie verworfen. | Der Server hat {n} Ihrer Änderungen abgelehnt, daher wurden sie verworfen.',
    },
    appUpdate: {
      /**
       * Title of the toast shown once a new version of the app has been downloaded in the background. It stays until the user reloads or dismisses it
       */
      title: 'Neue Version bereit!',
      /**
       * Description of the toast offering the new version. Reloading switches every open tab of the app to it at once
       */
      description: 'Neu laden, um sie zu nutzen.',
      /**
       * Button of the new version toast that reloads the app into the new version
       */
      reload: 'Neu laden',
      /**
       * Link at the end of the new version toast's description that opens the list of changes on the Naito One website, in a new tab
       */
      changelog: 'Das ist neu',
    },
    clockAhead: {
      /**
       * Title of the toast shown while the server refuses the user's changes because the date and time of their device are ahead of the server's. It stays until the clock is correct
       */
      title: 'Die Uhr Ihres Geräts geht vor',
      /**
       * Description of the toast shown while the device's clock is ahead of the server's. The changes stay on the device and are saved once the clock is correct
       */
      description:
        'Änderungen auf diesem Gerät können erst gespeichert werden, wenn Datum und Uhrzeit stimmen.',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: 'Dieses Wallet existiert nicht',
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description:
        'Es wurde vielleicht gelöscht, oder der Link ist falsch. Öffnen Sie es stattdessen über die Liste Ihrer Wallets.',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: 'Diese Schuld existiert nicht',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        'Sie wurde vielleicht gelöscht, oder der Link ist falsch. Öffnen Sie sie stattdessen über die Liste der Schulden des Wallets.',
    },
    plannedNotFound: {
      /**
       * Title of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      title: 'Diese geplante Zahlung existiert nicht',
      /**
       * Description of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      description:
        'Sie wurde vielleicht gelöscht, oder der Link ist falsch. Öffnen Sie sie stattdessen über die Liste der geplanten Zahlungen des Wallets.',
    },
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'Suchen',
    /**
     * Option of a filter that leaves every item in the list
     */
    all: 'Alle',
    sorts: {
      /**
       * Option ordering a list by name, from A to Z
       */
      name: 'Nach Name',
      /**
       * Option ordering a list newest first
       */
      recent: 'Neueste zuerst',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Abbrechen',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the Naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      'Übernehmen Sie nur, wenn das andere Gerät verloren ist. Falls es noch rotiert, warten Sie lieber. Beim Übernehmen bleibt nur, was dieses Gerät hält, plus was es noch auf dem Server öffnen kann. Änderungen, die nur das andere Gerät hält, gehen endgültig verloren. {more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      'Mir ist klar, dass Änderungen, die nur das andere Gerät hält, und bereits rotierte Zeilen, die dieses Gerät nicht hält, endgültig verloren gehen',
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: 'Schließen',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: 'Teilen',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: 'Entziehen',
    /**
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
     */
    delete: 'Löschen',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: 'Verlassen',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: 'Vergessen',
    accessLevel: {
      /**
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'Darf lesen',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Darf schreiben',
    },
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: 'Bestätigen',
    /**
     * Label of every button that goes back one step: the button of the greeting page and the tooltip of the back button in a wallet's header
     */
    back: 'Zurück',
    /**
     * Tooltip and accessible name of the button that opens and closes the sidebar of a wallet
     */
    toggleSidebar: 'Seitenleiste ein-/ausblenden',
    /**
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'Mehr erfahren',
    /**
     * Tooltip of every link to the Naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'Bekannte Nutzer:innen prüfen',
    /**
     * Tooltip of the link to the Naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'Schlüsselrotationen',
    /**
     * Tooltip of the link to the Naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'Keine Passwortwiederherstellung',
    /**
     * Name of the link to the Naito One Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: 'Nutzungsbedingungen',
    /**
     * Name of the link to the Naito One Privacy Policy, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    privacyPolicy: 'Datenschutzerklärung',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'Wallet „{name}“',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'Keine Buchungen vorhanden.',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'Wallet erstellen',
    /**
     * Shown in place of the name of an import template the user didn't name, with the name of the sheet it reads as {sheet}
     */
    unnamedTemplate: 'Unbenannte Vorlage ({sheet})',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'Konto erstellen',
    /**
     * Tooltip of the buttons that open the modal creating an account: the one at the end of the accounts page and the one on a wallet's overview
     */
    createAccountTooltip:
      'Einen Ort hinzufügen, an dem Ihr Geld liegt, etwa ein Bankkonto oder Bargeld',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: 'Konto bearbeiten',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: 'Label erstellen',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: 'Label bearbeiten',
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: 'Kategorie erstellen',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'Kategorie bearbeiten',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: 'Schuld erstellen',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: 'Schuld bearbeiten',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: 'Buchung erstellen',
    /**
     * Label of every button that creates a planned payment: the floating button of the planned payments page, and the title and submit button of the modal it opens
     */
    createPlanned: 'Geplante Zahlung erstellen',
    /**
     * Tooltip of the buttons that create a record, a debt or a planned payment. Shown while they are disabled because the wallet has no account yet
     */
    requiresAccount:
      'Erstellen Sie zuerst Ihr erstes Konto, bevor Sie Buchungen hinzufügen',
    /**
     * Shown in the record list in place of the category of a transfer between two of the wallet's accounts, and used as the name of the wallet's transfers category when a wallet is created
     */
    transfer: 'Umbuchung',
    /**
     * Shown in the record list in place of the category of a transfer to or from somewhere the wallet does not track
     */
    transferOutside: 'Externe Umbuchung',
    /**
     * Option offered on both sides of a transfer, standing for somewhere the wallet does not track, so that money can be moved in from or out to it
     */
    outside: 'Extern',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title of the modal it opens
     */
    editRecord: 'Buchung bearbeiten',
    /**
     * Label of the button that saves changes to an existing record
     */
    saveRecord: 'Buchung speichern',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'Buchung hinzufügen',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'Name',
    /**
     * Label of the currency field of every form that has one: the wallet and account forms
     */
    currency: 'Währung',
    /**
     * Label of the currency field of the wallet forms. The wallet's totals are shown in this currency, converting the accounts in other currencies
     */
    mainCurrency: 'Hauptwährung',
    /**
     * Description under the main currency field of the wallet forms
     */
    mainCurrencyDescription:
      'Währung, in der Summen, Schulden und Statistiken angezeigt werden. Jederzeit änderbar. Konten können unabhängig davon in beliebigen Währungen geführt werden',
    /**
     * Warning in the forms importing a file whose accounts are in several currencies, listed as {currencies}. An account in a currency new to the wallet is converted one to one until the user sets its exchange rate
     */
    checkRates:
      'Diese Datei enthält Konten in {currencies}. Prüfen Sie nach dem Import den Wechselkurs jedes Kontos.',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: 'Farbe',
    /**
     * Label of the field naming who the money went to or came from, in the record and debt forms
     */
    payee: 'Empfänger:in',
    /**
     * Label of the free text field describing a record or a debt
     */
    description: 'Beschreibung',
    /**
     * Label of the amount field of the record and debt forms. A negative amount is money spent and a positive one is money received
     */
    amount: 'Betrag',
    /**
     * Label of the account field of the record and debt forms
     */
    account: 'Konto',
    /**
     * Label of the date field of the debt forms
     */
    date: 'Datum',
    /**
     * Label of the category field of a record, and title of the category picker
     */
    category: 'Kategorie',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'Labels',
    /**
     * Shown in the dropdown of a labels field when it has no label to list. The wallet may have no labels, or the search may match no label
     */
    noLabels: 'Keine Labels',
    /**
     * Shown in place of the value of a field the user has not picked anything for yet
     */
    choose: 'Auswählen…',
    /**
     * Title of the error notification shown when the payments that have come due could not be recorded
     */
    materialiseFailed: 'Fällige Zahlungen konnten nicht gebucht werden',
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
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
        /**
         * Tooltip of the link to the Naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
         *
         * Check official documentation name in the corresponding language
         */
        trustTooltip: 'Vertrauenswürdige und nicht vertrauenswürdige Geräte',
        /**
         * Shown under the trust checkbox in the login and signup forms when it is checked and locked, because the wallets created on this device without an account move to the account
         */
        trustForced:
          'Nötig, um die bereits auf diesem Gerät vorhandenen Wallets zu behalten, die in Ihr Konto umziehen.',
      },
      /**
       * Label of the button on the login page that opens the documentation about what the user can still do without their password. No one can reset the password, so it must not read like a password reset
       */
      recoveryOptions: 'Wiederherstellungsoptionen',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Konto erstellen',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Offline ohne Konto nutzen',
      /**
       * Title of the error notification shown when logging in or unlocking fails. Its description says why
       */
      failed: 'Anmeldung fehlgeschlagen',
    },
    signup: {
      /**
       * Title of the signup page, shown above the signup form. Also the label of the form's submit button, and of the button opening the signup page under the offer on the subscription page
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
        generate: 'Anderen erzeugen',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'Wird erzeugt...',
        /**
         * Shown under the username field in the signup form
         */
        saveUsername:
          'Speichern Sie ihn zusammen mit Ihrem Passwort. Sie brauchen beides zur Anmeldung.',
        /**
         * Label of the checkbox in the signup form and in the password change form confirming the user understands that nobody can recover their data if they forget their password
         *
         * A link to the Naito Wallet documentation about it, named "Learn more", is interpolated as {more}
         */
        noRecovery:
          'Mir ist klar, dass niemand meine Daten wiederherstellen kann, wenn ich mein Passwort vergesse. {more}',
        /**
         * Label of the checkbox in the signup form accepting the Terms of Service and the Privacy Policy
         *
         * A link to the Terms of Service, named "Terms of Service", is interpolated as {terms}, and a link to the Privacy Policy, named "Privacy Policy", as {privacy}
         */
        acceptTerms:
          'Ich habe die {terms} und die {privacy} gelesen und akzeptiere sie',
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Vorhandenes Konto nutzen',
      /**
       * Title of the error notification shown when creating the account fails. Its description says why
       */
      failed: 'Registrierung fehlgeschlagen',
      /**
       * Title of the error notification shown when the server could not generate a username for the signup form. Its description says why
       */
      generateFailed: 'Benutzername konnte nicht erzeugt werden',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'Start',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip:
        'Ein neues leeres Wallet erstellen, das nur Sie lesen können',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'Noch kein Wallet. Erstellen Sie Ihr erstes!',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Geteiltes Wallet',
      /**
       * Name given to the copy made when duplicating a wallet, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (Kopie)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'Duplizieren fehlgeschlagen',
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: 'Teilen',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'Ihr Begrüßungslink',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'Erzeugen Sie einen teilbaren Link, damit andere Ihre Identität prüfen und Wallets mit Ihnen teilen können',
        /**
         * Shown above the nickname field to explain where it will be seen and what it defaults to
         */
        hint: 'Der Name, den andere sehen, wenn sie Ihren Link öffnen. Standardmäßig Ihr Benutzername',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'Spitzname',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'Link erhalten',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip:
          'Einen Link und QR-Code erstellen, der Sie unter diesem Spitznamen vorstellt',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'Bekannte Nutzer:innen',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'Nutzer:innen, deren Identität Sie zuvor geprüft haben',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'Noch niemand. Öffnen Sie den Begrüßungslink einer Person, um sie hinzuzufügen, oder scannen Sie unten ihren QR-Code.',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Nutzer:in per QR-Code hinzufügen',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'Die Kamera öffnen, um den Begrüßungs-QR-Code einer Person zu scannen, die bei Ihnen ist',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Begrüßung',
      /**
       * Shown under the title of the greeting page when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'Sie haben diese Person bereits geprüft',
      /**
       * Shown under the title of the greeting page when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'Eine Person stellt sich vor als: „{nickname}“',
      /**
       * Shown under the title of the greeting page when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'Eine Person, die Sie zuvor geprüft haben, stellt sich vor als: „{nickname}“',
      /**
       * Shown under the title of the greeting page when the greeting link cannot be read
       */
      damaged: 'Dieser Begrüßungslink ist unvollständig oder beschädigt',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'Früherer Eintrag für dieselbe Person',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'Ihr Spitzname für sie',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'Ihr neuer Spitzname für sie',
      /**
       * Label of the button that stores a new known user
       */
      add: 'Zu bekannten Nutzer:innen hinzufügen',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip:
        'Diese Person prüfen und zu Ihren bekannten Nutzer:innen hinzufügen',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'Bekannte Person aktualisieren',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip:
        'Die neuen Schlüssel dieser Person prüfen und ihren Eintrag ersetzen',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'Person geprüft',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription:
        'Spitzname: „{nickname}“ (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'Prüfung fehlgeschlagen',
    },
    subscription: {
      /**
       * Title of the page where the user pays for their account, also shown as label in the nav
       */
      subscription: 'Abo',
      paymentsOff: {
        /**
         * Title of the alert on the subscription page when the server the app syncs with takes no payments, such as a self-hosted one
         */
        title: 'Zahlungen sind aus',
        /**
         * Text of the alert on the subscription page when the server takes no payments. Its accounts never expire, so the offer below is greyed out
         */
        description:
          'Dieser Server nimmt keine Zahlungen an. Seine Konten laufen nicht ab.',
      },
      /**
       * Subtitle of the subscription page
       */
      description: 'Laufzeit zu Ihrem Konto hinzufügen',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'Nicht mehr zahlen und Ihr Konto löschen. Ihre Wallets bleiben auf diesem Gerät',
      status: {
        /**
         * Heading of the state of the user's account on the subscription page
         */
        title: 'Status',
        /**
         * State of an account that never paid
         */
        never: 'Keine Laufzeit übrig',
        /**
         * State of an account that never expires and has nothing to pay
         */
        lifetime: 'Läuft nie ab',
        /**
         * State of an account with paid time left, where the last paid day is interpolated as {date}
         */
        paidUntil: 'Bezahlt bis {date}',
        /**
         * State of an account whose paid time ended, where the day it ended is interpolated as {date}. Also shown during the grace period, while the account still syncs
         */
        expiredOn: 'Laufzeit endete am {date}',
      },
      /**
       * Tooltip of the button next to the account's state on the subscription page. The button opens the list of the user's automatic top-ups and pending payments
       */
      pending: 'Automatische und ausstehende Aufladungen anzeigen',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'Ihre Aufladungen konnten nicht geladen werden',
      managedInStore: {
        /**
         * Alert on the subscription page of the website, when the account pays through a Google Play subscription
         */
        google:
          'Ihr Abo verlängert sich über Google Play. Verwalten oder kündigen Sie es in der Google-Play-App.',
        /**
         * Alert on the subscription page of the website, when the account pays through an App Store subscription
         */
        apple:
          'Ihr Abo verlängert sich über den App Store. Verwalten oder kündigen Sie es in den Einstellungen Ihres Geräts.',
      },
      offer: {
        /**
         * Shown right after the monthly price of the subscription, such as "CHF 3"
         */
        perMonth: '/Monat',
        /**
         * Label of the button that opens the top-up modal. Also the title of that modal, and the action of the notice shown at the top of every page
         */
        addTime: 'Laufzeit hinzufügen',
        manage: {
          /**
           * Label of the button that opens the Google Play page where the user manages or cancels their subscription
           */
          google: 'In Google Play verwalten',
          /**
           * Label of the button that opens the App Store page where the user manages or cancels their subscription
           */
          apple: 'Im App Store verwalten',
        },
      },
    },
    paywall: {
      /**
       * Title of the page of the Android and iOS apps that sells the subscription, shown after signup and whenever the account has no paid time
       */
      paywall: 'Abonnieren',
      /**
       * Label of the button on the paywall that opens the modal deleting the user's account
       */
      deleteAccount: 'Konto löschen',
      /**
       * Name of the link to the Naito One Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: 'Nutzungsbedingungen',
      /**
       * Name of the link to the Naito One Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'Datenschutzerklärung',
      /**
       * Name of the link to the Naito One Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'Store-Abo-Richtlinie',
      /**
       * Name of the link to the Naito One support page, at the bottom of the paywall
       */
      support: 'Support',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'Einstellungen',
      links: {
        /**
         * Heading of the section of the settings page that lists the pages of the Naito One website: documentation, support and legal documents
         */
        title: 'Hilfe und Rechtliches',
        /**
         * Name of the link to the Naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'Dokumentation',
        /**
         * Name of the link to the Naito One support page, in the list of links on the settings page
         */
        support: 'Support',
        /**
         * Name of the link to the Naito One Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'Zahlungsrichtlinie',
        /**
         * Name of the link to the Naito One Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'Store-Abo-Richtlinie',
        /**
         * Name of the link to the Naito One legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
         *
         * Check official document name in the corresponding language
         */
        legalNotice: 'Impressum',
      },
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'Passwort ändern',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'Beim Ändern Ihres Passworts werden alle Ihre Wallets neu verschlüsselt. Sie müssen allen, die ein Wallet mit Ihnen teilen, neue Begrüßungslinks senden, damit sie wieder Zugriff erhalten',
        form: {
          /**
           * Label of the current password field in the change password form
           */
          password: 'Aktuelles Passwort',
          /**
           * Label of the new password field in the change password form
           */
          newPassword: 'Neues Passwort',
          /**
           * Label of the new password confirmation field in the change password form
           */
          confirmNewPassword: 'Neues Passwort bestätigen',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            'Mir ist klar, dass ich bei Verlust dieses Geräts während der Passwortrotation den Zugriff auf alle meine Daten verliere, selbst wenn ich meine Passwörter kenne, es sei denn, ein anderes vertrauenswürdiges Gerät hält die Daten offline. Eine unterbrochene Rotation lässt sich immer fortsetzen.',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'Zum Ändern Ihres Passworts brauchen Sie eine Sitzung auf einem vertrauenswürdigen Gerät. Melden Sie sich erneut an und vertrauen Sie diesem Gerät.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'Der Schlüssel eines Wallets wird gerade rotiert. Warten Sie, bis das fertig ist, bevor Sie Ihr Passwort ändern.',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}:',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'Ihre Kontoschlüssel werden ersetzt...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: '„{name}“ bekommt einen neuen Schlüssel...',
        /**
         * Progress shown while the rotation of a wallet another device started is taken over, before the password changes, where the name of the wallet is interpolated as {name}
         */
        takingOver: 'Schlüsselrotation von „{name}“ wird übernommen...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'Passwort geändert',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'Passwort konnte nicht geändert werden',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'Ihre Wallets konnten keine neuen Schlüssel erhalten, neuer Versuch',
        confirm: {
          /**
           * Title of the modal shown before the password changes, asking the user to confirm everything the key rotations need, such as who keeps access to the wallets they own
           */
          title: 'Passwortänderung bestätigen',
          /**
           * Title of the same modal while the password changes and the wallets get new keys, which needs nothing from the user
           */
          changing: 'Ihr Passwort wird geändert',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'Alle, die angehakt bleiben, erhalten mit Ihren neuen Schlüsseln wieder Zugriff auf Ihre Wallets. Prüfen Sie Version und Prüfdatum jeder Person. Entspricht eine nicht der Version, die Sie geprüft haben, entfernen Sie den Haken: Sie verliert den Zugriff, und Sie können sie später mit einem Begrüßungslink erneut prüfen und das Wallet wieder mit ihr teilen. {more}',
          /**
           * Paragraph of the confirmation modal naming the wallets another device started giving a new key and never finished, whose rotation the password change takes over. The quoted names of the wallets are interpolated as {names}
           */
          takeOver:
            'Ein anderes Gerät hat begonnen, die Schlüssel von {names} zu rotieren, und ist nicht fertig geworden. Beim Ändern Ihres Passworts wird diese Rotation zuerst übernommen.',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            'Ein anderes Gerät rotiert die Schlüssel der Wallets {ids}, und dieses Gerät speichert sie nicht. Sie bleiben gesperrt, bis jenes Gerät fertig ist.',
        },
      },
      deleteAccount: {
        /**
         * Label of the button on the settings page that opens the modal confirming the deletion of the account
         */
        title: 'Konto löschen',
        /**
         * Tooltip of the button that opens the modal confirming the deletion of the account
         */
        description:
          'Ein Fenster öffnen, um das Löschen Ihres Kontos und aller Wallets, die Sie besitzen, zu bestätigen, mit der Möglichkeit, sie vorher zu exportieren.',
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': 'Übersicht',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': 'Konten',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: 'Noch keine Konten. Erstellen Sie Ihr erstes!',
      /**
       * Shown in place of the list when the wallet has accounts but none matches the search
       */
      noMatch: 'Kein Konto passt.',
      /**
       * Option ordering the accounts by their current balance, highest first
       */
      sortBalance: 'Nach Kontostand',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'Buchungen',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'Statistiken',
      tabs: {
        /**
         * Label of the tab of the statistics page showing what the wallet holds and how that moved over the period
         */
        balance: 'Kontostand',
        /**
         * Label of the tab of the statistics page showing what the planned payments of the period ahead come to
         */
        projections: 'Prognose',
        /**
         * Label of the tab of the statistics page showing what came in and what went out over the period
         */
        cashFlow: 'Cashflow',
        /**
         * Label of the tab of the statistics page showing where the money of the period went
         */
        expenses: 'Ausgaben',
        /**
         * Label of the tab of the statistics page showing the figures of the period as tables
         */
        reports: 'Berichte',
      },
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'Geplante Zahlungen',
      /**
       * Shown in place of the list when the wallet has no planned payment
       */
      empty: 'Dieses Wallet hat keine geplante Zahlung.',
      /**
       * Shown in place of the list when the wallet has planned payments but none matches the filter and the search
       */
      noMatch: 'Keine geplante Zahlung passt.',
      kinds: {
        /**
         * Option of the filter that leaves only the planned payments bringing money in
         */
        income: 'Einnahmen',
        /**
         * Option of the filter that leaves only the planned payments taking money out
         */
        expense: 'Ausgaben',
        /**
         * Option of the filter that leaves only the planned transfers
         */
        transfer: 'Umbuchungen',
      },
      /**
       * Option ordering the planned payments by when they next come round, soonest first
       */
      sortNext: 'Nach nächstem Datum',
      tabs: {
        /**
         * Tab of the planned payments that still have a payment to come or one waiting for the user's approval
         */
        active: 'Aktiv',
        /**
         * Tab of the planned payments whose schedule is over and that have no payment waiting for the user's approval
         */
        ended: 'Beendet',
      },
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has planned payments but none of them is active
         */
        active: 'Keine geplante Zahlung ist aktiv.',
        /**
         * Shown in place of the list when the wallet has planned payments but none of them has ended
         */
        ended: 'Keine geplante Zahlung ist beendet.',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Title of the page of one planned payment of a wallet
       */
      'wallets-walletId-planned-plannedId': 'Geplante Zahlung',
      /**
       * Label of the button turning one payment that has come due into a record
       */
      validate: 'Buchen',
      /**
       * Label of the button saying the user does not want one payment of a planned payment
       */
      dismiss: 'Diese Zahlung überspringen',
      /**
       * Label of the button that wants a skipped payment after all
       */
      restore: 'Überspringen aufheben',
      /**
       * Shown under the date of a payment the user said they do not want
       */
      dismissed: 'Übersprungen',
      /**
       * Shown under the date of the next payment, which has not come due yet
       */
      upcoming: 'Steht noch aus',
      /**
       * Shown under the date of a payment that has come due and is waiting for the user to confirm it
       */
      waiting: 'Wartet auf Ihre Bestätigung',
      /**
       * Title of the error notification shown when skipping a payment, or wanting it again, could not be stored
       */
      dismissFailed: 'Diese Zahlung konnte nicht geändert werden',
      /**
       * Tooltip of the button that ends the recurrence of a planned payment today, so it plans nothing more
       */
      archive: 'Archivieren',
      /**
       * Tooltip of the button on an archived planned payment that makes its recurrence never end again
       */
      unarchive: 'Archivierung aufheben',
      /**
       * Title of the error notification shown when archiving or unarchiving a planned payment could not be stored
       */
      archiveFailed: 'Diese geplante Zahlung konnte nicht archiviert werden',
      /**
       * Body of the modal confirming that a planned payment is archived
       */
      archiveWarning:
        'Die Wiederholung endet heute. Nach heute wird keine Zahlung mehr geplant, bereits gebuchte Zahlungen bleiben erhalten und ausstehende Zahlungen können weiter bestätigt werden.',
      /**
       * Body of the modal confirming that an archived planned payment is unarchived
       */
      unarchiveWarning:
        'Die Wiederholung hat kein Enddatum mehr, daher werden wieder Zahlungen geplant. Das kann viele neue Zahlungen erzeugen, die auf Bestätigung warten.',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': 'Schulden',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: 'Verliehen',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: 'Geliehen',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: 'Abgeschlossen',
      tabs: {
        /**
         * Tab of the debts that are still running, lent or borrowed
         */
        open: 'Offen',
        /**
         * Tab of the debts that are settled or were closed
         */
        closed: 'Abgeschlossen',
      },
      /**
       * Shown in place of the list when the wallet has no debt
       */
      empty: 'Dieses Wallet hat keine Schulden.',
      /**
       * Shown in place of the list when the wallet has debts but none matches the filter and the search
       */
      noMatch: 'Keine Schuld passt.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has debts but none of them is still running
         */
        open: 'Keine Schuld ist offen.',
        /**
         * Shown in place of the list when the wallet has debts but none of them is settled or closed
         */
        closed: 'Keine Schuld ist abgeschlossen.',
      },
      /**
       * Tooltip of the button at the end of the debts page that opens the modal creating a debt, while the wallet has an account
       */
      createTooltip:
        'Geliehenes oder verliehenes Geld im Blick behalten, bis es zurückgezahlt ist',
      /**
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt
       */
      fromNewRecord: 'Aus neuer Buchung',
      /**
       * Tooltip of the "From a new record" button of the modal opened by "Create debt"
       */
      fromNewRecordTooltip:
        'Das verliehene oder geliehene Geld jetzt buchen und dafür eine Schuld eröffnen',
      /**
       * Button of the modal opened by "Create debt". Goes to the list of records, where the user links one of them to a new debt
       */
      fromExistingRecord: 'Aus vorhandener Buchung',
      /**
       * Tooltip of the "From an existing record" button of the modal opened by "Create debt"
       */
      fromExistingRecordTooltip:
        'Eine bereits erfasste Buchung wählen und dafür eine Schuld eröffnen',
      /**
       * Title of the notification shown on the list of records after the user chose to create a debt from an existing record
       */
      pickRecordTitle: 'Buchung wählen',
      /**
       * Text of the notification shown on the list of records after the user chose to create a debt from an existing record. "Link to a debt" and "New debt" are the labels of the buttons in the record's form
       */
      pickRecordHelp:
        'Öffnen Sie die Buchung, mit der die Schuld beginnt, wählen Sie „Mit Schuld verknüpfen“, dann „Neue Schuld“.',
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': 'Schuld',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '({state})',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: 'Schuld erlassen',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: 'Schuld ignorieren',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: 'Schuld wieder öffnen',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        'Alle Buchungen der Schuld bleiben erhalten, aber sie wandert in den Bereich „Abgeschlossen“, obwohl sie nicht beglichen ist. Sie können sie später wieder öffnen.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'Die Schuld wandert zurück in den Bereich „Offen“.',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'Schuld konnte nicht geändert werden',
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'Kategorien',
      /**
       * Tooltip of the button at the end of the categories page that opens the modal creating a category
       */
      createTooltip:
        'Eine Kategorie hinzufügen, um Ihre Buchungen zu sortieren',
      /**
       * Shown in place of the tree when no category matches the search
       */
      noMatch: 'Keine Kategorie passt.',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'Labels',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: 'Noch kein Label. Erstellen Sie Ihr erstes!',
      /**
       * Shown in place of the list when the wallet has labels but none matches the search
       */
      noMatch: 'Kein Label passt.',
      /**
       * Tooltip of the button at the end of the labels page that opens the modal creating a label
       */
      createTooltip:
        'Ein Label hinzufügen, um Buchungen kategorieübergreifend zu markieren',
    },
    'wallets-walletId-import': {
      /**
       * Title of the page of a wallet that imports files into it and exports it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'Import/Export',
      /**
       * Heading of the import section
       */
      importTitle: 'Import',
      /**
       * Under the import heading, saying which files the dropzone takes
       */
      importDescription:
        'Buchungen aus Tabellen und anderen Geldverwaltungs-Apps in dieses Wallet übernehmen',
      /**
       * Info box at the top of the import page, pointing to the home page, where a wallet can be created from a file
       *
       * A link to the home page, named "home page", is interpolated as {home}
       */
      newWallet:
        'Um stattdessen als neues Wallet zu importieren, nutzen Sie das Fenster „Wallet erstellen“ auf der {home}.',
      /**
       * Name of the link to the home page, interpolated in the info box at the top of the import page
       */
      homePage: 'Startseite',
      /**
       * Heading of the export section
       */
      exportTitle: 'Export',
      /**
       * Under the export heading
       */
      exportDescription:
        'Dieses Wallet exportieren, um es zu sichern oder in einer anderen App zu nutzen',
      /**
       * Label of the button that opens the modal exporting the wallet to a file
       */
      exportWallet: 'Wallet exportieren',
      /**
       * Heading of the list of import templates
       */
      templatesTitle: 'Vorlagen',
      /**
       * Under the templates heading, explaining what a template is
       */
      templatesDescription:
        'Die App merkt sich, wie Sie eine Tabelle lesen, damit die nächste gleich aufgebaute Datei genauso gelesen wird. Vorlagen sind so gedacht, dass Sie sich nicht um sie kümmern müssen',
      /**
       * Tooltip of the button that renames a template, and title of the modal doing it
       */
      rename: 'Vorlage umbenennen',
      /**
       * Label of the button that saves the new name of a template
       */
      save: 'Speichern',
      /**
       * Title of the error notification shown when a template could not be renamed
       */
      templateFailed: 'Vorlage konnte nicht geändert werden',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'Bargeld',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'Anfangsbestand',
      /**
       * Label of the exchange rate field of an account in another currency than the wallet's main currency: what one unit of the account's currency, interpolated as {currency}, is worth in the main currency, interpolated as {main}
       */
      rate: 'Wert von 1 {currency} in {main}',
      /**
       * Description under the exchange rate field of the account form. Every account of the currency, interpolated as {currency}, shares one rate
       */
      rateDescription:
        'Jedes Konto in {currency} nutzt diesen Kurs, eine Änderung hier gilt also für alle',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription:
        'Gespeichert als Buchung in der Kategorie „Anpassungen“',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'Datum des Anfangsbestands',
      /**
       * Label of the field holding what the account holds at a moment the user picks, shown while editing an account
       */
      currentBalance: 'Aktueller Kontostand',
      /**
       * Description under the current balance field, explaining that stating one books a record under the "Adjustments" category and that leaving the field empty changes nothing
       */
      currentBalanceDescription:
        'Gleichen Sie den Kontostand mit Buchungen in „Anpassungen“ an den tatsächlichen aktuellen Stand an. Leer lassen, um ihn unverändert zu lassen',
      /**
       * Label of the field holding the moment the stated current balance is counted at, shown while editing an account
       */
      currentBalanceDate: 'Kontostand am',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: 'Konto konnte nicht gespeichert werden',
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server
       */
      busy: 'Synchronisiert',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'Offline',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server
       */
      online: 'Aktuell',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, but support lets it download for a while so the user can export their data. The changes made on this device don't upload
       */
      expired: 'Nur Lesen: keine Laufzeit übrig',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, so nothing downloads or uploads
       */
      suspended: 'Keine Synchronisierung: keine Laufzeit übrig',
      /**
       * Tooltip of the sync indicator in the header when the server refuses uploads because the storage of the user, or of the owner of a wallet shared with them, is full. Changes from the server still download
       */
      storageFull: 'Nur Lesen: Speicher voll',
      /**
       * Tooltip of the sync indicator in the header after sync hit an error that only a bug in the app explains. It stays until the app reloads
       */
      failed: 'Unerwarteter Fehler: Support kontaktieren',
    },
    categoryPicker: {
      /**
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: 'Kategorie wählen',
      /**
       * Label of the category button when several categories are picked, where {n} is how many
       */
      count: '{n} Kategorie | {n} Kategorien',
    },
    itemPicker: {
      /**
       * Label of a picker's button when several items are picked, where {n} is how many
       */
      count: '{n} ausgewählt | {n} ausgewählt',
      /**
       * Shown in a picker when no item matches the search
       */
      empty: 'Keine Treffer',
      /**
       * Button of a picker of several items that unpicks every picked item
       */
      clear: 'Leeren',
      /**
       * Button of a picker of several items that closes it once the user picked the items they want
       */
      done: 'Fertig',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'Symbol',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'Innerhalb von',
      /**
       * Option of the category form field choosing the parent category, which puts the category at the top level, under no other
       */
      noParent: 'Keine Kategorie',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'Das Wallet braucht diese Kategorie, sie lässt sich daher umbenennen, aber nicht löschen.',
      /**
       * Shown in the category form for the transfers category, whose name the record list does not show, so the user can change neither its name nor the fact it exists
       */
      named:
        'Das Wallet braucht diese Kategorie und die App benennt sie, daher lassen sich nur Farbe und Symbol ändern.',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'Kategorie konnte nicht gespeichert werden',
    },
    categoryIconPicker: {
      /**
       * Button of the category form that opens the list of icons to choose the category's icon from. The chosen icon is shown beside it
       */
      choose: 'Wählen',
      /**
       * Placeholder of the field searching the list of icons by their English name
       */
      search: 'Symbole auf Englisch suchen',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'Kategorie „{name}“ löschen?',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        'Alle Buchungen und geplanten Zahlungen darin müssen in eine andere Kategorie wechseln. Wählen Sie, wohin sie gehen.',
      /**
       * Label of the field choosing which category the records move to
       */
      destination: 'Verschieben nach',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'Kategorie konnte nicht gelöscht werden',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: 'Liste der Konten',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: 'Konten verwalten',
      filter: {
        /**
         * Tooltip of an account tile. Clicking narrows the page to that one account. Holding or Shift+clicking adds it to the accounts shown
         */
        only: 'Nur dieses Konto anzeigen, gedrückt halten oder Umschalt+Klick für mehrere',
        /**
         * Tooltip of the only account tile the page is narrowed to, and button replacing the new account button while the page is narrowed. Both widen the page back to every account
         */
        all: 'Alle Konten anzeigen',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'Letzte Buchungen',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'Buchungen der letzten',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: 'Alle Konten',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: 'Neue Buchung',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the box the user types text to look for in, on the records page
       */
      search: 'Empfänger:in oder Beschreibung suchen',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'Konten',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's categories
       */
      categories: 'Kategorien',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's labels
       */
      labels: 'Labels',
      /**
       * Accessible name of the control narrowing the records to money coming in or money going out
       */
      sign: 'Einnahmen oder Ausgaben',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which narrows to neither side. The records page starts on it
       */
      anySign: 'Beides',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records bringing money in
       */
      income: 'Einnahmen',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records taking money out
       */
      expense: 'Ausgaben',
      /**
       * Button of the records page filter putting every part of it but the span back to showing everything
       */
      clear: 'Leeren',
    },
    colorInput: {
      /**
       * Accessible name of the colour swatch of a colour field, which opens the colour picker
       */
      choose: 'Farbe wählen',
      /**
       * Tooltip of the button at the end of a colour field that empties it, so the default colour is used
       */
      clear: 'Standardfarbe verwenden',
    },
    currencyInput: {
      /**
       * Option of the field next to the currency picker, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} Dezimalstelle | {count} Dezimalstellen',
      /**
       * Accessible name of the field next to the currency picker, setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'Dezimalstellen',
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: '{currency} verwenden',
    },
    rateSearchButton: {
      /**
       * Tooltip and accessible name of the button next to an exchange rate field. It opens a web search for what one unit of {from} is worth in {to}
       */
      label: 'Kurs von {from} in {to} anonym nachschlagen',
    },
    recordFormModal: {
      /**
       * Title and submit button of the form when the new entry creates a debt and is a planned payment at the same time
       */
      createDebtAndPlanned: 'Schuld und geplante Zahlung erstellen',
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'Vom Konto',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'Auf Konto',
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'Erhaltener Betrag',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'Wechselkurs',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: 'Muss die andere Seite der Umbuchung sein',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'Lebensmittel AG',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'Monatseinkauf',
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'Datum und Uhrzeit',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: 'Buchung löschen',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'Diese Buchung wird auf jedem Gerät gelöscht, das dieses Wallet hält.',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'Beide Hälften dieser Umbuchung werden auf jedem Gerät gelöscht, das dieses Wallet hält.',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: 'Buchung konnte nicht gespeichert werden',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: 'Buchung konnte nicht gelöscht werden',
      /**
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: 'Art der Buchung wechseln',
      kinds: {
        /**
         * Option of the record form field choosing the kind of record, for money coming into the wallet
         */
        income: 'Einnahme',
        /**
         * Option of the record form field choosing the kind of record, for money going out of the wallet
         */
        expense: 'Ausgabe',
        /**
         * Option of the record form field choosing the kind of record, for money moving between two accounts, or in or out of the wallet without being earned or spent
         */
        transfer: 'Umbuchung',
      },
      /**
       * Option of the recurrence dropdown making an entry a normal one-time entry
       */
      oneTime: 'Einmalig',
      /**
       * Label of the field choosing the interval of a recurring entry
       */
      recurrence: 'Wiederholung',
      /**
       * Option of the recurrence dropdown opening the recurrence picker, to choose how often the entry repeats
       */
      chooseRecurrence: 'Wiederholung wählen',
      /**
       * Option of the recurrence dropdown of a recurring entry, opening the recurrence picker to change how often the entry repeats
       */
      editRecurrence: 'Wiederholung bearbeiten',
      recurrenceFromPlanned: {
        /**
         * Description under the recurrence field when editing a record created from a planned payment, whose recurrence and auto-validation can't be changed from the record
         *
         * A link to the planned payment's page is interpolated as {page}
         */
        base: 'Diese Buchung stammt von einer geplanten Zahlung. Ändern Sie Wiederholung und automatische Bestätigung auf {page}',
        /**
         * Name of the link to the page of the planned payment a record was created from, interpolated in the description under the recurrence field
         */
        page: 'der Seite der geplanten Zahlung',
      },
      /**
       * Label of the switch that lets each occurrence of a recurring payment become a record on its own once its date has passed
       */
      autoValidate: 'Automatisch bestätigen',
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'Startdatum und -uhrzeit',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        'Ein neues Startdatum muss nach allen bereits gebuchten Zahlungen liegen',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'Ungültiges Datum und Uhrzeit',
      /**
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'Dieses Startdatum kann nicht verwendet werden',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        'Das Verschieben des Startdatums plant alle Zahlungen danach neu, es muss daher nach der letzten bereits gebuchten Zahlung liegen. Bereits Gebuchtes wird nicht geändert.',
      /**
       * Label of the button that books the entry on a debt, and title of the modal listing the debts to pick from
       */
      linkDebt: 'Mit Schuld verknüpfen',
      /**
       * Tooltip of the disabled button that books the entry on a debt, shown when the entry is a transfer, which can't be booked on a debt
       */
      linkDebtTransfer:
        'Eine Umbuchung lässt sich nicht mit einer Schuld verknüpfen',
      /**
       * Label of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebt: 'Neue Schuld',
      /**
       * Tooltip of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebtTooltip:
        'Eine neue Schuld eröffnen und diesen Eintrag damit verknüpfen',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: 'Schuld mit: {name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: 'Von Schuld lösen',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'Geplante Zahlung bearbeiten',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'Diese Zahlung buchen',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'Dieses Datum liegt in der Vergangenheit',
      /**
       * Title of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedTitle: 'Ist der Kontostand aktuell?',
      /**
       * Paragraph of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedQuestion:
        'Ist diese Schuld schon im Kontostand berücksichtigt? Wenn nicht, ändert sich der Kontostand.',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt without changing the account's balance
       */
      alreadyCounted: 'Schon berücksichtigt',
      /**
       * Tooltip of the "Already counted" button of the modal asking whether the balance includes the debt
       */
      alreadyCountedTooltip:
        'Die Schuld speichern und den Kontostand unverändert lassen',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt and changes the account's balance by its amount
       */
      changeBalance: 'Kontostand ändern',
      /**
       * Tooltip of the "Change the balance" button of the modal asking whether the balance includes the debt
       */
      changeBalanceTooltip:
        'Die Schuld speichern und den Kontostand um ihren Betrag ändern',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        'Das gewählte Datum liegt in der Vergangenheit, daher wird dies als normale Buchung statt als geplante Zahlung erfasst. Brechen Sie ab, um das Datum zu ändern.',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'Diese geplante Zahlung wird auf jedem Gerät gelöscht, das dieses Wallet hält. Die Buchungen, die sie bereits erzeugt hat, bleiben erhalten.',
    },
    recordItem: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: 'Aus einer geplanten Zahlung',
    },
    recordRecurrenceModal: {
      /**
       * Title of the modal where the user chooses how often a planned payment repeats
       */
      title: 'Wiederholung',
      /**
       * Label of the row choosing how many days, weeks, months or years separate two payments, as in "Every 2 months"
       */
      every: 'Alle',
      periods: {
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few days, as in "Every 2 days"
         */
        daily: 'Tag | Tage',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few weeks, as in "Every 2 weeks"
         */
        weekly: 'Woche | Wochen',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few months, as in "Every 2 months"
         */
        monthly: 'Monat | Monate',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few years, as in "Every 2 years"
         */
        yearly: 'Jahr | Jahre',
      },
      /**
       * Label of the select choosing the weekdays of a weekly recurrence
       */
      weekdays: 'Am',
      /**
       * Option of a monthly recurrence paying on the day of the month of the start date. {day} is that day, like 15
       */
      sameDay: 'Jeden Monat am {day}.',
      sameWeekday: {
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the first given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        first: 'Jeden ersten {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the second given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        second: 'Jeden zweiten {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the third given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        third: 'Jeden dritten {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the fourth given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        fourth: 'Jeden vierten {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the last given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        last: 'Jeden letzten {weekday}',
      },
      /**
       * Label of the select choosing when the recurrence stops
       */
      ending: 'Endet',
      endings: {
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which never stops
         */
        never: 'Nie',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops on a date the user picks
         */
        until: 'An einem Datum',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops after a number of payments the user picks
         */
        count: 'Nach einigen Zahlungen',
      },
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the date of the last payment of a planned payment, included
       */
      until: 'Letzte Zahlung spätestens am',
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the number of payments of a planned payment, the first one included
       */
      count: 'Anzahl der Zahlungen',
      /**
       * Error shown in the recurrence modal when the date of the last payment of a planned payment comes before its start date
       */
      untilBeforeStart: 'Wählen Sie ein Datum nach dem Startdatum',
      /**
       * Button closing the recurrence modal and putting the chosen recurrence in the record form
       */
      done: 'Fertig',
    },
    plannedItem: {
      /**
       * Shown in place of the name of a planned payment that has none, which a one-off payment needs no description for
       */
      unnamed: 'Geplante Zahlung',
      /**
       * Shown in place of the recurrence of a planned payment that has no payment left to come
       */
      ended: 'Beendet',
      /**
       * Badge counting the payments of one planned payment that have come due and are waiting for the user to confirm them
       */
      waiting: '{n} wartend | {n} wartend',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'Sortieren',
    },
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'Abmelden?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'Beim Abmelden werden alle Wallets, Buchungen und eingereihten Änderungen von diesem Gerät gelöscht. Bei der nächsten Anmeldung ist nur verfügbar, was mit dem Server synchronisiert wurde.',
      /**
       * Warning in the logout modal for an account with no paid time, which the server deletes on a date interpolated as {date}. A button below it opens the window that switches to the offline version
       */
      deletion:
        'Ihr Konto ist nicht bezahlt und wird am {date} samt allen auf dem Server gespeicherten Wallets gelöscht. Um Ihre Wallets auf diesem Gerät zu behalten, wechseln Sie stattdessen zur Offline-Version.',
      rotating:
        'Der Schlüssel eines Wallets wird gerade auf diesem Gerät rotiert. Ein Abmelden jetzt würde es beschädigen. Es ließe sich nur wiederherstellen, wenn Sie ein anderes vertrauenswürdiges Gerät mit einer vollständigen Kopie dieses Wallets haben.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        '{count} Änderung wurde noch nicht hochgeladen und geht verloren. | {count} Änderungen wurden noch nicht hochgeladen und gehen verloren.',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'Sie haben keinen Zugriff mehr auf {count} Wallet, das noch auf diesem Gerät gespeichert ist und verloren geht. Sichern Sie vorher eine Kopie. | Sie haben keinen Zugriff mehr auf {count} Wallets, die noch auf diesem Gerät gespeichert sind und verloren gehen. Sichern Sie vorher Kopien.',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'Schlüsselrotation läuft...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'Schlüsselrotation wurde unterbrochen',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'Sie haben keinen Zugriff mehr auf dieses Wallet',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Schlüsselrotation läuft auf einem anderen Gerät...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'Geteilt von einer Person, die Sie nicht geprüft haben. Öffnen Sie einen Begrüßungslink von ihr, um es zu nutzen',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'Die Schlüssel der teilenden Person haben sich geändert. Prüfen Sie ihre Identität erneut mit einem neuen Begrüßungslink, um dieses Wallet zu nutzen',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          'Senden Sie der teilenden Person einen weiteren Begrüßungslink, damit sie Ihre neue Identität prüfen kann',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: 'Dieses Wallet öffnen',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: 'Dieses Wallet kann nicht geöffnet werden',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'Schlüsselrotation übernehmen',
        /**
         * Tooltip of the button that opens the modal to rename a wallet and change it's currency
         */
        edit: 'Bearbeiten',
        /**
         * Tooltip of the button that writes a wallet to a file the user downloads, and the label of that action in the overflow menu
         */
        export: 'Exportieren',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'Duplizieren',
        /**
         * Tooltip of the button that copies a wallet the user lost access to into a new one of their own, and the label of that action in the overflow menu
         */
        keepCopy: 'Kopie behalten',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'Mit Ihnen geteilt von „{nickname}“',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Erstellen',
      /**
       * Label of the button that submits the wallet creation form once a file was chosen, which fills the new wallet with what that file holds
       */
      import: 'Importieren',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'Wallet konnte nicht erstellt werden',
      /**
       * Title of the error notification shown when the wallet could not be filled with what the chosen file holds
       */
      importFailed: 'Datei konnte nicht importiert werden',
      /**
       * Heading of the section of the wallet creation form where a file fills the new wallet
       */
      importTitle: 'Import',
      /**
       * Description under the heading of the import section of the wallet creation form, saying what choosing a file is for
       */
      importDescription:
        'Von einer anderen Geldverwaltungs-App wechseln oder ein Backup wiederherstellen',
      /**
       * Name of the detected format of the chosen file, where the format is interpolated as {format} and the version of it the file was written in as {version}
       */
      formatVersion: '{format} (Version {version})',
      /**
       * Shown in the import box of the wallet creation form once a file is chosen, saying how many records it would add to the wallet. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '{count} Buchung | {count} Buchungen',
      /**
       * Shown in the import box of the wallet creation form once a spreadsheet is chosen, saying the user picks its rows on the next page
       */
      rowsLater:
        'Die zu importierenden Zeilen wählen Sie nach dem Erstellen des Wallets',
      /**
       * Tooltip of the button that forgets the chosen file, so another one can be chosen
       */
      clear: 'Andere Datei wählen',
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'Wallet exportieren',
      modes: {
        /**
         * Label of the tab of the export modal that exports everything in the wallet
         */
        all: 'Alles exportieren',
        /**
         * Label of the tab of the export modal that exports only the records a filter narrows the wallet to
         */
        filtered: 'Gefilterter Export',
      },
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'Wallet-Datei',
          /**
           * Under the wallet file choice of the export modal
           */
          description:
            'Ein vollständiges Backup, das die App wieder importieren kann',
        },
        csv: {
          /**
           * Label of the export modal's choice writing a CSV file, holding the records only
           */
          label: 'CSV',
          /**
           * Under the CSV choice of the export modal
           */
          description: 'Die Buchungen, zum Öffnen in einer Tabellenkalkulation',
        },
      },
      csvDescriptions: {
        /**
         * Paragraph of the export modal, shown when exporting every record of the wallet as CSV, saying what the file holds
         */
        all: 'Die Datei enthält jede Buchung in einer eigenen Zeile, mit Konto, Kategorie und Labels im Klartext. Verknüpfungen zu geplanten Zahlungen und Schulden gehen verloren.',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to as CSV, saying what the file holds
         */
        filtered:
          'Die Datei enthält die Buchungen, die Sie hier wählen, je eine pro Zeile, mit Konto, Kategorie und Labels im Klartext.',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'Die Datei enthält alles im Wallet: jede Buchung, geplante Zahlung, jedes Konto, jede Kategorie, jedes Label und jede Schuld.',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to, saying what the file holds
         */
        filtered:
          'Die Datei enthält die Buchungen, die Sie hier wählen, und alles, was sie nennen.',
      },
      /**
       * Warning at the top of the export modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the file may be incomplete
       */
      incomplete:
        'Dieses Gerät hält möglicherweise nicht alles von „{name}“ und konnte nicht laden, was fehlen könnte, daher ist die Datei eventuell unvollständig.',
      /**
       * Shown in the export modal in place of the number of records to export while the wallet is still being read
       */
      counting: 'Buchungen werden gezählt...',
      /**
       * Shown in the export modal, saying how many records the file would hold. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records:
        '{count} Buchung wird exportiert | {count} Buchungen werden exportiert',
      /**
       * Label of the button that saves the wallet to a file
       */
      export: 'Exportieren',
      /**
       * Title of the error notification shown when the wallet could not be written to a file
       */
      failed: 'Wallet konnte nicht exportiert werden',
    },
    importChooserModal: {
      /**
       * Title of the modal shown in the Android app when another app opens a file with it, through "Open with" or "Share"
       */
      title: 'Datei importieren',
      /**
       * Below the title of the modal asking which wallet to import a file into. The file's name is interpolated as {name}
       */
      description:
        'Wählen Sie das Wallet, in das „{name}“ importiert werden soll.',
      /**
       * Button below the list of wallets that creates a new wallet from the file
       */
      newWallet: 'Neues Wallet aus dieser Datei',
    },
    importDropzone: {
      /**
       * Label of the box where the user drops or chooses a file to import, in the wallet creation form and on the import page
       */
      label: 'Datei ablegen oder auswählen',
      /**
       * Shown in the file import box in place of its label while the chosen file is being read. Reading a file of years of records takes a moment
       */
      reading: 'Datei wird gelesen...',
    },
    importDropzoneNote: {
      /**
       * Shown under the file import box, listing every kind of file and app we read. The list is interpolated as {formats}. Each app is spelled the way the app spells its own name
       */
      formats: 'Unterstützte Formate: {formats}',
      /**
       * How an app we don't read a file from yet is named in the list of supported formats, where its name is interpolated as {format}
       */
      planned: '{format} (bald)',
      /**
       * Label of the link to the support page, shown under the file import box after the message saying the chosen file is of no format the app can read
       */
      support: 'Bitten Sie uns um Unterstützung',
      failures: {
        /**
         * Shown under the file import box when no format recognises the chosen file, followed by a link to the support page
         */
        unsupported: 'Dieses Dateiformat kennen wir noch nicht.',
        /**
         * Shown under the file import box when the chosen file was exported from a newer version of the app than this one
         */
        newerVersion:
          'Diese Datei stammt aus einer neueren Version der App. Aktualisieren Sie die App, um sie zu importieren',
        /**
         * Shown under the file import box when the chosen file is of a format we read, but damaged, so there is nothing we can take out of it
         */
        malformed: 'Diese Datei ist beschädigt und lässt sich nicht lesen',
        /**
         * Shown under the file import box when the chosen file is too large for the app to read at all
         */
        tooLarge: 'Diese Datei ist zu groß zum Lesen',
      },
    },
    importTemplateDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an import template. The name of the template is interpolated as {name}
       */
      title: 'Vorlage „{name}“ löschen?',
      /**
       * Paragraph of the modal saying what deleting an import template changes
       */
      deleting:
        'Frühere Entscheidungen dazu, wie ihre Dateien importiert werden, gehen verloren.',
      /**
       * Title of the error notification shown when deleting the import template fails
       */
      failed: 'Vorlage konnte nicht gelöscht werden',
    },
    importRowsModal: {
      /**
       * Title of the import modal, followed by the name of the current step once the chosen file is ready
       */
      title: 'Importassistent',
      /**
       * Shown above the columns of a spreadsheet exported by the Money Manager app, pointing to its backup file, which imports with more details. ".mmbak" is the extension of that file
       */
      moneyManagerBackup:
        'Diese Money-Manager-Tabelle enthält keine wiederkehrenden Buchungen und nicht, was eine Überweisung einem Konto in anderer Währung gutschreibt. Importieren Sie stattdessen die Backup-Datei (.mmbak), um alles zu behalten.',
      steps: {
        /**
         * Title of the import modal while the user says what each column of the file holds
         */
        columns: 'Spalten',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'Konten, Kategorien und Labels',
        /**
         * Title of the import modal while the user picks the rows to import
         */
        rows: 'Zeilen',
      },
      /**
       * Shown with a spinner when the import modal opens, while it gets the chosen file ready. Reading a template and the wallet's accounts, categories and labels can take a moment
       */
      preparing: 'Ihr Import wird vorbereitet...',
      /**
       * Name of the current step in the title of the import modal, followed by its position. The step name is interpolated as {step}, its number as {current} and the number of steps as {total}
       */
      stepNumber: '{step} ({current}/{total})',
      /**
       * Heading on the first step of the import modal, above the table where the user says what each column of the file holds
       */
      mappingTitle: 'Zuordnung',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'Tabellenblatt',
      /**
       * Shown under the columns when a template the user saved before reads this file
       */
      templateUsed: 'Mit einer Vorlage für Dateien wie diese gelesen.',
      skipped: {
        /**
         * Shown on the second step of the import modal when it opened there, because a template the user saved before read the columns
         */
        mapping:
          'Schritt 1 wurde übersprungen, weil eine Vorlage verwendet wurde.',
        /**
         * Shown on the third step of the import modal when it opened there, because a template the user saved before read the columns and every account, category and label
         */
        rows: 'Die Schritte 1 und 2 wurden übersprungen, weil eine Vorlage verwendet wurde.',
      },
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'Kategorien automatisch wählen',
      /**
       * Under the switch picking categories automatically
       */
      autoCategoriseDescription:
        'Aus den Kategorien, die Sie früher für denselben Empfänger genutzt haben, dann aus Stichwörtern. Übriges eingehendes Geld geht in „Einkommen“, oder in „Rückerstattungen“, wenn es wie ein Kauf aussieht, und übriges ausgehendes Geld in „Fehlend“.',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns:
        'Wählen Sie eine Spalte mit dem Datum und eine mit dem Betrag.',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'Importiertes Konto',
      /**
       * Label of the field naming the template saved with the import
       */
      templateName: 'Eigener Vorlagenname',
      /**
       * Under the template name field
       */
      templateNameDescription: 'Optional, um sie später wiederzuerkennen',
      /**
       * Shown when some picked rows have no category, because the wallet has no "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      uncategorised:
        'Kategorie für {count} Zeile wählen | Kategorie für {count} Zeilen wählen',
      /**
       * Label of the button going back one step
       */
      back: 'Zurück',
      /**
       * Label of the button going to the next step
       */
      next: 'Weiter',
      /**
       * Label of the button importing the picked rows. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      import: '{count} Zeile importieren | {count} Zeilen importieren',
      /**
       * Title of the notification shown once the rows are imported. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '{count} Zeile importiert | {count} Zeilen importiert',
      /**
       * Title of the error notification shown when the file could not be read or imported
       */
      failed: 'Datei konnte nicht importiert werden',
      /**
       * Title of the error notification shown when the rows were imported, but remembering how the file was read for next time failed
       */
      templateFailed:
        'Wie diese Datei gelesen wurde, konnte nicht gespeichert werden',
      /**
       * Title of the confirmation shown when the user closes the import modal before importing
       */
      discardTitle: 'Import verwerfen?',
      /**
       * Body of the confirmation shown when the user closes the import modal before importing
       */
      discardDescription:
        'Die Spalten, die Zuordnung und die Zeilen, die Sie für diese Datei gewählt haben, gehen verloren.',
      /**
       * Button of the confirmation that closes it and returns to the import modal
       */
      keepImporting: 'Weiter importieren',
      /**
       * Button of the confirmation that closes the import modal without importing
       */
      discard: 'Verwerfen',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Categorised, Missing, Warnings and Skipped are the names of the tabs
       */
      rowsDescription:
        'Jede Zeile außer den übersprungenen wird importiert. Wir haben überall eine Kategorie gewählt, wo es ging, den Rest können Sie jetzt oder später korrigieren. Prüfen Sie vor dem Import unter „Warnungen“ auffällige Zeilen und unter „Übersprungen“ Zeilen, die wir versehentlich ausgelassen haben.',
    },
    importColumns: {
      /**
       * Above the columns of the file
       */
      description:
        'Wir haben versucht, die besten Einstellungen automatisch zu wählen. Prüfen Sie, ob die Spalten richtig zugeordnet sind. Spalten, die auf „Ignorieren“ stehen, werden nicht importiert.',
      /**
       * Shown above a column whose file has no header, with the column's position as {position}
       */
      column: 'Spalte {position}',
      roles: {
        ignore: 'Ignorieren',
        date: 'Datum',
        amount: 'Betrag',
        credit: 'Geld rein',
        debit: 'Geld raus',
        payee: 'Empfänger:in',
        description: 'Beschreibung',
        account: 'Konto',
        category: 'Kategorie',
        subcategory: 'Unterkategorie',
        labels: 'Labels',
        currency: 'Währung',
        kind: 'Einnahme oder Ausgabe',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'Einlesen',
      /**
       * Heading above the switches that find the payee in the description and pick a category for each row
       */
      smartImportTitle: 'Optionen für den smarten Import',
      /**
       * Label of the field holding which row of the file names the columns
       */
      header: 'Kopfzeilen',
      /**
       * Label of the field picking in which order the file writes dates
       */
      dateOrder: 'Datumsformat',
      dateOrders: {
        dmy: 'Tag zuerst (03.11.2026)',
        mdy: 'Monat zuerst (11/03/2026)',
        ymd: 'Jahr zuerst (2026-11-03)',
      },
      /**
       * Label of the field picking which mark separates the cents in the file's amounts
       */
      decimal: 'Zahlenformat',
      decimals: {
        dot: 'Punkt (1,234.50)',
        comma: 'Komma (1.234,50)',
      },
      /**
       * Label of the switch that reads the payee out of the description and removes card numbers and references from it
       */
      cleanText: 'Empfänger:in von der Beschreibung trennen',
      /**
       * Under the switch finding the payee
       */
      cleanTextDescription:
        'Verschiebt den Händler ins Empfängerfeld. Entfernt außerdem Kartennummern, Referenzen und Daten aus der Beschreibung. Ist die Option aus, wird die oben gewählte Rohspalte als Beschreibung genutzt und der Empfänger bleibt leer.',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'Wir haben versucht, automatisch vorhandenen Elementen zuzuordnen. Prüfen Sie, ob die Elemente richtig zugeordnet sind. Gibt es sie nicht, können Sie festlegen, dass neue erstellt werden.',
      /**
       * Heading of the accounts the file names
       */
      accounts: 'Konten',
      /**
       * Heading of the categories the file names
       */
      categories: 'Kategorien',
      /**
       * Heading of the labels the file names
       */
      labels: 'Labels',
      /**
       * Shown in place of an account name, for the rows of a file that names no account
       */
      unnamedAccount: 'Zeilen ohne Konto',
      /**
       * Choice that creates the value in the wallet
       */
      create: 'Erstellen',
      /**
       * Choice that leaves the value out. An ignored category leaves the row to the automatic categories
       */
      ignore: 'Ignorieren',
    },
    importRows: {
      tabs: {
        categorised: 'Kategorisiert',
        missing: 'Fehlend',
        warnings: 'Warnungen',
        skipped: 'Übersprungen',
      },
      hints: {
        categorised:
          'Diese haben wir aus Ihren früheren Buchungen und aus Stichwörtern gewählt. Ändern Sie alle, die falsch aussehen.',
        missing:
          'Sobald Sie eine Kategorie wählen, verschwindet die Zeile aus dieser Liste. Um es später zu tun, filtern Sie die Buchungsseite nach der Kategorie „Fehlend“.',
        warnings:
          'Prüfen Sie den Grund bei jeder Zeile und entfernen Sie die, die Sie nicht importieren möchten.',
        skipped: 'Fügen Sie hinzu, was Sie möchten, außer unlesbaren Zeilen.',
      },
      empty: {
        categorised: 'Noch keine zu importierende Zeile hat eine Kategorie.',
        missing: 'Jede zu importierende Zeile hat eine Kategorie!',
        warnings: 'Keine zu importierende Zeile braucht einen zweiten Blick!',
        skipped: 'Jede Zeile wird importiert!',
      },
      /**
       * Shown with a celebration icon under the last row of a long list
       */
      end: 'Das war die letzte!',
      /**
       * Label of the button adding every row of the skipped tab to the import
       */
      addAll: 'Alle zum Import hinzufügen',
      /**
       * Label of the button removing every row of the selected tab from the import
       */
      removeAll: 'Alle aus dem Import entfernen',
      /**
       * Accessible name of the checkbox picking a row
       */
      check: 'Diese Zeile importieren',
      /**
       * Shown in place of the date of a row whose date could not be read
       */
      noDate: 'Kein Datum',
      statuses: {
        duplicate: 'Mögliches Duplikat',
        imported: 'Existiert bereits',
        deleted: 'Früher gelöscht',
        unreadable: 'Unlesbar',
      },
      /**
       * Badge on a row dated in the future, imported as a planned payment that becomes a record on its date
       */
      planned: 'Geplant',
      /**
       * Badge on a row whose currency is not its account's
       */
      otherCurrency: 'Andere Währung',
      /**
       * Tooltip of the badge on a row whose currency is not its account's
       */
      currencyMismatch:
        'Die Währung aus der Datei passt nicht zur Währung des Kontos. Der Wert wird unverändert importiert und könnte falsch sein.',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Wallet bearbeiten',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Speichern',
      /**
       * Label of the field shown when the user changes the main currency of a wallet: what one unit of the new main currency, interpolated as {currency}, is worth in the previous one, interpolated as {previous}
       */
      rate: 'Wert von 1 {currency} in {previous}',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'Wallet konnte nicht umbenannt werden',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy made by duplicating a wallet would be incomplete
       */
      title: 'Unvollständiges Wallet duplizieren?',
      /**
       * Paragraph of the duplicate modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the copy may be incomplete
       */
      incomplete:
        'Dieses Gerät hält möglicherweise nicht alles von „{name}“ und konnte nicht laden, was fehlen könnte, daher ist die Kopie eventuell unvollständig.',
      /**
       * Label of the button that duplicates the wallet despite the copy being incomplete
       */
      fork: 'Trotzdem duplizieren',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: '„{name}“ teilen',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: 'Bekannte Person',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname} (Version {version})',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers:
        'Fügen Sie zuerst jemanden mit dem Begrüßungslink zu Ihren bekannten Personen hinzu.',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip:
        'Dieser bekannten Person den gewählten Zugriff auf das Wallet geben',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'Den Zugriff dieser Person auf das Wallet entziehen',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'Teilen fehlgeschlagen',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'Wallet löschen',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'Wallet verlassen',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting:
        'Beim Löschen von „{name}“ werden es und alles darin von diesem Gerät entfernt.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'Alle, mit denen Sie es geteilt haben, verlieren es ebenfalls und erhalten Ihre Änderungen nicht mehr. Wer bereits eine Kopie auf dem Gerät hat, kann sie behalten, und dagegen lässt sich nichts tun.',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'Sie entfernen nur Ihren eigenen Zugriff auf „{name}“. Der oder die Besitzer:in behält es und kann es erneut mit Ihnen teilen.',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'Löschen fehlgeschlagen',
    },
    walletAccessModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      titleRevoke: 'Zugriff entziehen',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user whose keys changed, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: 'Erneut mit {nickname} teilen',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'Alle, bei denen Sie den Haken entfernen, verlieren den Zugriff auf „{name}“, das einen neuen Schlüssel erhält. Sie behalten die Kopie auf ihrem Gerät und erhalten keine weiteren Änderungen.',
      /**
       * Paragraph of the access modal opened by sharing again with a known user whose keys changed since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '{nickname} hat seit dem letzten Zugriff die Schlüssel geändert, daher erhält „{name}“ einen neuen Schlüssel. Alle, bei denen Sie den Haken entfernen, verlieren den Zugriff.',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'Prüfen Sie Version und Prüfdatum aller, die Zugriff behalten. Entspricht eine Person nicht der Version, die Sie geprüft haben, brechen Sie ab und prüfen Sie sie erneut mit einem Begrüßungslink. {more}',
      /**
       * Shown under the name of each known user in the access modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'Version {version}, geprüft am {verifiedAt}',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip:
        'Allen, bei denen Sie den Haken entfernt haben, den Zugriff entziehen',
      /**
       * Tooltip of the button that confirms sharing the wallet again under a new key
       */
      shareTooltip:
        'Dem Wallet einen neuen Schlüssel geben, für alle mit Haken',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failedRevoke: 'Entziehen fehlgeschlagen',
      /**
       * Title of the error notification shown when the wallet could not be shared again under a new key
       */
      failedShare: 'Teilen fehlgeschlagen',
    },
    walletTakeOverRotationModal: {
      /**
       * Title of the modal asking the owner to confirm taking over a key rotation another device started and never finished
       */
      title: 'Schlüsselrotation übernehmen?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro:
        'Ein anderes Gerät hat begonnen, „{name}“ einen neuen Schlüssel zu geben, und ist nicht fertig geworden.',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'Alle, die angehakt bleiben, erhalten den neuen Schlüssel. Prüfen Sie Version und Prüfdatum jeder Person. Entspricht eine nicht der Version, die Sie geprüft haben, entfernen Sie den Haken: Sie verliert den Zugriff, und Sie können das Wallet danach wieder mit ihr teilen. {more}',
      /**
       * Label of the button that confirms taking over the key rotation
       */
      takeOver: 'Übernehmen',
      /**
       * Tooltip of the button that confirms taking over the key rotation
       */
      takeOverTooltip:
        'Den Schlüssel mit den Daten rotieren, die dieses Gerät hält',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'Rotation konnte nicht übernommen werden',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale:
        'Die Identität dieser Person hat sich seit Ihrer letzten Prüfung geändert',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'Zum Prüfen von Identitäten ist Serverzugriff nötig',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'Der Spitzname, den Sie zuletzt für diese Person gewählt haben. Stimmt er nicht überein, stimmt etwas nicht.',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'Diese Zahl steigt bei jeder erneuten Prüfung dieser Person. Sinkt sie jemals, stimmt etwas nicht.',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'Das Datum, an dem Sie diese Version dieser Person geprüft haben. Stimmt es nicht überein, stimmt etwas nicht.',
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'Person vergessen?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        'Wenn Sie „{nickname}“ vergessen, wird die Person aus Ihren bekannten Personen entfernt. Sie können dann keine Wallets mehr mit ihr teilen und müssen sie mit einem neuen Begrüßungslink prüfen, bevor es wieder geht.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'Jedes Wallet, das Sie mit „{nickname}“ geteilt haben, erhält zuerst einen neuen Schlüssel, damit der Zugriff endet, bevor Sie die Person vergessen. Sie behält die Kopie auf ihrem Gerät und erhält keine weiteren Änderungen. Das dauert länger, je mehr diese Wallets enthalten, lassen Sie dieses Fenster also offen, bis es fertig ist.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Prüfen Sie Version und Prüfdatum aller, die Zugriff behalten. Entspricht eine Person nicht der Version, die Sie geprüft haben, brechen Sie ab und prüfen Sie sie erneut mit einem Begrüßungslink, bevor Sie diese Person vergessen. {more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'Die Wallets, die „{nickname}“ mit Ihnen geteilt hat, bleiben auf diesem Gerät und lassen sich nicht mehr nutzen, bis Sie die Person mit einem neuen Begrüßungslink erneut prüfen. Haken Sie die an, die von diesem Gerät entfernt werden sollen. Behalten Sie ein Wallet ohne Zugriff, können Sie es später noch duplizieren oder löschen.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'Ihren Zugriff aufgeben und es von diesem Gerät entfernen',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'Ihre Wallets werden noch geladen. Warten Sie, bis das fertig ist, damit kein mit dieser Person geteiltes Wallet übersehen wird.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Um Ihren Wallets neue Schlüssel zu geben, brauchen Sie eine Sitzung auf einem vertrauenswürdigen Gerät. Melden Sie sich erneut an und vertrauen Sie diesem Gerät, um diese Person zu vergessen.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Um Ihren Wallets neue Schlüssel zu geben, brauchen Sie den Server. Das Vergessen dieser Person geht wieder, sobald Sie online sind.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'Eines der Wallets, die Sie mit dieser Person geteilt haben, lässt sich gerade nicht ändern. Prüfen Sie Ihre Wallets auf der Startseite und versuchen Sie es dann erneut.',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '„{name}“ wird rotiert, {current} von {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '„{name}“ wird von diesem Gerät entfernt',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '„{nickname}“ wird vergessen',
      /**
       * Shown in the forget modal beside the progress of forgetting a known user, where the number of local changes still to upload is interpolated as {count}
       */
      pending:
        '{count} Änderung wartet auf den Upload | {count} Änderungen warten auf den Upload',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed:
        'Die Person konnte nicht vergessen werden und bleibt eine bekannte Person.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'Jedem Wallet, das Sie mit dieser Person geteilt haben, einen neuen Schlüssel geben und sie dann aus Ihren bekannten Personen entfernen',
    },
    shareRekeyModal: {
      /**
       * Title of the modal asking the user to give a new key to the wallets they shared with a known user whose new keys they just verified, where the name the current user gave the known user is interpolated as {nickname}
       */
      title: 'Erneut mit „{nickname}“ teilen',
      /**
       * Paragraph of the rekey modal explaining why the wallets need a new key, where the name the current user gave the known user is interpolated as {nickname}
       */
      intro:
        'Diese Wallets sind noch mit den alten Schlüsseln von „{nickname}“ geteilt, die jeder öffnen kann, der das alte Passwort kennt. Jedes erhält einen neuen Schlüssel, für alle, die angehakt bleiben, „{nickname}“ eingeschlossen. Das dauert länger, je mehr diese Wallets enthalten, lassen Sie dieses Fenster also offen, bis es fertig ist.',
      /**
       * Paragraph of the rekey modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Prüfen Sie Version und Prüfdatum aller, die Zugriff behalten. Entspricht eine Person nicht der Version, die Sie geprüft haben, brechen Sie ab und prüfen Sie sie erneut mit einem Begrüßungslink. {more}',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Um Ihren Wallets neue Schlüssel zu geben, brauchen Sie eine Sitzung auf einem vertrauenswürdigen Gerät. Melden Sie sich erneut an und vertrauen Sie diesem Gerät zuerst.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Um Ihren Wallets neue Schlüssel zu geben, brauchen Sie den Server. Das geht wieder, sobald Sie online sind.',
      /**
       * Shown in place of the confirmation when one of the wallets cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'Eines dieser Wallets lässt sich gerade nicht ändern. Prüfen Sie Ihre Wallets auf der Startseite und versuchen Sie es dann erneut.',
      /**
       * Progress shown while a wallet is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '„{name}“ wird rotiert, {current} von {total}',
      /**
       * Shown in the rekey modal beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending:
        '{count} Änderung wartet auf den Upload | {count} Änderungen warten auf den Upload',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'Schlüsselrotation fehlgeschlagen',
      /**
       * Tooltip of the button that confirms giving the wallets a new key
       */
      confirmTooltip:
        'Jedem dieser Wallets einen neuen Schlüssel geben, für alle, die Sie angehakt gelassen haben',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'Ihr Begrüßungslink',
      description: {
        /**
         * Paragraph of the greeting link modal explaining how to hand the link over
         *
         * A link to the Naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'Lassen Sie die Person, der Sie vertrauen, diesen QR-Code persönlich scannen, oder senden Sie ihr den Link unten über einen {channel}.',
        /**
         * Name of the link to the Naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
         */
        channel: 'sicheren Kanal',
      },
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'Link kopieren',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'Den Begrüßungslink in die Zwischenablage kopieren',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'Begrüßungslink kopiert',
      /**
       * Label of the button that opens the phone's share sheet with the greeting link, and title of that share sheet
       */
      share: 'Link teilen',
      /**
       * Title of the error notification shown when the phone's share sheet could not open
       */
      shareFailed: 'Link konnte nicht geteilt werden',
      /**
       * Accessible name of the QR code holding the greeting link
       */
      qr: 'QR-Code Ihres Begrüßungslinks',
    },
    shareScanModal: {
      /**
       * Title of the modal that scans someone else's greeting link
       */
      title: 'Begrüßungslink scannen',
      /**
       * Paragraph of the scanning modal explaining what to point the camera at
       */
      description:
        'Richten Sie Ihre Kamera auf den QR-Code, den die Person, der Sie vertrauen, Ihnen zeigt, oder wählen Sie ein Foto davon.',
      /**
       * Message shown when the browser has no camera interface at all, so scanning can only be done from a photo
       */
      unsupported:
        'Dieser Browser kann keine Kamera nutzen. Wählen Sie stattdessen ein Foto des QR-Codes.',
      /**
       * Message shown when the user refused the camera permission
       */
      denied:
        'Kamerazugriff wurde verweigert. Erlauben Sie ihn in den Browsereinstellungen oder wählen Sie stattdessen ein Foto des QR-Codes.',
      /**
       * Message shown when the device has no camera to offer, or another app is holding it
       */
      unavailable:
        'Keine Kamera verfügbar. Wählen Sie stattdessen ein Foto des QR-Codes.',
      /**
       * Message shown when a QR code was read but carries something other than a greeting link
       */
      wrongCode: 'Dieser QR-Code ist kein Begrüßungslink.',
      /**
       * Message shown when the chosen photo holds no QR code we could read
       */
      noCode: 'Auf diesem Foto wurde kein QR-Code gefunden.',
      /**
       * Status line shown under the camera preview while it watches for a QR code to read
       */
      scanning: 'Suche nach einem QR-Code…',
      /**
       * Label of the button that picks a photo of a QR code to scan
       */
      photo: 'Foto wählen',
    },
    navFeedback: {
      /**
       * Tooltip of the header button shown during the open beta, which opens the support page in a new tab so the user can send feedback
       */
      tooltip: 'Senden Sie uns Feedback während der Beta!',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'In Ihrem Konto anmelden',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'Auf diesem Gerät von Ihrem Konto abmelden',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: 'Sprache und Design ändern',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * A link to the Naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: 'Akzeptieren Sie Begrüßungen nur von Personen, die Sie kennen, und nur über sichere Kanäle. {more}',
    },
    alertSubscription: {
      /**
       * Button of the notices about the account's paid time in the Android and iOS apps, which opens the subscription page to subscribe through Google Play or the App Store
       */
      subscribe: 'Abonnieren',
      syncReminder: {
        /**
         * Title of the notice shown on every page 3 months after a device used without an account first stored data, then once a year
         */
        title: 'Dieses Gerät hält die einzige Kopie Ihrer Daten',
        /**
         * Body of the notice shown on every page 3 months after a device used without an account first stored data, then once a year. Its buttons export every wallet and open the signup page
         */
        description:
          'Geht es verloren, sind Ihre Wallets weg. Laden Sie ein Backup herunter oder erstellen Sie ein Konto, um sie Ende-zu-Ende-verschlüsselt auf Ihre anderen Geräte zu synchronisieren.',
        /**
         * Button of the notice that the device holds the only copy of its data, which exports every wallet on the device, one file each
         */
        export: 'Backup herunterladen',
      },
      neverPaid: {
        /**
         * Title of the notice shown at the top of every page when the account never paid, so changes made on this device don't upload
         */
        title: 'Ihr Konto ist nicht aktiviert',
        /**
         * Body of the notice shown at the top of every page when the account never paid. The day we delete the account if it still hasn't paid is interpolated as {date}
         */
        description:
          'Fügen Sie vor dem {date} Laufzeit hinzu, sonst löschen wir Ihr Konto und Sie kehren zur Offline-Version zurück.',
      },
      expired: {
        /**
         * Title of the notice shown at the top of every page when the paid time and the grace period after it ended, so changes made on this device don't upload. The day the paid time ended is interpolated as {date}
         */
        title: 'Ihre Laufzeit ist am {date} abgelaufen',
        /**
         * Body of the notice shown at the top of every page when the paid time and the grace period after it ended, so nothing syncs. The day we delete the account and the wallets it owns is interpolated as {date}
         */
        description:
          'Nichts wird synchronisiert, bis Sie Laufzeit hinzufügen. Wir löschen Ihr Konto und seine Wallets am {date}.',
      },
      readWindow: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but support lets the account download for a while so the user can get their data back
         */
        title: 'Ihre Daten sind wieder verfügbar',
        /**
         * Body of that notice. The last day the account can download is interpolated as {date}
         */
        description:
          'Exportieren Sie Ihre Wallets vor dem {date} oder fügen Sie Laufzeit hinzu, um wieder zu synchronisieren.',
      },
      grace: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days
         */
        title: 'Ihre Laufzeit ist abgelaufen',
        /**
         * Body of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days. The day it stops syncing is interpolated as {date}
         */
        description: 'Ihr Konto synchronisiert noch bis zum {date}.',
      },
      storageFull: {
        /**
         * Title of the notice shown at the top of every page when the account used all of its storage, so changes made on this device no longer upload
         */
        title: 'Ihr Speicher ist voll',
        /**
         * Body of the notice shown at the top of every page when the account used all of its storage. Deleting data barely frees any, so only support can help
         */
        description:
          'Das tut uns leid. Kontaktieren Sie den Support, um weiter zu synchronisieren.',
        /**
         * Button of that notice, which opens the support page
         */
        action: 'Support kontaktieren',
      },
      ownerStorageFull: {
        /**
         * Title of the notice shown on the pages of a wallet someone else shared with the user, when that person used all of their storage, so changes to the wallet no longer upload
         */
        title:
          'Der oder dem Besitzer:in des Wallets ist der Speicher ausgegangen',
        /**
         * Body of that notice
         */
        description:
          'Ihre Änderungen an diesem Wallet bleiben auf diesem Gerät, bis mehr Speicher zur Verfügung steht.',
      },
    },
    copyButton: {
      /**
       * Tooltip of the button next to a value, such as an IBAN, that copies it to the clipboard
       */
      copy: 'Kopieren',
      /**
       * Tooltip of that button for a moment after it copied the value
       */
      copied: 'Kopiert',
    },
    depositInstructionsModal: {
      /**
       * Label of the code the user has to write in the payment message or on the paper sent with cash, so we can find their payment
       */
      transactionId: 'Transaktions-ID',
      /**
       * Label of the name of the bank account's holder
       */
      holder: 'Empfänger:in',
      /**
       * Label of the street of the bank account holder's postal address, or of the address to send cash to
       */
      street: 'Straße',
      /**
       * Label of the building number of that postal address
       */
      number: 'Nummer',
      /**
       * Label of the postcode of that postal address
       */
      postcode: 'PLZ',
      /**
       * Label of the city of that postal address
       */
      city: 'Ort',
      /**
       * Label of the country of that postal address
       */
      country: 'Land',
      iban: {
        /**
         *  Tooltip of the button and title of the modal explaining how to pay a deposit by bank transfer
         */
        title: 'IBAN-Anleitung',
        steps: {
          '1': 'Erstellen Sie in Ihrem E-Banking eine SEPA-Überweisung, in der Schweiz eine Inlandzahlung.',
          '2': 'Kopieren Sie die Angaben unten.',
          '3': 'Geben Sie unbedingt die Transaktions-ID als Mitteilung an. Ohne sie wissen wir nicht, wer gezahlt hat.',
          '4': 'Wir schreiben Ihrem Konto Laufzeit gemäß dem genau erhaltenen Betrag gut, am Eingangstag in CHF umgerechnet.',
        },
      },
      cash: {
        /**
         * Tooltip of the button and title of the modal explaining how to pay a deposit with cash sent by mail
         */
        title: 'Anleitung für Bargeld per Post',
        /**
         * Label of the button that prints a page to put in the envelope with the cash, showing our postal address for the envelope's window and the transaction ID
         */
        print: 'Zettel drucken',
        /**
         * Tooltip of the button that prints the slip to put in the envelope with the cash, saying which paper and envelopes it fits
         */
        printTooltip:
          'Für A4-Papier, zweimal oder dreimal gefaltet, und Umschläge mit Fenster links oder rechts.',
        steps: {
          '1': 'Legen Sie den Betrag, den Sie bar zahlen möchten, in einen Umschlag. Wir akzeptieren Schweizer Franken und Euro.',
          '2': 'Drucken Sie den Zettel unten aus oder schreiben Sie die Transaktions-ID auf ein Blatt Papier und legen Sie es in den Umschlag. Fehlt die Transaktions-ID oder ist sie unleserlich, wissen wir nicht, wer gezahlt hat.',
          '3': 'Der Umschlag und sein Inhalt werden vernichtet. Legen Sie nichts anderes in den Umschlag.',
          '4': 'Senden Sie uns den Umschlag an die Postadresse unten. Persönliche Abgabe ist nicht möglich.',
          '5': 'Wir schreiben Ihrem Konto Laufzeit gemäß dem genau erhaltenen Betrag gut, am Eingangstag in CHF umgerechnet.',
          '6': 'Für Bargeld können wir keine Quittung ausstellen.',
        },
      },
      showAgain:
        'Diese Anleitung finden Sie wieder auf der Abo-Seite, unter Ihren ausstehenden Aufladungen.',
    },
    depositPendingModal: {
      /**
       * Title of the modal listing the user's automatic top-ups and the ones waiting for a payment
       */
      title: 'Ihre Aufladungen',
      /**
       * Shown at the top of the modal listing the user's deposits, above the list
       */
      description:
        'Um die Zahlungsanleitung erneut anzuzeigen, klicken Sie auf das passende Bargeld- oder Bank-Symbol.',
      /**
       * Title of the error shown when a top-up could not be cancelled
       */
      cancelFailed: 'Aufladung konnte nicht abgebrochen werden',
    },
    depositEntry: {
      /**
       * Name of a deposit paid once, in the list of the user's deposits
       */
      oneTime: 'Einmalig',
      /**
       * Name of a top-up paid again at an interval, in the list of the user's top-ups
       */
      recurring: 'Automatisch',
      /**
       * Badge on a one-time deposit, where the last day we keep it while no payment arrives is interpolated as {date}
       */
      expires: 'Läuft am {date} ab',
      /**
       * Badge on a recurring deposit, where the day its next payment is due is interpolated as {date}
       */
      next: 'Nächste am {date}',
      /**
       * Badge on a recurring deposit whose payment did not arrive, where the day it was due is interpolated as {date}
       */
      expired: 'Abgelaufen am {date}',
      /**
       * Tooltip of the button on a Bitcoin deposit that opens its payment page again
       */
      openPaymentPage: 'Zahlungsseite öffnen',
      status: {
        /**
         * Note on a recurring card deposit whose renewal charge failed. We try again a few times
         */
        chargeFailed: 'Wir konnten Ihre Zahlungsmethode nicht belasten.',
        /**
         * Note on a recurring bank transfer deposit whose payment did not arrive by its due day
         */
        missed: 'Die automatische Zahlung ist nicht eingegangen.',
        /**
         * Note on a deposit whose payment the payment provider is processing
         */
        processing: 'Die Zahlung wird verarbeitet.',
        /**
         * Note on a one-time bank transfer, cash or Bitcoin deposit whose payment has not arrived yet, or on a recurring bank transfer deposit whose payment is due today
         */
        waiting: 'Wir warten auf den Zahlungseingang.',
        /**
         * Note on a recurring bank transfer deposit whose first payment has not arrived yet
         */
        waitingFirst: 'Wir warten auf den Eingang der ersten Zahlung.',
        /**
         * Note on a one-time deposit through the payment provider whose payment did not complete, such as when the user left the payment page
         */
        notReceived: 'Die Zahlung ist nicht eingegangen.',
        /**
         * Note on a recurring deposit through the payment provider whose first payment did not complete, such as when the user left the payment page
         */
        firstNotReceived: 'Die erste Zahlung ist nicht eingegangen.',
      },
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the Naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'Um Datenverlust zu vermeiden, können Sie Ihr Passwort nur auf einem vertrauenswürdigen Gerät ändern. Bitte melden Sie sich erneut an und haken Sie „{trust}“ an. {more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Passwort ändern',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'Naito Wallet ist kostenlos',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining Naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: 'Kostenlos, {forever}. Es fehlen nur die verschlüsselte Echtzeit-Synchronisierung und das Teilen. Möchten Sie das? Erstellen Sie ein Konto und zahlen Sie für so viele Monate, wie Sie möchten, zu {price}. Wir erinnern Sie ans Backup, zeigen Sicherheitsmeldungen an und sagen Bescheid, wenn eine neue Version erscheint. Sonst ist das die einzige lästige Meldung in der ganzen App. Viel Spaß!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'für immer',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      foreverTooltip: 'Die Verpflichtungen von Naito Wallet lesen',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'Konto erstellen',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'Naito Wallet ohne Konto testen',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        'Sie können Naito Wallet bis zum {date} ohne Konto nutzen. Danach erstellen Sie ein Konto, um Ihre Wallets zu behalten und zwischen Ihren Geräten zu synchronisieren.',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'Zeitraum',
      groups: {
        /**
         * Heading of the spans that end now, such as the last 30 days, in the span selector
         */
        durations: 'Zeitspannen',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'Perioden',
      },
      /**
       * Name of the span covering every moment, which only the export offers
       */
      allTime: 'Gesamte Zeit',
      /**
       * Name of the span covering the days the user picks, in the span selector
       */
      custom: 'Benutzerdefiniert',
      /**
       * Accessible name of the field choosing the first day of a custom span
       */
      from: 'Startdatum',
      /**
       * Accessible name of the field choosing the last day of a custom span, which is included
       */
      to: 'Enddatum',
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'Frühere Periode',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'Spätere Periode',
      durations: {
        /**
         * Name of a span of days ending now, where how many days it covers is interpolated as {count}. One form per plural form of the language. Keyed by Luxon's duration units, so the keys are plural
         */
        days: 'Letzter {count} Tag | Letzte {count} Tage',
        /**
         * Name of a span of weeks ending now, where how many weeks it covers is interpolated as {count}. One form per plural form of the language
         */
        weeks: 'Letzte {count} Woche | Letzte {count} Wochen',
        /**
         * Name of a span of months ending now, where how many months it covers is interpolated as {count}. One form per plural form of the language
         */
        months: 'Letzter {count} Monat | Letzte {count} Monate',
        /**
         * Name of a span of years ending now, where how many years it covers is interpolated as {count}. One form per plural form of the language
         */
        years: 'Letztes {count} Jahr | Letzte {count} Jahre',
      },
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: 'Tag',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: 'Woche',
        /**
         * Name of the calendar month as a span the list of records can cover
         */
        month: 'Monat',
        /**
         * Name of the calendar quarter as a span the list of records can cover
         */
        quarter: 'Quartal',
        /**
         * Name of the calendar year as a span the list of records can cover
         */
        year: 'Jahr',
      },
      relative: {
        day: {
          /**
           * Shown when the list of records covers the current day
           */
          current: 'Heute',
          /**
           * Shown when the list of records covers the day before the current one
           */
          previous: 'Gestern',
          /**
           * Shown when the list of records covers an earlier day, where how many days back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Vor {count} Tag | Vor {count} Tagen',
        },
        week: {
          /**
           * Shown when the list of records covers the current week
           */
          current: 'Diese Woche',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: 'Letzte Woche',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Vor {count} Woche | Vor {count} Wochen',
        },
        month: {
          /**
           * Shown when the list of records covers the current month
           */
          current: 'Dieser Monat',
          /**
           * Shown when the list of records covers the month before the current one
           */
          previous: 'Letzter Monat',
          /**
           * Shown when the list of records covers an earlier month, where how many months back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Vor {count} Monat | Vor {count} Monaten',
        },
        quarter: {
          /**
           * Shown when the list of records covers the current quarter
           */
          current: 'Dieses Quartal',
          /**
           * Shown when the list of records covers the quarter before the current one
           */
          previous: 'Letztes Quartal',
          /**
           * Shown when the list of records covers an earlier quarter, where how many quarters back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Vor {count} Quartal | Vor {count} Quartalen',
        },
        year: {
          /**
           * Shown when the list of records covers the current year
           */
          current: 'Dieses Jahr',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: 'Letztes Jahr',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Vor {count} Jahr | Vor {count} Jahren',
        },
      },
    },
    statisticsBalance: {
      /**
       * Title of the chart drawing what the wallet held over the period
       */
      trend: 'Kontostandverlauf',
      /**
       * Title of the chart drawing what each account held at the end of the period
       */
      perAccount: 'Kontostand pro Konto',
      /**
       * Shown in place of the chart drawing what each account held at the end of the period, when the filter leaves no account to draw
       */
      noAccounts: 'Kein Konto zum Anzeigen',
    },
    statisticsCashFlow: {
      /**
       * Title of the figures and the chart comparing what came in with what went out over the period
       */
      title: 'Cashflow',
      /**
       * Label of the money that came in over the period
       */
      income: 'Einnahmen',
      /**
       * Label of the money that went out over the period
       */
      expense: 'Ausgaben',
      /**
       * Title of the chart drawing what came in and what went out over the period, with the difference as a line
       */
      trend: 'Cashflow-Verlauf',
      /**
       * Title of the chart comparing the period with the one before it and with the same period a year ago
       */
      comparison: 'Vergleich',
      /**
       * Accessible name of the control choosing which figure the three periods are compared on
       */
      comparedOn: 'Verglichen nach',
      compared: {
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what the periods were left with: what came in less what went out
         */
        net: 'Cashflow',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what came in over the periods
         */
        income: 'Einnahmen',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what went out over the periods
         */
        expense: 'Ausgaben',
      },
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen
       */
      thisPeriod: 'Diese Periode',
      /**
       * Name of the line of the cash flow comparison chart drawing the period before the one on screen
       */
      lastPeriod: 'Letzte Periode',
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen, a year earlier
       */
      lastYear: 'Letztes Jahr',
    },
    statisticsExpenses: {
      /**
       * Title of the chart splitting the expenses of the period, which the user can open a category of
       */
      perCategory: 'Ausgaben pro Kategorie',
      /**
       * Accessible name of the control choosing whether the expenses are split by category or by label
       */
      groupedBy: 'Gruppiert nach',
      grouping: {
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the category each record is filed under
         */
        categories: 'Kategorien',
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the labels each record carries
         */
        labels: 'Labels',
      },
      /**
       * Step of the trail back to the whole period, shown before the category the user opened
       */
      everyCategory: 'Alle Kategorien',
      /**
       * Step of the trail back to the whole period, shown before the label the user picked in the expenses chart split by label
       */
      everyLabel: 'Alle Labels',
      /**
       * Title of the chart drawing what each category spent over the buckets of the period
       */
      stacks: 'Über die Periode',
      /**
       * Title of the list of the biggest expenses of the period
       */
      highest: 'Höchste Ausgaben',
      /**
       * Title of the chart drawing the categories that spent the most, each one on its own
       */
      main: 'Wichtigste Einzelkategorien',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'Keine Ausgaben in dieser Periode',
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments of the period ahead come to, per category
       */
      payments: 'Zahlungen nächste Periode',
      /**
       * Figure holding what every planned payment of the period ahead comes to
       */
      plannedTotal: 'Geplant',
      /**
       * Shown in place of the chart drawing what the planned payments of the period ahead come to, when nothing is planned for the period ahead
       */
      noPayments: 'Für die nächste Periode ist nichts geplant',
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'Kontostand am Ende der nächsten Periode',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'Jetzt',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead bring in
       */
      income: 'Geplante Einnahmen',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead take out
       */
      expense: 'Geplante Ausgaben',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts would hold once the period ahead is over
       */
      final: 'Periodenende',
    },
    statisticsReports: {
      /**
       * Title of the table holding the figures of what came in and what went out over the period
       */
      cashFlow: 'Cashflow',
      /**
       * Column of the cash flow table of the reports, holding the records that brought money in
       */
      income: 'Einnahmen',
      /**
       * Column of the cash flow table of the reports, holding the records that took money out
       */
      expense: 'Ausgaben',
      /**
       * Row of the cash flow table of the reports, holding how many records brought money in and how many took it out
       */
      count: 'Buchungen',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out per day of the period, which stays a day whatever the period is
       */
      dailyAverage: 'Tagesdurchschnitt',
      /**
       * Row of the cash flow table of the reports, holding what one record bringing money in, and one taking it out, is worth on average
       */
      recordAverage: 'Pro Buchung',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out in total
       */
      total: 'Gesamt',
      /**
       * Figure holding what the period was left with, which is what came in less what went out
       */
      net: 'Cashflow',
      /**
       * Title of the table holding what each category came to over the period
       */
      book: 'Buchungsbuch',
      /**
       * Line of the records book table of the reports, holding what every category comes to
       */
      grandTotal: 'Gesamt',
      /**
       * Tooltip of a category row with subcategories. Tapping the row shows them
       */
      open: 'Unterkategorien ein- oder ausblenden',
      /**
       * Shown in the records book table of the reports in place of the income or the expenses side when no category holds anything on it
       */
      noCategories: 'Nichts auf dieser Seite',
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: 'Konto „{name}“ löschen?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: 'Seine Buchungen und geplanten Zahlungen werden mitgelöscht.',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'Konto konnte nicht gelöscht werden',
    },
    labelFormModal: {
      /**
       * Placeholder of the name field of the label form
       */
      namePlaceholder: 'Arbeit',
      /**
       * Title of the error notification shown when storing the label fails
       */
      failed: 'Label konnte nicht gespeichert werden',
    },
    labelPicker: {
      /**
       * Shown in the dropdown of the labels field of the record form when no label has the typed name, before a preview of the label it creates and selects
       */
      create: 'Erstellen',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: 'Label „{name}“ löschen?',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'Es wird aus den Buchungen und geplanten Zahlungen entfernt, denen es zugeordnet war.',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'Label konnte nicht gelöscht werden',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'Erika Mustermann',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'Konzerttickets',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: 'Schuld konnte nicht gespeichert werden',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'Nutzer „{username}“ entsperren',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'Entsperren',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Entsperren fehlgeschlagen',
      /**
       * Tooltip of the button in the unlock modal that exports every wallet this device holds, for a user who forgot their password. The files hold only what the device downloaded, so some may be incomplete
       */
      recoverTooltip:
        'Passwort vergessen? Laden Sie herunter, was dieses Gerät von Ihren Wallets hält',
    },
    walletExportAll: {
      /**
       * Label of the button that exports every wallet on this device, once the wallets were exported. The button can't be pressed again
       */
      exported: 'Wallets exportiert',
      /**
       * Title of the error notification shown when exporting every wallet on this device fails
       */
      failed: 'Wallets konnten nicht exportiert werden',
      /**
       * Title of the notification shown when the user asks to export every wallet, but this device holds none
       */
      nothing: 'Auf diesem Gerät gibt es keine Wallets',
    },
    settingsDeleteAccountModal: {
      /**
       * Notice at the top of the account deletion modal, proposing to switch to the offline version instead, which keeps the wallets on this device
       */
      offline:
        'Sie möchten Ihr Konto löschen, die App aber offline weiter nutzen? Wechseln Sie stattdessen zur Offline-Version!',
      /**
       * Title of the modal that confirms deleting the account
       */
      title: 'Konto löschen?',
      /**
       * Item of the list of warnings in the account deletion modal, saying the deletion can't be undone
       */
      permanent:
        'Das ist endgültig. Niemand kann Ihr Konto oder seine Wallets danach wiederherstellen.',
      /**
       * Paragraph of the account deletion modal, above the button that exports every wallet. A link to the documentation about portability, named "in another app", is interpolated as {portability}
       */
      backup:
        'Exportieren Sie zuerst Ihre Wallets, um eine Kopie zu behalten. Sie können sie in ein neues Konto importieren, offline nutzen oder {portability}.',
      /**
       * Name of the link to the documentation about portability, interpolated in the paragraph of the account deletion modal, which ends with "use them offline or in another app"
       */
      portability: 'in einer anderen App verwenden',
      /**
       * Tooltip of the link to the Naito Wallet documentation about portability
       */
      portabilityTooltip: 'Mehr zur Übertragbarkeit von Naito Wallet lesen',
      /**
       * Label of the button in the account deletion modal that exports every wallet on this device, one file each
       */
      export: 'Alle Wallets exportieren',
      /**
       * Warning in the account deletion modal after the export, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'Dieses Gerät hält möglicherweise nicht alles von {names} und konnte nicht laden, was fehlen könnte, daher sind deren Dateien eventuell unvollständig.',
      /**
       * Label of the button that deletes the account
       */
      delete: 'Mein Konto löschen',
    },
    subscriptionOffer: {
      /**
       * Heading of the card presenting the subscription, on the subscription page and on the paywall of the iOS app, saying there is only one plan
       */
      tagline: 'Ein Preis',
      /**
       * Shown below the price to indicate that value added tax is included in the price
       */
      note: 'Inkl. MwSt.',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying it includes everything the app does without an account
       */
      freeFeatures: 'Alle kostenlosen Funktionen',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying the server can't read the user's data and needs no personal details
       */
      zeroTrust: 'Zero-Trust, anonym',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      e2ee: 'Ende-zu-Ende-Verschlüsselung',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      sync: 'Echtzeit-Synchronisierung',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      share: 'Wallets teilen',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying how much data the server stores for the account
       */
      storage: '100 MB Speicher',
      /**
       * Tooltip of the info icon beside the storage item. The icon links to the documentation explaining why 100 MB is enough storage
       */
      storageDetails: 'Warum 100 MB genügen',
    },
    subscriptionStoreOffer: {
      renewal: {
        /**
         * Paragraph under the price of the subscription in the Android app. Google requires that it says the subscription renews automatically and how to cancel it
         */
        google:
          'Das Abo verlängert sich automatisch. Sie können es jederzeit in Google Play kündigen.',
        /**
         * Paragraph under the price of the subscription in the iOS app. Apple requires that it says the subscription renews automatically and how to cancel it
         */
        apple:
          'Das Abo verlängert sich automatisch. Kündigen Sie es mindestens 24 Stunden vor Ende des laufenden Zeitraums in den Einstellungen Ihres Geräts.',
      },
      /**
       * Label of the button in the Android and iOS apps that buys the subscription
       */
      subscribe: 'Abonnieren',
      /**
       * Label of the button in the Android and iOS apps that buys the subscription when it starts with a free trial
       */
      startTrial: 'Gratis testen',
      /**
       * Label of the button in the Android and iOS apps that looks for a subscription the user's Google or Apple account already holds
       */
      restore: 'Käufe wiederherstellen',
      /**
       * Title of the error shown when the price of the subscription could not be loaded from Google Play or the App Store
       */
      productFailed: 'Preis konnte nicht geladen werden',
      /**
       * Title of the error shown when buying the subscription through Google Play or the App Store failed
       */
      buyFailed: 'Kauf konnte nicht abgeschlossen werden',
      nothingRestored: {
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Google account
         */
        google: 'Kein Abo in Ihrem Google-Konto gefunden',
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Apple account
         */
        apple: 'Kein Abo in Ihrem Apple-Konto gefunden',
      },
    },
    subscriptionOfflineModal: {
      /**
       * Title of the modal that deletes the account and keeps its wallets on this device, to use the app without an account
       */
      title: 'Zur Offline-Version wechseln?',
    },
    subscriptionOfflineForm: {
      /**
       * Item of the list in the switch to offline modal, saying every wallet on this device stays, shared ones included, as wallets only the user has
       */
      kept: 'Jedes Wallet auf diesem Gerät bleibt hier, auch die mit Ihnen geteilten, als Wallets, die nur Ihnen gehören.',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'Ihr Konto wird gelöscht. Ihre anderen vertrauenswürdigen Geräte behalten ihre eigene Kopie.',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'Dieses Gerät hält möglicherweise nicht alles von {names} und konnte nicht laden, was fehlen könnte. Wechseln Sie trotzdem, um zu behalten, was es hält.',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'Zu Offline wechseln',
    },
    settingsSupportProof: {
      /**
       * Label of the button opening the window where the user enters a code support gave them in a ticket, to prove the account is theirs
       */
      title: 'Dem Support Ihr Konto nachweisen',
      /**
       * Label of the button the user presses after reading the warning about proving the account to support, to show the field for the code
       */
      continue: 'Verstanden, weiter',
      warning: {
        /**
         * Description of the warning above the form proving the account to support. Proving it lets support restore access to the data or refund paid time
         */
        description:
          'Naito One Support muss nur wissen, welches Ihr Konto ist, um Ihre bezahlte Laufzeit zu erstatten oder Ihnen nach Ablauf Ihres Abos wieder den Download Ihrer Wallets zu ermöglichen. In diesen Fällen erhalten Sie in Ihrem Ticket einen Code. Mit seiner Eingabe verknüpfen Sie Ihr Konto mit diesem Ticket und sind nicht mehr anonym, aber der Support kann Ihre Wallets trotzdem nicht sehen. Geben Sie nie einen Code ein, den Sie auf anderem Weg erhalten haben.',
      },
      /**
       * Label of the field where the user types the code support gave them
       */
      code: 'Code vom Support',
      /**
       * Label of the checkbox the user has to tick before proving the account to support
       */
      understood:
        'Mir ist klar, dass diese Funktion die Anonymität meines Kontos aufhebt, meine Daten aber nur für mich lesbar bleiben.',
      /**
       * Label of the button that sends the code to prove the account to support
       */
      submit: 'Nachweisen, dass dies mein Konto ist',
      /**
       * Notification shown once the code was accepted. Support can now see which account the ticket is about
       */
      proven:
        'Der Nachweis wurde gesendet. Bitten Sie Ihren Support-Kontakt, ihn zu prüfen.',
      /**
       * Title of the error notification when the code could not be sent
       */
      failed: 'Code konnte nicht gesendet werden',
    },
    settingsBackupModal: {
      android: {
        /**
         * Title of the modal that explains Android backups before the user turns them on, in the Android app
         */
        title: 'Google-Backup',
        /**
         * Paragraph of the Android backup modal saying when Android backs up and how the user gets the data back
         */
        what: 'Android kopiert die Daten dieser App etwa einmal täglich in Ihr Google-Konto, während das Handy im WLAN lädt. Ein neues Handy, das mit demselben Google-Konto angemeldet ist, stellt sie bei der Einrichtung wieder her.',
        /**
         * Paragraph of the Android backup modal saying that Google alone decides how the backup is encrypted, and pointing the user to Google's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'Google bestimmt, wie das Backup gespeichert und verschlüsselt wird und wer es lesen kann. Lesen Sie in {help}, wie das funktioniert, bevor Sie es einschalten.',
        /**
         * Text of the link to Google's help page about Android backups, in the Android backup modal's encryption paragraph
         */
        help: 'den Hilfeseiten von Google',
        /**
         * Warning of the Android backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'Sie vertrauen Google und Ihrer Bildschirmsperre diese Kopie an. Sie fällt nicht unter unsere Nutzungsbedingungen und Datenschutzerklärung: Es gelten die Bedingungen von Google, und wir können sie weder sehen noch löschen oder wiederherstellen.',
        /**
         * Note of the Android backup modal for phones without Google services, such as custom Android versions, which may send backups to another service
         */
        otherServices:
          'Handys ohne Google-Dienste sichern möglicherweise stattdessen bei einem anderen Dienst, mit dessen eigener Verschlüsselung.',
      },
      ios: {
        /**
         * Title of the modal that explains iCloud backups before the user turns them on, in the iOS app
         */
        title: 'iCloud-Backup',
        /**
         * Paragraph of the iCloud backup modal saying when iOS backs up and how the user gets the data back. iOS also puts the data in backups made with a computer
         */
        what: 'Ihr Gerät kopiert die Daten dieser App etwa einmal täglich in iCloud, während es im WLAN bei gesperrtem Bildschirm lädt, sowie in Backups, die mit einem Computer erstellt werden. Ein neues Gerät, das mit derselben Apple-Account-Anmeldung verbunden ist, stellt sie bei der Einrichtung wieder her.',
        /**
         * Paragraph of the iCloud backup modal saying that Apple alone decides how the backup is encrypted, and pointing the user to Apple's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'Apple bestimmt, wie das Backup gespeichert und verschlüsselt wird und wer es lesen kann. Lesen Sie in {help}, wie das funktioniert, bevor Sie es einschalten.',
        /**
         * Text of the link to Apple's help page about iCloud data security, in the iCloud backup modal's encryption paragraph
         */
        help: 'den Hilfeseiten von Apple',
        /**
         * Warning of the iCloud backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'Sie vertrauen Apple und Ihrem Apple-Account diese Kopie an. Sie fällt nicht unter unsere Nutzungsbedingungen und Datenschutzerklärung: Es gelten die Bedingungen von Apple, und wir können sie weder sehen noch löschen oder wiederherstellen.',
      },
      /**
       * Paragraph of the backup modal saying what the backup holds. The app stores wallets on the phone without its own end-to-end encryption, and never stores the password or the keys
       */
      contents:
        'Das Backup enthält Ihre Wallets so, wie dieses Gerät sie speichert, ohne die Ende-zu-Ende-Verschlüsselung von Naito Wallet. Es enthält weder Ihr Passwort noch Ihre Schlüssel, daher brauchen Sie nach der Wiederherstellung weiter Ihr Passwort, um Ihr Konto zu entsperren.',
      /**
       * Button of the backup modal that turns backups on
       */
      confirm: 'Backups einschalten',
    },
    settingsPreferences: {
      /**
       * Title of the menu section that allows setting display preferences for the current device
       */
      preferences: 'Einstellungen',
      /**
       * Label of the setting that blurs every amount the app shows, so nobody next to the user can read them
       */
      hideAmounts: 'Beträge ausblenden',
      backup: {
        /**
         * Label of the setting, in the Android app, that lets Android copy the app's data to the user's Google account, so a new phone can restore it. Turning it on opens a modal explaining it first
         */
        android: 'Google-Backup',
        /**
         * Label of the setting, in the iOS app, that lets iOS copy the app's data to the user's iCloud, so a new iPhone or iPad can restore it. Turning it on opens a modal explaining it first
         */
        ios: 'iCloud-Backup',
      },
      /**
       * Label of the setting that sets the locale used specifically to display numbers
       */
      numberLocale: 'Zahlenformat-Region',
      /**
       * Option of the number locale preference that formats numbers like the interface language does
       */
      defaultNumberLocale: 'Standard',
    },
    depositModal: {
      /**
       * Label of the field in the top-up modal choosing between a one-time and an automatic top-up
       */
      type: 'Art',
      oneTime: {
        /**
         * Option of the deposit type field for a single payment
         */
        label: 'Einmalige Aufladung',
        /**
         * Shown under the option of the deposit type field for a single payment
         */
        description:
          'Zahlen Sie für so viele Monate, wie Sie möchten. Nichts verlängert sich.',
      },
      recurring: {
        /**
         * Option of the deposit type field for a payment repeated automatically
         */
        label: 'Automatische Aufladung',
        /**
         * Shown under the option of the deposit type field for a payment repeated automatically
         */
        description: 'Zahlt im gewählten Intervall erneut. Jederzeit kündbar.',
      },
      /**
       * Label of the field in the deposit modal where the user enters how much to pay for a one-time deposit
       */
      amount: 'Betrag',
      /**
       * Label of the select in the deposit modal choosing how many months pass between the payments of a recurring deposit
       */
      interval: 'Intervall',
      /**
       * Shown under the amount of a one-time deposit, above the day the paid time will end after the deposit. The time the amount pays for, such as "3 months", is interpolated as {added}
       */
      newExpiration: '+{added}, bezahlt bis:',
      /**
       * Shown under the interval of a recurring deposit, above the amount each payment charges. The day of the second payment is interpolated as {date}
       */
      amountBilled: 'Jetzt abgerechnet, nächste am {date}:',
      method: {
        /**
         * Label of the field in the deposit modal choosing how to pay
         */
        title: 'Methode',
        iban: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'IBAN',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Per SEPA-Überweisung auf eine IBAN zahlen',
        },
        twint: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'TWINT',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'In der Schweiz mit TWINT zahlen',
        },
        'postfinance-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'PostFinance Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'In der Schweiz mit Ihrem PostFinance-Konto zahlen',
        },
        card: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'VISA / Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Mit VISA oder Mastercard zahlen',
        },
        btcpay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'BTCPay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'In Krypto mit Bitcoin zahlen',
        },
        cash: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'Bargeld per Post',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Schicken Sie uns physisches CHF- oder EUR-Bargeld per Post',
        },
      },
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when it can't make automatic top-ups
       */
      noRecurring: 'Keine automatischen Aufladungen möglich',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when the amount is below the minimum it takes because of its fees. The minimum, such as "CHF 10.00", is interpolated as {min}
       */
      hasMinimum: 'Wegen Gebühren gilt ein Minimum von {min}',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when this server isn't set up to take it
       */
      unavailable: 'Nicht verfügbar',
      /**
       * Shown in the top-up modal above the checkbox accepting the payment terms. We want to avoid the user loosing their account after they paid
       */
      saveCredentials:
        'Stellen Sie sicher, dass Sie Benutzernamen und Passwort gespeichert haben, bevor Sie zahlen.',
      acceptTerms: {
        /**
         * Label of the checkbox in the deposit modal accepting the Payment Policy and giving up the EU right of withdrawal. We credit the payment as soon as it arrives, so the user can't withdraw afterwards
         *
         * A link to the Payment Policy, named "payment terms", is interpolated as {terms}
         */
        base: 'Ich akzeptiere die {terms} und bitte darum, dass meine Zahlung sofort gutgeschrieben wird, womit mein Widerrufsrecht erlischt',
        /**
         * Name of the link to the Payment Policy, interpolated in the label of the deposit modal checkbox that starts with "I accept the payment terms"
         */
        terms: 'Zahlungsbedingungen',
      },
      /**
       * Label of the button that starts the deposit, where the name of the selected payment method is interpolated as {method}
       */
      proceed: 'Weiter mit {method}',
      /**
       * Title of the error notification shown when starting a deposit failed
       */
      payFailed: 'Zahlung konnte nicht gestartet werden',
      /**
       * Shown full screen while the browser loads the payment provider's page
       */
      redirecting: 'Sie werden zur Zahlungsseite weitergeleitet…',
    },
    depositResult: {
      /**
       * Shown when coming back from the payment provider after the payment failed or the user cancelled it
       */
      failed:
        'Die Zahlung ist fehlgeschlagen oder wurde abgebrochen. Es wurde nichts belastet.',
      /**
       * Shown while waiting for the payment provider to confirm the payment
       */
      waiting: 'Warten auf die Bestätigung der Zahlung…',
      /**
       * Shown once the payment was added to the account
       */
      credited: 'Zahlung erhalten. Vielen Dank!',
      /**
       * Shown when the payment provider didn't confirm the payment within two minutes
       */
      timeout:
        'Die Zahlung ist noch nicht bestätigt. Falls sie durchgegangen ist, erscheint sie später in Ihrem Konto.',
      /**
       * Shown when we couldn't check whether the payment arrived, for example because the server was unreachable. The payment itself may have gone through
       */
      error:
        'Wir konnten die Zahlung nicht prüfen. Falls sie durchgegangen ist, erscheint sie später in Ihrem Konto.',
      /**
       * Shown when coming back from the Bitcoin payment page. We credit the payment once the Bitcoin network confirms it, which usually takes up to an hour
       */
      btcpay:
        'Ihre Zahlung erscheint in Ihrem Konto, sobald das Bitcoin-Netzwerk sie bestätigt, meist innerhalb einer Stunde.',
      /**
       * Label of the button that opens the print dialog, where the user can save the payment confirmation as a PDF
       */
      save: 'Als PDF speichern',
      receipt: {
        /**
         * Shown under the notice when the app couldn't confirm a card, TWINT or PostFinance Pay payment. {support} is a link to the support form, with the text of `support`
         */
        base: 'Aus technischen Gründen können Sie später in der App keine Quittung abrufen. Falls Sie eine brauchen, fragen Sie bitte {support}.',
        /**
         * Text of the link to the support form, inside `base`
         */
        support: 'unseren Support',
      },
      /**
       * Title of the printed payment confirmation
       */
      printName: 'Naito Wallet Zahlungsbestätigung',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'Naito Wallet Zahlungsbestätigung {date}',
    },
    depositConfirmation: {
      /**
       * Label of the code identifying the payment, shown on the payment confirmation
       */
      transactionId: 'Transaktions-ID',
      /**
       * Label of the date and time the payment was received
       */
      date: 'Datum',
      /**
       * Label of the amount paid, in Swiss Francs
       */
      amount: 'Betrag',
      /**
       * Label of the price of one month of subscription when the user paid
       */
      monthlyPrice: 'Preis pro Monat',
      /**
       * Label of how much subscription time the payment adds, such as "3 months"
       */
      time: 'Bezahlte Laufzeit',
      /**
       * Label of how often an automatic top-up charges the user again
       */
      renews: 'Verlängerung',
      /**
       * How often an automatic top-up charges the user again. {interval} is a duration, such as "3 months"
       */
      renewsEvery: 'Alle {interval}',
      /**
       * Label of the dates the payment pays for
       */
      period: 'Bezahlter Zeitraum',
      /**
       * The dates the payment pays for. {from} and {to} are dates
       */
      periodRange: '{from} bis {to}',
      /**
       * Label of who received the payment: name, postal address and email
       */
      payee: 'Bezahlt an',
    },
  },
} as const
