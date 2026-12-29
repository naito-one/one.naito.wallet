export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'naito Wallet',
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
    /**
     * Message for a date of a record that comes after the current moment. Only planned payments can be in the future
     */
    notFuture: 'Darf nicht in der Zukunft liegen',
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
     * Shown when signing up during the open beta once every seat of it is taken. {date} is the launch date, when the open beta ends and signing up opens again
     */
    openBetaFull:
      'Es tut uns leid, alle Plätze der offenen Beta sind vergeben. Kommen Sie am {date} wieder, wenn naito Wallet startet!',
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
     * Shown when creating an API key from a device that hasn't yet received a wallet's new key, after the wallet's key changed on another device. Trying again a moment later works
     */
    apiKeyStaleGrant:
      'Der Schlüssel eines Wallets hat sich geändert, und dieses Gerät holt ihn noch nach. Versuchen Sie es gleich noch einmal.',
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
     * Shown as an error when the server refuses to share a wallet, change the password or replace a wallet's key, because the account has no time paid. Also shown in the modals that unshare or rotate wallets, as the reason their confirmation is disabled. The grace period after the paid time ends doesn't count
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
    /**
     * Shown when the API keys couldn't be loaded, as the title of an error toast and in place of their list
     */
    apiKeysLoadFailed: 'API-Schlüssel konnten nicht geladen werden',
    /**
     * Shown while the device has no network, in place of the list of API keys, and as the tooltip of a disabled control that needs the server, such as the button adding paid time to the account
     */
    unavailableOffline: 'Offline nicht verfügbar',
    tabs: {
      /**
       * Tab of the items still running or starting later, such as the planned payments with a payment to come or waiting for approval, or the budgets not over yet
       */
      active: 'Aktiv',
      /**
       * Tab of the items that are over, such as the planned payments with nothing left to come or approve, or the budgets whose last period is over
       */
      ended: 'Beendet',
    },
    /**
     * Shown in place of the date of an imported row whose date could not be read
     */
    noDate: 'Kein Datum',
    /**
     * Label of the username field in the login and signup forms, and of the disabled field showing it in the settings
     */
    username: 'Benutzername',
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
       * What a debt that is settled or was closed says, in the debts list. The payee's name is interpolated as {payee}
       */
      closed: 'Beglichen mit {payee}',
    },
    translationNotice: {
      /**
       * Title of the toast shown when the app opens or switches to a language no native speaker has proofread yet
       */
      title: 'Übersetzung wird geprüft',
      /**
       * Body of that toast
       */
      description:
        'Eine Muttersprachler:in prüft diese Sprache, sie wird bald aktualisiert. Wir bitten um Entschuldigung für holprige Übersetzungen.',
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
        'Bis {date} freuen wir uns über Fehlermeldungen und Kommentare über den Feedback-Button oben links. Viel Spaß mit naito Wallet!',
      /**
       * Title of the toast shown once after signing up during the open beta, to an account that got free months
       */
      seatTitle: 'Danke, dass Sie von Anfang an mitgetestet haben!',
      /**
       * Body of the toast shown once after signing up during the open beta, to an account that got free months. The feedback button is a square icon button at the top of the screen, which opens the support page. {n} is how many months the account got for free, {date} is when the open beta ends
       */
      seatDescription:
        'Als Dank ist Ihr Konto {n} Monat gratis. Bis {date} melden Sie uns bitte Probleme oder Anmerkungen über den Feedback-Button oben links. | Als Dank ist Ihr Konto {n} Monate gratis. Bis {date} melden Sie uns bitte Probleme oder Anmerkungen über den Feedback-Button oben links.',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'naito Wallet {version} ist da',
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
    /**
     * Tooltip of the link to the naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip: 'So teilen Sie ein Wallet sicher: Sichere Kanäle',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'naito Wallet verschlüsselt Ihre Daten in Ihrem Browser und braucht daher JavaScript. Bitte aktivieren Sie es für diese Seite.',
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
     * Offer shown after the user picks a category for a record, when planned payments of the same {payee}, with money going the same way, would take {category} too. {what} is `plannedPayments`, or `recordsAndPlanned` when other records would too
     */
    samePayeeAlso: 'Auch {what} von „{payee}“ auf „{category}“ setzen?',
    /**
     * In `samePayeeAlso`, the other records that would take the category. The number is interpolated as {count}
     */
    otherRecords: 'die andere Buchung | die {count} anderen Buchungen',
    /**
     * In `samePayeeAlso`, the planned payments that would take the category. The number is interpolated as {count}
     */
    plannedPayments: 'die geplante Zahlung | die {count} geplanten Zahlungen',
    /**
     * In `samePayeeAlso`, when both other records and planned payments would take the category. {records} is `otherRecords`, {planned} is `plannedPayments`
     */
    recordsAndPlanned: '{records} und {planned}',
    /**
     * Offer shown after the user changed the spelling of a payee in the record form. Accepting renames {from} to {to} on the {count} other records, planned payments and debts spelled {from}, whatever the case, accents and punctuation. When {to} is {from} without its store number, the entries with other store numbers count too
     */
    renameSamePayee:
      '„{from}“ auch im anderen Eintrag in „{to}“ umbenennen? | „{from}“ auch in den {count} anderen Einträgen in „{to}“ umbenennen?',
    /**
     * Button accepting the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    acceptSamePayee: 'Ja',
    /**
     * Button dismissing the offer to give the picked category, or the new spelling, to the other records of the same payee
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
        'Erstellen Sie ein Konto oder melden Sie sich an, um naito Wallet weiter zu nutzen. Ihre Wallets ziehen in Ihr Konto um, oder Sie sichern sie und hören auf, die App zu nutzen.',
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
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      title: 'Dieses Abo gehört zu einem anderen Konto',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      description:
        'Ihr Store-Konto bezahlt bereits ein anderes naito-Wallet-Konto. Melden Sie sich bei diesem Konto an oder abonnieren Sie mit einem anderen Store-Konto.',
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
      paymentMethodNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        title: 'Ihre Zahlungsmethode ist eventuell noch gespeichert',
        /**
         * Description of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        description:
          'Ihr Konto ist gelöscht, aber wir konnten die für Ihre wiederkehrende Zahlung gespeicherte Zahlungsmethode nicht löschen. Wir versuchen es weiter. Kontaktieren Sie uns, wenn Sie sichergehen möchten, dass sie nie wieder belastet wird.',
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
       * Link at the end of the new version toast's description that opens the list of changes on the naito.one website, in a new tab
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
    inAppBrowser: {
      /**
       * Title of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app, which show links in a browser of their own. It stays until the user dismisses it
       */
      title: 'naito Wallet im Browser öffnen',
      /**
       * Description of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app. The menu is the one of that app, usually three dots in a corner of the screen
       */
      description:
        'Diese Seite ist in einer anderen App geöffnet. Ihre Eingaben könnten verloren gehen und erscheinen nicht in Ihrem Browser. Öffnen Sie die Seite über das Menü in der Ecke im Browser.',
      /**
       * Button of the in-app browser toast that opens this page in the user's browser. Only shown on Android
       */
      open: 'Im Browser öffnen',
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
    walletRotating: {
      /**
       * Title of the toast shown when the user opens a wallet whose key is being replaced, on this device or another. The user is sent to the wallets overview at the same time
       */
      title: 'Dieses Wallet bekommt neue Schlüssel',
      /**
       * Description of the toast shown when the user opens a wallet whose key is being replaced. The user is sent to the wallets overview at the same time
       */
      description:
        'Sie können es wieder öffnen, sobald die Schlüssel ersetzt sind.',
    },
    rotationsResumed: {
      /**
       * Title of the toast shown at startup when this device continues replacing the key of wallets, which a previous visit left unfinished, such as after a reload during a password change. It goes away once every replacement is done
       */
      title: 'Wallet-Schlüssel werden weiter ersetzt',
      /**
       * Description of the toast shown at startup when this device continues replacing the key of wallets a previous visit left unfinished. It goes away once every replacement is done
       */
      description:
        'Dieses Gerät wurde beim Vergeben neuer Schlüssel unterbrochen. Lassen Sie die App offen, bis es fertig ist.',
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
    budgetNotFound: {
      /**
       * Title of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      title: 'Dieses Budget gibt es nicht',
      /**
       * Description of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      description:
        'Vielleicht wurde es gelöscht, oder der Link ist falsch. Öffnen Sie es stattdessen über die Liste der Budgets des Wallets.',
    },
    /**
     * Placeholder and accessible name of the box the user types text to look for in, on the records and statistics pages
     */
    searchRecords: 'Empfänger:in oder Beschreibung suchen',
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'Suchen',
    /**
     * Placeholder of a search field that narrows a list to what matches it, and offers to create an item named after the search when nothing matches
     */
    searchOrCreate: 'Suchen oder erstellen',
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
     * Label of the button that drops something for good without saving it: the changes of a form, an import, or an Apple Pay payment
     */
    discard: 'Verwerfen',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      'Übernehmen Sie nur, wenn das andere Gerät verloren ist. Ersetzt es noch die Schlüssel, warten Sie lieber darauf. Beim Übernehmen bleibt nur, was dieses Gerät hält, plus was es noch auf dem Server öffnen kann. Änderungen, die nur das andere Gerät hält, gehen endgültig verloren. {more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      'Mir ist klar, dass Änderungen, die nur das andere Gerät hält, und Zeilen, die schon den neuen Schlüssel haben, aber nicht auf diesem Gerät liegen, endgültig verloren gehen',
    /**
     * Shown in every modal whose confirmation gives wallets a new key, such as revoking access, forgetting a user or changing the password. Re-encrypting a wallet's rows takes longer the more it holds, and closing the app stops it until it is resumed
     */
    rotationDuration:
      'Neue Schlüssel für Wallets dauern umso länger, je mehr sie enthalten. Lassen Sie das Fenster daher offen, bis es fertig ist.',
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
       * Access level that lets a known user see a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'Darf ansehen',
      /**
       * Access level that lets a known user see and change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Darf bearbeiten',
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
     * Name of every link to the naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'Mehr erfahren',
    /**
     * Tooltip of every link to the naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'Bekannte Personen prüfen',
    /**
     * Tooltip of the link to the naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'Schlüsselersetzung',
    /**
     * Tooltip of the link to the naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'Keine Passwortwiederherstellung',
    /**
     * Name of the link to the naito.one Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: 'Nutzungsbedingungen',
    /**
     * Name of the link to the naito.one Privacy Policy, in the signup form and in the list of links on the settings page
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
     * Button opening the form of a new budget, and title of that form
     */
    createBudget: 'Budget erstellen',
    /**
     * Button opening the form of an existing budget, and title of that form
     */
    editBudget: 'Budget bearbeiten',
    /**
     * Name of a budget counting every expense, when the user gave it no name and it has no category or label
     */
    allExpenses: 'Alle Ausgaben',
    /**
     * Name of a budget counting every income, when the user gave it no name and it has no category or label
     */
    allIncome: 'Alle Einnahmen',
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
     * Shown in the record list in place of the category of a transfer sending money to another of the user's wallets, named {wallet}
     */
    transferToWallet: 'Umbuchung nach „{wallet}“',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another of the user's wallets, named {wallet}
     */
    transferFromWallet: 'Umbuchung von „{wallet}“',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferToOtherWallet: 'Umbuchung in ein anderes Wallet',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferFromOtherWallet: 'Umbuchung aus einem anderen Wallet',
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
     * Label of the field naming who the money goes to: in the record form while the entry takes money out, and on a debt while I owe the person, in the debt form, the record form and the split picker. Also names that field wherever the direction isn't known: the column role of an import, the preview of a cleaned payee, and the search field
     */
    payee: 'Empfänger:in',
    /**
     * Label of the field naming who the money comes from: in the record form while the entry brings money in, and on a debt while the person owes me, in the debt form, the record form and the split picker
     */
    payer: 'Zahler:in',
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
    plannedTip: {
      /**
       * Title of the tip shown after the user saved their first planned payment, pointing at the menu entry that lists them
       */
      title: 'Unter „Geplante Zahlungen“ gespeichert',
      /**
       * Text of the tip on the "Planned payments" menu entry. Validating turns one occurrence of the planned payment into a record
       */
      body: 'Sobald Sie sie buchen, wird daraus eine Buchung – oder von selbst mit „Automatisch bestätigen“.',
    },
    paymentsRecorded: {
      /**
       * Title of the notification shown when the iPhone app opens and records the Apple Pay transactions the Shortcuts automation queued since. The count is interpolated as {n}, and the name of the wallet they were recorded in as {wallet}
       */
      title:
        '{n} Apple-Pay-Transaktion in „{wallet}“ erfasst, während Sie weg waren | {n} Apple-Pay-Transaktionen in „{wallet}“ erfasst, während Sie weg waren',
      /**
       * Button of that notification, opening the records page filtered to the recorded transactions
       */
      show: 'Anzeigen',
    },
    paymentsTip: {
      /**
       * Title of the notification shown once in the iPhone app, after the user typed an expense by hand, suggesting the Apple Pay automation
       */
      title: 'Apple-Pay-Automatisierung',
      /**
       * Text of the notification suggesting the Apple Pay automation
       */
      description:
        'Mit Kurzbefehle können Sie Apple-Pay-Transaktionen automatisch in naito Wallet eintragen.',
      /**
       * Button of that notification, opening the Apple Pay section of the settings
       */
      setUp: 'Einrichten',
    },
    categoriesLabelsTip: {
      /**
       * Title of the tip shown the first time the user opens the categories page or the labels page
       */
      title: 'Kategorien und Labels',
      /**
       * Text of the tip on the categories and labels pages. A record has one category and any number of labels
       */
      body: 'Kategorien ordnen Buchungen. Labels begleiten Buchungen über Kategorien hinweg, etwa eine Reise, ein Projekt oder eine Gewohnheit.',
    },
    demo: {
      kinds: {
        /**
         * Name of a demo wallet of made-up personal finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        personal: 'Privat',
        /**
         * Name of a demo wallet of a small business's made-up finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        business: 'Kleinunternehmen',
      },
      /**
       * Title of the error toast shown when a demo wallet could not be created
       */
      failed: 'Demo-Wallet konnte nicht erstellt werden',
    },
  },
  categories: {
    required: {
      /**
       * Name of the category of transfers between accounts
       */
      transfers: 'Umbuchungen',
      /**
       * Name of the category of opening balances and balance corrections
       */
      adjustments: 'Korrekturen',
      /**
       * Name of the category of debt records where money leaves the wallet, such as lending or repaying
       */
      loanInterests: 'Darlehen, Zinsen',
      /**
       * Name of the category of debt records where money arrives, such as borrowing or being repaid
       */
      lendingRenting: 'Verleih, Vermietung',
      /**
       * Name of the category of records nobody categorised yet, such as imported ones
       */
      missing: 'Fehlend',
    },
    personal: {
      /**
       * Name of a category, at the root of the tree
       */
      foodDrinks: 'Essen, Trinken',
      /**
       * Name of a category, under "Food, drinks"
       */
      barCafe: 'Bar, Café',
      /**
       * Name of a category, under "Food, drinks"
       */
      groceries: 'Lebensmittel',
      /**
       * Name of a category, under "Food, drinks"
       */
      restaurantFastFood: 'Restaurant, Fast Food',
      /**
       * Name of a category, at the root of the tree
       */
      shopping: 'Einkäufe',
      /**
       * Name of a category, under "Shopping"
       */
      clothesShoes: 'Kleidung, Schuhe',
      /**
       * Name of a category, under "Shopping"
       */
      electronicsAccessories: 'Elektronik, Zubehör',
      /**
       * Name of a category, under "Shopping"
       */
      homeGarden: 'Haus, Garten',
      /**
       * Name of a category, under "Shopping"
       */
      petsAnimals: 'Haustiere, Tiere',
      /**
       * Name of a category, under "Shopping"
       */
      stationeryTools: 'Schreibwaren, Werkzeug',
      /**
       * Name of a category, at the root of the tree
       */
      housing: 'Wohnen',
      /**
       * Name of a category, under "Housing"
       */
      energyUtilities: 'Energie, Nebenkosten',
      /**
       * Name of a category, under "Housing"
       */
      maintenanceRepairs: 'Instandhaltung, Reparaturen',
      /**
       * Name of a category, under "Housing"
       */
      mortgage: 'Hypothek',
      /**
       * Name of a category, under "Housing"
       */
      propertyInsurance: 'Gebäudeversicherung',
      /**
       * Name of a category, under "Housing"
       */
      rent: 'Miete',
      /**
       * Name of a category, under "Housing"
       */
      services: 'Dienstleistungen',
      /**
       * Name of a category, at the root of the tree
       */
      transportation: 'Transport',
      /**
       * Name of a category, under "Transportation"
       */
      businessTrips: 'Geschäftsreisen',
      /**
       * Name of a category, under "Transportation"
       */
      longDistance: 'Fernverkehr',
      /**
       * Name of a category, under "Transportation"
       */
      publicTransport: 'Öffentlicher Verkehr',
      /**
       * Name of a category, under "Transportation"
       */
      taxi: 'Taxi',
      /**
       * Name of a category, at the root of the tree
       */
      vehicle: 'Fahrzeug',
      /**
       * Name of a category, under "Vehicle"
       */
      fuelElectricity: 'Treibstoff, Strom',
      /**
       * Name of a category, under "Vehicle"
       */
      leasing: 'Leasing',
      /**
       * Name of a category, under "Vehicle"
       */
      parking: 'Parken',
      /**
       * Name of a category, under "Vehicle"
       */
      rentals: 'Mietfahrzeuge',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleInsurance: 'Fahrzeugversicherung',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleMaintenance: 'Fahrzeugwartung',
      /**
       * Name of a category, at the root of the tree
       */
      lifeEntertainment: 'Leben, Unterhaltung',
      /**
       * Name of a category, under "Life, entertainement"
       */
      activeSportFitness: 'Aktiver Sport, Fitness',
      /**
       * Name of a category, under "Life, entertainement"
       */
      booksAudioSubscriptions: 'Bücher, Audio, Abos',
      /**
       * Name of a category, under "Life, entertainement"
       */
      charityGifts: 'Spenden, Geschenke',
      /**
       * Name of a category, under "Life, entertainement"
       */
      cultureSportEvents: 'Kultur, Sportveranstaltungen',
      /**
       * Name of a category, under "Life, entertainement"
       */
      educationDevelopment: 'Bildung, Weiterentwicklung',
      /**
       * Name of a category, under "Life, entertainement"
       */
      healthCareDoctor: 'Gesundheit, Arzt',
      /**
       * Name of a category, under "Life, entertainement"
       */
      hobbies: 'Hobbys',
      /**
       * Name of a category, under "Life, entertainement"
       */
      holidayTripsHotels: 'Urlaub, Reisen, Hotels',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lifeEvents: 'Lebensereignisse',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lotteryGambling: 'Lotterie, Glücksspiel',
      /**
       * Name of a category, under "Life, entertainement"
       */
      tvStreaming: 'TV, Streaming',
      /**
       * Name of a category, under "Life, entertainement"
       */
      wellnessBeauty: 'Wellness, Schönheit',
      /**
       * Name of a category, at the root of the tree
       */
      communicationPc: 'Kommunikation, PC',
      /**
       * Name of a category, under "Communication, PC"
       */
      internet: 'Internet',
      /**
       * Name of a category, under "Communication, PC"
       */
      phoneCellPhone: 'Telefon, Handy',
      /**
       * Name of a category, under "Communication, PC"
       */
      postalServices: 'Postdienste',
      /**
       * Name of a category, under "Communication, PC"
       */
      softwareAppsGames: 'Software, Apps, Spiele',
      /**
       * Name of a category, at the root of the tree
       */
      financialExpenses: 'Finanzausgaben',
      /**
       * Name of a category, under "Financial expenses"
       */
      advisory: 'Beratung',
      /**
       * Name of a category, under "Financial expenses"
       */
      chargesFees: 'Gebühren, Spesen',
      /**
       * Name of a category, under "Financial expenses"
       */
      fines: 'Bussen',
      /**
       * Name of a category, under "Financial expenses"
       */
      insurances: 'Versicherungen',
      /**
       * Name of a category, under "Financial expenses"
       */
      taxes: 'Steuern',
      /**
       * Name of a category, at the root of the tree
       */
      investments: 'Anlagen',
      /**
       * Name of a category, under "Investments"
       */
      collections: 'Sammlungen',
      /**
       * Name of a category, under "Investments"
       */
      financialInvestments: 'Finanzanlagen',
      /**
       * Name of a category, under "Investments"
       */
      realty: 'Immobilien',
      /**
       * Name of a category, under "Investments"
       */
      savings: 'Ersparnisse',
      /**
       * Name of a category, under "Investments"
       */
      vehiclesChattels: 'Fahrzeuge, Wertgegenstände',
      /**
       * Name of a category, at the root of the tree
       */
      income: 'Einnahmen',
      /**
       * Name of a category, under "Income"
       */
      checksCoupons: 'Schecks, Gutscheine',
      /**
       * Name of a category, under "Income"
       */
      duesGrants: 'Beiträge, Zuschüsse',
      /**
       * Name of a category, under "Income"
       */
      gifts: 'Geschenke',
      /**
       * Name of a category, under "Income"
       */
      interestsDividends: 'Zinsen, Dividenden',
      /**
       * Name of a category, under "Income"
       */
      incomeLotteryGambling: 'Lotterie, Glücksspiel',
      /**
       * Name of a category, under "Income"
       */
      refunds: 'Rückerstattungen (Steuer, Kauf)',
      /**
       * Name of a category, under "Income"
       */
      rentalIncome: 'Mieteinnahmen',
      /**
       * Name of a category, under "Income"
       */
      sale: 'Verkauf',
      /**
       * Name of a category, under "Income"
       */
      wageInvoices: 'Lohn, Rechnungen',
      /**
       * Name of a category, at the root of the tree
       */
      others: 'Sonstiges',
    },
    business: {
      /**
       * Name of a category, at the root of the tree
       */
      salesRevenue: 'Verkaufserlöse',
      /**
       * Name of a category, under "Sales revenue"
       */
      products: 'Produkte',
      /**
       * Name of a category, under "Sales revenue"
       */
      services: 'Dienstleistungen',
      /**
       * Name of a category, at the root of the tree
       */
      otherRevenue: 'Sonstige Erlöse',
      /**
       * Name of a category, under "Other revenue"
       */
      interestCapitalGains: 'Zinsen, Kapitalgewinne',
      /**
       * Name of a category, under "Other revenue"
       */
      miscellaneousRevenue: 'Verschiedene Erlöse',
      /**
       * Name of a category, under "Other revenue"
       */
      refunds: 'Rückerstattungen (Steuer)',
      /**
       * Name of a category, at the root of the tree
       */
      newFunding: 'Neue Finanzierung',
      /**
       * Name of a category, under "New funding"
       */
      newEquityInvestments: 'Neue Beteiligungen',
      /**
       * Name of a category, under "New funding"
       */
      newNotesBonds: 'Neue Schuldscheine, Anleihen',
      /**
       * Name of a category, at the root of the tree
       */
      spaceEquipment: 'Räume, Ausrüstung',
      /**
       * Name of a category, under "Space, equipment"
       */
      equipmentRent: 'Gerätemiete, Leasing',
      /**
       * Name of a category, under "Space, equipment"
       */
      repairsMaintenance: 'Reparaturen, Wartung',
      /**
       * Name of a category, under "Space, equipment"
       */
      spaceRent: 'Raummiete',
      /**
       * Name of a category, under "Space, equipment"
       */
      utilities: 'Nebenkosten',
      /**
       * Name of a category, at the root of the tree
       */
      payrollTravel: 'Löhne, Reisen',
      /**
       * Name of a category, under "Payroll, travel"
       */
      contractors: 'Auftragnehmer',
      /**
       * Name of a category, under "Payroll, travel"
       */
      educationTeamEvents: 'Weiterbildung, Teamanlässe',
      /**
       * Name of a category, under "Payroll, travel"
       */
      employees: 'Angestellte',
      /**
       * Name of a category, under "Payroll, travel"
       */
      travelExpenses: 'Reisespesen',
      /**
       * Name of a category, at the root of the tree
       */
      inventoryPurchase: 'Wareneinkauf',
      /**
       * Name of a category, under "Inventory purchase"
       */
      goodsForSale: 'Handelswaren',
      /**
       * Name of a category, under "Inventory purchase"
       */
      material: 'Material',
      /**
       * Name of a category, under "Inventory purchase"
       */
      otherSupplies: 'Sonstiger Bedarf',
      /**
       * Name of a category, under "Inventory purchase"
       */
      parts: 'Teile',
      /**
       * Name of a category, at the root of the tree
       */
      operationalServices: 'Betriebliche Dienstleistungen',
      /**
       * Name of a category, under "Operational services"
       */
      customerServices: 'Kundendienst',
      /**
       * Name of a category, under "Operational services"
       */
      logisticsServices: 'Logistik',
      /**
       * Name of a category, under "Operational services"
       */
      marketingSalesServices: 'Marketing, Vertrieb',
      /**
       * Name of a category, under "Operational services"
       */
      operationsComputingServices: 'Betrieb, IT-Dienste',
      /**
       * Name of a category, under "Operational services"
       */
      otherKeyServices: 'Weitere Kerndienste',
      /**
       * Name of a category, at the root of the tree
       */
      otherBillsCharges: 'Weitere Rechnungen, Gebühren',
      /**
       * Name of a category, under "Other bills, charges"
       */
      accountingLegalServices: 'Buchhaltung, Rechtsdienste',
      /**
       * Name of a category, under "Other bills, charges"
       */
      interestChargesInsurance: 'Zinsen, Gebühren, Versicherung',
      /**
       * Name of a category, under "Other bills, charges"
       */
      otherAdminExpenses: 'Sonstige Verwaltungskosten',
      /**
       * Name of a category, under "Other bills, charges"
       */
      softwareTelecom: 'Software, Telekommunikation',
      /**
       * Name of a category, under "Other bills, charges"
       */
      taxes: 'Steuern',
      /**
       * Name of a category, at the root of the tree
       */
      loansRepayment: 'Darlehensrückzahlung',
      /**
       * Name of a category, under "Loans repayment"
       */
      notesBonds: 'Schuldscheine, Anleihen',
      /**
       * Name of a category, at the root of the tree
       */
      assetsPurchase: 'Anschaffungen',
      /**
       * Name of a category, under "Assets purchase"
       */
      equipmentTools: 'Ausrüstung, Werkzeug',
      /**
       * Name of a category, under "Assets purchase"
       */
      informationTechnology: 'Informationstechnik',
      /**
       * Name of a category, under "Assets purchase"
       */
      licences: 'Lizenzen',
      /**
       * Name of a category, under "Assets purchase"
       */
      machinesVehicles: 'Maschinen, Fahrzeuge',
      /**
       * Name of a category, under "Assets purchase"
       */
      propertyFurniture: 'Immobilien, Möbel',
    },
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'Anmelden',
      /**
       * Description search engines and link previews show for the login page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Melden Sie sich an, um Ihre Wallets zu synchronisieren und zu teilen. Ende-zu-Ende-verschlüsselt, daher kann niemand sie lesen, auch wir nicht.',
      form: {
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'Passwort',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Diesem Gerät vertrauen',
        /**
         * Tooltip of the link to the naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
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
      /**
       * Description search engines and link previews show for the signup page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Erstellen Sie ein Konto ohne Namen, E-Mail oder Telefonnummer. Wallets synchronisieren und teilen, Ende-zu-Ende-verschlüsselt, in der Schweiz gespeichert.',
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
         * A link to the naito Wallet documentation about it, named "Learn more", is interpolated as {more}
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
       * Title of the home page in search results, link previews and the browser tab. About 60 characters at most, since longer ones are cut
       */
      searchTitle: 'naito Wallet: private Budget-App, kein Bank-Login',
      /**
       * Description search engines and link previews show for the home page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Private Budget-App und Ausgabentracker ohne Bank-Login, KI und Werbung. Bankdatei importieren, Schulden unter Freund:innen verwalten. Gratis im Browser.',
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
      tip: {
        /**
         * Title of the tip on the only wallet of the home page, shown once the user has their first wallet
         */
        title: 'Ihr erstes Wallet',
        /**
         * Text of the tip on the only wallet of the home page, inviting the user to open it
         */
        body: 'Glückwunsch zum ersten Wallet! Öffnen Sie es, um Ihre Konten hinzuzufügen.',
      },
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
        title: 'Bekannte Personen',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'Personen, deren Identität Sie zuvor geprüft haben',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'Noch niemand. Öffnen Sie den Begrüßungslink einer Person, um sie hinzuzufügen, oder scannen Sie unten ihren QR-Code.',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Person per QR-Code hinzufügen',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'Die Kamera öffnen, um den Begrüßungs-QR-Code einer Person zu scannen, die bei Ihnen ist',
      },
      apiAccess: {
        /**
         * Heading of the share page's section about API keys, which let the user's own programs read or write some of their wallets
         */
        title: 'API-Zugriff',
        /**
         * Shown under the heading of the API access section
         */
        description: 'Externen Programmen die Arbeit mit naito Wallet erlauben',
        /**
         * Label of the button that opens the page managing API keys
         */
        manage: 'API-Schlüssel verwalten',
        /**
         * Tooltip and accessible name of the switch left of the button managing API keys. The switch turns API access on for this device. Turning it on opens a modal explaining API access first. Turning it off revokes every key
         */
        enable: 'API-Zugriff aktivieren',
      },
    },
    'share-api': {
      /**
       * Title of the page that manages API keys, which let a program of the user read or write some of their wallets
       */
      'share-api': 'API-Schlüssel',
      /**
       * Shown under the title of the API keys page
       */
      description:
        'Nur für Fortgeschrittene. Erstellen Sie für jedes externe Programm, das auf einige Ihrer Wallets zugreifen soll, einen eigenen Schlüssel. Entfernen Sie nicht genutzte Schlüssel, um Ihre Daten zu schützen',
      /**
       * Shown instead of the list of API keys when the user has none
       */
      empty: 'Noch keine API-Schlüssel',
      /**
       * Label of the button that opens the modal creating an API key
       */
      create: 'API-Schlüssel erstellen',
      /**
       * Shown under an API key's name, with when a program last used it. {date} is a date and time
       */
      lastUsed: 'Zuletzt genutzt {date}',
      /**
       * Shown under an API key's name when no program used it yet
       */
      neverUsed: 'Nie genutzt',
      /**
       * Warning on an API key that can no longer reach some of its wallets, because their key was replaced. Shown in place of when the key was last used
       */
      lost: 'Einige Wallets sind nicht mehr erreichbar. Erstellen Sie einen neuen Schlüssel',
      /**
       * Name shown for an API key whose details can't be decrypted, which only happens if the server tampered with them
       */
      unreadable: 'Unlesbarer Schlüssel',
      /**
       * Label of the icon button that revokes an API key
       */
      revoke: 'Entziehen',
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
      add: 'Zu bekannten Personen hinzufügen',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip:
        'Diese Person prüfen und zu Ihren bekannten Personen hinzufügen',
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
       * Notice under the card presenting the subscription, saying what naito Wallet is not. Its name can be mistaken for a payment or cryptocurrency wallet
       */
      disclaimer:
        'naito Wallet ist ein Werkzeug, um Ihr Geld zu erfassen. Es ist keine Bank, kein Zahlungsdienst und kein Kryptowährungs-Wallet und verwahrt oder bewegt nie Geld. Nichts, was es anzeigt, ist eine Finanzberatung.',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'Nicht mehr zahlen und Ihr Konto löschen. Ihre Wallets bleiben auf diesem Gerät',
      status: {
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
       * Button under the account's state on the subscription page, shown while the user has automatic top-ups or pending payments. It opens their list
       */
      pending: 'Automatische und ausstehende Aufladungen',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'Ihre Aufladungen konnten nicht geladen werden',
      cancelledInStore: {
        /**
         * Alert on the subscription page, when the user cancelled their Google Play subscription. It still pays until its end
         */
        google: 'Ihr Google-Play-Abo ist gekündigt und verlängert sich nicht.',
        /**
         * Alert on the subscription page, when the user cancelled their App Store subscription. It still pays until its end
         */
        apple: 'Ihr App-Store-Abo ist gekündigt und verlängert sich nicht.',
      },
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
       * Name of the link to the naito.one Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: 'Nutzungsbedingungen',
      /**
       * Name of the link to the naito.one Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'Datenschutzerklärung',
      /**
       * Name of the link to the naito.one Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'Store-Abo-Richtlinie',
      /**
       * Name of the link to the naito.one support page, at the bottom of the paywall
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
         * Heading of the section of the settings page that lists the pages of the naito.one website: documentation, support and legal documents
         */
        title: 'Hilfe und Rechtliches',
        /**
         * Name of the link to the naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'Dokumentation',
        /**
         * Name of the link to the naito.one support page, in the list of links on the settings page
         */
        support: 'Support',
        /**
         * Name of the link to the naito.one Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'Zahlungsrichtlinie',
        /**
         * Name of the link to the naito.one Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'Store-Abo-Richtlinie',
        /**
         * Name of the link to the naito.one legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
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
           * Shown under the disabled username field of the change password form
           */
          usernameHelp: 'Ihr Benutzername lässt sich nicht ändern',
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
            'Mir ist klar, dass ich bei Verlust dieses Geräts während des Ersetzens meiner Schlüssel den Zugriff auf alle meine Daten verliere, selbst wenn ich meine Passwörter kenne, es sei denn, ein anderes vertrauenswürdiges Gerät hält die Daten offline. Ein unterbrochenes Ersetzen der Schlüssel lässt sich immer fortsetzen.',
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
          'Der Schlüssel eines Wallets wird gerade ersetzt. Warten Sie, bis das fertig ist, bevor Sie Ihr Passwort ändern.',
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
        takingOver: 'Schlüssel von „{name}“ werden übernommen...',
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
           * Paragraph of the password change confirmation, shown when API access is on. The password change deletes every API key, because someone who knew the old password could have created one
           */
          apiKeys:
            'Ihre API-Schlüssel werden gelöscht, da jede Person, die Ihr altes Passwort kannte, einen erstellt haben könnte. Erstellen Sie danach auf der Seite „Teilen“ neue Schlüssel.',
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
            'Ein anderes Gerät hat begonnen, die Schlüssel von {names} zu ersetzen, und ist nicht fertig geworden. Beim Ändern Ihres Passworts wird diese Schlüsselersetzung zuerst übernommen.',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            'Ein anderes Gerät ersetzt die Schlüssel der Wallets {ids}, und dieses Gerät speichert sie nicht. Sie bleiben gesperrt, bis jenes Gerät fertig ist.',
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
      /**
       * Shown under the title of the records page in place of its dates when the page shows records of all time
       */
      allTime: 'Gesamter Zeitraum',
      /**
       * Button at the bottom of the filter sheet of the records page, which opens the export modal for the records the page shows
       */
      export: 'Sichtbare Buchungen exportieren',
      /**
       * Title of the alert shown on the records page after an import, until the user closes it. The number of rows imported is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '{count} Zeile importiert | {count} Zeilen importiert',
      /**
       * In the alert shown after an import, when some imported rows got no category, so they went under the "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedMissing:
        'Für {count} davon konnten wir keine Kategorie wählen. | Für {count} davon konnten wir keine Kategorie wählen.',
      /**
       * In the alert shown after an import, when some imported rows are transfers whose other account the file doesn't name, so they went to "Outside", meaning out of the wallet. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedOutside:
        '{count} Umbuchung führt aus dem Wallet hinaus. Wenn sie auf eines Ihrer Konten ging, wählen Sie es in der Buchung aus. | {count} Umbuchungen führen aus dem Wallet hinaus. Wenn sie auf Ihre anderen Konten gingen, wählen Sie sie in den Buchungen aus.',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported transfers going outside the wallet
       */
      showOutside: 'Umbuchungen anzeigen',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported rows under the "Missing" category
       */
      showMissing: 'Fehlende anzeigen',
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
       * Shown under the title of the planned payments page, saying the list has no span to choose: it holds every planned payment, whenever it falls due
       */
      showsAll: 'Die geplanten Zahlungen aller Perioden',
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
      openTip: {
        /**
         * Title of the tip on the first planned payment of the list
         */
        title: 'Eine geplante Zahlung öffnen',
        /**
         * Text of the tip on the first planned payment of the list
         */
        body: 'Klicken Sie auf eine geplante Zahlung, um ihre Details, ihre nächsten Termine und die Buchungen zu sehen, die sie schon erzeugt hat.',
      },
      formTip: {
        /**
         * Title of the tip on the date and repeat fields of the form, shown the first time the user creates a planned payment from this page
         */
        title: 'Einmalig oder wiederkehrend',
        /**
         * Text of the tip on the date and repeat fields of the form. The form is the one used for records everywhere in the app
         */
        body: 'Es ist dasselbe Formular wie für Buchungen. Eine geplante Zahlung kann einmal an einem künftigen Datum stattfinden oder sich wiederholen.',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Link under the planned payment to a debt it repays or adds to, with the person's name interpolated as {payee}
       */
      debt: 'Schuld mit {payee}',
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
       * Shown under the date of the next payment of a planned payment that validates itself. That payment becomes a record on its own when its date passes
       */
      upcomingAuto: 'Wird automatisch gebucht',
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
    'wallets-walletId-budgets': {
      /**
       * Title of the budgets page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-budgets': 'Budgets',
      /**
       * Shown in place of the list when the wallet has no budget
       */
      empty: 'Dieses Wallet hat kein Budget.',
      /**
       * Shown in place of the list when the wallet has budgets but none matches the filter and the search
       */
      noMatch: 'Kein Budget passt.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has budgets but all of them ended
         */
        active: 'Kein Budget ist aktiv.',
        /**
         * Shown in place of the list when the wallet has budgets but none of them ended
         */
        ended: 'Kein Budget ist beendet.',
      },
      /**
       * Tooltip of the button at the end of the budgets page that opens the form of a new budget
       */
      createTooltip:
        'Legen Sie fest, wie viel Sie in einer Kategorie oder mit bestimmten Labels ausgeben oder einnehmen möchten, wiederkehrend oder für einen bestimmten Zeitraum',
      /**
       * Sort of the budgets by how much of the current period's amount they already spent or received
       */
      sortSpent: 'Ausgegeben',
    },
    'wallets-walletId-budgets-budgetId': {
      /**
       * Title of the page of one budget
       */
      'wallets-walletId-budgets-budgetId': 'Budget',
      /**
       * Heading of the chart of what the budget's past periods spent or received, against the amount each one expected
       */
      periods: 'Vergangene Perioden',
      /**
       * Bars of the chart of the past periods: what the matching records came to in each period
       */
      spent: 'Gebucht',
      /**
       * Line of the chart of the past periods: the amount each period expected
       */
      expected: 'Budgetiert',
      /**
       * Line of the chart of the past periods of a budget that rolls over: the amount each period had, with what earlier periods left or overspent
       */
      available: 'Mit Übertrag',
      /**
       * Button before the dates of the shown period, which shows the period before it
       */
      older: 'Frühere Periode',
      /**
       * Button after the dates of the shown period, which shows the period after it
       */
      newer: 'Spätere Periode',
      /**
       * Heading of the planned payments the budget counts
       */
      planned: 'Geplante Zahlungen',
      /**
       * Heading of the records the budget counts in the shown period
       */
      records: 'Buchungen dieser Periode',
      /**
       * Shown in place of the records when the shown period has none the budget counts
       */
      noRecords: 'In dieser Periode ist nichts gebucht.',
      /**
       * Floating button opening the form of a new planned payment counted in the budget
       */
      planPayment: 'Zahlung planen',
      /**
       * Floating button deleting the budget, and title of the modal confirming it
       */
      delete: 'Budget löschen',
      /**
       * Body of the modal confirming the deletion of a budget
       */
      deleteWarning:
        'Das Budget und sein Verlauf werden gelöscht. Seine Buchungen bleiben.',
      /**
       * Second paragraph of the modal confirming the deletion of a budget. {link} is the endInsteadLink text, which opens the budget form
       */
      endInstead:
        'Um seinen Verlauf zu behalten, können Sie stattdessen {link}.',
      /**
       * Link of the endInstead paragraph, which closes the modal and opens the budget form
       */
      endInsteadLink: 'ein Enddatum setzen',
      /**
       * Error toast shown when the budget could not be deleted
       */
      deleteFailed: 'Budget konnte nicht gelöscht werden',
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
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt, the money lent, borrowed or paid back
       */
      lend: 'Geld verleihen oder leihen',
      /**
       * Tooltip of the "Lend or borrow money" button of the modal opened by "Create debt"
       */
      lendTooltip:
        'Geld erfassen, das den Besitzer gewechselt hat, und dafür eine Schuld eröffnen',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share someone owes the user
       */
      split: 'Zahlung aufteilen',
      /**
       * Tooltip of the "Split a payment" button of the modal opened by "Create debt"
       */
      splitTooltip: 'Eine Zahlung erfassen, die Sie sich mit anderen teilen',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share the user owes for the whole amount
       */
      paidForMe: 'Jemand hat für mich bezahlt',
      /**
       * Tooltip of the "Someone paid for me" button of the modal opened by "Create debt"
       */
      paidForMeTooltip:
        'Eine Zahlung erfassen, die jemand für Sie gemacht hat und die Sie der Person nun schulden',
      /**
       * First row of the picker opened by "Split a payment" or "Someone paid for me", opening the form of a new payment instead of a recorded one
       */
      newPayment: 'Neue Zahlung',
      /**
       * Title of the picker of the records that can be split, opened by "Split an existing payment"
       */
      pickRecord: 'Zahlung auswählen',
      openTip: {
        /**
         * Title of the tip on the first debt of the list
         */
        title: 'Eine Schuld öffnen',
        /**
         * Text of the tip on the first debt of the list
         */
        body: 'Klicken Sie auf eine Schuld, um ihre Buchungen zu sehen, sie zu bearbeiten oder ihre Rückzahlung zu planen.',
      },
      formTip: {
        /**
         * Title of the tip on the record form, shown the first time the user adds a debt from this page
         */
        title: 'Dasselbe Formular wie für Buchungen',
        /**
         * Text of the tip on the record form opened from the debts page. The wallet overview is the wallet's home page, whose add button offers the same choices
         */
        body: 'Eine Schuld besteht aus Buchungen, daher ist es absichtlich dasselbe Formular. Schulden lassen sich auch aus der Wallet-Übersicht hinzufügen.',
      },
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
        'Alle Buchungen der Schuld bleiben erhalten, aber sie wandert in den Bereich „Abgeschlossen“, obwohl sie nicht beglichen ist. Ihre geplanten Rückzahlungen werden gelöscht, und geplante Zahlungen, die mit dieser Schuld aufgeteilt sind, tragen nicht mehr zu ihr bei. Später können Sie sie wieder öffnen.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'Die Schuld wandert zurück in den Bereich „Offen“.',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'Schuld konnte nicht geändert werden',
      /**
       * Label of the button opening the form of a planned payment that pays the debt back, by default in full a month from now
       */
      planRepayment: 'Rückzahlung planen',
      /**
       * Heading of the planned payments that repay the debt or add to it, above the list of its records
       */
      planned: 'Geplant',
      /**
       * Heading of the records of the debt, under its planned payments
       */
      records: 'Buchungen',
      /**
       * Title of the modal shown when the debt's balance just reached zero while repayments are still planned
       */
      settledTitle: 'Schuld beglichen',
      /**
       * Body of the modal shown when the debt's balance just reached zero while repayments are still planned. {n} is how many are planned
       */
      settledQuestion:
        'Diese Schuld ist beglichen, aber eine Rückzahlung ist noch geplant. Löschen? | Diese Schuld ist beglichen, aber {n} Rückzahlungen sind noch geplant. Löschen?',
      /**
       * Button of the modal shown when the debt is settled, keeping the planned repayments
       */
      keepRepayments: 'Behalten',
      /**
       * Button of the modal shown when the debt is settled, deleting the planned repayments
       */
      deleteRepayments: 'Löschen',
      /**
       * Title of the error notification shown when deleting the planned repayments of a settled debt fails
       */
      deleteRepaymentsFailed:
        'Geplante Rückzahlungen konnten nicht gelöscht werden',
      tip: {
        /**
         * Title of the first step of the tip on a debt's page, pointing at the button editing the debt
         */
        editTitle: 'Die Schuld bearbeiten',
        /**
         * Text of the first step of the tip on a debt's page. A debt is a list of records, each with a description of its own
         */
        editBody:
          'Beim Bearbeiten der Schuld ändern Sie ihren Namen und ihre Angaben, während jede Buchung ihre eigene Beschreibung behält.',
        /**
         * Title of the second step of the tip on a debt's page, pointing at the "Plan a repayment" button
         */
        planTitle: 'Rückzahlung planen',
        /**
         * Text of the second step of the tip on a debt's page, on the button that opens the form of a planned payment settling the debt
         */
        planBody:
          'Planen Sie die Rückzahlung des Restbetrags dieser Schuld, auf einmal oder in mehreren Zahlungen.',
      },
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
      /**
       * Heading of the section at the end of the categories page listing the categories the wallet needs, such as transfers and adjustments, which can't be deleted
       */
      needed: 'Vom Wallet benötigt',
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
       * Title of the page of a wallet that imports files into it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'Import',
      /**
       * Heading of the import section
       */
      importTitle: 'Import',
      /**
       * Shown under the disabled file drop zone of a demo wallet, a wallet of made-up data
       */
      demo: 'Die Daten eines Demo-Wallets sind erfunden, daher lässt sich nichts hineinimportieren.',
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
       * Heading of the section about what the app remembers from past imports
       */
      historyTitle: 'Importverlauf',
      /**
       * Under the import history heading
       */
      historyDescription:
        'Die App merkt sich, wie Sie jede Art von Datei eingerichtet haben, in allen Ihren Wallets, damit die nächste gleiche Datei noch klüger importiert wird.',
      /**
       * Label of the button that opens the modal forgetting the import history
       */
      forgetHistory: 'Importverlauf vergessen',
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
      rateTip: {
        /**
         * Title of the tip on the exchange rate field, shown the first time the user picks a currency other than the wallet's main one
         */
        title: 'Wechselkurs',
        /**
         * Text of the tip on the exchange rate field and the button beside it, which looks the rate up online
         */
        body: 'Dieser Kurs rechnet die Summe des Kontos in die Hauptwährung um, und der Button daneben sucht ihn anonym für Sie. Sie können ihn jederzeit ändern. Jede Umbuchung behält ihren eigenen Kurs vom Tag, an dem sie gemacht wurde.',
      },
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server, which the user knows as the cloud
       */
      busy: 'Synchronisiert mit der Cloud',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'Offline',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server, which the user knows as the cloud
       */
      online: 'Ihr Gerät und die Cloud sind auf demselben Stand',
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
       * Button beside the colour field of the category form, shown when the category's colour differs from the one of the category it sits under. Sets the colour to that one
       */
      parentColor: 'Farbe der übergeordneten Kategorie verwenden',
      /**
       * Button inside the name field of the category form, shown when the user renamed one of the categories the wallet started with. Gives it back its default name, which then follows the app's language
       */
      defaultName: 'Standardnamen verwenden',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'Kategorie konnte nicht gespeichert werden',
    },
    categoryTreeNode: {
      /**
       * Tooltip of the button on a row of the categories page that creates a category inside that one
       */
      create: 'Unterkategorie hinzufügen',
      /**
       * Tooltip of the lock shown in place of the delete button on a category the wallet needs, such as transfers or adjustments
       */
      needed:
        'Das Wallet braucht diese Kategorie, sie lässt sich daher nicht löschen.',
      /**
       * Tooltip of the lock shown in place of the delete button on a category holding, somewhere under it, a category the wallet needs
       */
      holdsNeeded:
        'Eine Kategorie darin wird vom Wallet gebraucht, sie lässt sich daher nicht löschen.',
    },
    categoryChipIcon: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: 'Aus einer geplanten Zahlung',
      /**
       * Screen reader text on a record that is someone's share of a record split with them. Sighted users only see an icon
       */
      share: 'Anteil an einer aufgeteilten Buchung',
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
      /**
       * Hint below the icons found by a search, also shown alone when none matched. It suggests searching generic and alternative words. In the translations, keep the examples in English, as the icons can only be searched for in English
       */
      broader:
        'Nichts Passendes gefunden? Versuchen Sie allgemeinere oder andere Wörter (photo statt picture, bowl statt food)',
    },
    budgetItem: {
      /**
       * What a budget spent or received in its current period, against what it expects. {spent} and {amount} are amounts
       */
      spent: '{spent} von {amount}',
      /**
       * Days left in the budget's current period. {n} is the number of days
       */
      daysLeft: 'Letzter Tag | Noch {n} Tage',
      /**
       * Shown in place of the days left by a budget whose first period is yet to come. {date} is its start
       */
      startsOn: 'Beginnt am {date}',
      /**
       * Shown in place of the days left by a budget whose last period is over. {date} is its end
       */
      endedOn: 'Endete am {date}',
      /**
       * Badge on a budget whose periods carry what they leave or overspend into the next ones
       */
      rollsOver: 'Mit Übertrag',
      /**
       * Shown in place of the days left when the user looks at a past period of a budget that goes on
       */
      past: 'Vergangene Periode',
      /**
       * Shown under the progress of an expense budget that spent more than it expects. {amount} is how much more
       */
      over: '{amount} zu viel',
      /**
       * Shown under the progress of a budget that hasn't reached what it expects. {amount} is how much is missing
       */
      left: '{amount} übrig',
      /**
       * Shown under the progress of an income budget that received more than it expects. {amount} is how much more
       */
      extra: '{amount} mehr',
    },
    budgetFormModal: {
      kinds: {
        /**
         * Tab of the budget form for a budget counting expenses, and option of the budgets page's filter that leaves only those budgets
         */
        expense: 'Ausgaben',
        /**
         * Tab of the budget form for a budget counting income, and option of the budgets page's filter that leaves only those budgets
         */
        income: 'Einnahmen',
      },
      /**
       * Label of the field naming the budget
       */
      name: 'Name',
      /**
       * Help of the name field, which may stay empty
       */
      nameHelp: 'Optional, sonst gilt der Kategoriename oder die Labels',
      /**
       * Label of the field holding what the budget expects in each period
       */
      amount: 'Betrag pro Periode',
      /**
       * Help of the amounts of the budget, listed with the period each one starts from
       */
      amountHelp: 'Jeder Betrag gilt von seiner Periode bis zur nächsten',
      /**
       * Switch making what a budget's period leaves or overspends add to, or take from, the periods after it
       */
      rollover: 'Übertragen',
      /**
       * Help of the switch making what a budget's period leaves or overspends carry into the periods after it, until the next amount starts
       */
      rolloverHelp:
        'Was eine Periode übrig lässt oder zu viel ausgibt, geht in die folgenden über, bis zum nächsten Betrag',
      /**
       * Period an amount applies from. {date} is the start of that period
       */
      from: 'Ab {date}',
      /**
       * Accessible name of the field choosing the period a new amount applies from
       */
      period: 'Erste Periode',
      /**
       * Button inside an amount that fills it with what the matching records came to per period while that amount applies, over the last 12 months at most
       */
      average: 'Mit dem Durchschnitt der passenden Buchungen füllen',
      /**
       * Button removing one amount. The amount before it then applies until the next one
       */
      deleteAmount: 'Betrag löschen',
      /**
       * Button adding an amount that applies from a period the user picks
       */
      addAmount: 'Betrag hinzufügen',
      /**
       * Label of the field choosing the category the budget counts
       */
      category: 'Kategorie',
      /**
       * Choice of the category field that counts records of every category
       */
      anyCategory: 'Alle Kategorien',
      /**
       * Help of the labels field
       */
      labelsHelp: 'Zählt Buchungen mit mindestens einem davon',
      /**
       * Label of the field holding the start of the budget's first period
       */
      start: 'Beginn',
      /**
       * Label of the field choosing how long each period of the budget lasts
       */
      repeats: 'Periode',
      /**
       * Choice of the period field for a budget with a single period, from its start to its end, such as a trip
       */
      once: 'Einmalig, bis zum Enddatum',
      periods: {
        /**
         * Choice of the period field. {n} is the number of days each period lasts
         */
        daily: 'Jeden Tag | Alle {n} Tage',
        /**
         * Choice of the period field. {n} is the number of weeks each period lasts
         */
        weekly: 'Jede Woche | Alle {n} Wochen',
        /**
         * Choice of the period field. {n} is the number of months each period lasts
         */
        monthly: 'Jeden Monat | Alle {n} Monate',
        /**
         * Choice of the period field. {n} is the number of years each period lasts
         */
        yearly: 'Jedes Jahr | Alle {n} Jahre',
      },
      /**
       * Accessible name of the field beside the period, holding how many days, weeks, months or years each period lasts
       */
      interval: 'Länge',
      /**
       * Label of the field holding the day the budget stops, excluded
       */
      end: 'Ende',
      /**
       * Error of the end field when it is not after the start
       */
      endBeforeStart: 'Muss nach dem Beginn liegen',
      /**
       * Label of the field holding the amount prefilled on the records added from the budget
       */
      recordValue: 'Betrag pro Buchung',
      /**
       * Help of the amount per record field
       */
      recordValueHelp:
        'Vorausgefüllt in den Buchungen, die Sie aus dem Budget hinzufügen',
      /**
       * Error toast shown when the budget could not be saved
       */
      failed: 'Budget konnte nicht gespeichert werden',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'Kategorie „{name}“ löschen?',
      /**
       * Shown in the delete modal above the list of the category's sub-categories, which are deleted with it
       */
      branch: 'Die Unterkategorien werden mitgelöscht:',
      /**
       * Label of the field choosing where the records of the deleted category and its sub-categories go, when they hold records but no planned payment. {n} is the number of records
       */
      movingRecords:
        'Ihre Buchung wandert nach | Ihre {n} Buchungen wandern nach',
      /**
       * Label of the field choosing where the planned payments of the deleted category and its sub-categories go, when they hold planned payments but no record. {n} is the number of planned payments
       */
      movingPlanned:
        'Ihre geplante Zahlung wandert nach | Ihre {n} geplanten Zahlungen wandern nach',
      /**
       * Label of the field choosing where the budgets of the deleted category and its sub-categories go, when they hold budgets but no record or planned payment. {n} is the number of budgets
       */
      movingBudgets: 'Ihr Budget wandert nach | Ihre {n} Budgets wandern nach',
      /**
       * Label of the field choosing where the contents of the deleted category and its sub-categories go, when they hold several kinds of things. {contents} is a list of `records`, `planned` and `budgets`, such as "3 records and 1 budget"
       */
      movingSeveral: 'Ihre {contents} wandern nach',
      /**
       * Number of records, inserted into `movingSeveral`. {n} is the number
       */
      records: '{n} Buchung | {n} Buchungen',
      /**
       * Number of planned payments, inserted into `movingSeveral`. {n} is the number
       */
      planned: '{n} geplante Zahlung | {n} geplante Zahlungen',
      /**
       * Number of budgets, inserted into `movingSeveral`. {n} is the number
       */
      budgets: '{n} Budget | {n} Budgets',
      /**
       * Title of the list choosing which category the records, planned payments and budgets move to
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
      tip: {
        /**
         * Title of the tip on the button creating an account, shown while the wallet has none
         */
        title: 'Erstellen Sie Ihr erstes Konto',
        /**
         * Text of the tip on the button creating an account, saying what an account is
         */
        body: 'Ein Konto ist der Ort, an dem Ihr Geld liegt, etwa ein Bankkonto, eine Karte oder Bargeld. Buchungen brauchen eines.',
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
      /**
       * Title of the question shown when the user closes, without saving, the record form the iPhone app filled from an Apple Pay payment
       */
      paymentClosedTitle: 'Diese Transaktion später erfassen?',
      /**
       * Body of the question shown when the user closes, without saving, the record form filled from an Apple Pay payment
       */
      paymentClosedDescription:
        '„Später“ bietet diese Apple-Pay-Transaktion beim nächsten Öffnen der App erneut an. „Verwerfen“ löscht sie endgültig.',
      /**
       * Button keeping the Apple Pay payment, to offer it again the next time the app opens
       */
      later: 'Später',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'Konten',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's categories
       */
      categories: 'Kategorien',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's labels
       */
      labels: 'Labels',
      /**
       * Accessible name of the tabs narrowing the records to income, expenses or transfers
       */
      kind: 'Art der Buchungen',
      kinds: {
        /**
         * Tab showing every kind of record
         */
        all: 'Alle',
        /**
         * Tab showing only the records bringing money in, transfers left out
         */
        income: 'Einnahmen',
        /**
         * Tab showing only the records taking money out, transfers left out
         */
        expense: 'Ausgaben',
        /**
         * Tab showing only the transfers, between the wallet's accounts or with the outside
         */
        transfer: 'Umbuchungen',
      },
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
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: '{currency} verwenden',
      /**
       * Tooltip and accessible name of the button next to the currency picker, shown when the chosen currency is a custom one. It opens a modal to rename it or change its decimals
       */
      edit: 'Währung bearbeiten',
    },
    currencyModal: {
      /**
       * Option of the decimals field in the custom currency modal, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} Dezimalstelle | {count} Dezimalstellen',
      /**
       * Label of the field in the custom currency modal setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'Dezimalstellen',
      /**
       * Message under the fields of the custom currency modal, when the wallet already uses that currency. The currency's name before the edit is interpolated as {currency}
       */
      shared: 'Gilt für alles in diesem Wallet in {currency}',
      /**
       * Error under the name field of the custom currency modal, when the name is a currency the wallet already uses or a standard one. The typed name is interpolated as {currency}
       */
      exists: '{currency} gibt es bereits. Wählen Sie sie aus der Liste',
      /**
       * Title of the modal adding a currency that isn't in the list, such as a cryptocurrency or loyalty points, or renaming one
       */
      title: 'Eigene Währung',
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
       * Offer shown after the user edited a transfer whose other side is in their wallet {wallet}, when that side now has another date or amount. Accepting gives it the date, and the amount when both accounts have the same currency
       */
      matchPeer: 'Die andere Seite in „{wallet}“ angleichen?',
      /**
       * Button accepting the offer to update the other side of a transfer in another wallet
       */
      acceptMatchPeer: 'Angleichen',
      /**
       * Offer shown after the user deleted a transfer whose other side is in their wallet {wallet}, or sent it somewhere else. Accepting deletes that other side
       */
      deletePeer: 'Auch die andere Seite in „{wallet}“ löschen?',
      /**
       * Button accepting the offer to delete the other side of a transfer in another wallet
       */
      acceptDeletePeer: 'Löschen',
      /**
       * Button dismissing the offer to update or delete the other side of a transfer in another wallet
       */
      declinePeer: 'Behalten',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'Lebensmittel AG',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'Monatseinkauf',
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
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'Dieses Startdatum kann nicht verwendet werden',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        'Das Verschieben des Startdatums plant alle Zahlungen danach neu, es muss daher nach der letzten bereits gebuchten Zahlung liegen. Bereits Gebuchtes wird nicht geändert.',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'Geplante Zahlung bearbeiten',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'Diese Zahlung buchen',
      /**
       * Title of the form, and label of the button opening it, when the next payment of a planned payment that validates itself is turned into a record before its date
       */
      validateEarly: 'Diese Zahlung vorzeitig buchen',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'Dieses Datum liegt in der Vergangenheit',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        'Das gewählte Datum liegt in der Vergangenheit, daher wird dies als normale Buchung statt als geplante Zahlung erfasst. Brechen Sie ab, um das Datum zu ändern.',
      /**
       * Title of the modal shown when an entry added from a budget is dated outside that budget, so the budget doesn't count it
       */
      outsideBudgetTitle: 'Außerhalb des Budgets',
      /**
       * Paragraph of the modal shown when an entry added from a budget is dated outside that budget
       */
      outsideBudgetWarning:
        'Das gewählte Datum liegt vor dem Beginn oder nach dem Ende des Budgets, daher zählt das Budget diesen Eintrag nicht. Brechen Sie ab, um das Datum zu ändern.',
      /**
       * Title of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureTitle: 'Dieses Datum liegt in der Zukunft',
      /**
       * Paragraph of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureWarning:
        'Das gewählte Datum liegt in der Zukunft, daher wird dies als geplante Zahlung statt als Buchung erfasst. Brechen Sie ab, um das Datum zu ändern.',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'Diese geplante Zahlung wird auf jedem Gerät gelöscht, das dieses Wallet hält. Die Buchungen, die sie bereits erzeugt hat, bleiben erhalten.',
      /**
       * Label of the button deleting a planned payment, and title of the modal confirming it
       */
      deletePlanned: 'Geplante Zahlung löschen',
      /**
       * Title of the error notification shown when the planned payment could not be deleted
       */
      deletePlannedFailed: 'Geplante Zahlung konnte nicht gelöscht werden',
      /**
       * Tooltip of the disabled button moving part of a record to another category, when the record is a transfer or on a debt, or when it has no amount left to move
       */
      movePartBlocked: 'Nichts zum Verschieben',
      /**
       * Title of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardTitle: 'Ohne Speichern schließen?',
      /**
       * Body of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardWarning:
        'Sie haben einen Teil dieser Buchung in eine andere Kategorie verschoben, wodurch ihr Betrag gesunken ist. Wenn Sie ohne Speichern schließen, geht die Verschiebung verloren und die Buchung behält ihren ursprünglichen Betrag.',
      /**
       * Button of the confirmation that closes it and returns to the record form
       */
      keepEditing: 'Weiter bearbeiten',
    },
    recordMovePartModal: {
      /**
       * Hint of the amount to move: the field also takes a calculation with + - * and /, and shows its result. Keep the example as it is
       */
      calculate: 'Sie können rechnen, etwa 4.5+12',
      /**
       * Title of the modal moving part of the amount of a record to another category, and label of the button opening it
       */
      title: 'Teil in andere Kategorie verschieben',
      /**
       * Description of the modal moving part of the amount of a record to another category
       */
      description:
        'Beim Speichern wird der Teil eine eigene Buchung mit gleichem Datum, Konto und Empfänger:in.',
      /**
       * Under the amount field, while it holds no amount that can move. {amount} is the amount the moved part has to stay below
       */
      limit: 'Weniger als {amount}',
      /**
       * Under the amount field. {amount} is what stays on the record once the part has moved
       */
      rest: '{amount} bleiben auf dieser Buchung',
      /**
       * Button moving the part to the category
       */
      move: 'Verschieben',
      tip: {
        /**
         * Title of the tip shown the first time the user opens the modal
         */
        title: 'Verschieben oder aufteilen?',
        /**
         * Text of the tip, telling moving a part apart from sharing a payment with other people. {split} is the label of the record form's button for the latter, `recordShares.add`
         */
        body: 'Verschieben Sie, wenn ein Teil dieser Buchung in eine andere Kategorie gehört, etwa Socken und Lebensmittel aus demselben Einkauf. Teilen Sie sich die Ausgabe dagegen mit jemandem, schließen Sie dies und nutzen Sie stattdessen „{split}“ in der Buchung.',
      },
    },
    recordFormKinds: {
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
        /**
         * Option of the record form field choosing the kind of record, for an entry on a debt whose amount is fixed to bring the debt back to zero
         */
        settle: 'Begleichen',
      },
    },
    recordFormAmounts: {
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'Erhaltener Betrag',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'Wechselkurs',
      /**
       * Tooltip of the amount of the other side of a transfer to another of the user's wallets, named {wallet}, when the user clicks it. That amount can only be changed in that wallet
       */
      peerAmount: 'Diesen Betrag in „{wallet}“ ändern',
    },
    recordFormSides: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'Vom Konto',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'Auf Konto',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: 'Muss die andere Seite der Umbuchung sein',
      /**
       * Message shown under the second side of a transfer when neither side is an account of the wallet the form is open in, such as Outside and an account of another wallet
       */
      noWalletSide: 'Eine Seite muss ein Konto dieses Wallets sein',
      /**
       * Message shown under a side of a transfer when the user picks an account of the wallet that holds the transfer's other side, while that side hasn't downloaded to this device
       */
      peerNotLoaded:
        'Die andere Seite in diesem Wallet ist noch nicht heruntergeladen, versuchen Sie es online erneut',
      /**
       * Message shown under the second side of a transfer that would become a planned payment, when one side is an account of another wallet
       */
      plannedOtherWallet:
        'Eine geplante Umbuchung kann noch kein anderes Wallet nutzen',
      /**
       * Label above the account a transfer takes money from, when that account is in another of the user's wallets, named {wallet}
       */
      fromWallet: 'Von {wallet}',
      /**
       * Label above the account a transfer puts money into, when that account is in another of the user's wallets, named {wallet}
       */
      toWallet: 'Auf „{wallet}“',
    },
    recordFormSchedule: {
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'Datum und Uhrzeit',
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
      chooseRecurrence: 'Wiederholung auswählen',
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
      autoValidateTip: {
        /**
         * Title of the tip on the auto validate checkbox, shown the first time the user makes a record recurring
         */
        title: 'Automatisch bestätigen',
        /**
         * Text of the tip on the auto validate checkbox. Validating a payment turns it into a record
         */
        body: 'Ohne Haken bestätigen Sie jede Zahlung selbst. Mit Haken wird jede Zahlung nach Ablauf ihres Datums von selbst zur Buchung. In beiden Fällen können Sie eine Zahlung auch früher buchen oder eine automatisch gebuchte bearbeiten.',
      },
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'Startdatum und -uhrzeit',
      /**
       * Label of the field holding when a one-time planned payment is due, as long as no recurrence is chosen
       */
      futureDate: 'Datum und Uhrzeit in der Zukunft',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        'Ein neues Startdatum muss nach allen bereits gebuchten Zahlungen liegen',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'Ungültiges Datum und Uhrzeit',
    },
    recordFormDebt: {
      /**
       * Label of the button that books the entry on a debt, as money lent to or borrowed from someone, and title of the modal listing the debts to pick from
       */
      linkDebt: 'Verleihen/Leihen',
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
        'Eine neue Schuld eröffnen und diese Buchung damit verknüpfen',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: 'Schuld mit: {name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: 'Von Schuld lösen',
    },
    recordShares: {
      /**
       * Label of the list of people a record is split with, each owing part of it or having paid part of it
       */
      title: 'Geteilt mit',
      /**
       * Button in the person picker creating a new debt with the name typed in the search, interpolated as {payee}
       */
      createDebt: 'Neue Schuld mit {payee}',
      /**
       * Accessible name of the amount of a share. Its placeholder is the currency code
       */
      amount: 'Betrag',
      /**
       * Option of a share where the person owes the user that amount, as they paid it for them
       */
      owesMe: 'schuldet mir',
      /**
       * Option of a share where the user owes the person that amount, as they paid it for the user
       */
      iOwe: 'schulde ich',
      /**
       * Button at the bottom of the person picker of a split share, which removes the share
       */
      remove: 'Anteil entfernen',
      /**
       * Line under the shares giving the part of the total that is the user's own, interpolated as {amount}
       */
      part: 'Ihr Anteil: {amount}',
      /**
       * Button beside the user's part giving every share and the user's part the same amount
       */
      splitEvenly: 'Gleichmäßig aufteilen',
      /**
       * Tooltip of the button splitting the total evenly. Warns that it replaces the amount of every share
       */
      splitEvenlyTooltip:
        'Alle bekommen denselben Anteil am Gesamtbetrag, Sie eingeschlossen',
      /**
       * Button adding a person to share the record with
       */
      add: 'Aufteilen',
      /**
       * Short error beside the title of the shares when one has no person or no amount above zero
       */
      incomplete: 'Person oder Betrag fehlt',
      /**
       * Short error beside the title of the shares when two of them are with the same person
       */
      twice: 'Dieselbe Person zweimal',
      /**
       * Short error beside the title of the shares when what others owe the user is the whole amount or more, leaving the user no part
       */
      owedTooMuch: 'Geschuldete Anteile zu hoch',
      /**
       * Short error beside the title of the shares when what others paid for the user is more than the amount
       */
      paidTooMuch: 'Bezahlte Anteile zu hoch',
      tip: {
        /**
         * Title of the tip shown once the user split a record with someone for the first time
         */
        title: 'Eine Buchung aufteilen',
        /**
         * Text of the tip on the shares of a record. "Owes me" and "I owe" are the two options of the select on each share
         */
        body: 'Sie haben 90 fürs Abendessen mit zwei anderen bezahlt, die Ihnen je ein Drittel schulden: Erfassen Sie eine Ausgabe von 90 und fügen Sie jede Person mit 30 unter „schuldet mir“ hinzu. Nur Ihr Anteil zählt in der Kategorie, und die Schuld der anderen steigt. „schulde ich“ deckt den umgekehrten Fall ab, etwa wenn jemand Ihre Pizza bezahlt oder einen Einkauf, den Sie später fertig bezahlen.',
      },
    },
    recordItem: {
      /**
       * Screen reader text before the full amount shown under a split record's own part, the amount a bank statement shows
       */
      total: 'Voller Betrag, vor dem Aufteilen',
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
      /**
       * Badge on a planned payment whose payments become records on their own when their date passes. The user doesn't have to approve them
       */
      autoValidates: 'Bestätigt automatisch',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'Sortieren',
      /**
       * Accessible name of the handle above the filter bar, which opens and closes the drawer holding the other filters
       */
      filters: 'Filter',
      /**
       * Button at the end of the filter bar putting every filter but the span back to showing everything, the search included
       */
      clear: 'Filter zurücksetzen',
      /**
       * Tooltip of the button at the end of a search box that empties it
       */
      clearSearch: 'Suche leeren',
      /**
       * Tooltip and accessible name of the button standing for the search and the clear button on a phone, while the span selector takes their room. Pressing it shows them again
       */
      more: 'Suche und Filter zurücksetzen',
    },
    persistenceModal: {
      /**
       * Title of the modal shown after login or signup in the web app, before the app asks the browser to keep its data. Some browsers then ask the user whether to allow it
       */
      title: 'Dauerhafte Datenspeicherung',
      /**
       * Text of the modal shown before the app asks the browser to keep its data
       */
      description:
        'Ihr Browser könnte Ihre Wallets löschen, wenn der Speicherplatz knapp wird. Damit das nicht passiert, bitten wir ihn jetzt, Ihre Daten dauerhaft zu speichern. Manche Browser fragen Sie um Erlaubnis, wenn Sie auf „Weiter“ klicken.',
      /**
       * Button of the modal that closes it, after which the browser may ask its question
       */
      continue: 'Weiter',
    },
    databaseRescueModal: {
      /**
       * Title of the modal shown when this device couldn't update its local database to the app's new version. The app can't be used until the user resets it
       */
      title: 'Lokale Daten nicht aktualisierbar',
      /**
       * Text of the modal shown when this device couldn't update its local database to the app's new version
       */
      description:
        'Dieses Gerät konnte seine lokalen Daten nicht auf diese App-Version aktualisieren. Ihre Daten sind noch da, aber die App kann sie erst nach einem Zurücksetzen nutzen.',
      /**
       * Text of the modal shown when this device couldn't update its local database, saying what to do. The reset button stays disabled until the user downloaded the backup
       */
      steps:
        'Laden Sie zuerst ein Backup herunter und setzen Sie dann zurück. Die Wallets auf dem Server werden erneut geladen, und die App bietet an, die übrigen aus dem Backup wiederherzustellen. Noch nicht hochgeladene Änderungen sind nur im Backup enthalten.',
      /**
       * Text of the modal shown when this device couldn't update its local database and holds no wallets, so the user can reset without a backup. Replaces the two other texts
       */
      nothingToBackUp:
        'Dieses Gerät konnte seine lokalen Daten nicht auf diese App-Version aktualisieren. Darauf liegen keine Wallets, die gesichert werden müssten, Sie können die Daten also direkt zurücksetzen.',
      /**
       * Button opening the list of wallets to download one export file each from, before the user resets the local data. Shows a check once every wallet was downloaded
       */
      backUp: 'Backup herunterladen',
      /**
       * Button deleting the local data that couldn't be updated, then reloading the app
       */
      reset: 'Lokale Daten zurücksetzen',
      /**
       * Title of the error shown when the backup couldn't be made. The user can still reset
       */
      backupFailed: 'Das Backup konnte nicht erstellt werden',
      /**
       * Title of the error shown when the local data couldn't be deleted, usually because the app is open in another tab
       */
      resetFailed:
        'Zurücksetzen fehlgeschlagen. Schließen Sie die anderen Tabs der App und versuchen Sie es erneut',
    },
    databaseRestoreModal: {
      /**
       * Title of the modal, or of the notification, shown after the local data was reset
       */
      title: 'Lokale Daten zurückgesetzt',
      /**
       * Text of the modal shown after the local data was reset, asking for the backup files to restore the wallets no account holds
       */
      description:
        'Das Zurücksetzen hat geklappt. Wählen Sie die heruntergeladenen Backup-Dateien aus, um die Wallets wiederherzustellen, die nur auf diesem Gerät lagen. Die Wallets auf dem Server werden automatisch erneut geladen.',
      /**
       * Text of the notification shown after the local data was reset, when the user is logged in and no wallet needs the backup
       */
      downloading: 'Ihre Wallets werden erneut vom Server geladen.',
      /**
       * Button opening the file picker to choose the backup files
       */
      restore: 'Aus Backup wiederherstellen',
      /**
       * Button closing the modal without restoring anything. It doesn't show again
       */
      skip: 'Überspringen',
      /**
       * Notification shown once the wallets were restored from the backup
       */
      restored: '{n} Wallet wiederhergestellt | {n} Wallets wiederhergestellt',
      /**
       * Title of the error shown when restoring from the backup failed
       */
      failed: 'Die Wallets konnten nicht wiederhergestellt werden',
    },
    unsupportedDeviceModal: {
      /**
       * Title of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      title: 'Die App wurde unerwartet beendet',
      /**
       * Text of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      description:
        'Vielleicht haben Sie sie zu schnell geschlossen, oder Ihr Gerät hat nicht genug Arbeitsspeicher.',
      /**
       * Recommendation shown in the modal, below the text suggesting why the app closed. Firefox Mobile is the Android browser, which runs the web app on such phones
       */
      firefox:
        'Falls es weiterhin nicht klappt, empfehlen wir die Web-App in Firefox Mobile.',
      /**
       * Button of the modal, in the Android app only, opening the web app in the phone's browser
       */
      openWebApp: 'Web-App öffnen',
      /**
       * Button of the modal, loading the local database again
       */
      tryAgain: 'Erneut versuchen',
    },
    tipHost: {
      /**
       * Accessible name of the button closing a tip, which then never shows again
       */
      close: 'Tipp schließen',
      /**
       * Button of every tip that stops showing tips until the user turns them back on in the settings
       */
      turnOff: 'Tour ausschalten',
      /**
       * Button of a tip with several steps, going back to the previous step
       */
      back: 'Zurück',
      /**
       * Button of a tip with several steps, going to the next step
       */
      next: 'Weiter',
      /**
       * Button of the last step of a tip, closing it for good
       */
      gotIt: 'Verstanden',
      /**
       * Title of the toast shown after the user turned tips off
       */
      turnedOff: 'Tour ausgeschaltet',
      /**
       * Text of the toast shown after the user turned tips off
       */
      turnedOffDescription:
        'Sie können sie in den Einstellungen wieder einschalten oder neu starten.',
    },
    paymentUnfiledModal: {
      /**
       * Title of the modal listing the Apple Pay payments the iPhone app could not record by itself, because the user did not pick an account for them in Shortcuts or the account is gone
       */
      title: 'Apple-Pay-Transaktionen',
      /**
       * Below the title of the modal listing the Apple Pay payments waiting for a wallet
       */
      description:
        'Wählen Sie für jede Transaktion das Wallet, in dem sie erfasst werden soll.',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the list of wallets to record it in. Also the hidden name of that list
       */
      choose: 'Wallet wählen',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the record form filled from it, when the user has a single wallet
       */
      record: 'Erfassen',
      /**
       * Title of the confirmation before dropping one Apple Pay payment of the list
       */
      discardTitle: 'Diese Transaktion verwerfen?',
      /**
       * Body of the confirmation before dropping one Apple Pay payment of the list
       */
      discardDescription: 'Sie wird weder erfasst noch erneut angeboten.',
      /**
       * Title of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeTitle: 'Diese Transaktionen später erfassen?',
      /**
       * Body of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeDescription:
        '„Später“ listet sie beim nächsten Öffnen der App erneut auf. „Alle verwerfen“ löscht sie endgültig.',
      /**
       * Button keeping every Apple Pay payment of the list, to list them again the next time the app opens
       */
      later: 'Später',
      /**
       * Button dropping every Apple Pay payment of the list for good
       */
      discardAll: 'Alle verwerfen',
      /**
       * In place of the merchant of an Apple Pay payment, when the bank did not give one
       */
      noMerchant: 'Unbekannter Händler',
      /**
       * In place of the amount of an Apple Pay payment, when the bank did not give one
       */
      noAmount: 'Kein Betrag',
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
        'Tragen Sie Apple-Pay-Transaktionen mit Kurzbefehle automatisch in naito Wallet ein.',
      /**
       * Button opening the ready-made automation in the Shortcuts app, or the steps to create it by hand. Also the title of those steps
       */
      add: 'Automatisierung hinzufügen',
      /**
       * Below the button adding the automation. Shortcuts adds every automation switched off
       */
      turnOn:
        'Prüfen Sie in Kurzbefehle, welche Karten sie auslösen, und schalten Sie die Automatisierung dann ein.',
      steps: {
        /**
         * First step of setting up the automation. Automation, Wallet and the + are named as in the Shortcuts app
         */
        trigger:
          'Öffnen Sie in Kurzbefehle den Tab Automation, tippen Sie auf + und wählen Sie Wallet.',
        /**
         * Second step. "Run Immediately" is named as in the Shortcuts app
         */
        cards:
          'Wählen Sie Ihre Karten und „Sofort ausführen“ und tippen Sie dann auf Weiter.',
        /**
         * Third step. "Add payment" and "Review payment" are the names of the app's actions in Shortcuts
         */
        action:
          'Wählen Sie die naito-Wallet-Aktion „Zahlung hinzufügen“ zum stillen Erfassen oder „Zahlung prüfen“, um die App zu öffnen und zu bestätigen.',
        /**
         * Fourth step. "Shortcut Input", Amount, Merchant and "Card or Pass" are named as in the Shortcuts app
         */
        fields:
          'Setzen Sie Betrag, Händler und Karte auf Betrag, Händler und Karte oder Pass der Kurzbefehl-Eingabe und wählen Sie das naito-Wallet-Konto.',
      },
      /**
       * Button opening the Shortcuts app
       */
      open: 'Kurzbefehle öffnen',
    },
    settingsDemoWallets: {
      /**
       * Title of the settings section creating a demo wallet, a wallet of made-up data that stays on this device
       */
      title: 'Demo-Wallets',
      /**
       * Text of the settings section creating a demo wallet, a wallet of made-up data, above one button per kind of demo wallet
       */
      description:
        'Entdecken Sie die App mit einem Wallet voller erfundener Daten. Es bleibt auf diesem Gerät, und Sie können es jederzeit löschen.',
      /**
       * Tooltip of the button of a kind of demo wallet this device already has, since there can only be one of each
       */
      exists: 'Sie haben dieses Demo-Wallet bereits',
    },
    settingsTips: {
      /**
       * Title of the settings section about the tips that explain the app the first time the user meets a feature
       */
      title: 'Tour',
      /**
       * Label of the switch turning every tip on or off
       */
      show: 'Tour anzeigen',
      /**
       * Button that shows again every tip the user already closed, and turns tips back on
       */
      showAgain: 'Tour neu starten',
      /**
       * Toast shown after the user asked to see every tip again. Each tip shows when the user next reaches what it explains
       */
      shownAgain: 'Die Tour beginnt von vorn, während Sie die App nutzen',
      /**
       * Title of the error toast shown when the tip settings could not be saved
       */
      failed: 'Tipp-Einstellungen konnten nicht gespeichert werden',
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
        'Dieses Gerät ersetzt gerade den Schlüssel eines Wallets. Ein Abmelden jetzt würde es beschädigen. Es ließe sich nur wiederherstellen, wenn Sie ein anderes vertrauenswürdiges Gerät mit einer vollständigen Kopie dieses Wallets haben.',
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
      /**
       * Badge next to the name of a demo wallet, a wallet of made-up data
       */
      demo: 'Demo',
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'Schlüssel werden ersetzt...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'Schlüsselersetzung wurde unterbrochen',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'Sie haben keinen Zugriff mehr auf dieses Wallet',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Ein anderes Gerät ersetzt die Schlüssel...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'Geteilt von einer Person, die Sie nicht geprüft haben. Öffnen Sie einen Begrüßungslink von ihr, um es zu nutzen',
        /**
         * Shown under the name of a wallet whose sharer replaced their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'Die teilende Person hat ihre Schlüssel ersetzt. Prüfen Sie ihre Identität erneut mit einem neuen Begrüßungslink, um dieses Wallet zu nutzen',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because they replaced their own keys since it was shared with them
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
         * Tooltip of the link of a wallet whose key is being replaced, on this device or another. It can be opened again once the replacement is done
         */
        openRotating:
          'Dieses Wallet lässt sich öffnen, sobald seine Schlüssel ersetzt sind',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'Schlüsselersetzung übernehmen',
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
    walletLeaveDemoModal: {
      /**
       * Title of the modal shown when the user leaves a demo wallet, a wallet of made-up data, for any other page
       */
      title: 'Demo-Wallet löschen?',
      /**
       * Text of the modal shown when the user leaves a demo wallet, a wallet of made-up data, asking whether to delete it
       */
      body: 'Sie verlassen das Demo-Wallet. Sie können es jetzt löschen und bei Bedarf in den Einstellungen ein neues erstellen.',
      /**
       * Button of the modal shown when the user leaves a demo wallet, keeping the demo wallet and going on to the page the user asked for
       */
      keep: 'Behalten',
      /**
       * Title of the error toast shown when the demo wallet could not be deleted
       */
      failed: 'Demo-Wallet konnte nicht gelöscht werden',
    },
    walletDemoModal: {
      /**
       * Title of the modal offering a demo wallet when the user creates their first wallet
       */
      title: 'Zuerst ein Demo-Wallet ausprobieren?',
      /**
       * Text of the modal offering a demo wallet when the user creates their first wallet. A demo wallet is a wallet of made-up data, which stays on this device
       */
      body: 'Mit Beispielen lässt sich die App für manche leichter entdecken. Ein Demo-Wallet ist mit erfundenen Konten, Buchungen und Budgets gefüllt, die auf diesem Gerät bleiben, und Sie können es jederzeit löschen.',
      /**
       * Button of the modal offering a demo wallet, declining the demo and going on to create an empty wallet
       */
      decline: 'Nein, leeres Wallet erstellen',
      /**
       * Toast shown after the user declined the demo wallet
       */
      declined:
        'Sie können jederzeit in den Einstellungen ein Demo-Wallet erstellen.',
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
      /**
       * Label of the field of the wallet creation form choosing which set of categories the new wallet starts with
       */
      template: 'Kategorien',
      /**
       * Under the categories field of the wallet creation form. The set can't be swapped for another once the wallet exists, only edited
       */
      templateDescription:
        'Die Kategorien, mit denen das Wallet startet. Sie können sie später bearbeiten',
      /**
       * Shown in the categories field of the wallet creation form once a backup of a wallet is chosen, which brings its own categories
       */
      templateFromFile: 'Aus der Datei',
      templates: {
        /**
         * Option of the categories field of the wallet creation form: categories for personal finances, such as groceries or rent
         */
        personal: 'Privat',
        /**
         * Option of the categories field of the wallet creation form: categories for a business, such as sales revenue or payroll
         */
        business: 'Geschäftlich',
        /**
         * Option of the categories field of the wallet creation form: only the few categories every wallet needs, such as transfers
         */
        empty: 'Leer',
      },
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'Wallet exportieren',
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'Wallet-Datei',
          /**
           * Under the wallet file choice of the export modal
           */
          description: 'Eine Datei, die die App wieder importieren kann',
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
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows as CSV, saying what the file holds
         */
        filtered:
          'Die Datei enthält die Buchungen, die die Seite zeigt, je eine pro Zeile, mit Konto, Kategorie und Labels im Klartext.',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'Die Datei enthält alles im Wallet: jede Buchung, geplante Zahlung, jedes Konto, jede Kategorie, jedes Label und jede Schuld.',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows, saying what the file holds
         */
        filtered:
          'Die Datei enthält die Buchungen, die die Seite zeigt, und alles, womit sie verknüpft sind.',
      },
      elsewhere: {
        all: {
          /**
           * Line at the bottom of the export modal opened from the records page, which exports only the records the page shows. A link to the wallet list, which opens the export of the whole wallet, is interpolated as {page}
           */
          base: 'Um das ganze Wallet zu exportieren, gehen Sie auf {page}.',
          /**
           * Name of the link to the wallet list, interpolated at the bottom of the export modal
           */
          page: 'die Wallet-Liste',
        },
        filtered: {
          /**
           * Line at the bottom of the export modal that exports the whole wallet. A link to the records page is interpolated as {page}
           */
          base: 'Um nur einige Buchungen zu exportieren, filtern Sie sie auf {page} und exportieren Sie von dort.',
          /**
           * Name of the link to the records page, interpolated at the bottom of the export modal
           */
          page: 'der Buchungsseite',
        },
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
    importHistoryModal: {
      /**
       * Title of the modal confirming that the app forgets how the user set up past imports
       */
      title: 'Importverlauf vergessen?',
      /**
       * Paragraph of the modal saying what forgetting the import history changes
       */
      description:
        'Die nächsten Dateien, die Sie importieren, richten Sie wieder selbst ein. Bereits importierte Buchungen bleiben, wie sie sind.',
      /**
       * Label of the button confirming
       */
      forget: 'Vergessen',
      /**
       * Title of the error notification shown when the import history could not be forgotten
       */
      failed: 'Importverlauf konnte nicht vergessen werden',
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
        'Diese Money-Manager-Tabelle enthält keine wiederkehrenden Buchungen und nicht, was eine Umbuchung einem Konto in anderer Währung gutschreibt. Importieren Sie stattdessen die Backup-Datei (.mmbak), um alles zu behalten.',
      steps: {
        /**
         * Title of the import modal while the user checks how we read the file, and answers what we couldn't detect
         */
        columns: 'Ihre Datei',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'Zuordnung',
        /**
         * Title of the import modal while the user turns on or off what the import does on its own, such as finding recurring payments
         */
        smart: 'Smarte Optionen',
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
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'Tabellenblatt',
      /**
       * Shown on a step of the import modal when the app filled in the earlier steps from how the user set up a similar file before
       */
      skipped:
        'Sie haben schon eine ähnliche Datei importiert, daher haben wir die vorherigen Schritte automatisch ausgefüllt.',
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'Kategorien automatisch wählen',
      /**
       * Label of the switch that replaces the payee of each row by the name the wallet already uses for it, such as "Migros" for "MIGROS 4471"
       */
      walletPayees: 'Namen aus Ihrem Wallet verwenden',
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
       * Shown when an account the import creates has a currency other than the wallet's, and the user hasn't given its exchange rate yet
       */
      needsRates: 'Geben Sie den Wechselkurs jeder neuen Währung an.',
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
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Warnings and Skipped are the names of tabs
       */
      rowsDescription:
        'Jede gewählte Zeile wird importiert. Zeilen, für die wir keine Kategorie gefunden haben, kommen unter „Fehlend“ und lassen sich nach dem Import korrigieren. Prüfen Sie unter „Warnungen“ auffällige Zeilen und unter „Übersprungen“ Zeilen, die wir versehentlich ausgelassen haben.',
    },
    importCheck: {
      /**
       * Heading above the questions about the file that we could not answer by reading it
       */
      questionsTitle: 'Ein paar Fragen',
      which: {
        date: 'Welche Spalte enthält das Datum?',
        amount: 'Welche Spalte enthält den Betrag?',
      },
      /**
       * Placeholder of the field picking a column of the file
       */
      pickColumn: 'Spalte wählen',
      /**
       * Label of the field picking how the file writes dates. Each option shows a date of the file read that way
       */
      dateOrder: 'Welches Datum stimmt?',
      /**
       * Label of the field picking which mark separates the cents in the file's amounts. Each option shows an amount of the file read that way
       */
      decimal: 'Welcher Betrag stimmt?',
      /**
       * Heading above the first rows of the file, shown as the file writes them
       */
      previewTitle: 'Vorschau',
      /**
       * Under the heading of the preview, saying it shows only the first rows of the file, so the user can tell the file holds what they expect. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewDescription:
        '{count} Zeile vom Anfang Ihrer Datei, damit Sie sehen, ob sie enthält, was Sie erwarten. | {count} Zeilen vom Anfang Ihrer Datei, damit Sie sehen, ob sie enthalten, was Sie erwarten.',
      /**
       * Under the heading of the preview when the file has no more rows than the preview shows, so it lists all of them. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewAll:
        'Die {count} Zeile Ihrer Datei, damit Sie sehen, ob sie enthält, was Sie erwarten. | Die {count} Zeilen Ihrer Datei, damit Sie sehen, ob sie enthalten, was Sie erwarten.',
      /**
       * Button showing every setting of how we read the file: the sheet, the header row, the formats and what each column holds
       */
      advanced: 'Erweitert',
    },
    importColumns: {
      /**
       * Label of the switch that offers every kind of content for each column, not only those its values look like
       */
      allRoles: 'Alle Spaltentypen anzeigen',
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
        transfer: 'Umbuchung',
        pending: 'Ausstehend',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'Einlesen',
      /**
       * Label of the number field saying how many rows at the top of the file come before the records, such as a title and the row naming the columns
       */
      header: 'Zu überspringende Zeilen',
      /**
       * Under the input of the number field saying how many rows at the top of the file come before the records
       */
      headerDescription:
        'Wie viele Zeilen am Anfang Ihrer Datei keine Buchungen sind. Die letzte davon benennt die Spalten. Setzen Sie 0, wenn Ihre Datei mit Buchungen beginnt.',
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
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'Wir haben Elemente Ihrer Datei Ihrem Wallet zugeordnet. Ändern Sie jede Zuordnung, die falsch aussieht.',
      /**
       * Heading of the column listing the accounts, categories and labels as the file names them
       */
      inFile: 'In Ihrer Datei',
      /**
       * Heading of the column listing what each value of the file becomes in the wallet
       */
      inWallet: 'In Ihrem Wallet',
      /**
       * Heading of the exchange rates of the currencies new to the wallet, which the accounts the import creates hold
       */
      ratesTitle: 'Wechselkurse',
      /**
       * Under the heading of the exchange rates
       */
      ratesDescription:
        'Diese Konten führen eine Währung, die Ihr Wallet noch nicht kennt. Geben Sie ihren Wert in Ihrer Hauptwährung an, damit die Summen stimmen.',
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
    importRecurring: {
      /**
       * Label of the switch that turns the recurring payments found in the file into planned payments
       */
      label: 'Wiederkehrende Zahlungen erkennen',
      /**
       * Button opening the list of recurring payments found, when all are kept. The number found is interpolated as {n}
       */
      detected: '{n} erkannt | {n} erkannt',
      /**
       * Button opening the list of recurring payments found, when the user left some out. The number kept is interpolated as {selected}, the number found as {n}
       */
      selected: '{selected}/{n} ausgewählt | {selected}/{n} ausgewählt',
      /**
       * Title of the picker listing every recurring payment found, where the user picks those to keep
       */
      title: 'Wiederkehrende Zahlungen',
    },
    importRecurringRow: {
      /**
       * Under a recurring payment found, in place of how often it repeats, when the user turned off the option: its payments are imported as records, without a planned payment
       */
      individual: 'Einzelne Buchungen',
      /**
       * Under a recurring payment found, how many payments it holds, interpolated as {n}, and the date of the first one as {date}
       */
      payments: '{n} Zahlung seit {date} | {n} Zahlungen seit {date}',
    },
    importRows: {
      tabs: {
        toImport: 'Zum Importieren',
        warnings: 'Warnungen',
        skipped: 'Übersprungen',
      },
      hints: {
        toImport:
          'Wir haben Kategorien aus Ihren bisherigen Buchungen und aus Schlüsselwörtern gewählt. Ändern Sie alle, die falsch aussehen.',
        warnings:
          'Prüfen Sie den Grund bei jeder Zeile und entfernen Sie die, die Sie nicht importieren möchten.',
        skipped: 'Fügen Sie hinzu, was Sie möchten, außer unlesbaren Zeilen.',
      },
      empty: {
        toImport: 'Es wird keine Zeile importiert.',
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
       * Badge on a row paying an existing planned payment, whose name is interpolated as {planned}. Importing it confirms that payment
       */
      validates: 'Zahlt {planned}',
      /**
       * Under a row paying a one-time planned payment, such as a pending card payment, at another amount, followed by the amount the planned payment or its record had. The row stays unchecked so the user picks which amount to keep
       */
      changedFrom: 'Betrag geändert von',
      /**
       * Badge on a row the bank has yet to book, such as a card payment it only reserved. It is imported as a planned payment that waits until the bank books it
       */
      pending: 'Ausstehend',
      /**
       * Badge on a row that is one payment of a recurring payment the import found. It is imported as a record linked to a new planned payment
       */
      recurring: 'Wiederkehrend',
      /**
       * Under a row that may duplicate an existing record, followed by that record's amount. The record's date is interpolated as {date}, its payee or description as {text}
       */
      duplicateOf: 'Wie {date}: {text}',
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
       * Title of the modal that shares a wallet with known users, where the name of the wallet is interpolated as {name}
       */
      title: '„{name}“ teilen',
      /**
       * Shown in place of the list of people a wallet is shared with, when the owner shared it with nobody
       */
      empty: 'Mit niemandem geteilt',
      /**
       * Button under the list of people a wallet is shared with, shown when every known user of the current user already has access or they have none. Opens the page where they add one
       */
      addPeer: 'Eine neue Person prüfen',
      /**
       * Button of the share modal that gives the wallet a new key, opening a modal where the owner confirms who keeps access. Used when an API key reaching the wallet leaked
       */
      rotate: 'Schlüssel ersetzen',
      /**
       * Tooltip of the button that gives the wallet a new key
       */
      rotateTooltip:
        'Dem Wallet einen neuen Schlüssel geben, etwa nachdem ein API-Schlüssel mit Zugriff darauf offengelegt wurde',
      /**
       * Button under the list of people the wallet is shared with, opening a form to share it with one more known user
       */
      add: 'Mit einer bekannten Person teilen',
      /**
       * Tooltip of the icon button that takes the access of a known user to the wallet away
       */
      revoke: 'Zugriff entziehen',
      /**
       * Notification shown once the owner changed the access level of a known user in the list, where the nickname of the known user is interpolated as {nickname} and the new access level, worded as general.accessLevel, as {level}
       */
      levelChanged: '{nickname}: Zugriff auf „{level}“ gesetzt',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'Teilen fehlgeschlagen',
    },
    walletShareFormModal: {
      /**
       * Title of the modal sharing a wallet with one more known user
       */
      title: 'Mit einer bekannten Person teilen',
      /**
       * Placeholder of the selector naming the known user to share the wallet with, and title of its list. It only lists known users who don't have access yet
       */
      peer: 'Bekannte Person wählen',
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
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user who replaced their keys, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: 'Erneut mit {nickname} teilen',
      /**
       * Paragraph of the access modal opened by replacing a wallet's key, where the name of the wallet is interpolated as {name}
       */
      rotating:
        '„{name}“ erhält einen neuen Schlüssel, damit ein offengelegter API-Schlüssel nichts lesen kann, was Sie ab jetzt hinzufügen. Ihre API-Schlüssel mit Zugriff darauf verlieren ihn. Alle, bei denen Sie den Haken entfernen, verlieren den Zugriff.',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when they give the wallet a new key, and label of its button that confirms it
       */
      rotate: 'Schlüssel ersetzen',
      /**
       * Tooltip of the button that confirms giving the wallet a new key
       */
      rotateTooltip:
        'Dem Wallet einen neuen Schlüssel geben, für alle mit Haken',
      /**
       * Title of the error notification shown when the wallet's key could not be replaced
       */
      failedRotate: 'Schlüssel konnte nicht ersetzt werden',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'Alle, bei denen Sie den Haken entfernen, verlieren den Zugriff auf „{name}“, das einen neuen Schlüssel erhält. Sie behalten die Kopie auf ihrem Gerät und erhalten keine weiteren Änderungen.',
      /**
       * Paragraph of the access modal opened by revoking the only person a wallet is shared with, where the name of the wallet is interpolated as {name} and the name the user gave that person as {nickname}
       */
      revokingOne:
        '„{nickname}“ verliert den Zugriff auf „{name}“, das einen neuen Schlüssel erhält. Die Person behält die Kopie, die schon auf ihrem Gerät liegt, und erhält keine weiteren Änderungen.',
      /**
       * Paragraph of the access modal opened by sharing again with a known user who replaced their keys since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '{nickname} hat seit dem letzten Zugriff die Schlüssel ersetzt, daher erhält „{name}“ einen neuen Schlüssel. Alle, bei denen Sie den Haken entfernen, verlieren den Zugriff.',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'Prüfen Sie Version und Prüfdatum aller, die Zugriff behalten. Entspricht eine Person nicht der Version, die Sie geprüft haben, brechen Sie ab und prüfen Sie sie erneut mit einem Begrüßungslink. {more}',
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
      title: 'Schlüsselersetzung übernehmen?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro:
        'Ein anderes Gerät hat begonnen, „{name}“ einen neuen Schlüssel zu geben, und ist nicht fertig geworden.',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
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
        'Den Schlüssel mit den Daten ersetzen, die dieses Gerät hält',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'Schlüsselersetzung konnte nicht übernommen werden',
    },
    shareAccessLevel: {
      /**
       * Accessible name of the field choosing whether a known user can view or edit a wallet. Also read by screen readers as the title of its list of options on a touch screen
       */
      label: 'Zugriffsstufe',
    },
    pendingUploads: {
      /**
       * Shown while a long change, such as a password change or a key replacement, waits for this device's changes to upload. The number of changes still waiting is interpolated as {count}
       */
      count:
        '{count} Änderung wartet auf den Upload | {count} Änderungen warten auf den Upload',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user who replaced their keys since the current user verified them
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
       * Badge showing the version of a known user, a number that counts up each time the current user verifies them again
       */
      version: 'Version {version}',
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
      versionTip: {
        /**
         * Title of the tip on the version badge of a known user, shown the first time the user sees someone they verified
         */
        title: 'Prüfversion',
        /**
         * Text of the tip on the version badge of a known user. Reverifying is checking again the identity of someone who replaced their keys. A link to the documentation follows
         */
        body: 'Diese Zahl steigt jedes Mal, wenn Sie diese Person erneut prüfen. Teilen Sie nichts mit ihr, wenn sie jemals sinkt, denn dann ist etwas faul.',
      },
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
        'Jedes Wallet, das Sie mit „{nickname}“ geteilt haben, erhält zuerst einen neuen Schlüssel, damit der Zugriff endet, bevor Sie die Person vergessen. Sie behält die Kopie auf ihrem Gerät und erhält keine weiteren Änderungen.',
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
      rotating: 'Schlüssel von „{name}“ werden ersetzt, {current} von {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '„{name}“ wird von diesem Gerät entfernt',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '„{nickname}“ wird vergessen',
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
        'Diese Wallets sind noch mit den alten Schlüsseln von „{nickname}“ geteilt, die jeder öffnen kann, der das alte Passwort kennt. Jedes erhält einen neuen Schlüssel, für alle, die angehakt bleiben, „{nickname}“ eingeschlossen.',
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
      rotating: 'Schlüssel von „{name}“ werden ersetzt, {current} von {total}',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'Schlüsselersetzung fehlgeschlagen',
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
         * A link to the naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'Lassen Sie die Person, der Sie vertrauen, diesen QR-Code persönlich scannen, oder senden Sie ihr den Link unten über einen {channel}.',
        /**
         * Name of the link to the naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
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
       * Tooltip of the header button shown during the open beta, which opens a modal explaining how to report a problem or send feedback
       */
      tooltip: 'Senden Sie uns Feedback während der Beta!',
      /**
       * Title of the modal the feedback button opens during the open beta
       */
      title: 'Feedback zur Beta',
      /**
       * First paragraph of the feedback modal, above its three steps
       */
      description:
        'Danke, dass Sie uns während der Beta helfen! Gleich nachdem etwas schiefgelaufen ist:',
      /**
       * First step of the feedback modal
       */
      screenshot: 'Machen Sie einen Screenshot des Problems.',
      /**
       * Second step of the feedback modal, above the button that downloads the debug report. The report is a file listing what the app did lately and the state of the device's data, without its content
       */
      report:
        'Wenn Sie damit einverstanden sind, dass sichtbar wird, welches Konto Ihres ist, laden Sie den Debug-Bericht herunter. Er enthält keine persönlichen Daten, aber wir können erkennen, welches Konto Ihres ist. Sehen Sie gerne selbst nach, was er enthält, bevor Sie ihn senden.',
      /**
       * Label of the button in the feedback modal that downloads the debug report
       */
      download: 'Debug-Bericht herunterladen',
      /**
       * Third step of the feedback modal, above the button opening the support page
       */
      send: 'Senden Sie beides an unseren Support und beschreiben Sie, was schiefgelaufen ist und was Sie getan haben.',
      wentWell:
        'Nichts schiefgelaufen? Das freut uns! Schicken Sie uns gerne auch Ihre Fragen, Ihr Feedback und Ihre Wünsche!',
      /**
       * Label of the button in the feedback modal that opens the support page in a new tab
       */
      contact: 'Support kontaktieren',
      /**
       * Title of the error notification shown when the debug report could not be built or saved. Its description says why
       */
      downloadFailed: 'Debug-Bericht konnte nicht heruntergeladen werden',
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
       * A link to the naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: 'Akzeptieren Sie Begrüßungen nur von Personen, die Sie kennen, und nur über sichere Kanäle. {more}',
    },
    alertSubscription: {
      demo: {
        /**
         * Title of the banner shown on every page of a demo wallet, a wallet of made-up data, in place of any other banner
         */
        title: 'Demo-Wallet',
        /**
         * Text of the banner shown on every page of a demo wallet, a wallet of made-up data
         */
        description:
          'Die Daten sind erfunden, damit Sie die App entdecken können.',
      },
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
         * Note on a recurring card or TWINT deposit whose renewal charge failed. We try again a few times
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
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'Um Datenverlust zu vermeiden, können Sie Ihr Passwort nur auf einem vertrauenswürdigen Gerät ändern. Bitte melden Sie sich erneut an und haken Sie „{trust}“ an. {more}',
      /**
       * Tooltip of the link to the naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Passwort ändern',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'naito Wallet ist kostenlos',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: 'Kostenlos, {forever}. Es fehlen nur die verschlüsselte Echtzeit-Synchronisierung und das Teilen. Möchten Sie das? Erstellen Sie ein Konto und zahlen Sie für so viele Monate, wie Sie möchten, zu {price}. Wir erinnern Sie ans Backup und sagen Bescheid, wenn eine neue Version erscheint. Sonst ist das die einzige lästige Meldung in der ganzen App. Viel Spaß!',
      /**
       * Name of the link to the page explaining naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'für immer',
      /**
       * Tooltip of the link to the naito Wallet documentation about commitments
       */
      foreverTooltip: 'Die Verpflichtungen von naito Wallet lesen',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'Konto erstellen',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'naito Wallet ohne Konto testen',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        'Sie können naito Wallet bis zum {date} ohne Konto nutzen. Danach erstellen Sie ein Konto, um Ihre Wallets zu behalten und zwischen Ihren Geräten zu synchronisieren.',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'Zeitraum',
      groups: {
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'Kalenderperioden',
        /**
         * Heading of the spans as long as a calendar period but starting on a day the user picks, such as a month from the 25th, in the span selector
         */
        cycles: 'Eigener Beginn',
      },
      /**
       * Name of the span covering every moment, which only the records page offers
       */
      allTime: 'Gesamter Zeitraum',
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
       * Accessible name of the select next to the span selector choosing the day a span from the group "Periods from a chosen day" starts on: a weekday, a day of the month or a month
       */
      start: 'Beginnt am',
      /**
       * Option of the select choosing the day of the month a span starts on, where the day is interpolated as {day}. A day past the end of a shorter month starts on its last day
       */
      startDay: 'Tag {day}',
      cycles: {
        /**
         * Name of a span of one week starting on a weekday the user picks in a select next to it, in the span selector
         */
        week: 'Woche ab',
        /**
         * Name of a span of one month starting on a day of the month the user picks in a select next to it, in the span selector
         */
        month: 'Monat ab',
        /**
         * Name of a span of three months starting on a month the user picks in a select next to it, in the span selector
         */
        quarter: 'Quartal ab',
        /**
         * Name of a span of six months starting on a month the user picks in a select next to it, in the span selector
         */
        halfyear: 'Semester ab',
        /**
         * Name of a span of twelve months starting on a month the user picks in a select next to it, in the span selector
         */
        year: 'Jahr ab',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'Frühere Periode',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'Spätere Periode',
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
        halfyear: {
          /**
           * Shown when the list of records covers the current six months of a span from the group "Periods from a chosen day"
           */
          current: 'Dieses Semester',
          /**
           * Shown when the list of records covers the six months before the current ones
           */
          previous: 'Letztes Semester',
          /**
           * Shown when the list of records covers earlier six months, where how many half-years back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Vor {count} Semester | Vor {count} Semestern',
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
       * Title of the chart comparing what each expense budget spent over the shown period with what it expected
       */
      budgets: 'Budgets',
      /**
       * Bar of the budgets chart holding what the budget's records spent over the shown period
       */
      budgetSpent: 'Ausgegeben',
      /**
       * Bar of the budgets chart holding what the budget expected over the shown period
       */
      budgetExpected: 'Budgetiert',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'Keine Ausgaben in dieser Periode',
      tip: {
        /**
         * Title of the first step of the tip on the statistics page, pointing at the pie of expenses
         */
        pieTitle: 'Ein Segment öffnen',
        /**
         * Text of the first step of the tip on the statistics page, on the pie of expenses per category
         */
        pieBody:
          'Klicken Sie auf ein Segment, um seine Unterkategorien zu sehen.',
        /**
         * Title of the second step of the tip on the statistics page, pointing at the select switching the pie between categories and labels
         */
        groupingTitle: 'Summen pro Label',
        /**
         * Text of the second step of the tip on the statistics page. A record has one category and any number of labels
         */
        groupingBody:
          'Stellen Sie das Diagramm auf Labels um, um zu sehen, was jedes Label summiert, unabhängig von der Kategorie seiner Buchungen.',
        /**
         * Title of the third step of the tip on the statistics page, pointing at the pie again
         */
        adjustmentsTitle: 'Korrekturen zählen nicht mit',
        /**
         * Text of the third step of the tip on the statistics page. "Adjustments" is the category of the records the app creates when the user corrects an account's balance
         */
        adjustmentsBody:
          'Korrekturbuchungen, etwa wenn Sie den aktuellen Stand Ihrer Konten korrigieren, zählen in der Statistik nicht mit.',
      },
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments and budgets come to until the end of the period ahead, per category
       */
      payments: 'Zahlungen nächste Periode',
      /**
       * Figure holding what every planned payment and budget comes to until the end of the period ahead
       */
      plannedTotal: 'Erwartet',
      /**
       * Dataset of the payments chart holding what a budget still expects, after its records and planned payments. {name} is the name of the budget
       */
      remaining: '{name}, Rest des Budgets',
      /**
       * Dataset of the payments chart holding records outside any running budget. {name} is the name of the category
       */
      recorded: '{name}, gebucht',
      /**
       * Shown in place of the chart drawing what the planned payments and budgets come to, when nothing is planned or budgeted for the period ahead
       */
      noPayments: 'Für die nächste Periode ist nichts geplant oder budgetiert',
      /**
       * Step of the trail back to every period of the payments chart, shown before the period the user opened
       */
      everyPeriod: 'Alle Perioden',
      tip: {
        /**
         * Title of the tip on the statistics page, pointing at the chart of the payments expected per period
         */
        paymentsTitle: 'Periode öffnen',
        /**
         * Text of the tip on the statistics page, on the chart of the payments expected per period
         */
        paymentsBody:
          'Klicken Sie auf eine Spalte, um ihre Einnahmen und Ausgaben im Detail zu sehen.',
      },
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'Kontostand am Ende der nächsten Periode',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'Jetzt',
      /**
       * Bar of the chart drawing what the accounts held at the end of the period ahead, once that period is over, holding what they held when it started
       */
      periodStart: 'Beginn der Periode',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets bring in until then
       */
      income: 'Erwartete Einnahmen',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets take out until then
       */
      expense: 'Erwartete Ausgaben',
      /**
       * Accessible name of the line of the payments chart holding the income minus the expenses of each bar
       */
      net: 'Netto',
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
        'Es wird aus den Buchungen, geplanten Zahlungen und Budgets entfernt, denen es zugeordnet war.',
      /**
       * Paragraph of the modal warning that deleting the label also deletes the budgets that only counted records with this label. {n} is the number of budgets
       */
      budgets:
        'Das Budget, das nur dieses Label zählt, wird mitgelöscht. | Die {n} Budgets, die nur dieses Label zählen, werden mitgelöscht.',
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
    debtItem: {
      /**
       * Line under a debt's amount giving what is left once every planned payment on the debt is recorded, interpolated as {amount}
       */
      projected: 'Nach geplanten Zahlungen: {amount}',
      /**
       * Line under a debt's amount giving what is left once the planned payments of the next year are recorded, when some planned payments on the debt go on longer. The amount is interpolated as {amount}
       */
      projectedYear: 'Nach 1 Jahr: {amount}',
    },
    unlockModal: {
      /**
       * Title of the modal and label of the button that submits the unlock form
       */
      unlock: 'Entsperren',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Entsperren fehlgeschlagen',
      /**
       * Label of the password field. The username of the locked account is interpolated as {username}
       */
      password: 'Passwort für „{username}“',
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
    walletExportListModal: {
      /**
       * Text of the modal listing every wallet, each with a button saving its export file. The modal closes once every wallet was saved
       */
      description: 'Jedes Wallet in eine eigene Datei exportieren.',
      /**
       * Button of a row of the wallet list, saving that wallet's export file. Shows a check once saved
       */
      export: 'Exportieren',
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
       * Tooltip of the link to the naito Wallet documentation about portability
       */
      portabilityTooltip: 'Mehr zur Übertragbarkeit von naito Wallet lesen',
      /**
       * Label of the button in the account deletion modal that opens the list of every wallet on this device, to export each to its own file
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
      kept: 'Jedes Wallet auf diesem Gerät bleibt hier, auch die mit Ihnen geteilten, als Wallets, die nur Sie haben.',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'Ihr Konto wird gelöscht. Ihre anderen vertrauenswürdigen Geräte behalten ihre eigene Kopie.',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'Dieses Gerät enthält möglicherweise nicht alles von {names} und konnte nicht laden, was fehlen könnte. Wechseln Sie trotzdem, um zu behalten, was es enthält.',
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
          'naito.one Support muss nur wissen, welches Ihr Konto ist, um Ihre bezahlte Laufzeit zu erstatten oder Ihnen nach Ablauf Ihres Abos wieder den Download Ihrer Wallets zu ermöglichen. In diesen Fällen erhalten Sie in Ihrem Ticket einen Code. Mit seiner Eingabe verknüpfen Sie Ihr Konto mit diesem Ticket und sind nicht mehr anonym, aber der Support kann Ihre Wallets trotzdem nicht sehen. Geben Sie nie einen Code ein, den Sie auf anderem Weg erhalten haben.',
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
    shareApiAccessModal: {
      /**
       * Title of the modal that explains API keys before the user turns API access on
       */
      title: 'API-Zugriff',
      /**
       * Paragraph of the API access modal saying what an API key does
       */
      what: 'Mit API-Zugriff können Sie API-Schlüssel erstellen, über die externe Programme mit naito Wallet arbeiten.',
      /**
       * Paragraph of the API access modal saying that the key is shown once and is as sensitive as the wallets it reaches
       */
      secret:
        'Wer einen Ihrer API-Schlüssel besitzt, kann die ausgewählten Wallets lesen und ändern. Er ist daher so sensibel wie Ihr Passwort!',
      /**
       * Paragraph of the API access modal saying what revoking a key does, and that a wallet's key changing cuts the API key off it
       */
      revoke:
        'Wenn Sie einen API-Schlüssel entziehen, ersetzen wir die Schlüssel Ihrer Wallets, auf die er Zugriff hatte, um Ihre Daten zu schützen. Ändert sich der Schlüssel eines Wallets aus einem anderen Grund, verlieren Ihre API-Schlüssel den Zugriff darauf, und Sie müssen neue erstellen.',
      /**
       * Warning of the API access modal about wallets other users shared with the current user, whose keys only their owner can change
       */
      trust:
        'Wenn ein API-Schlüssel mit Zugriff auf ein mit Ihnen geteiltes Wallet offengelegt wird, entziehen Sie ihn und bitten Sie die Besitzer:in, im Teilen-Fenster des Wallets „Schlüssel ersetzen“ zu wählen. Sonst sind vergangene und künftige Daten gefährdet.',
      /**
       * Label of the button that closes the API access modal without turning API access on
       */
      leaveOff: 'Aus lassen',
      /**
       * Label of the button that turns API access on, in the API access modal
       */
      confirm: 'Aktivieren',
    },
    apiKeyCreateModal: {
      /**
       * Warning in the modal creating an API key, against scammers asking for a key
       */
      warning:
        'Der Support von naito Wallet fordert Sie nie auf, einen API-Schlüssel zu erstellen. Erstellen Sie nur einen, wenn Sie wissen, was Sie tun. Geben Sie ihn nie an Personen oder Programme weiter, denen Sie nicht vertrauen, denn er kann jedes ausgewählte Wallet ansehen und möglicherweise bearbeiten.',
      /**
       * Title of the modal creating an API key
       */
      title: 'API-Schlüssel erstellen',
      /**
       * Label of the field naming an API key
       */
      name: 'Name',
      /**
       * Hint under the field naming an API key
       */
      nameHint: 'Nur Sie sehen ihn, um Ihre Schlüssel zu unterscheiden',
      /**
       * Heading of the list of wallets an API key can reach, in the modal creating one
       */
      wallets: 'Wallets',
      /**
       * Hint under the heading of the wallets an API key can reach. The access level of a wallet can't be higher than the user's own
       */
      walletsHint:
        'Wählen Sie, welche Wallets der Schlüssel ansehen oder bearbeiten darf',
      /**
       * Label of the button that creates the API key
       */
      create: 'Erstellen',
      /**
       * Title of the error toast when creating an API key failed
       */
      failed: 'API-Schlüssel konnte nicht erstellt werden',
    },
    apiKeyShownModal: {
      /**
       * Title of the modal showing a newly created API key
       */
      title: 'Ihr neuer API-Schlüssel',
      /**
       * Paragraph of the modal showing a new API key, saying it is never shown again
       */
      once: 'Kopieren Sie ihn jetzt. Nach dem Schließen können Sie ihn nicht mehr anzeigen.',
    },
    apiKeyWalletBadge: {
      /**
       * Tooltip of the badge of a wallet an API key can read but not change, on the API keys page
       */
      read: 'Dieser Schlüssel darf das Wallet ansehen, aber nicht ändern',
      /**
       * Tooltip of the badge of a wallet an API key can read and change, on the API keys page
       */
      write: 'Dieser Schlüssel darf das Wallet ansehen und ändern',
      /**
       * Tooltip of the badge of a wallet an API key can no longer reach, because the wallet's key was replaced, on the API keys page
       */
      lostTooltip:
        'Dieser Schlüssel hat den Zugriff auf das Wallet verloren, als dessen Schlüssel ersetzt wurde. Erstellen Sie einen neuen Schlüssel, um wieder darauf zuzugreifen',
    },
    apiKeyRevokeModal: {
      /**
       * Title of the modal revoking an API key
       */
      title: 'API-Schlüssel entziehen',
      /**
       * Paragraph of the revoke modal saying what revoking does
       */
      warning: 'Der Schlüssel funktioniert sofort nicht mehr.',
      /**
       * Title of the revoke modal when the user turns API access off, which revokes every API key
       */
      allTitle: 'API-Zugriff ausschalten',
      /**
       * Paragraph of the revoke modal when the user turns API access off, saying that every API key is revoked
       */
      allWarning:
        'Alle Ihre API-Schlüssel werden entzogen und funktionieren sofort nicht mehr.',
      /**
       * Paragraph of the revoke modal introducing the list of wallets the user owns whose keys are replaced, so a copy of the API key can't open their new rows
       */
      rotates:
        'Wir ersetzen auch die Schlüssel dieser Wallets, damit wer den API-Schlüssel kannte, nichts lesen kann, was Sie ab jetzt hinzufügen:',
      /**
       * Paragraph of the revoke modal for an account without paid time, which can't replace wallet keys. The key is only deleted
       */
      unpaid:
        'Ohne Laufzeit können wir die Schlüssel der Wallets, auf die er Zugriff hatte, nicht ersetzen. Wer ihn kopiert hat, kann deren neue Zeilen also noch lesen, wenn er sie auf anderem Weg erhält. Wir löschen nur den Schlüssel.',
      /**
       * Paragraph of the revoke modal introducing the list of wallets others shared with the user, which the API key reached
       */
      shared:
        'Nur die Besitzer:innen können die Schlüssel dieser Wallets ersetzen. Wurde der API-Schlüssel offengelegt, bitten Sie sie, im Teilen-Fenster „Schlüssel ersetzen“ zu wählen bei:',
      /**
       * Shown in the revoke modal while the wallets are still loading
       */
      blockedSyncing: 'Ihre Wallets werden noch geladen…',
      /**
       * Shown in the revoke modal on a device that isn't trusted, which can't change wallet keys
       */
      blockedUntrusted:
        'Wallet-Schlüssel zu ändern braucht ein vertrauenswürdiges Gerät. Entziehen Sie den Schlüssel von einem aus.',
      /**
       * Shown in the revoke modal while offline
       */
      blockedOffline: 'Zum Entziehen eines Schlüssels müssen Sie online sein.',
      /**
       * Shown in the revoke modal when one of the wallets is being rotated or can't be changed right now
       */
      blockedUnavailable:
        'Eines dieser Wallets lässt sich gerade nicht ändern. Versuchen Sie es erneut, sobald es verfügbar ist.',
      /**
       * Progress of the revoke modal while it changes a wallet's key. {name} is the wallet's name, {current} and {total} count the wallets
       */
      rotating: 'Schlüssel von {name} wird geändert ({current}/{total})…',
      /**
       * Progress of the revoke modal while it deletes the API keys
       */
      deleting: 'Schlüssel werden gelöscht…',
      /**
       * Label of the button that revokes the API key
       */
      revoke: 'Entziehen',
      /**
       * Label of the button that revokes every API key and turns API access off
       */
      allRevoke: 'Ausschalten',
      /**
       * Title of the error toast when revoking failed. Confirming again continues where it stopped
       */
      failed: 'API-Schlüssel konnte nicht entzogen werden',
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
        'Das Backup enthält Ihre Wallets so, wie dieses Gerät sie speichert, ohne die Ende-zu-Ende-Verschlüsselung von naito Wallet. Es enthält weder Ihr Passwort noch Ihre Schlüssel, daher brauchen Sie nach der Wiederherstellung weiter Ihr Passwort, um Ihr Konto zu entsperren.',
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
        visa: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Visa',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Mit Visa bezahlen',
        },
        mastercard: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Mit Mastercard bezahlen',
        },
        'american-express': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'American Express',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Mit American Express bezahlen',
        },
        alipay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Alipay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Mit Alipay bezahlen',
        },
        'wechat-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'WeChat Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Mit WeChat Pay bezahlen',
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
         * Shown under the notice when the app couldn't confirm a payment made on a payment provider's page, such as by card or TWINT. {support} is a link to the support form, with the text of `support`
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
      printName: 'naito Wallet Zahlungsbestätigung',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'naito Wallet Zahlungsbestätigung {date}',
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
  iosShortcuts: {
    addPayment: {
      /**
       * Name of the Shortcuts action that records a payment without opening the app, typically run by an automation when the user pays with a card in Apple Wallet
       */
      title: 'Zahlung hinzufügen',
      /**
       * Description of the Shortcuts action that records a payment without opening the app
       */
      description:
        'Erfasst eine Zahlung in naito Wallet, ohne die App zu öffnen.',
    },
    reviewPayment: {
      /**
       * Name of the Shortcuts action that opens the app with a new record filled in from a payment, for the user to check and save
       */
      title: 'Zahlung prüfen',
      /**
       * Description of the Shortcuts action that opens the app with a new record filled in from a payment
       */
      description:
        'Öffnet naito Wallet mit Ihrer Zahlung vorausgefüllt, damit Sie sie bearbeiten oder bestätigen können.',
    },
    parameters: {
      /**
       * Label of the Shortcuts actions' field for the amount paid
       */
      amount: 'Betrag',
      /**
       * Label of the Shortcuts actions' field for the currency of the amount paid
       */
      currency: 'Währung',
      /**
       * Label of the Shortcuts actions' field for the shop or person paid
       */
      merchant: 'Händler',
      /**
       * Label of the Shortcuts actions' field for the name of the card paid with, as Apple Wallet gives it
       */
      card: 'Karte',
      /**
       * Label of the Shortcuts actions' field for the app account the payment is recorded in. Also the name Shortcuts gives to this kind of value
       */
      account: 'Konto',
    },
    accounts: {
      /**
       * Choice of the account field that lets the user pick the account in the app instead
       */
      other: 'Andere',
      /**
       * Name shown for an account an automation was set up with, which the app no longer lists, for example because it was deleted
       */
      unknown: 'Unbekanntes Konto',
    },
  },
} as const
