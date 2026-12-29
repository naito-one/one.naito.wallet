export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: "Suivi d'argent local-first, chiffré",
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'Ne peut pas être vide',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: 'Doit correspondre à "{field}"',
    /**
     * Message for a string that is too short. The minimum number of characters is interpolated as {min}
     */
    minLength: 'Min. {min} caractères',
    /**
     * Message for a string that is too long. The maximum number of characters is interpolated as {max}
     */
    maxLength: 'Max. {max} caractères',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'Doit être un nombre',
    /**
     * Generic message for validating a field that counts something, so it has to be a whole number of at least 1
     */
    count: "Doit être un nombre entier d'au moins 1",
    /**
     * Generic message for validating a field that has to be a number above zero, such as an exchange rate
     */
    positive: 'Doit être un nombre supérieur à 0',
    /**
     * Message for a date of a record that comes after the current moment. Only planned payments can be in the future
     */
    notFuture: 'Ne peut pas être dans le futur',
  },
  errors: {
    /**
     * Shown when signing up with a username another account already has
     */
    usernameTaken: "Ce nom d'utilisateur est déjà pris. Générez-en un autre.",
    /**
     * Shown when a client makes too many signup, login or username requests in a short time, so the server refuses more for a while
     */
    tooManyRequests: 'Trop de tentatives. Réessayez dans quelques minutes.',
    /**
     * Shown when signing up without an invite link on a server that only takes accounts with one
     */
    registrationClosed:
      "Ce serveur n'accepte de nouveaux comptes que via un lien d'invitation. Demandez-en un à son administrateur.",
    /**
     * Shown when signing up with an invite link that was already used, has expired, or was made for another username
     */
    inviteInvalid:
      "Ce lien d'invitation a déjà été utilisé, a expiré ou est destiné à un autre nom d'utilisateur. Demandez-en un nouveau.",
    /**
     * Shown when signing up during the open beta once every seat of it is taken. {date} is the launch date, when the open beta ends and signing up opens again
     */
    openBetaFull:
      'Nous sommes désolés, toutes les places de la bêta ouverte sont prises. Revenez le {date}, au lancement de naito Wallet !',
    /**
     * Shown when cancelling a Bitcoin top-up whose payment was already sent
     */
    depositPaying:
      'Ce paiement est en cours. Il sera ajouté à votre compte une fois confirmé.',
    /**
     * Shown when logging in with a username that has no account, or with the wrong password
     */
    wrongCredentials: "Nom d'utilisateur ou mot de passe incorrect",
    /**
     * Shown when the server has no account for a user, such as the one a greeting link introduces
     */
    userNotFound: "Le compte de cet utilisateur n'existe pas",
    /**
     * Shown when another session of the same user is changing the keys of a wallet. Only one session can change them at a time
     */
    rotationHeldElsewhere:
      'Une autre session modifie les clés de ce portefeuille',
    /**
     * Shown when creating an API key from a device that hasn't yet received a wallet's new key, after the wallet's key changed on another device. Trying again a moment later works
     */
    apiKeyStaleGrant:
      "La clé d'un portefeuille a changé et cet appareil n'est pas encore à jour. Réessayez dans un instant.",
    /**
     * Shown when the password typed to unlock the session or to change the password is not the user's current password
     */
    wrongPassword: 'Mot de passe incorrect',
    /**
     * Shown when the user opens a greeting link they created themselves. A greeting link introduces a user to someone else
     */
    greetingIntroducesYou: 'Ce lien de salutation présente votre propre compte',
    /**
     * Shown when the keys the server holds for the user a greeting link introduces are not the keys in the link. The server may be lying, so the user can't be trusted
     */
    greetingKeysMismatch:
      'Les clés que le serveur détient pour cet utilisateur ne correspondent pas au lien de salutation, elles ne sont donc pas fiables',
    /**
     * Shown when the keys the server holds for a user were not signed by that user. The server may be lying, so the user can't be trusted
     */
    publishedKeysInvalid:
      'Les clés que le serveur détient pour cet utilisateur ne sont pas signées par lui, elles ne sont donc pas fiables',
    /**
     * Shown when a known user's keys are no longer the ones the current user verified, because they changed their password or the server is lying. {nickname} is the name the current user gave them
     */
    peerKeysChanged:
      'Les clés de {nickname} ont changé depuis votre vérification. Vérifiez-les à nouveau avec un nouveau lien de salutation.',
    /**
     * Shown as an error when the server refuses to share a wallet, change the password or replace a wallet's key, because the account has no time paid. Also shown in the modals that unshare or rotate wallets, as the reason their confirmation is disabled. The grace period after the paid time ends doesn't count
     */
    paymentRequired:
      'Partager des portefeuilles et changer votre mot de passe nécessitent du temps sur votre compte.',
    /**
     * Shown when the code the user typed to prove the account to support doesn't have the shape of one
     */
    proofCodeMalformed:
      "Ce n'est pas un code du support. Copiez-le à nouveau depuis votre ticket.",
    /**
     * Shown when the code the user typed to prove the account to support was already used by another account
     */
    proofCodeTaken:
      'Ce code a déjà été utilisé. Demandez-en un nouveau au support.',
    /**
     * Shown when a request could not reach the server
     */
    network:
      'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.',
    /**
     * Shown for any error without a more precise message, such as a bug
     */
    unknown: 'Une erreur est survenue',
  },
  general: {
    /**
     * Shown when the API keys couldn't be loaded, as the title of an error toast and in place of their list
     */
    apiKeysLoadFailed: "Impossible de charger les clés d'API",
    /**
     * Shown while the device has no network, in place of the list of API keys, and as the tooltip of a disabled control that needs the server, such as the button adding paid time to the account
     */
    unavailableOffline: 'Indisponible hors ligne',
    tabs: {
      /**
       * Tab of the items still running or starting later, such as the planned payments with a payment to come or waiting for approval, or the budgets not over yet
       */
      active: 'Actifs',
      /**
       * Tab of the items that are over, such as the planned payments with nothing left to come or approve, or the budgets whose last period is over
       */
      ended: 'Terminés',
    },
    /**
     * Shown in place of the date of an imported row whose date could not be read
     */
    noDate: 'Sans date',
    /**
     * Label of the username field in the login and signup forms, and of the disabled field showing it in the settings
     */
    username: "Nom d'utilisateur",
    debts: {
      /**
       * What a debt where the user lent money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      lent: '{payee} me doit',
      /**
       * What a debt where the user borrowed money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      borrowed: 'Je dois à {payee}',
      /**
       * What a debt that is settled or was closed says, in the debts list. The payee's name is interpolated as {payee}
       */
      closed: 'Soldée avec {payee}',
    },
    translationNotice: {
      /**
       * Title of the toast shown when the app opens or switches to a language no native speaker has proofread yet
       */
      title: 'Traduction en cours de relecture',
      /**
       * Body of that toast
       */
      description:
        'Une personne de langue maternelle relit cette langue et elle sera bientôt mise à jour. Veuillez excuser les traductions approximatives.',
    },
    openBetaToast: {
      /**
       * Title of the toast shown after signing up or logging in during the open beta
       */
      title: 'Vous faites partie de la bêta ouverte !',
      /**
       * Body of the toast shown after signing up or logging in during the open beta. The feedback button is a square icon button at the top of the screen, which opens the support page. {date} is when the open beta ends
       */
      description:
        "Jusqu'au {date}, signalez tout problème ou partagez vos remarques avec le bouton de commentaires en haut à gauche. Profitez de naito Wallet !",
      /**
       * Title of the toast shown once after signing up during the open beta, to an account that got free months
       */
      seatTitle: 'Merci de compter parmi les premiers à tester naito Wallet !',
      /**
       * Body of the toast shown once after signing up during the open beta, to an account that got free months. The feedback button is a square icon button at the top of the screen, which opens the support page. {n} is how many months the account got for free, {date} is when the open beta ends
       */
      seatDescription:
        "Pour vous remercier, votre compte bénéficie de {n} mois gratuit. Jusqu'au {date}, signalez tout problème ou partagez vos remarques avec le bouton de commentaires en haut à gauche. | Pour vous remercier, votre compte bénéficie de {n} mois gratuits. Jusqu'au {date}, signalez tout problème ou partagez vos remarques avec le bouton de commentaires en haut à gauche.",
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'naito Wallet {version} est disponible',
      description: {
        /**
         * Body of the update toast in the Android app downloaded from GitHub
         */
        github:
          "Téléchargez le nouvel APK sur GitHub pour mettre l'appli à jour.",
        /**
         * Body of the update toast in the Android app installed from Google Play
         */
        google: "Mettez l'appli à jour sur Google Play.",
        /**
         * Body of the update toast in the iOS app
         */
        apple: "Mettez l'appli à jour sur l'App Store.",
      },
      /**
       * Button of the update toast in the Android app downloaded from GitHub, which opens the release's page on GitHub
       */
      download: 'Télécharger',
      /**
       * Button of the update toast in the store apps, which opens the app's page in the store
       */
      update: 'Mettre à jour',
    },
    /**
     * Tooltip of the link to the naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip:
      'Comment partager un portefeuille en sécurité : canaux sécurisés',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      "naito Wallet chiffre vos données dans votre navigateur, il a donc besoin de JavaScript. Veuillez l'activer pour ce site.",
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: "Plus d'actions",
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee:
      'Définir aussi l\'autre opération de "{payee}" sur "{category}" ? | Définir aussi les {count} autres opérations de "{payee}" sur "{category}" ?',
    /**
     * Offer shown after the user picks a category for a record, when planned payments of the same {payee}, with money going the same way, would take {category} too. {what} is `plannedPayments`, or `recordsAndPlanned` when other records would too
     */
    samePayeeAlso: 'Définir aussi {what} de "{payee}" sur "{category}" ?',
    /**
     * In `samePayeeAlso`, the other records that would take the category. The number is interpolated as {count}
     */
    otherRecords: "l'autre opération | les {count} autres opérations",
    /**
     * In `samePayeeAlso`, the planned payments that would take the category. The number is interpolated as {count}
     */
    plannedPayments: 'le paiement planifié | les {count} paiements planifiés',
    /**
     * In `samePayeeAlso`, when both other records and planned payments would take the category. {records} is `otherRecords`, {planned} is `plannedPayments`
     */
    recordsAndPlanned: '{records} et {planned}',
    /**
     * Offer shown after the user changed the spelling of a payee in the record form. Accepting renames {from} to {to} on the {count} other records, planned payments and debts spelled {from}, whatever the case, accents and punctuation. When {to} is {from} without its store number, the entries with other store numbers count too
     */
    renameSamePayee:
      'Renommer aussi "{from}" en "{to}" dans l\'autre entrée ? | Renommer aussi "{from}" en "{to}" dans les {count} autres entrées ?',
    /**
     * Button accepting the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    acceptSamePayee: 'Oui',
    /**
     * Button dismissing the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    declineSamePayee: 'Non',
    offlineTrialEnded: {
      /**
       * Title of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      title: 'Votre essai sans compte est terminé',
      /**
       * Body of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      description:
        "Créez un compte ou connectez-vous pour continuer à utiliser naito Wallet. Vos portefeuilles seront transférés vers votre compte, ou vous pouvez les récupérer et arrêter d'utiliser l'appli.",
    },
    /**
     * Label of the button that exports every wallet this device holds, one file each. Shown in the unlock modal, where it needs no password, on the paywall of the Android and iOS apps, and on their login and signup pages once their trial without an account ended
     */
    recoverData: 'Récupérer mes données',
    /**
     * How long the free trial of the subscription lasts, on the paywall of the store apps. {n} is a number of days
     */
    freeTrial: '{n} jour gratuit | {n} jours gratuits',
    recurrences: {
      /**
       * How often a planned payment repeats, in the recurrence field of the record form and in the list of planned payments. {n} is the number of days between two payments
       */
      daily: 'Chaque jour | Tous les {n} jours',
      /**
       * How often a planned payment repeats. {n} is the number of weeks between two payments
       */
      weekly: 'Chaque semaine | Toutes les {n} semaines',
      /**
       * How often a planned payment repeats. {n} is the number of months between two payments
       */
      monthly: 'Chaque mois | Tous les {n} mois',
      /**
       * How often a planned payment repeats. {n} is the number of years between two payments
       */
      yearly: 'Chaque année | Tous les {n} ans',
      /**
       * A weekly recurrence and its days. {every} is a text like "Every 2 weeks", {days} a list of weekday names like "Monday and Wednesday"
       */
      onWeekdays: '{every}, le {days}',
      /**
       * A monthly recurrence and the day of the month it pays on. {every} is a text like "Every 2 months"
       */
      onDay: '{every}, le {day}',
      /**
       * A monthly recurrence starting on the 29th or 30th. It pays on the last day of the months too short to have that day. {every} is a text like "Every 2 months"
       */
      onDayOrLast: '{every}, le {day} ou le dernier jour des mois plus courts',
      /**
       * A monthly recurrence starting on the 31st. It pays on the last day of every month. {every} is a text like "Every 2 months"
       */
      onLastDay: '{every}, le dernier jour',
      onWeekOfMonth: {
        /**
         * A monthly recurrence paying on the first given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        first: '{every}, le premier {weekday}',
        /**
         * A monthly recurrence paying on the second given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        second: '{every}, le deuxième {weekday}',
        /**
         * A monthly recurrence paying on the third given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        third: '{every}, le troisième {weekday}',
        /**
         * A monthly recurrence paying on the fourth given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        fourth: '{every}, le quatrième {weekday}',
        /**
         * A monthly recurrence paying on the last given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        last: '{every}, le dernier {weekday}',
      },
      /**
       * A recurrence that ends on a date. {schedule} is a text like "Every month on day 15", {date} the last date that can have a payment
       */
      until: "{schedule}, jusqu'au {date}",
      /**
       * A recurrence that ends after a number of payments. {schedule} is a text like "Every month on day 15", {n} the number of payments
       */
      count: '{schedule}, une fois | {schedule}, {n} fois',
      /**
       * Shown in place of the recurrence of a planned payment that happens only once
       */
      once: 'Une fois',
    },
    /**
     * Shown in place of the category of a record or a planned payment whose category this device does not hold
     */
    unknownCategory: 'Catégorie inconnue',
    /**
     * Shown in place of various dates and numbers that we don't know or can't parse
     */
    unknown: '?',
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
    logout: 'Déconnexion',
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: "Vos modifications sont en cours d'enregistrement",
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        'Vos dernières modifications ne sont pas encore stockées sur cet appareil. Patientez un instant, puis quittez à nouveau.',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet and writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        "L'enregistrement de vos modifications sur cet appareil échoue sans cesse. Vos modifications les plus récentes n'existent que dans cet onglet, et le fermer les ferait perdre.",
    },
    /**
     * Label of the buttons that open the window to delete the account and keep its wallets on this device
     */
    switchOffline: 'Passer à la version hors ligne',
    storeOtherAccount: {
      /**
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      title: 'Cet abonnement appartient à un autre compte',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      description:
        'Votre compte de la boutique paie déjà un autre compte naito Wallet. Connectez-vous à ce compte, ou abonnez-vous avec un autre compte de la boutique.',
    },
    accountDeletion: {
      /**
       * Item of the list of warnings in the modals that delete the account, saying everyone the user shared their wallets with is asked whether to delete them or keep a copy
       */
      shared:
        "Toutes les personnes avec qui vous avez partagé vos portefeuilles devront choisir de les supprimer ou d'en garder une copie.",
      /**
       * Item of the list of warnings in the modals that delete the account, saying the paid time left on the account is not refunded
       */
      paidTime: 'Le temps restant sur votre compte sera perdu.',
      /**
       * Label of the text field in the modals that delete the account, where the user types their username, interpolated as {username}, to enable the button
       */
      confirmUsername:
        'Pour confirmer, saisissez "{username}" dans le champ ci-dessous',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'Échec de la suppression de votre compte',
      paymentMethodNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        title: 'Votre moyen de paiement est peut-être encore enregistré',
        /**
         * Description of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        description:
          "Votre compte est supprimé, mais nous n'avons pas pu supprimer le moyen de paiement enregistré pour votre paiement récurrent. Nous continuons d'essayer. Contactez-nous pour avoir la certitude qu'il ne sera plus jamais débité.",
      },
      subscriptionNotCancelled: {
        /**
         * Title of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        title: 'Votre abonnement peut encore se renouveler',
        /**
         * Description of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        description:
          "Votre compte est supprimé, mais Google Play n'a pas résilié votre abonnement. Nous continuerons d'essayer. Résiliez-le dans Google Play pour être sûr·e qu'il ne se renouvelle plus.",
      },
      /**
       * Item of the list of warnings in the modals that delete the account, shown when the account has an App Store subscription, which we can't cancel for the user
       */
      appleSubscription:
        "Supprimer votre compte ne résilie pas votre abonnement App Store. Résiliez-le d'abord dans les réglages de votre appareil.",
    },
    accountDeleted: {
      /**
       * Title of the toast shown when this device found its account deleted, such as after a year without payment, and kept the wallets as wallets without an account
       */
      title: "Votre compte n'existe plus",
      /**
       * Description of the toast shown when this device found its account deleted and kept the wallets as wallets without an account
       */
      description:
        'Vous utilisez maintenant la version hors ligne. Vos portefeuilles ont été conservés sur cet appareil.',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'Vous avez été déconnecté·e',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'Cette session a été terminée par un autre appareil, ou elle a expiré. Reconnectez-vous pour continuer.',
    },
    changesRefused: {
      /**
       * Title of the toast shown when the server refused some of the user's changes for good, such as an edit to a wallet they may only read. The changes were discarded and will not be retried
       */
      title: "Certaines modifications n'ont pas été enregistrées",
      /**
       * Description of the toast shown when the server refused some of the user's changes for good. {n} is how many changes were discarded
       */
      description:
        "Le serveur a refusé l'une de vos modifications, elle a donc été abandonnée. | Le serveur a refusé {n} de vos modifications, elles ont donc été abandonnées.",
    },
    appUpdate: {
      /**
       * Title of the toast shown once a new version of the app has been downloaded in the background. It stays until the user reloads or dismisses it
       */
      title: 'Nouvelle version prête !',
      /**
       * Description of the toast offering the new version. Reloading switches every open tab of the app to it at once
       */
      description: "Rechargez pour l'utiliser.",
      /**
       * Button of the new version toast that reloads the app into the new version
       */
      reload: 'Recharger',
      /**
       * Link at the end of the new version toast's description that opens the list of changes on the naito.one website, in a new tab
       */
      changelog: 'Voir les nouveautés',
    },
    clockAhead: {
      /**
       * Title of the toast shown while the server refuses the user's changes because the date and time of their device are ahead of the server's. It stays until the clock is correct
       */
      title: "L'horloge de votre appareil est en avance",
      /**
       * Description of the toast shown while the device's clock is ahead of the server's. The changes stay on the device and are saved once the clock is correct
       */
      description:
        'Les modifications faites sur cet appareil ne peuvent pas être enregistrées tant que sa date et son heure ne sont pas correctes.',
    },
    inAppBrowser: {
      /**
       * Title of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app, which show links in a browser of their own. It stays until the user dismisses it
       */
      title: 'Ouvrez naito Wallet dans votre navigateur',
      /**
       * Description of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app. The menu is the one of that app, usually three dots in a corner of the screen
       */
      description:
        "Cette page est ouverte dans une autre application : ce que vous saisissez ici risque d'être perdu et n'apparaîtra pas dans votre navigateur. Ouvrez-la dans votre navigateur depuis le menu dans le coin.",
      /**
       * Button of the in-app browser toast that opens this page in the user's browser. Only shown on Android
       */
      open: 'Ouvrir dans le navigateur',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: "Ce portefeuille n'existe pas",
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description:
        'Il a peut-être été supprimé, ou le lien est erroné. Ouvrez-le plutôt depuis la liste de vos portefeuilles.',
    },
    walletRotating: {
      /**
       * Title of the toast shown when the user opens a wallet whose key is being replaced, on this device or another. The user is sent to the wallets overview at the same time
       */
      title: 'Ce portefeuille reçoit de nouvelles clés',
      /**
       * Description of the toast shown when the user opens a wallet whose key is being replaced. The user is sent to the wallets overview at the same time
       */
      description:
        "Vous pourrez l'ouvrir à nouveau une fois le remplacement terminé.",
    },
    rotationsResumed: {
      /**
       * Title of the toast shown at startup when this device continues replacing the key of wallets, which a previous visit left unfinished, such as after a reload during a password change. It goes away once every replacement is done
       */
      title: 'Le remplacement des clés continue',
      /**
       * Description of the toast shown at startup when this device continues replacing the key of wallets a previous visit left unfinished. It goes away once every replacement is done
       */
      description:
        "Cet appareil a été interrompu pendant qu'il donnait de nouvelles clés à des portefeuilles. Gardez l'appli ouverte jusqu'à la fin.",
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: "Cette dette n'existe pas",
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        'Elle a peut-être été supprimée, ou le lien est erroné. Ouvrez-la plutôt depuis la liste des dettes du portefeuille.',
    },
    plannedNotFound: {
      /**
       * Title of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      title: "Ce paiement planifié n'existe pas",
      /**
       * Description of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      description:
        'Il a peut-être été supprimé, ou le lien est erroné. Ouvrez-le plutôt depuis la liste des paiements planifiés du portefeuille.',
    },
    budgetNotFound: {
      /**
       * Title of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      title: "Ce budget n'existe pas",
      /**
       * Description of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      description:
        'Il a peut-être été supprimé, ou le lien est erroné. Ouvrez-le plutôt depuis la liste des budgets du portefeuille.',
    },
    /**
     * Placeholder and accessible name of the box the user types text to look for in, on the records and statistics pages
     */
    searchRecords: 'Chercher créancier/description',
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'Chercher',
    /**
     * Placeholder of a search field that narrows a list to what matches it, and offers to create an item named after the search when nothing matches
     */
    searchOrCreate: 'Chercher ou créer',
    /**
     * Option of a filter that leaves every item in the list
     */
    all: 'Tout',
    sorts: {
      /**
       * Option ordering a list by name, from A to Z
       */
      name: 'Par nom',
      /**
       * Option ordering a list newest first
       */
      recent: 'Plus récent',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Annuler',
    /**
     * Label of the button that drops something for good without saving it: the changes of a form, an import, or an Apple Pay payment
     */
    discard: 'Abandonner',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      "Ne reprenez la main que si l'autre appareil est perdu. S'il est encore en train de remplacer les clés, attendez-le plutôt. Reprendre ne garde que ce que cet appareil détient, plus ce qu'il peut encore ouvrir sur le serveur. Les modifications que seul l'autre appareil détient sont perdues définitivement. {more}",
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      "Je comprends que les modifications que seul l'autre appareil détient et les lignes qui ont déjà la nouvelle clé mais que cet appareil ne détient pas sont perdues définitivement",
    /**
     * Shown in every modal whose confirmation gives wallets a new key, such as revoking access, forgetting a user or changing the password. Re-encrypting a wallet's rows takes longer the more it holds, and closing the app stops it until it is resumed
     */
    rotationDuration:
      "Donner de nouvelles clés aux portefeuilles prend d'autant plus de temps qu'ils contiennent de données, gardez donc cette fenêtre ouverte jusqu'à la fin.",
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: 'Fermer',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: 'Partager',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: 'Révoquer',
    /**
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
     */
    delete: 'Supprimer',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: 'Quitter',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: 'Oublier',
    accessLevel: {
      /**
       * Access level that lets a known user see a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'Consultation',
      /**
       * Access level that lets a known user see and change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Modification',
    },
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: 'Confirmer',
    /**
     * Label of every button that goes back one step: the button of the greeting page and the tooltip of the back button in a wallet's header
     */
    back: 'Retour',
    /**
     * Tooltip and accessible name of the button that opens and closes the sidebar of a wallet
     */
    toggleSidebar: 'Afficher/masquer la barre latérale',
    /**
     * Name of every link to the naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'En savoir plus',
    /**
     * Tooltip of every link to the naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'Vérifier les utilisateurs connus',
    /**
     * Tooltip of the link to the naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'Remplacement des clés',
    /**
     * Tooltip of the link to the naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'Pas de récupération de mot de passe',
    /**
     * Name of the link to the naito.one Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: "Conditions d'utilisation",
    /**
     * Name of the link to the naito.one Privacy Policy, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    privacyPolicy: 'Politique de confidentialité',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'Portefeuille "{name}"',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'Aucune opération à afficher.',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'Créer un portefeuille',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'Créer un compte',
    /**
     * Tooltip of the buttons that open the modal creating an account: the one at the end of the accounts page and the one on a wallet's overview
     */
    createAccountTooltip:
      'Ajoutez un endroit où est gardé votre argent, comme un compte bancaire ou des espèces',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: 'Modifier le compte',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: 'Créer une étiquette',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: "Modifier l'étiquette",
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: 'Créer une catégorie',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'Modifier la catégorie',
    /**
     * Button opening the form of a new budget, and title of that form
     */
    createBudget: 'Créer un budget',
    /**
     * Button opening the form of an existing budget, and title of that form
     */
    editBudget: 'Modifier le budget',
    /**
     * Name of a budget counting every expense, when the user gave it no name and it has no category or label
     */
    allExpenses: 'Toutes les dépenses',
    /**
     * Name of a budget counting every income, when the user gave it no name and it has no category or label
     */
    allIncome: 'Tous les revenus',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: 'Créer une dette',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: 'Modifier la dette',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: 'Créer une opération',
    /**
     * Label of every button that creates a planned payment: the floating button of the planned payments page, and the title and submit button of the modal it opens
     */
    createPlanned: 'Créer un paiement planifié',
    /**
     * Tooltip of the buttons that create a record, a debt or a planned payment. Shown while they are disabled because the wallet has no account yet
     */
    requiresAccount:
      "Vous devez d'abord créer un compte avant d'ajouter des opérations",
    /**
     * Shown in the record list in place of the category of a transfer between two of the wallet's accounts, and used as the name of the wallet's transfers category when a wallet is created
     */
    transfer: 'Transfert',
    /**
     * Shown in the record list in place of the category of a transfer to or from somewhere the wallet does not track
     */
    transferOutside: 'Transfert externe',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another of the user's wallets, named {wallet}
     */
    transferToWallet: 'Transfert vers "{wallet}"',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another of the user's wallets, named {wallet}
     */
    transferFromWallet: 'Transfert depuis "{wallet}"',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferToOtherWallet: 'Transfert vers un autre portefeuille',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferFromOtherWallet: 'Transfert depuis un autre portefeuille',
    /**
     * Option offered on both sides of a transfer, standing for somewhere the wallet does not track, so that money can be moved in from or out to it
     */
    outside: 'Extérieur',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title of the modal it opens
     */
    editRecord: "Modifier l'opération",
    /**
     * Label of the button that saves changes to an existing record
     */
    saveRecord: "Enregistrer l'opération",
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'Ajouter une opération',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'Nom',
    /**
     * Label of the currency field of every form that has one: the wallet and account forms
     */
    currency: 'Devise',
    /**
     * Label of the currency field of the wallet forms. The wallet's totals are shown in this currency, converting the accounts in other currencies
     */
    mainCurrency: 'Devise principale',
    /**
     * Description under the main currency field of the wallet forms
     */
    mainCurrencyDescription:
      "Devise dans laquelle afficher les totaux, dettes et statistiques. Modifiable à tout moment. Les comptes peuvent être dans n'importe quelle devise",
    /**
     * Warning in the forms importing a file whose accounts are in several currencies, listed as {currencies}. An account in a currency new to the wallet is converted one to one until the user sets its exchange rate
     */
    checkRates:
      "Ce fichier contient des comptes en {currencies}. Vérifiez le taux de change de chaque compte après l'import.",
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: 'Couleur',
    /**
     * Label of the field naming who the money goes to: in the record form while the entry takes money out, and on a debt while I owe the person, in the debt form, the record form and the split picker. Also names that field wherever the direction isn't known: the column role of an import, the preview of a cleaned payee, and the search field
     */
    payee: 'Créancier',
    /**
     * Label of the field naming who the money comes from: in the record form while the entry brings money in, and on a debt while the person owes me, in the debt form, the record form and the split picker
     */
    payer: 'Débiteur',
    /**
     * Label of the free text field describing a record or a debt
     */
    description: 'Description',
    /**
     * Label of the amount field of the record and debt forms. A negative amount is money spent and a positive one is money received
     */
    amount: 'Montant',
    /**
     * Label of the account field of the record and debt forms
     */
    account: 'Compte',
    /**
     * Label of the date field of the debt forms
     */
    date: 'Date',
    /**
     * Label of the category field of a record, and title of the category picker
     */
    category: 'Catégorie',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'Étiquettes',
    /**
     * Shown in the dropdown of a labels field when it has no label to list. The wallet may have no labels, or the search may match no label
     */
    noLabels: 'Aucune étiquette',
    /**
     * Shown in place of the value of a field the user has not picked anything for yet
     */
    choose: 'Choisir…',
    /**
     * Title of the error notification shown when the payments that have come due could not be recorded
     */
    materialiseFailed: "Impossible d'enregistrer les paiements échus",
    plannedTip: {
      /**
       * Title of the tip shown after the user saved their first planned payment, pointing at the menu entry that lists them
       */
      title: 'Enregistré dans "Paiements planifiés"',
      /**
       * Text of the tip on the "Planned payments" menu entry. Validating turns one occurrence of the planned payment into a record
       */
      body: 'Il devient une opération dès que vous le validez, ou tout seul avec "Validation automatique".',
    },
    paymentsRecorded: {
      /**
       * Title of the notification shown when the iPhone app opens and records the Apple Pay transactions the Shortcuts automation queued since. The count is interpolated as {n}, and the name of the wallet they were recorded in as {wallet}
       */
      title:
        '{n} transaction Apple Pay enregistrée dans "{wallet}" pendant votre absence | {n} transactions Apple Pay enregistrées dans "{wallet}" pendant votre absence',
      /**
       * Button of that notification, opening the records page filtered to the recorded transactions
       */
      show: 'Afficher',
    },
    paymentsTip: {
      /**
       * Title of the notification shown once in the iPhone app, after the user typed an expense by hand, suggesting the Apple Pay automation
       */
      title: 'Automatisation Apple Pay',
      /**
       * Text of the notification suggesting the Apple Pay automation
       */
      description:
        'Avec Raccourcis, vous pouvez saisir automatiquement vos transactions Apple Pay dans naito Wallet.',
      /**
       * Button of that notification, opening the Apple Pay section of the settings
       */
      setUp: 'Configurer',
    },
    categoriesLabelsTip: {
      /**
       * Title of the tip shown the first time the user opens the categories page or the labels page
       */
      title: 'Catégories et étiquettes',
      /**
       * Text of the tip on the categories and labels pages. A record has one category and any number of labels
       */
      body: "Les catégories classent les opérations. Les étiquettes suivent les opérations d'une catégorie à l'autre, comme un voyage, un projet ou une habitude.",
    },
    demo: {
      kinds: {
        /**
         * Name of a demo wallet of made-up personal finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        personal: 'Personnel',
        /**
         * Name of a demo wallet of a small business's made-up finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        business: 'Petite entreprise',
      },
      /**
       * Title of the error toast shown when a demo wallet could not be created
       */
      failed: 'Impossible de créer le portefeuille de démo',
    },
  },
  categories: {
    required: {
      /**
       * Name of the category of transfers between accounts
       */
      transfers: 'Transferts',
      /**
       * Name of the category of opening balances and balance corrections
       */
      adjustments: 'Ajustements',
      /**
       * Name of the category of debt records where money leaves the wallet, such as lending or repaying
       */
      loanInterests: 'Prêts, intérêts',
      /**
       * Name of the category of debt records where money arrives, such as borrowing or being repaid
       */
      lendingRenting: 'Emprunts, locations',
      /**
       * Name of the category of records nobody categorised yet, such as imported ones
       */
      missing: 'Non catégorisé',
    },
    personal: {
      /**
       * Name of a category, at the root of the tree
       */
      foodDrinks: 'Alimentation, boissons',
      /**
       * Name of a category, under "Food, drinks"
       */
      barCafe: 'Bar, café',
      /**
       * Name of a category, under "Food, drinks"
       */
      groceries: 'Courses',
      /**
       * Name of a category, under "Food, drinks"
       */
      restaurantFastFood: 'Restaurant, fast-food',
      /**
       * Name of a category, at the root of the tree
       */
      shopping: 'Shopping',
      /**
       * Name of a category, under "Shopping"
       */
      clothesShoes: 'Vêtements, chaussures',
      /**
       * Name of a category, under "Shopping"
       */
      electronicsAccessories: 'Électronique, accessoires',
      /**
       * Name of a category, under "Shopping"
       */
      homeGarden: 'Maison, jardin',
      /**
       * Name of a category, under "Shopping"
       */
      petsAnimals: 'Animaux de compagnie',
      /**
       * Name of a category, under "Shopping"
       */
      stationeryTools: 'Papeterie, outils',
      /**
       * Name of a category, at the root of the tree
       */
      housing: 'Logement',
      /**
       * Name of a category, under "Housing"
       */
      energyUtilities: 'Énergie, charges',
      /**
       * Name of a category, under "Housing"
       */
      maintenanceRepairs: 'Entretien, réparations',
      /**
       * Name of a category, under "Housing"
       */
      mortgage: 'Prêt immobilier',
      /**
       * Name of a category, under "Housing"
       */
      propertyInsurance: 'Assurance habitation',
      /**
       * Name of a category, under "Housing"
       */
      rent: 'Loyer',
      /**
       * Name of a category, under "Housing"
       */
      services: 'Services',
      /**
       * Name of a category, at the root of the tree
       */
      transportation: 'Transports',
      /**
       * Name of a category, under "Transportation"
       */
      businessTrips: 'Déplacements professionnels',
      /**
       * Name of a category, under "Transportation"
       */
      longDistance: 'Longue distance',
      /**
       * Name of a category, under "Transportation"
       */
      publicTransport: 'Transports en commun',
      /**
       * Name of a category, under "Transportation"
       */
      taxi: 'Taxi',
      /**
       * Name of a category, at the root of the tree
       */
      vehicle: 'Véhicule',
      /**
       * Name of a category, under "Vehicle"
       */
      fuelElectricity: 'Carburant, électricité',
      /**
       * Name of a category, under "Vehicle"
       */
      leasing: 'Leasing',
      /**
       * Name of a category, under "Vehicle"
       */
      parking: 'Parking',
      /**
       * Name of a category, under "Vehicle"
       */
      rentals: 'Locations',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleInsurance: 'Assurance véhicule',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleMaintenance: 'Entretien du véhicule',
      /**
       * Name of a category, at the root of the tree
       */
      lifeEntertainment: 'Vie, loisirs',
      /**
       * Name of a category, under "Life, entertainement"
       */
      activeSportFitness: 'Sport, remise en forme',
      /**
       * Name of a category, under "Life, entertainement"
       */
      booksAudioSubscriptions: 'Livres, audio, abonnements',
      /**
       * Name of a category, under "Life, entertainement"
       */
      charityGifts: 'Dons, cadeaux',
      /**
       * Name of a category, under "Life, entertainement"
       */
      cultureSportEvents: 'Culture, événements sportifs',
      /**
       * Name of a category, under "Life, entertainement"
       */
      educationDevelopment: 'Formation, développement',
      /**
       * Name of a category, under "Life, entertainement"
       */
      healthCareDoctor: 'Santé, médecin',
      /**
       * Name of a category, under "Life, entertainement"
       */
      hobbies: 'Loisirs créatifs',
      /**
       * Name of a category, under "Life, entertainement"
       */
      holidayTripsHotels: 'Vacances, voyages, hôtels',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lifeEvents: 'Événements de vie',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lotteryGambling: "Loterie, jeux d'argent",
      /**
       * Name of a category, under "Life, entertainement"
       */
      tvStreaming: 'TV, streaming',
      /**
       * Name of a category, under "Life, entertainement"
       */
      wellnessBeauty: 'Bien-être, beauté',
      /**
       * Name of a category, at the root of the tree
       */
      communicationPc: 'Communication, informatique',
      /**
       * Name of a category, under "Communication, PC"
       */
      internet: 'Internet',
      /**
       * Name of a category, under "Communication, PC"
       */
      phoneCellPhone: 'Téléphone fixe, mobile',
      /**
       * Name of a category, under "Communication, PC"
       */
      postalServices: 'Services postaux',
      /**
       * Name of a category, under "Communication, PC"
       */
      softwareAppsGames: 'Logiciels, applis, jeux',
      /**
       * Name of a category, at the root of the tree
       */
      financialExpenses: 'Frais financiers',
      /**
       * Name of a category, under "Financial expenses"
       */
      advisory: 'Conseil',
      /**
       * Name of a category, under "Financial expenses"
       */
      chargesFees: 'Charges, frais',
      /**
       * Name of a category, under "Financial expenses"
       */
      fines: 'Amendes',
      /**
       * Name of a category, under "Financial expenses"
       */
      insurances: 'Assurances',
      /**
       * Name of a category, under "Financial expenses"
       */
      taxes: 'Impôts',
      /**
       * Name of a category, at the root of the tree
       */
      investments: 'Investissements',
      /**
       * Name of a category, under "Investments"
       */
      collections: 'Collections',
      /**
       * Name of a category, under "Investments"
       */
      financialInvestments: 'Placements financiers',
      /**
       * Name of a category, under "Investments"
       */
      realty: 'Immobilier',
      /**
       * Name of a category, under "Investments"
       */
      savings: 'Épargne',
      /**
       * Name of a category, under "Investments"
       */
      vehiclesChattels: 'Véhicules, biens mobiliers',
      /**
       * Name of a category, at the root of the tree
       */
      income: 'Revenus',
      /**
       * Name of a category, under "Income"
       */
      checksCoupons: 'Chèques, bons',
      /**
       * Name of a category, under "Income"
       */
      duesGrants: 'Cotisations, subventions',
      /**
       * Name of a category, under "Income"
       */
      gifts: 'Cadeaux',
      /**
       * Name of a category, under "Income"
       */
      interestsDividends: 'Intérêts, dividendes',
      /**
       * Name of a category, under "Income"
       */
      incomeLotteryGambling: "Loterie, jeux d'argent",
      /**
       * Name of a category, under "Income"
       */
      refunds: 'Remboursements (impôts, achats)',
      /**
       * Name of a category, under "Income"
       */
      rentalIncome: 'Revenus locatifs',
      /**
       * Name of a category, under "Income"
       */
      sale: 'Vente',
      /**
       * Name of a category, under "Income"
       */
      wageInvoices: 'Salaire, factures',
      /**
       * Name of a category, at the root of the tree
       */
      others: 'Autres',
    },
    business: {
      /**
       * Name of a category, at the root of the tree
       */
      salesRevenue: "Chiffre d'affaires",
      /**
       * Name of a category, under "Sales revenue"
       */
      products: 'Produits',
      /**
       * Name of a category, under "Sales revenue"
       */
      services: 'Services',
      /**
       * Name of a category, at the root of the tree
       */
      otherRevenue: 'Autres revenus',
      /**
       * Name of a category, under "Other revenue"
       */
      interestCapitalGains: 'Intérêts, plus-values',
      /**
       * Name of a category, under "Other revenue"
       */
      miscellaneousRevenue: 'Revenus divers',
      /**
       * Name of a category, under "Other revenue"
       */
      refunds: 'Remboursements (impôts)',
      /**
       * Name of a category, at the root of the tree
       */
      newFunding: 'Nouveaux financements',
      /**
       * Name of a category, under "New funding"
       */
      newEquityInvestments: 'Nouveaux apports en capital',
      /**
       * Name of a category, under "New funding"
       */
      newNotesBonds: 'Nouveaux billets, obligations',
      /**
       * Name of a category, at the root of the tree
       */
      spaceEquipment: 'Locaux, équipement',
      /**
       * Name of a category, under "Space, equipment"
       */
      equipmentRent: "Location d'équipement, leasing",
      /**
       * Name of a category, under "Space, equipment"
       */
      repairsMaintenance: 'Réparations, entretien',
      /**
       * Name of a category, under "Space, equipment"
       */
      spaceRent: 'Loyer des locaux',
      /**
       * Name of a category, under "Space, equipment"
       */
      utilities: 'Charges',
      /**
       * Name of a category, at the root of the tree
       */
      payrollTravel: 'Salaires, déplacements',
      /**
       * Name of a category, under "Payroll, travel"
       */
      contractors: 'Prestataires',
      /**
       * Name of a category, under "Payroll, travel"
       */
      educationTeamEvents: "Formation, événements d'équipe",
      /**
       * Name of a category, under "Payroll, travel"
       */
      employees: 'Employé·es',
      /**
       * Name of a category, under "Payroll, travel"
       */
      travelExpenses: 'Frais de déplacement',
      /**
       * Name of a category, at the root of the tree
       */
      inventoryPurchase: 'Achats de stock',
      /**
       * Name of a category, under "Inventory purchase"
       */
      goodsForSale: 'Marchandises à vendre',
      /**
       * Name of a category, under "Inventory purchase"
       */
      material: 'Matériel',
      /**
       * Name of a category, under "Inventory purchase"
       */
      otherSupplies: 'Autres fournitures',
      /**
       * Name of a category, under "Inventory purchase"
       */
      parts: 'Pièces',
      /**
       * Name of a category, at the root of the tree
       */
      operationalServices: 'Services opérationnels',
      /**
       * Name of a category, under "Operational services"
       */
      customerServices: 'Services clients',
      /**
       * Name of a category, under "Operational services"
       */
      logisticsServices: 'Services logistiques',
      /**
       * Name of a category, under "Operational services"
       */
      marketingSalesServices: 'Services marketing, ventes',
      /**
       * Name of a category, under "Operational services"
       */
      operationsComputingServices: 'Exploitation, services informatiques',
      /**
       * Name of a category, under "Operational services"
       */
      otherKeyServices: 'Autres services clés',
      /**
       * Name of a category, at the root of the tree
       */
      otherBillsCharges: 'Autres factures, charges',
      /**
       * Name of a category, under "Other bills, charges"
       */
      accountingLegalServices: 'Comptabilité, services juridiques',
      /**
       * Name of a category, under "Other bills, charges"
       */
      interestChargesInsurance: 'Intérêts, frais, assurances',
      /**
       * Name of a category, under "Other bills, charges"
       */
      otherAdminExpenses: 'Autres frais administratifs',
      /**
       * Name of a category, under "Other bills, charges"
       */
      softwareTelecom: 'Logiciels, télécoms',
      /**
       * Name of a category, under "Other bills, charges"
       */
      taxes: 'Impôts',
      /**
       * Name of a category, at the root of the tree
       */
      loansRepayment: 'Remboursement de prêts',
      /**
       * Name of a category, under "Loans repayment"
       */
      notesBonds: 'Billets, obligations',
      /**
       * Name of a category, at the root of the tree
       */
      assetsPurchase: "Achats d'actifs",
      /**
       * Name of a category, under "Assets purchase"
       */
      equipmentTools: 'Équipement, outils',
      /**
       * Name of a category, under "Assets purchase"
       */
      informationTechnology: 'Informatique',
      /**
       * Name of a category, under "Assets purchase"
       */
      licences: 'Licences',
      /**
       * Name of a category, under "Assets purchase"
       */
      machinesVehicles: 'Machines, véhicules',
      /**
       * Name of a category, under "Assets purchase"
       */
      propertyFurniture: 'Immobilier, mobilier',
    },
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'Connexion',
      /**
       * Description search engines and link previews show for the login page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Connectez-vous pour synchroniser vos portefeuilles entre appareils et avec vos proches. Chiffrés de bout en bout : illisibles pour tous, nous compris.',
      form: {
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'Mot de passe',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Faire confiance à cet appareil',
        /**
         * Tooltip of the link to the naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
         *
         * Check official documentation name in the corresponding language
         */
        trustTooltip: 'Appareils de confiance et non fiables',
        /**
         * Shown under the trust checkbox in the login and signup forms when it is checked and locked, because the wallets created on this device without an account move to the account
         */
        trustForced:
          'Nécessaire pour garder les portefeuilles déjà présents sur cet appareil, qui passent sur votre compte.',
      },
      /**
       * Label of the button on the login page that opens the documentation about what the user can still do without their password. No one can reset the password, so it must not read like a password reset
       */
      recoveryOptions: 'Options de récupération',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Créer un compte',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Utiliser hors ligne sans compte',
      /**
       * Title of the error notification shown when logging in or unlocking fails. Its description says why
       */
      failed: 'Échec de la connexion',
    },
    signup: {
      /**
       * Title of the signup page, shown above the signup form. Also the label of the form's submit button, and of the button opening the signup page under the offer on the subscription page
       */
      signup: 'Inscription',
      /**
       * Description search engines and link previews show for the signup page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Créez un compte sans nom, e-mail ni numéro de téléphone. Synchronisez et partagez vos portefeuilles, chiffrés de bout en bout et stockés en Suisse.',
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
        generating: 'Génération…',
        /**
         * Shown under the username field in the signup form
         */
        saveUsername:
          'Conservez-le avec votre mot de passe. Vous aurez besoin des deux pour vous connecter.',
        /**
         * Label of the checkbox in the signup form and in the password change form confirming the user understands that nobody can recover their data if they forget their password
         *
         * A link to the naito Wallet documentation about it, named "Learn more", is interpolated as {more}
         */
        noRecovery:
          "Je comprends que personne ne peut récupérer mes données si j'oublie mon mot de passe. {more}",
        /**
         * Label of the checkbox in the signup form accepting the Terms of Service and the Privacy Policy
         *
         * A link to the Terms of Service, named "Terms of Service", is interpolated as {terms}, and a link to the Privacy Policy, named "Privacy Policy", as {privacy}
         */
        acceptTerms: "J'ai lu et j'accepte les {terms} et la {privacy}",
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Utiliser un compte existant',
      /**
       * Title of the error notification shown when creating the account fails. Its description says why
       */
      failed: "Échec de l'inscription",
      /**
       * Title of the error notification shown when the server could not generate a username for the signup form. Its description says why
       */
      generateFailed: "Impossible de générer un nom d'utilisateur",
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'Accueil',
      /**
       * Title of the home page in search results, link previews and the browser tab. About 60 characters at most, since longer ones are cut
       */
      searchTitle: 'naito Wallet : budget privé, sans identifiants bancaires',
      /**
       * Description search engines and link previews show for the home page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Appli de budget privée : ni identifiants bancaires, ni IA, ni pub. Importez le fichier de votre banque, gérez les dettes entre amis. Gratuit sur le web.',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip:
        'Créer un nouveau portefeuille vide que vous seul·e pouvez lire',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: "Aucun portefeuille pour l'instant. Créez le premier !",
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Portefeuille partagé',
      /**
       * Name given to the copy made when duplicating a wallet, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (copie)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'Échec de la duplication',
      tip: {
        /**
         * Title of the tip on the only wallet of the home page, shown once the user has their first wallet
         */
        title: 'Votre premier portefeuille',
        /**
         * Text of the tip on the only wallet of the home page, inviting the user to open it
         */
        body: 'Félicitations pour votre premier portefeuille ! Ouvrez-le pour ajouter vos comptes.',
      },
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: 'Partage',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'Votre lien de salutation',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          "Générez un lien à partager pour que d'autres puissent vérifier votre identité et partager des portefeuilles avec vous",
        /**
         * Shown above the nickname field to explain where it will be seen and what it defaults to
         */
        hint: "Le nom que les autres voient en ouvrant votre lien. Par défaut, votre nom d'utilisateur",
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'Pseudo',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'Obtenir le lien',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip:
          'Créer un lien et un QR code qui vous présentent sous ce pseudo',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'Utilisateurs connus',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: "Utilisateurs dont vous avez vérifié l'identité",
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          "Personne pour l'instant. Ouvrez le lien de salutation de quelqu'un pour l'ajouter, ou scannez son QR code ci-dessous.",
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Ajouter via un QR code',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          "Ouvrir l'appareil photo pour scanner le QR code de salutation d'une personne qui est avec vous",
      },
      apiAccess: {
        /**
         * Heading of the share page's section about API keys, which let the user's own programs read or write some of their wallets
         */
        title: 'Accès API',
        /**
         * Shown under the heading of the API access section
         */
        description:
          'Laissez des programmes externes interagir avec naito Wallet',
        /**
         * Label of the button that opens the page managing API keys
         */
        manage: "Gérer les clés d'API",
        /**
         * Tooltip and accessible name of the switch left of the button managing API keys. The switch turns API access on for this device. Turning it on opens a modal explaining API access first. Turning it off revokes every key
         */
        enable: "Activer l'accès API",
      },
    },
    'share-api': {
      /**
       * Title of the page that manages API keys, which let a program of the user read or write some of their wallets
       */
      'share-api': "Clés d'API",
      /**
       * Shown under the title of the API keys page
       */
      description:
        'Réservé aux utilisateurs avancés. Créez une clé par programme externe qui doit accéder à certains de vos portefeuilles. Retirez toute clé inutilisée pour protéger vos données',
      /**
       * Shown instead of the list of API keys when the user has none
       */
      empty: "Aucune clé d'API pour l'instant",
      /**
       * Label of the button that opens the modal creating an API key
       */
      create: "Créer une clé d'API",
      /**
       * Shown under an API key's name, with when a program last used it. {date} is a date and time
       */
      lastUsed: 'Dernière utilisation : {date}',
      /**
       * Shown under an API key's name when no program used it yet
       */
      neverUsed: 'Jamais utilisée',
      /**
       * Warning on an API key that can no longer reach some of its wallets, because their key was replaced. Shown in place of when the key was last used
       */
      lost: 'Certains portefeuilles ne sont plus accessibles. Créez une nouvelle clé',
      /**
       * Name shown for an API key whose details can't be decrypted, which only happens if the server tampered with them
       */
      unreadable: 'Clé illisible',
      /**
       * Label of the icon button that revokes an API key
       */
      revoke: 'Révoquer',
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Salutation',
      /**
       * Shown under the title of the greeting page when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'Vous avez déjà vérifié cet utilisateur',
      /**
       * Shown under the title of the greeting page when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'Quelqu\'un se présente sous le nom : "{nickname}"',
      /**
       * Shown under the title of the greeting page when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'Un utilisateur que vous avez déjà vérifié se présente sous le nom : "{nickname}"',
      /**
       * Shown under the title of the greeting page when the greeting link cannot be read
       */
      damaged: 'Ce lien de salutation est incomplet ou endommagé',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'Entrée précédente pour le même utilisateur',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'Votre pseudo pour cet utilisateur',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'Votre nouveau pseudo pour cet utilisateur',
      /**
       * Label of the button that stores a new known user
       */
      add: 'Ajouter aux utilisateurs connus',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip:
        "Vérifier cet utilisateur et l'ajouter à vos utilisateurs connus",
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: "Mettre à jour l'utilisateur connu",
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip:
        'Vérifier les nouvelles clés de cet utilisateur et remplacer son entrée',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'Utilisateur vérifié',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription: 'Pseudo : "{nickname}" (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'Échec de la vérification',
    },
    subscription: {
      /**
       * Title of the page where the user pays for their account, also shown as label in the nav
       */
      subscription: 'Abonnement',
      paymentsOff: {
        /**
         * Title of the alert on the subscription page when the server the app syncs with takes no payments, such as a self-hosted one
         */
        title: 'Les paiements sont désactivés',
        /**
         * Text of the alert on the subscription page when the server takes no payments. Its accounts never expire, so the offer below is greyed out
         */
        description:
          "Ce serveur n'accepte pas de paiements. Ses comptes n'expirent pas.",
      },
      /**
       * Subtitle of the subscription page
       */
      description: 'Ajouter du temps à votre compte',
      /**
       * Notice under the card presenting the subscription, saying what naito Wallet is not. Its name can be mistaken for a payment or cryptocurrency wallet
       */
      disclaimer:
        "naito Wallet est un outil pour suivre votre argent. Ce n'est ni une banque, ni un service de paiement, ni un portefeuille de cryptomonnaies : il ne détient ni ne déplace jamais d'argent. Rien de ce qu'il affiche n'est un conseil financier.",
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'Arrêter de payer et supprimer votre compte. Vos portefeuilles restent sur cet appareil',
      status: {
        /**
         * State of an account with paid time left, where the last paid day is interpolated as {date}
         */
        paidUntil: "Payé jusqu'au {date}",
        /**
         * State of an account whose paid time ended, where the day it ended is interpolated as {date}. Also shown during the grace period, while the account still syncs
         */
        expiredOn: 'Temps écoulé le {date}',
      },
      /**
       * Button under the account's state on the subscription page, shown while the user has automatic top-ups or pending payments. It opens their list
       */
      pending: 'Recharges automatiques et en attente',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'Impossible de charger vos recharges',
      cancelledInStore: {
        /**
         * Alert on the subscription page, when the user cancelled their Google Play subscription. It still pays until its end
         */
        google:
          'Votre abonnement Google Play est résilié et ne sera pas renouvelé.',
        /**
         * Alert on the subscription page, when the user cancelled their App Store subscription. It still pays until its end
         */
        apple:
          'Votre abonnement App Store est résilié et ne sera pas renouvelé.',
      },
      managedInStore: {
        /**
         * Alert on the subscription page of the website, when the account pays through a Google Play subscription
         */
        google:
          "Votre abonnement se renouvelle via Google Play. Gérez-le ou résiliez-le dans l'appli Google Play.",
        /**
         * Alert on the subscription page of the website, when the account pays through an App Store subscription
         */
        apple:
          "Votre abonnement se renouvelle via l'App Store. Gérez-le ou résiliez-le dans les réglages de votre appareil.",
      },
      offer: {
        /**
         * Shown right after the monthly price of the subscription, such as "CHF 3"
         */
        perMonth: '/mois',
        /**
         * Label of the button that opens the top-up modal. Also the title of that modal, and the action of the notice shown at the top of every page
         */
        addTime: 'Ajouter du temps',
        manage: {
          /**
           * Label of the button that opens the Google Play page where the user manages or cancels their subscription
           */
          google: 'Gérer dans Google Play',
          /**
           * Label of the button that opens the App Store page where the user manages or cancels their subscription
           */
          apple: "Gérer dans l'App Store",
        },
      },
    },
    paywall: {
      /**
       * Title of the page of the Android and iOS apps that sells the subscription, shown after signup and whenever the account has no paid time
       */
      paywall: "S'abonner",
      /**
       * Label of the button on the paywall that opens the modal deleting the user's account
       */
      deleteAccount: 'Supprimer le compte',
      /**
       * Name of the link to the naito.one Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: "Conditions d'utilisation",
      /**
       * Name of the link to the naito.one Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'Politique de confidentialité',
      /**
       * Name of the link to the naito.one Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: "Politique d'abonnement via les boutiques",
      /**
       * Name of the link to the naito.one support page, at the bottom of the paywall
       */
      support: 'Support',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'Paramètres',
      links: {
        /**
         * Heading of the section of the settings page that lists the pages of the naito.one website: documentation, support and legal documents
         */
        title: 'Aide et mentions légales',
        /**
         * Name of the link to the naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'Documentation',
        /**
         * Name of the link to the naito.one support page, in the list of links on the settings page
         */
        support: 'Support',
        /**
         * Name of the link to the naito.one Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'Politique de paiement',
        /**
         * Name of the link to the naito.one Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: "Politique d'abonnement via les boutiques",
        /**
         * Name of the link to the naito.one legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
         *
         * Check official document name in the corresponding language
         */
        legalNotice: 'Mentions légales',
      },
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'Changer le mot de passe',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          "Changer votre mot de passe rechiffrera tous vos portefeuilles. Vous devrez envoyer de nouveaux liens de salutation à toutes les personnes qui partagent un portefeuille avec vous pour retrouver l'accès",
        form: {
          /**
           * Shown under the disabled username field of the change password form
           */
          usernameHelp: "Votre nom d'utilisateur ne peut pas être modifié",
          /**
           * Label of the current password field in the change password form
           */
          password: 'Mot de passe actuel',
          /**
           * Label of the new password field in the change password form
           */
          newPassword: 'Nouveau mot de passe',
          /**
           * Label of the new password confirmation field in the change password form
           */
          confirmNewPassword: 'Confirmer le nouveau mot de passe',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            "Je comprends que si cet appareil est perdu pendant le remplacement de mes clés, je perds l'accès à toutes mes données même si je me souviens de mes mots de passe, sauf si un autre appareil de confiance détient les données hors ligne. Un remplacement interrompu peut toujours être repris.",
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'Changer votre mot de passe nécessite une session sur un appareil de confiance. Reconnectez-vous en faisant confiance à cet appareil.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          "La clé d'un portefeuille est en cours de remplacement. Attendez la fin avant de changer votre mot de passe.",
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total} :',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'Remplacement des clés de votre compte…',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: 'Nouvelle clé pour "{name}"…',
        /**
         * Progress shown while the rotation of a wallet another device started is taken over, before the password changes, where the name of the wallet is interpolated as {name}
         */
        takingOver: 'Reprise du remplacement des clés de "{name}"…',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'Mot de passe changé',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'Échec du changement de mot de passe',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'Échec de la création de nouvelles clés pour vos portefeuilles, nouvel essai en cours',
        confirm: {
          /**
           * Title of the modal shown before the password changes, asking the user to confirm everything the key rotations need, such as who keeps access to the wallets they own
           */
          title: 'Confirmer le changement de mot de passe',
          /**
           * Paragraph of the password change confirmation, shown when API access is on. The password change deletes every API key, because someone who knew the old password could have created one
           */
          apiKeys:
            "Vos clés d'API sont supprimées, car toute personne connaissant votre ancien mot de passe aurait pu en créer une. Créez-en de nouvelles ensuite depuis la page Partage.",
          /**
           * Title of the same modal while the password changes and the wallets get new keys, which needs nothing from the user
           */
          changing: 'Changement de votre mot de passe',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            "Toutes les personnes que vous laissez cochées retrouvent l'accès à vos portefeuilles avec vos nouvelles clés. Vérifiez la version et la date de vérification de chacune. Si l'une n'a pas la version que vous avez vérifiée, décochez-la : elle perd l'accès, et vous pourrez la vérifier à nouveau avec un lien de salutation puis partager de nouveau le portefeuille avec elle. {more}",
          /**
           * Paragraph of the confirmation modal naming the wallets another device started giving a new key and never finished, whose rotation the password change takes over. The quoted names of the wallets are interpolated as {names}
           */
          takeOver:
            "Un autre appareil a commencé à remplacer les clés de {names} et ne l'a pas terminé. Changer votre mot de passe reprend d'abord ce remplacement.",
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            "Un autre appareil remplace les clés des portefeuilles {ids}, et cet appareil ne les stocke pas. Ils restent verrouillés jusqu'à ce qu'il ait terminé.",
        },
      },
      deleteAccount: {
        /**
         * Label of the button on the settings page that opens the modal confirming the deletion of the account
         */
        title: 'Supprimer le compte',
        /**
         * Tooltip of the button that opens the modal confirming the deletion of the account
         */
        description:
          "Ouvre une fenêtre pour confirmer la suppression de votre compte et de tous les portefeuilles qui vous appartiennent, avec la possibilité de les exporter d'abord.",
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': 'Aperçu',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': 'Comptes',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: "Aucun compte pour l'instant. Créez le premier !",
      /**
       * Shown in place of the list when the wallet has accounts but none matches the search
       */
      noMatch: 'Aucun compte ne correspond.',
      /**
       * Option ordering the accounts by their current balance, highest first
       */
      sortBalance: 'Par solde',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'Opérations',
      /**
       * Shown under the title of the records page in place of its dates when the page shows records of all time
       */
      allTime: "Tout l'historique",
      /**
       * Button at the bottom of the filter sheet of the records page, which opens the export modal for the records the page shows
       */
      export: 'Exporter les opérations visibles',
      /**
       * Title of the alert shown on the records page after an import, until the user closes it. The number of rows imported is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '{count} ligne importée | {count} lignes importées',
      /**
       * In the alert shown after an import, when some imported rows got no category, so they went under the "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedMissing:
        "Nous n'avons pas pu choisir de catégorie pour {count} d'entre elles. | Nous n'avons pas pu choisir de catégorie pour {count} d'entre elles.",
      /**
       * In the alert shown after an import, when some imported rows are transfers whose other account the file doesn't name, so they went to "Outside", meaning out of the wallet. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedOutside:
        "{count} transfert sort du portefeuille. S'il allait vers l'un de vos comptes, modifiez l'opération pour le choisir. | {count} transferts sortent du portefeuille. S'ils allaient vers vos autres comptes, modifiez les opérations pour les choisir.",
      /**
       * Button of the alert shown after an import, filtering the records page to the imported transfers going outside the wallet
       */
      showOutside: 'Afficher les transferts',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported rows under the "Missing" category
       */
      showMissing: 'Afficher les manquantes',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'Statistiques',
      tabs: {
        /**
         * Label of the tab of the statistics page showing what the wallet holds and how that moved over the period
         */
        balance: 'Solde',
        /**
         * Label of the tab of the statistics page showing what the planned payments of the period ahead come to
         */
        projections: 'Projections',
        /**
         * Label of the tab of the statistics page showing what came in and what went out over the period
         */
        cashFlow: 'Flux de trésorerie',
        /**
         * Label of the tab of the statistics page showing where the money of the period went
         */
        expenses: 'Dépenses',
        /**
         * Label of the tab of the statistics page showing the figures of the period as tables
         */
        reports: 'Rapports',
      },
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'Paiements planifiés',
      /**
       * Shown under the title of the planned payments page, saying the list has no span to choose: it holds every planned payment, whenever it falls due
       */
      showsAll: "Les paiements planifiés de tout l'historique",
      /**
       * Shown in place of the list when the wallet has no planned payment
       */
      empty: "Ce portefeuille n'a aucun paiement planifié.",
      /**
       * Shown in place of the list when the wallet has planned payments but none matches the filter and the search
       */
      noMatch: 'Aucun paiement planifié ne correspond.',
      kinds: {
        /**
         * Option of the filter that leaves only the planned payments bringing money in
         */
        income: 'Revenus',
        /**
         * Option of the filter that leaves only the planned payments taking money out
         */
        expense: 'Dépenses',
        /**
         * Option of the filter that leaves only the planned transfers
         */
        transfer: 'Transferts',
      },
      /**
       * Option ordering the planned payments by when they next come round, soonest first
       */
      sortNext: 'Par prochaine date',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has planned payments but none of them is active
         */
        active: "Aucun paiement planifié n'est actif.",
        /**
         * Shown in place of the list when the wallet has planned payments but none of them has ended
         */
        ended: "Aucun paiement planifié n'est terminé.",
      },
      openTip: {
        /**
         * Title of the tip on the first planned payment of the list
         */
        title: 'Ouvrir un paiement planifié',
        /**
         * Text of the tip on the first planned payment of the list
         */
        body: "Cliquez sur un paiement planifié pour voir ses détails, ses prochaines dates et les opérations qu'il a déjà enregistrées.",
      },
      formTip: {
        /**
         * Title of the tip on the date and repeat fields of the form, shown the first time the user creates a planned payment from this page
         */
        title: 'Une fois ou à répétition',
        /**
         * Text of the tip on the date and repeat fields of the form. The form is the one used for records everywhere in the app
         */
        body: "C'est le même formulaire que pour les opérations. Un paiement planifié peut avoir lieu une seule fois, à une date future, ou se répéter.",
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Link under the planned payment to a debt it repays or adds to, with the person's name interpolated as {payee}
       */
      debt: 'Dette avec {payee}',
      /**
       * Title of the page of one planned payment of a wallet
       */
      'wallets-walletId-planned-plannedId': 'Paiement planifié',
      /**
       * Label of the button turning one payment that has come due into a record
       */
      validate: "L'enregistrer",
      /**
       * Label of the button saying the user does not want one payment of a planned payment
       */
      dismiss: 'Ignorer ce paiement',
      /**
       * Label of the button that wants a skipped payment after all
       */
      restore: 'Rétablir ce paiement',
      /**
       * Shown under the date of a payment the user said they do not want
       */
      dismissed: 'Ignoré',
      /**
       * Shown under the date of the next payment, which has not come due yet
       */
      upcoming: 'À venir',
      /**
       * Shown under the date of the next payment of a planned payment that validates itself. That payment becomes a record on its own when its date passes
       */
      upcomingAuto: 'Sera enregistré automatiquement',
      /**
       * Shown under the date of a payment that has come due and is waiting for the user to confirm it
       */
      waiting: 'En attente de votre validation',
      /**
       * Title of the error notification shown when skipping a payment, or wanting it again, could not be stored
       */
      dismissFailed: 'Impossible de modifier ce paiement',
      /**
       * Tooltip of the button that ends the recurrence of a planned payment today, so it plans nothing more
       */
      archive: 'Archiver',
      /**
       * Tooltip of the button on an archived planned payment that makes its recurrence never end again
       */
      unarchive: 'Désarchiver',
      /**
       * Title of the error notification shown when archiving or unarchiving a planned payment could not be stored
       */
      archiveFailed: "Impossible d'archiver ce paiement planifié",
      /**
       * Body of the modal confirming that a planned payment is archived
       */
      archiveWarning:
        "La récurrence s'arrêtera aujourd'hui. Aucun paiement ne sera planifié après aujourd'hui, les paiements déjà enregistrés sont conservés et les paiements en attente peuvent encore être validés.",
      /**
       * Body of the modal confirming that an archived planned payment is unarchived
       */
      unarchiveWarning:
        "La récurrence n'aura plus de date de fin, des paiements seront donc planifiés à nouveau. Cela peut créer de nombreux paiements en attente de validation.",
    },
    'wallets-walletId-budgets': {
      /**
       * Title of the budgets page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-budgets': 'Budgets',
      /**
       * Shown in place of the list when the wallet has no budget
       */
      empty: "Ce portefeuille n'a aucun budget.",
      /**
       * Shown in place of the list when the wallet has budgets but none matches the filter and the search
       */
      noMatch: 'Aucun budget ne correspond.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has budgets but all of them ended
         */
        active: "Aucun budget n'est actif.",
        /**
         * Shown in place of the list when the wallet has budgets but none of them ended
         */
        ended: "Aucun budget n'est terminé.",
      },
      /**
       * Tooltip of the button at the end of the budgets page that opens the form of a new budget
       */
      createTooltip:
        'Définissez combien vous comptez dépenser ou recevoir dans une catégorie ou avec certaines étiquettes, de façon récurrente ou sur une période donnée',
      /**
       * Sort of the budgets by how much of the current period's amount they already spent or received
       */
      sortSpent: 'Dépensé',
    },
    'wallets-walletId-budgets-budgetId': {
      /**
       * Title of the page of one budget
       */
      'wallets-walletId-budgets-budgetId': 'Budget',
      /**
       * Heading of the chart of what the budget's past periods spent or received, against the amount each one expected
       */
      periods: 'Périodes passées',
      /**
       * Bars of the chart of the past periods: what the matching records came to in each period
       */
      spent: 'Enregistré',
      /**
       * Line of the chart of the past periods: the amount each period expected
       */
      expected: 'Budgété',
      /**
       * Line of the chart of the past periods of a budget that rolls over: the amount each period had, with what earlier periods left or overspent
       */
      available: 'Report inclus',
      /**
       * Button before the dates of the shown period, which shows the period before it
       */
      older: 'Période précédente',
      /**
       * Button after the dates of the shown period, which shows the period after it
       */
      newer: 'Période suivante',
      /**
       * Heading of the planned payments the budget counts
       */
      planned: 'Paiements planifiés',
      /**
       * Heading of the records the budget counts in the shown period
       */
      records: 'Opérations de cette période',
      /**
       * Shown in place of the records when the shown period has none the budget counts
       */
      noRecords: 'Aucune opération enregistrée sur cette période.',
      /**
       * Floating button opening the form of a new planned payment counted in the budget
       */
      planPayment: 'Planifier un paiement',
      /**
       * Floating button deleting the budget, and title of the modal confirming it
       */
      delete: 'Supprimer le budget',
      /**
       * Body of the modal confirming the deletion of a budget
       */
      deleteWarning:
        'Le budget et son historique sont supprimés. Ses opérations sont conservées.',
      /**
       * Second paragraph of the modal confirming the deletion of a budget. {link} is the endInsteadLink text, which opens the budget form
       */
      endInstead: 'Pour conserver son historique, {link} plutôt.',
      /**
       * Link of the endInstead paragraph, which closes the modal and opens the budget form
       */
      endInsteadLink: 'définissez une date de fin',
      /**
       * Error toast shown when the budget could not be deleted
       */
      deleteFailed: 'Impossible de supprimer le budget',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': 'Dettes',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: 'Prêts',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: 'Emprunts',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: 'Clôturées',
      tabs: {
        /**
         * Tab of the debts that are still running, lent or borrowed
         */
        open: 'Ouvertes',
        /**
         * Tab of the debts that are settled or were closed
         */
        closed: 'Clôturées',
      },
      /**
       * Shown in place of the list when the wallet has no debt
       */
      empty: "Ce portefeuille n'a aucune dette.",
      /**
       * Shown in place of the list when the wallet has debts but none matches the filter and the search
       */
      noMatch: 'Aucune dette ne correspond.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has debts but none of them is still running
         */
        open: "Aucune dette n'est ouverte.",
        /**
         * Shown in place of the list when the wallet has debts but none of them is settled or closed
         */
        closed: "Aucune dette n'est clôturée.",
      },
      /**
       * Tooltip of the button at the end of the debts page that opens the modal creating a debt, while the wallet has an account
       */
      createTooltip:
        "Suivez l'argent que vous avez prêté ou emprunté jusqu'à son remboursement",
      /**
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt, the money lent, borrowed or paid back
       */
      lend: "Prêter ou emprunter de l'argent",
      /**
       * Tooltip of the "Lend or borrow money" button of the modal opened by "Create debt"
       */
      lendTooltip:
        "Enregistrez de l'argent qui a changé de mains, et ouvrez une dette pour cela",
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share someone owes the user
       */
      split: 'Partager un paiement',
      /**
       * Tooltip of the "Split a payment" button of the modal opened by "Create debt"
       */
      splitTooltip: "Enregistrez un paiement que vous partagez avec d'autres",
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share the user owes for the whole amount
       */
      paidForMe: "Quelqu'un a payé pour moi",
      /**
       * Tooltip of the "Someone paid for me" button of the modal opened by "Create debt"
       */
      paidForMeTooltip:
        "Enregistrez un paiement que quelqu'un a fait pour vous, et que vous lui devez maintenant",
      /**
       * First row of the picker opened by "Split a payment" or "Someone paid for me", opening the form of a new payment instead of a recorded one
       */
      newPayment: 'Nouveau paiement',
      /**
       * Title of the picker of the records that can be split, opened by "Split an existing payment"
       */
      pickRecord: 'Choisir le paiement',
      openTip: {
        /**
         * Title of the tip on the first debt of the list
         */
        title: 'Ouvrir une dette',
        /**
         * Text of the tip on the first debt of the list
         */
        body: 'Cliquez sur une dette pour voir ses opérations, la modifier ou planifier son remboursement.',
      },
      formTip: {
        /**
         * Title of the tip on the record form, shown the first time the user adds a debt from this page
         */
        title: 'Le même formulaire que pour les opérations',
        /**
         * Text of the tip on the record form opened from the debts page. The wallet overview is the wallet's home page, whose add button offers the same choices
         */
        body: "Une dette est faite d'opérations, c'est donc volontairement le même formulaire. Vous pouvez aussi ajouter des dettes depuis la vue d'ensemble du portefeuille.",
      },
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': 'Dette',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '({state})',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: 'Pardonner la dette',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: 'Ignorer la dette',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: 'Rouvrir la dette',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        'Toutes les opérations de la dette sont conservées, mais elle passe dans la section "clôturées" même si elle n\'est pas soldée. Ses remboursements planifiés sont supprimés, et les paiements planifiés partagés avec cette dette cessent d\'y contribuer. Vous pourrez la rouvrir plus tard.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'La dette repasse dans la section "ouvertes".',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'Impossible de modifier la dette',
      /**
       * Label of the button opening the form of a planned payment that pays the debt back, by default in full a month from now
       */
      planRepayment: 'Planifier un remboursement',
      /**
       * Heading of the planned payments that repay the debt or add to it, above the list of its records
       */
      planned: 'Planifiés',
      /**
       * Heading of the records of the debt, under its planned payments
       */
      records: 'Opérations',
      /**
       * Title of the modal shown when the debt's balance just reached zero while repayments are still planned
       */
      settledTitle: 'Dette soldée',
      /**
       * Body of the modal shown when the debt's balance just reached zero while repayments are still planned. {n} is how many are planned
       */
      settledQuestion:
        'Cette dette est soldée, mais un remboursement est encore planifié. Le supprimer ? | Cette dette est soldée, mais {n} remboursements sont encore planifiés. Les supprimer ?',
      /**
       * Button of the modal shown when the debt is settled, keeping the planned repayments
       */
      keepRepayments: 'Garder',
      /**
       * Button of the modal shown when the debt is settled, deleting the planned repayments
       */
      deleteRepayments: 'Supprimer',
      /**
       * Title of the error notification shown when deleting the planned repayments of a settled debt fails
       */
      deleteRepaymentsFailed:
        'Impossible de supprimer les remboursements planifiés',
      tip: {
        /**
         * Title of the first step of the tip on a debt's page, pointing at the button editing the debt
         */
        editTitle: 'Modifier la dette',
        /**
         * Text of the first step of the tip on a debt's page. A debt is a list of records, each with a description of its own
         */
        editBody:
          'Modifier la dette change son nom et ses détails, chaque opération gardant sa propre description.',
        /**
         * Title of the second step of the tip on a debt's page, pointing at the "Plan a repayment" button
         */
        planTitle: 'Planifier un remboursement',
        /**
         * Text of the second step of the tip on a debt's page, on the button that opens the form of a planned payment settling the debt
         */
        planBody:
          'Planifiez le remboursement de ce qui reste de cette dette, en une fois ou en plusieurs paiements.',
      },
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'Catégories',
      /**
       * Tooltip of the button at the end of the categories page that opens the modal creating a category
       */
      createTooltip: 'Ajoutez une catégorie pour classer vos opérations',
      /**
       * Shown in place of the tree when no category matches the search
       */
      noMatch: 'Aucune catégorie ne correspond.',
      /**
       * Heading of the section at the end of the categories page listing the categories the wallet needs, such as transfers and adjustments, which can't be deleted
       */
      needed: 'Nécessaires au portefeuille',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'Étiquettes',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: "Aucune étiquette pour l'instant. Créez la première !",
      /**
       * Shown in place of the list when the wallet has labels but none matches the search
       */
      noMatch: 'Aucune étiquette ne correspond.',
      /**
       * Tooltip of the button at the end of the labels page that opens the modal creating a label
       */
      createTooltip:
        'Ajoutez une étiquette pour marquer des opérations de plusieurs catégories',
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
      demo: "Les données d'un portefeuille de démo sont fictives : rien ne peut y être importé.",
      /**
       * Under the import heading, saying which files the dropzone takes
       */
      importDescription:
        "Ajoutez à ce portefeuille des opérations issues de tableurs et d'autres applis de suivi d'argent",
      /**
       * Info box at the top of the import page, pointing to the home page, where a wallet can be created from a file
       *
       * A link to the home page, named "home page", is interpolated as {home}
       */
      newWallet:
        'Pour importer dans un nouveau portefeuille, utilisez plutôt la fenêtre "Créer un portefeuille" depuis la {home}.',
      /**
       * Name of the link to the home page, interpolated in the info box at the top of the import page
       */
      homePage: "page d'accueil",
      /**
       * Heading of the section about what the app remembers from past imports
       */
      historyTitle: 'Historique des imports',
      /**
       * Under the import history heading
       */
      historyDescription:
        "L'appli retient comment vous avez configuré chaque type de fichier, dans tous vos portefeuilles, pour que le prochain du même genre s'importe encore plus intelligemment.",
      /**
       * Label of the button that opens the modal forgetting the import history
       */
      forgetHistory: "Oublier l'historique des imports",
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'Espèces',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'Solde initial',
      /**
       * Label of the exchange rate field of an account in another currency than the wallet's main currency: what one unit of the account's currency, interpolated as {currency}, is worth in the main currency, interpolated as {main}
       */
      rate: 'Valeur de 1 {currency} en {main}',
      /**
       * Description under the exchange rate field of the account form. Every account of the currency, interpolated as {currency}, shares one rate
       */
      rateDescription:
        "Tous les comptes en {currency} partagent ce taux, le modifier ici le modifie pour chacun d'eux",
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription:
        'Enregistré comme une opération de la catégorie "Ajustements"',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'Date du solde initial',
      /**
       * Label of the field holding what the account holds at a moment the user picks, shown while editing an account
       */
      currentBalance: 'Solde actuel',
      /**
       * Description under the current balance field, explaining that stating one books a record under the "Adjustments" category and that leaving the field empty changes nothing
       */
      currentBalanceDescription:
        'Ajustez le solde au solde réel actuel avec des opérations "Ajustements". Laissez vide pour garder le solde tel quel',
      /**
       * Label of the field holding the moment the stated current balance is counted at, shown while editing an account
       */
      currentBalanceDate: 'Solde au',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: "Impossible d'enregistrer le compte",
      rateTip: {
        /**
         * Title of the tip on the exchange rate field, shown the first time the user picks a currency other than the wallet's main one
         */
        title: 'Taux de change',
        /**
         * Text of the tip on the exchange rate field and the button beside it, which looks the rate up online
         */
        body: 'Ce taux convertit le total du compte dans la devise principale, et le bouton à côté le recherche pour vous de façon anonyme. Vous pouvez le modifier à tout moment. Chaque transfert garde son propre taux personnalisé, du jour où il a été fait.',
      },
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server, which the user knows as the cloud
       */
      busy: 'Synchronisation avec le cloud',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'Hors ligne',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server, which the user knows as the cloud
       */
      online: 'Votre appareil et le cloud sont synchronisés',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, but support lets it download for a while so the user can export their data. The changes made on this device don't upload
       */
      expired: 'Lecture seule : plus de temps',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, so nothing downloads or uploads
       */
      suspended: 'Pas de synchronisation : plus de temps',
      /**
       * Tooltip of the sync indicator in the header when the server refuses uploads because the storage of the user, or of the owner of a wallet shared with them, is full. Changes from the server still download
       */
      storageFull: 'Lecture seule : stockage plein',
      /**
       * Tooltip of the sync indicator in the header after sync hit an error that only a bug in the app explains. It stays until the app reloads
       */
      failed: 'Erreur inattendue : contactez le support',
    },
    categoryPicker: {
      /**
       * Label of the category button when several categories are picked, where {n} is how many
       */
      count: '{n} catégorie | {n} catégories',
    },
    itemPicker: {
      /**
       * Label of a picker's button when several items are picked, where {n} is how many
       */
      count: '{n} sélectionné | {n} sélectionnés',
      /**
       * Shown in a picker when no item matches the search
       */
      empty: 'Aucun résultat',
      /**
       * Button of a picker of several items that unpicks every picked item
       */
      clear: 'Effacer',
      /**
       * Button of a picker of several items that closes it once the user picked the items they want
       */
      done: 'Terminé',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'Icône',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'Dans',
      /**
       * Option of the category form field choosing the parent category, which puts the category at the top level, under no other
       */
      noParent: 'Aucune catégorie',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'Le portefeuille a besoin de cette catégorie, elle peut donc être renommée mais pas supprimée.',
      /**
       * Shown in the category form for the transfers category, whose name the record list does not show, so the user can change neither its name nor the fact it exists
       */
      named:
        "Le portefeuille a besoin de cette catégorie et l'appli la nomme, seules sa couleur et son icône peuvent donc être changées.",
      /**
       * Button beside the colour field of the category form, shown when the category's colour differs from the one of the category it sits under. Sets the colour to that one
       */
      parentColor: 'Utiliser la couleur du parent',
      /**
       * Button inside the name field of the category form, shown when the user renamed one of the categories the wallet started with. Gives it back its default name, which then follows the app's language
       */
      defaultName: 'Utiliser le nom par défaut',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: "Impossible d'enregistrer la catégorie",
    },
    categoryTreeNode: {
      /**
       * Tooltip of the button on a row of the categories page that creates a category inside that one
       */
      create: 'Ajouter une sous-catégorie',
      /**
       * Tooltip of the lock shown in place of the delete button on a category the wallet needs, such as transfers or adjustments
       */
      needed:
        'Le portefeuille a besoin de cette catégorie, elle ne peut donc pas être supprimée',
      /**
       * Tooltip of the lock shown in place of the delete button on a category holding, somewhere under it, a category the wallet needs
       */
      holdsNeeded:
        "Une catégorie qu'elle contient est nécessaire au portefeuille, elle ne peut donc pas être supprimée",
    },
    categoryChipIcon: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: "Issu d'un paiement planifié",
      /**
       * Screen reader text on a record that is someone's share of a record split with them. Sighted users only see an icon
       */
      share: "Part d'une opération partagée",
    },
    categoryIconPicker: {
      /**
       * Button of the category form that opens the list of icons to choose the category's icon from. The chosen icon is shown beside it
       */
      choose: 'Choisir',
      /**
       * Placeholder of the field searching the list of icons by their English name
       */
      search: 'Chercher des icônes en anglais',
      /**
       * Hint below the icons found by a search, also shown alone when none matched. It suggests searching generic and alternative words. In the translations, keep the examples in English, as the icons can only be searched for in English
       */
      broader:
        "Vous ne trouvez pas ce que vous voulez ? Essayez des mots génériques et d'autres termes (photo instead of picture, bowl instead of food)",
    },
    budgetItem: {
      /**
       * What a budget spent or received in its current period, against what it expects. {spent} and {amount} are amounts
       */
      spent: '{spent} sur {amount}',
      /**
       * Days left in the budget's current period. {n} is the number of days
       */
      daysLeft: 'Dernier jour | {n} jours restants',
      /**
       * Shown in place of the days left by a budget whose first period is yet to come. {date} is its start
       */
      startsOn: 'Commence le {date}',
      /**
       * Shown in place of the days left by a budget whose last period is over. {date} is its end
       */
      endedOn: 'Terminé le {date}',
      /**
       * Badge on a budget whose periods carry what they leave or overspend into the next ones
       */
      rollsOver: 'Avec report',
      /**
       * Shown in place of the days left when the user looks at a past period of a budget that goes on
       */
      past: 'Période passée',
      /**
       * Shown under the progress of an expense budget that spent more than it expects. {amount} is how much more
       */
      over: '{amount} de trop',
      /**
       * Shown under the progress of a budget that hasn't reached what it expects. {amount} is how much is missing
       */
      left: '{amount} restants',
      /**
       * Shown under the progress of an income budget that received more than it expects. {amount} is how much more
       */
      extra: '{amount} de plus',
    },
    budgetFormModal: {
      kinds: {
        /**
         * Tab of the budget form for a budget counting expenses, and option of the budgets page's filter that leaves only those budgets
         */
        expense: 'Dépenses',
        /**
         * Tab of the budget form for a budget counting income, and option of the budgets page's filter that leaves only those budgets
         */
        income: 'Revenus',
      },
      /**
       * Label of the field naming the budget
       */
      name: 'Nom',
      /**
       * Help of the name field, which may stay empty
       */
      nameHelp:
        'Facultatif, par défaut le nom de la catégorie ou les étiquettes',
      /**
       * Label of the field holding what the budget expects in each period
       */
      amount: 'Montant par période',
      /**
       * Help of the amounts of the budget, listed with the period each one starts from
       */
      amountHelp: "Chaque montant s'applique de sa période jusqu'à la suivante",
      /**
       * Switch making what a budget's period leaves or overspends add to, or take from, the periods after it
       */
      rollover: 'Reporter le reste',
      /**
       * Help of the switch making what a budget's period leaves or overspends carry into the periods after it, until the next amount starts
       */
      rolloverHelp:
        "Ce qu'une période laisse ou dépasse est reporté sur les suivantes, jusqu'au prochain montant",
      /**
       * Period an amount applies from. {date} is the start of that period
       */
      from: 'À partir du {date}',
      /**
       * Accessible name of the field choosing the period a new amount applies from
       */
      period: 'Première période',
      /**
       * Button inside an amount that fills it with what the matching records came to per period while that amount applies, over the last 12 months at most
       */
      average: 'Remplir avec la moyenne des opérations correspondantes',
      /**
       * Button removing one amount. The amount before it then applies until the next one
       */
      deleteAmount: 'Supprimer le montant',
      /**
       * Button adding an amount that applies from a period the user picks
       */
      addAmount: 'Ajouter un montant',
      /**
       * Label of the field choosing the category the budget counts
       */
      category: 'Catégorie',
      /**
       * Choice of the category field that counts records of every category
       */
      anyCategory: 'Toutes les catégories',
      /**
       * Help of the labels field
       */
      labelsHelp: 'Compte les opérations qui en ont au moins une',
      /**
       * Label of the field holding the start of the budget's first period
       */
      start: 'Début',
      /**
       * Label of the field choosing how long each period of the budget lasts
       */
      repeats: 'Période',
      /**
       * Choice of the period field for a budget with a single period, from its start to its end, such as a trip
       */
      once: "Une fois, jusqu'à la date de fin",
      periods: {
        /**
         * Choice of the period field. {n} is the number of days each period lasts
         */
        daily: 'Chaque jour | Tous les {n} jours',
        /**
         * Choice of the period field. {n} is the number of weeks each period lasts
         */
        weekly: 'Chaque semaine | Toutes les {n} semaines',
        /**
         * Choice of the period field. {n} is the number of months each period lasts
         */
        monthly: 'Chaque mois | Tous les {n} mois',
        /**
         * Choice of the period field. {n} is the number of years each period lasts
         */
        yearly: 'Chaque année | Tous les {n} ans',
      },
      /**
       * Accessible name of the field beside the period, holding how many days, weeks, months or years each period lasts
       */
      interval: 'Durée',
      /**
       * Label of the field holding the day the budget stops, excluded
       */
      end: 'Fin',
      /**
       * Error of the end field when it is not after the start
       */
      endBeforeStart: 'Doit être après le début',
      /**
       * Label of the field holding the amount prefilled on the records added from the budget
       */
      recordValue: 'Montant par opération',
      /**
       * Help of the amount per record field
       */
      recordValueHelp:
        'Prérempli sur les opérations que vous ajoutez depuis le budget',
      /**
       * Error toast shown when the budget could not be saved
       */
      failed: "Impossible d'enregistrer le budget",
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'Supprimer la catégorie "{name}" ?',
      /**
       * Shown in the delete modal above the list of the category's sub-categories, which are deleted with it
       */
      branch: 'Ses sous-catégories sont aussi supprimées :',
      /**
       * Label of the field choosing where the records of the deleted category and its sub-categories go, when they hold records but no planned payment. {n} is the number of records
       */
      movingRecords: 'Son opération va dans | Ses {n} opérations vont dans',
      /**
       * Label of the field choosing where the planned payments of the deleted category and its sub-categories go, when they hold planned payments but no record. {n} is the number of planned payments
       */
      movingPlanned:
        'Son paiement planifié va dans | Ses {n} paiements planifiés vont dans',
      /**
       * Label of the field choosing where the budgets of the deleted category and its sub-categories go, when they hold budgets but no record or planned payment. {n} is the number of budgets
       */
      movingBudgets: 'Son budget va dans | Ses {n} budgets vont dans',
      /**
       * Label of the field choosing where the contents of the deleted category and its sub-categories go, when they hold several kinds of things. {contents} is a list of `records`, `planned` and `budgets`, such as "3 records and 1 budget"
       */
      movingSeveral: '{contents} vont dans',
      /**
       * Number of records, inserted into `movingSeveral`. {n} is the number
       */
      records: '{n} opération | {n} opérations',
      /**
       * Number of planned payments, inserted into `movingSeveral`. {n} is the number
       */
      planned: '{n} paiement planifié | {n} paiements planifiés',
      /**
       * Number of budgets, inserted into `movingSeveral`. {n} is the number
       */
      budgets: '{n} budget | {n} budgets',
      /**
       * Title of the list choosing which category the records, planned payments and budgets move to
       */
      destination: 'Les déplacer vers',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'Impossible de supprimer la catégorie',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: 'Liste des comptes',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: 'Gérer les comptes',
      filter: {
        /**
         * Tooltip of an account tile. Clicking narrows the page to that one account. Holding or Shift+clicking adds it to the accounts shown
         */
        only: 'Afficher uniquement ce compte, maintenez appuyé ou Maj+clic pour en afficher plusieurs',
        /**
         * Tooltip of the only account tile the page is narrowed to, and button replacing the new account button while the page is narrowed. Both widen the page back to every account
         */
        all: 'Afficher tous les comptes',
      },
      tip: {
        /**
         * Title of the tip on the button creating an account, shown while the wallet has none
         */
        title: 'Créez votre premier compte',
        /**
         * Text of the tip on the button creating an account, saying what an account is
         */
        body: "Un compte est l'endroit où est gardé votre argent, comme un compte bancaire, une carte ou des espèces. Les opérations en ont besoin.",
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'Dernières opérations',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'Afficher les opérations des derniers',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: 'Tous les comptes',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: 'Nouvelle opération',
      /**
       * Title of the question shown when the user closes, without saving, the record form the iPhone app filled from an Apple Pay payment
       */
      paymentClosedTitle: 'Enregistrer cette transaction plus tard ?',
      /**
       * Body of the question shown when the user closes, without saving, the record form filled from an Apple Pay payment
       */
      paymentClosedDescription:
        "Plus tard vous reproposera cette transaction Apple Pay à la prochaine ouverture de l'appli. Abandonner la supprime définitivement.",
      /**
       * Button keeping the Apple Pay payment, to offer it again the next time the app opens
       */
      later: 'Plus tard',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'Comptes',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's categories
       */
      categories: 'Catégories',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's labels
       */
      labels: 'Étiquettes',
      /**
       * Accessible name of the tabs narrowing the records to income, expenses or transfers
       */
      kind: "Type d'opérations",
      kinds: {
        /**
         * Tab showing every kind of record
         */
        all: 'Tout',
        /**
         * Tab showing only the records bringing money in, transfers left out
         */
        income: 'Revenus',
        /**
         * Tab showing only the records taking money out, transfers left out
         */
        expense: 'Dépenses',
        /**
         * Tab showing only the transfers, between the wallet's accounts or with the outside
         */
        transfer: 'Transferts',
      },
    },
    colorInput: {
      /**
       * Accessible name of the colour swatch of a colour field, which opens the colour picker
       */
      choose: 'Choisir une couleur',
      /**
       * Tooltip of the button at the end of a colour field that empties it, so the default colour is used
       */
      clear: 'Utiliser la couleur par défaut',
    },
    currencyInput: {
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: 'Utiliser {currency}',
      /**
       * Tooltip and accessible name of the button next to the currency picker, shown when the chosen currency is a custom one. It opens a modal to rename it or change its decimals
       */
      edit: 'Modifier la devise',
    },
    currencyModal: {
      /**
       * Option of the decimals field in the custom currency modal, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} décimale | {count} décimales',
      /**
       * Label of the field in the custom currency modal setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'Décimales',
      /**
       * Message under the fields of the custom currency modal, when the wallet already uses that currency. The currency's name before the edit is interpolated as {currency}
       */
      shared: "S'applique à tout ce qui est en {currency} dans ce portefeuille",
      /**
       * Error under the name field of the custom currency modal, when the name is a currency the wallet already uses or a standard one. The typed name is interpolated as {currency}
       */
      exists: '{currency} existe déjà. Choisissez-la dans la liste',
      /**
       * Title of the modal adding a currency that isn't in the list, such as a cryptocurrency or loyalty points, or renaming one
       */
      title: 'Devise personnalisée',
    },
    rateSearchButton: {
      /**
       * Tooltip and accessible name of the button next to an exchange rate field. It opens a web search for what one unit of {from} is worth in {to}
       */
      label: 'Chercher anonymement le taux de {from} en {to}',
    },
    recordFormModal: {
      /**
       * Title and submit button of the form when the new entry creates a debt and is a planned payment at the same time
       */
      createDebtAndPlanned: 'Créer la dette et le paiement planifié',
      /**
       * Offer shown after the user edited a transfer whose other side is in their wallet {wallet}, when that side now has another date or amount. Accepting gives it the date, and the amount when both accounts have the same currency
       */
      matchPeer:
        'Mettre à jour l\'autre côté dans "{wallet}" pour qu\'il corresponde ?',
      /**
       * Button accepting the offer to update the other side of a transfer in another wallet
       */
      acceptMatchPeer: 'Mettre à jour',
      /**
       * Offer shown after the user deleted a transfer whose other side is in their wallet {wallet}, or sent it somewhere else. Accepting deletes that other side
       */
      deletePeer: 'Supprimer aussi l\'autre côté dans "{wallet}" ?',
      /**
       * Button accepting the offer to delete the other side of a transfer in another wallet
       */
      acceptDeletePeer: 'Supprimer',
      /**
       * Button dismissing the offer to update or delete the other side of a transfer in another wallet
       */
      declinePeer: 'Garder',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'Épicerie Dupont',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'Courses du mois',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: "Supprimer l'opération",
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'Cette opération sera supprimée sur tous les appareils qui détiennent ce portefeuille.',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'Les deux moitiés de ce transfert seront supprimées, sur tous les appareils qui détiennent ce portefeuille.',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: "Impossible d'enregistrer l'opération",
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: "Impossible de supprimer l'opération",
      /**
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'Cette date de début est inutilisable',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        "Déplacer la date de début replanifie tous les paiements qui la suivent, elle doit donc venir après le dernier paiement déjà enregistré. Rien de ce qui est déjà enregistré n'est modifié.",
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'Modifier le paiement planifié',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'Enregistrer ce paiement',
      /**
       * Title of the form, and label of the button opening it, when the next payment of a planned payment that validates itself is turned into a record before its date
       */
      validateEarly: 'Enregistrer ce paiement en avance',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'Cette date est passée',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        "La date choisie est passée, l'entrée sera donc enregistrée comme une entrée ordinaire plutôt que planifiée. Annulez pour changer la date.",
      /**
       * Title of the modal shown when an entry added from a budget is dated outside that budget, so the budget doesn't count it
       */
      outsideBudgetTitle: 'Hors du budget',
      /**
       * Paragraph of the modal shown when an entry added from a budget is dated outside that budget
       */
      outsideBudgetWarning:
        'La date choisie est avant le début du budget ou après sa fin, le budget ne comptera donc pas cette entrée. Annulez pour changer la date.',
      /**
       * Title of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureTitle: 'Cette date est dans le futur',
      /**
       * Paragraph of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureWarning:
        "La date choisie est dans le futur, ce sera donc un paiement planifié plutôt qu'une opération. Annulez pour changer la date.",
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        "Ce paiement planifié sera supprimé sur tous les appareils qui détiennent ce portefeuille. Les entrées qu'il a déjà enregistrées sont conservées.",
      /**
       * Label of the button deleting a planned payment, and title of the modal confirming it
       */
      deletePlanned: 'Supprimer le paiement planifié',
      /**
       * Title of the error notification shown when the planned payment could not be deleted
       */
      deletePlannedFailed: 'Impossible de supprimer le paiement planifié',
      /**
       * Tooltip of the disabled button moving part of a record to another category, when the record is a transfer or on a debt, or when it has no amount left to move
       */
      movePartBlocked: 'Rien ne peut être déplacé',
      /**
       * Title of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardTitle: 'Fermer sans enregistrer ?',
      /**
       * Body of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardWarning:
        "Vous avez déplacé une partie de cette opération vers une autre catégorie, ce qui a réduit son montant. Si vous fermez sans enregistrer, le déplacement est perdu et l'opération garde son montant d'origine.",
      /**
       * Button of the confirmation that closes it and returns to the record form
       */
      keepEditing: 'Continuer à modifier',
    },
    recordMovePartModal: {
      /**
       * Hint of the amount to move: the field also takes a calculation with + - * and /, and shows its result. Keep the example as it is
       */
      calculate: 'Vous pouvez calculer, par exemple 4.5+12',
      /**
       * Title of the modal moving part of the amount of a record to another category, and label of the button opening it
       */
      title: 'Déplacer une partie vers une autre catégorie',
      /**
       * Description of the modal moving part of the amount of a record to another category
       */
      description:
        "La partie devient une opération à part à l'enregistrement, avec les mêmes date, compte et créancier.",
      /**
       * Under the amount field, while it holds no amount that can move. {amount} is the amount the moved part has to stay below
       */
      limit: 'Moins de {amount}',
      /**
       * Under the amount field. {amount} is what stays on the record once the part has moved
       */
      rest: 'Il reste {amount} sur cette opération',
      /**
       * Button moving the part to the category
       */
      move: 'Déplacer',
      tip: {
        /**
         * Title of the tip shown the first time the user opens the modal
         */
        title: 'Déplacer ou partager ?',
        /**
         * Text of the tip, telling moving a part apart from sharing a payment with other people. {split} is the label of the record form's button for the latter, `recordShares.add`
         */
        body: "Déplacez quand une partie de cette opération relève d'une autre catégorie, comme des chaussettes et des courses achetées ensemble. Si la dépense est plutôt partagée avec quelqu'un, fermez ceci et utilisez \"{split}\" dans l'opération.",
      },
    },
    recordFormKinds: {
      /**
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: "Changer le type d'opération",
      kinds: {
        /**
         * Option of the record form field choosing the kind of record, for money coming into the wallet
         */
        income: 'Revenu',
        /**
         * Option of the record form field choosing the kind of record, for money going out of the wallet
         */
        expense: 'Dépense',
        /**
         * Option of the record form field choosing the kind of record, for money moving between two accounts, or in or out of the wallet without being earned or spent
         */
        transfer: 'Transfert',
        /**
         * Option of the record form field choosing the kind of record, for an entry on a debt whose amount is fixed to bring the debt back to zero
         */
        settle: 'Solder',
      },
    },
    recordFormAmounts: {
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'Montant reçu',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'Taux de change',
      /**
       * Tooltip of the amount of the other side of a transfer to another of the user's wallets, named {wallet}, when the user clicks it. That amount can only be changed in that wallet
       */
      peerAmount: 'Modifier ce montant dans "{wallet}"',
    },
    recordFormSides: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'Du compte',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'Vers le compte',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: "Doit être l'autre côté du transfert",
      /**
       * Message shown under the second side of a transfer when neither side is an account of the wallet the form is open in, such as Outside and an account of another wallet
       */
      noWalletSide: 'Un côté doit être un compte de ce portefeuille',
      /**
       * Message shown under a side of a transfer when the user picks an account of the wallet that holds the transfer's other side, while that side hasn't downloaded to this device
       */
      peerNotLoaded:
        "L'autre côté dans ce portefeuille n'est pas encore téléchargé, réessayez une fois en ligne",
      /**
       * Message shown under the second side of a transfer that would become a planned payment, when one side is an account of another wallet
       */
      plannedOtherWallet:
        'Un transfert planifié ne peut pas encore utiliser un autre portefeuille',
      /**
       * Label above the account a transfer takes money from, when that account is in another of the user's wallets, named {wallet}
       */
      fromWallet: 'De {wallet}',
      /**
       * Label above the account a transfer puts money into, when that account is in another of the user's wallets, named {wallet}
       */
      toWallet: 'Vers "{wallet}"',
    },
    recordFormSchedule: {
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'Date et heure',
      /**
       * Option of the recurrence dropdown making an entry a normal one-time entry
       */
      oneTime: 'Unique',
      /**
       * Label of the field choosing the interval of a recurring entry
       */
      recurrence: 'Récurrence',
      /**
       * Option of the recurrence dropdown opening the recurrence picker, to choose how often the entry repeats
       */
      chooseRecurrence: 'Choisir la récurrence',
      /**
       * Option of the recurrence dropdown of a recurring entry, opening the recurrence picker to change how often the entry repeats
       */
      editRecurrence: 'Modifier la récurrence',
      recurrenceFromPlanned: {
        /**
         * Description under the recurrence field when editing a record created from a planned payment, whose recurrence and auto-validation can't be changed from the record
         *
         * A link to the planned payment's page is interpolated as {page}
         */
        base: "Cette opération provient d'un paiement planifié. Modifiez sa récurrence et sa validation automatique sur {page}",
        /**
         * Name of the link to the page of the planned payment a record was created from, interpolated in the description under the recurrence field
         */
        page: 'la page du paiement planifié',
      },
      /**
       * Label of the switch that lets each occurrence of a recurring payment become a record on its own once its date has passed
       */
      autoValidate: 'Validation automatique',
      autoValidateTip: {
        /**
         * Title of the tip on the auto validate checkbox, shown the first time the user makes a record recurring
         */
        title: 'Validation automatique',
        /**
         * Text of the tip on the auto validate checkbox. Validating a payment turns it into a record
         */
        body: 'Décochée, vous validez chaque paiement vous-même. Cochée, chaque paiement devient une opération dès que sa date est passée. Dans les deux cas, vous pouvez valider un paiement en avance ou modifier un paiement validé automatiquement.',
      },
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'Date et heure de début',
      /**
       * Label of the field holding when a one-time planned payment is due, as long as no recurrence is chosen
       */
      futureDate: 'Date et heure futures',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        'Une nouvelle date de début doit suivre tous les paiements déjà enregistrés',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'Date et heure invalides',
    },
    recordFormDebt: {
      /**
       * Label of the button that books the entry on a debt, as money lent to or borrowed from someone, and title of the modal listing the debts to pick from
       */
      linkDebt: 'Prêter/Emprunter',
      /**
       * Tooltip of the disabled button that books the entry on a debt, shown when the entry is a transfer, which can't be booked on a debt
       */
      linkDebtTransfer: 'Impossible de lier un transfert à une dette',
      /**
       * Label of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebt: 'Nouvelle dette',
      /**
       * Tooltip of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebtTooltip: 'Ouvrir une nouvelle dette et y lier cette opération',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: 'Dette avec : {name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: 'Dissocier de la dette',
    },
    recordShares: {
      /**
       * Label of the list of people a record is split with, each owing part of it or having paid part of it
       */
      title: 'Partagé avec',
      /**
       * Button in the person picker creating a new debt with the name typed in the search, interpolated as {payee}
       */
      createDebt: 'Nouvelle dette avec {payee}',
      /**
       * Accessible name of the amount of a share. Its placeholder is the currency code
       */
      amount: 'Montant',
      /**
       * Option of a share where the person owes the user that amount, as they paid it for them
       */
      owesMe: 'me doit',
      /**
       * Option of a share where the user owes the person that amount, as they paid it for the user
       */
      iOwe: 'je dois',
      /**
       * Button at the bottom of the person picker of a split share, which removes the share
       */
      remove: 'Retirer la part',
      /**
       * Line under the shares giving the part of the total that is the user's own, interpolated as {amount}
       */
      part: 'Votre part : {amount}',
      /**
       * Button beside the user's part giving every share and the user's part the same amount
       */
      splitEvenly: 'Partager équitablement',
      /**
       * Tooltip of the button splitting the total evenly. Warns that it replaces the amount of every share
       */
      splitEvenlyTooltip:
        'Donner à chacun, vous compris, la même part du total',
      /**
       * Button adding a person to share the record with
       */
      add: 'Partager',
      /**
       * Short error beside the title of the shares when one has no person or no amount above zero
       */
      incomplete: 'Personne ou montant manquant',
      /**
       * Short error beside the title of the shares when two of them are with the same person
       */
      twice: 'Même personne deux fois',
      /**
       * Short error beside the title of the shares when what others owe the user is the whole amount or more, leaving the user no part
       */
      owedTooMuch: 'Parts dues trop élevées',
      /**
       * Short error beside the title of the shares when what others paid for the user is more than the amount
       */
      paidTooMuch: 'Parts payées trop élevées',
      tip: {
        /**
         * Title of the tip shown once the user split a record with someone for the first time
         */
        title: 'Partager une opération',
        /**
         * Text of the tip on the shares of a record. "Owes me" and "I owe" are the two options of the select on each share
         */
        body: 'Vous avez payé 90 pour un dîner avec deux personnes qui vous doivent chacune un tiers : enregistrez une dépense de 90 et ajoutez chaque personne pour 30 dans "me doit". Seule votre part compte dans la catégorie, et la dette de chaque personne augmente. "je dois" couvre l\'inverse, comme une personne qui paie votre pizza ou un achat que vous finirez de payer plus tard.',
      },
    },
    recordItem: {
      /**
       * Screen reader text before the full amount shown under a split record's own part, the amount a bank statement shows
       */
      total: 'Montant total, avant le partage',
    },
    recordRecurrenceModal: {
      /**
       * Title of the modal where the user chooses how often a planned payment repeats
       */
      title: 'Récurrence',
      /**
       * Label of the row choosing how many days, weeks, months or years separate two payments, as in "Every 2 months"
       */
      every: 'Tous les',
      periods: {
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few days, as in "Every 2 days"
         */
        daily: 'jour | jours',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few weeks, as in "Every 2 weeks"
         */
        weekly: 'semaine | semaines',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few months, as in "Every 2 months"
         */
        monthly: 'mois | mois',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few years, as in "Every 2 years"
         */
        yearly: 'an | ans',
      },
      /**
       * Label of the select choosing the weekdays of a weekly recurrence
       */
      weekdays: 'Le',
      /**
       * Option of a monthly recurrence paying on the day of the month of the start date. {day} is that day, like 15
       */
      sameDay: 'Même jour chaque mois, le {day}',
      sameWeekday: {
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the first given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        first: 'Chaque premier {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the second given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        second: 'Chaque deuxième {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the third given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        third: 'Chaque troisième {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the fourth given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        fourth: 'Chaque quatrième {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the last given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        last: 'Chaque dernier {weekday}',
      },
      /**
       * Label of the select choosing when the recurrence stops
       */
      ending: 'Fin',
      endings: {
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which never stops
         */
        never: 'Jamais',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops on a date the user picks
         */
        until: 'À une date',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops after a number of payments the user picks
         */
        count: 'Après un nombre de paiements',
      },
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the date of the last payment of a planned payment, included
       */
      until: 'Dernier paiement au plus tard le',
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the number of payments of a planned payment, the first one included
       */
      count: 'Nombre de paiements',
      /**
       * Error shown in the recurrence modal when the date of the last payment of a planned payment comes before its start date
       */
      untilBeforeStart: 'Choisissez une date après la date de début',
      /**
       * Button closing the recurrence modal and putting the chosen recurrence in the record form
       */
      done: 'Terminé',
    },
    plannedItem: {
      /**
       * Shown in place of the name of a planned payment that has none, which a one-off payment needs no description for
       */
      unnamed: 'Paiement planifié',
      /**
       * Shown in place of the recurrence of a planned payment that has no payment left to come
       */
      ended: 'Terminé',
      /**
       * Badge counting the payments of one planned payment that have come due and are waiting for the user to confirm them
       */
      waiting: '{n} en attente | {n} en attente',
      /**
       * Badge on a planned payment whose payments become records on their own when their date passes. The user doesn't have to approve them
       */
      autoValidates: 'Validation auto',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'Trier',
      /**
       * Accessible name of the handle above the filter bar, which opens and closes the drawer holding the other filters
       */
      filters: 'Filtres',
      /**
       * Button at the end of the filter bar putting every filter but the span back to showing everything, the search included
       */
      clear: 'Effacer les filtres',
      /**
       * Tooltip of the button at the end of a search box that empties it
       */
      clearSearch: 'Effacer la recherche',
      /**
       * Tooltip and accessible name of the button standing for the search and the clear button on a phone, while the span selector takes their room. Pressing it shows them again
       */
      more: 'Rechercher et effacer les filtres',
    },
    persistenceModal: {
      /**
       * Title of the modal shown after login or signup in the web app, before the app asks the browser to keep its data. Some browsers then ask the user whether to allow it
       */
      title: 'Persistance des données',
      /**
       * Text of the modal shown before the app asks the browser to keep its data
       */
      description:
        "Votre navigateur pourrait décider de supprimer vos portefeuilles si votre espace disque devient insuffisant. Pour l'éviter, nous allons maintenant lui demander de conserver vos données. Certains navigateurs vous demanderont l'autorisation quand vous cliquerez sur continuer.",
      /**
       * Button of the modal that closes it, after which the browser may ask its question
       */
      continue: 'Continuer',
    },
    databaseRescueModal: {
      /**
       * Title of the modal shown when this device couldn't update its local database to the app's new version. The app can't be used until the user resets it
       */
      title: 'Mise à jour des données locales impossible',
      /**
       * Text of the modal shown when this device couldn't update its local database to the app's new version
       */
      description:
        "Cet appareil n'a pas pu mettre à jour ses données locales pour cette version de l'application. Vos données sont toujours là, mais l'application ne peut pas les utiliser tant que vous ne les avez pas réinitialisées.",
      /**
       * Text of the modal shown when this device couldn't update its local database, saying what to do. The reset button stays disabled until the user downloaded the backup
       */
      steps:
        "Téléchargez d'abord une sauvegarde, puis réinitialisez. Les portefeuilles stockés sur le serveur se téléchargeront à nouveau, et l'application vous propose de restaurer les autres depuis la sauvegarde. Les modifications pas encore envoyées ne figurent que dans la sauvegarde.",
      /**
       * Text of the modal shown when this device couldn't update its local database and holds no wallets, so the user can reset without a backup. Replaces the two other texts
       */
      nothingToBackUp:
        "Cet appareil n'a pas pu mettre à jour ses données locales pour cette version de l'application. Il ne contient aucun portefeuille à sauvegarder, vous pouvez donc réinitialiser ses données tout de suite.",
      /**
       * Button opening the list of wallets to download one export file each from, before the user resets the local data. Shows a check once every wallet was downloaded
       */
      backUp: 'Télécharger la sauvegarde',
      /**
       * Button deleting the local data that couldn't be updated, then reloading the app
       */
      reset: 'Réinitialiser les données locales',
      /**
       * Title of the error shown when the backup couldn't be made. The user can still reset
       */
      backupFailed: "La sauvegarde n'a pas pu être créée",
      /**
       * Title of the error shown when the local data couldn't be deleted, usually because the app is open in another tab
       */
      resetFailed:
        "Réinitialisation impossible. Fermez les autres onglets de l'application et réessayez",
    },
    databaseRestoreModal: {
      /**
       * Title of the modal, or of the notification, shown after the local data was reset
       */
      title: 'Données locales réinitialisées',
      /**
       * Text of the modal shown after the local data was reset, asking for the backup files to restore the wallets no account holds
       */
      description:
        "La réinitialisation a réussi. Choisissez les fichiers de sauvegarde que vous avez téléchargés pour restaurer les portefeuilles qui n'existaient que sur cet appareil. Les portefeuilles stockés sur le serveur se téléchargent à nouveau d'eux-mêmes.",
      /**
       * Text of the notification shown after the local data was reset, when the user is logged in and no wallet needs the backup
       */
      downloading:
        'Vos portefeuilles se téléchargent à nouveau depuis le serveur.',
      /**
       * Button opening the file picker to choose the backup files
       */
      restore: 'Restaurer depuis la sauvegarde',
      /**
       * Button closing the modal without restoring anything. It doesn't show again
       */
      skip: 'Passer',
      /**
       * Notification shown once the wallets were restored from the backup
       */
      restored: '{n} portefeuille restauré | {n} portefeuilles restaurés',
      /**
       * Title of the error shown when restoring from the backup failed
       */
      failed: "Les portefeuilles n'ont pas pu être restaurés",
    },
    unsupportedDeviceModal: {
      /**
       * Title of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      title: "L'app s'est fermée subitement",
      /**
       * Text of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      description:
        "Vous l'avez peut-être fermée trop vite, ou votre appareil n'a pas assez de mémoire.",
      /**
       * Recommendation shown in the modal, below the text suggesting why the app closed. Firefox Mobile is the Android browser, which runs the web app on such phones
       */
      firefox:
        "Si le problème persiste, nous vous conseillons d'utiliser l'app web dans Firefox Mobile.",
      /**
       * Button of the modal, in the Android app only, opening the web app in the phone's browser
       */
      openWebApp: "Ouvrir l'app web",
      /**
       * Button of the modal, loading the local database again
       */
      tryAgain: 'Réessayer',
    },
    tipHost: {
      /**
       * Accessible name of the button closing a tip, which then never shows again
       */
      close: "Fermer l'astuce",
      /**
       * Button of every tip that stops showing tips until the user turns them back on in the settings
       */
      turnOff: 'Désactiver le guide',
      /**
       * Button of a tip with several steps, going back to the previous step
       */
      back: 'Retour',
      /**
       * Button of a tip with several steps, going to the next step
       */
      next: 'Suivant',
      /**
       * Button of the last step of a tip, closing it for good
       */
      gotIt: 'Compris',
      /**
       * Title of the toast shown after the user turned tips off
       */
      turnedOff: 'Guide désactivé',
      /**
       * Text of the toast shown after the user turned tips off
       */
      turnedOffDescription:
        'Vous pouvez la réactiver ou la relancer dans les paramètres.',
    },
    paymentUnfiledModal: {
      /**
       * Title of the modal listing the Apple Pay payments the iPhone app could not record by itself, because the user did not pick an account for them in Shortcuts or the account is gone
       */
      title: 'Transactions Apple Pay',
      /**
       * Below the title of the modal listing the Apple Pay payments waiting for a wallet
       */
      description:
        "Choisissez le portefeuille de chaque transaction pour l'enregistrer.",
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the list of wallets to record it in. Also the hidden name of that list
       */
      choose: 'Choisir le portefeuille',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the record form filled from it, when the user has a single wallet
       */
      record: 'Enregistrer',
      /**
       * Title of the confirmation before dropping one Apple Pay payment of the list
       */
      discardTitle: 'Abandonner cette transaction ?',
      /**
       * Body of the confirmation before dropping one Apple Pay payment of the list
       */
      discardDescription: 'Elle ne sera ni enregistrée ni reproposée.',
      /**
       * Title of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeTitle: 'Enregistrer ces transactions plus tard ?',
      /**
       * Body of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeDescription:
        "Plus tard les affichera de nouveau à la prochaine ouverture de l'appli. Tout abandonner les supprime définitivement.",
      /**
       * Button keeping every Apple Pay payment of the list, to list them again the next time the app opens
       */
      later: 'Plus tard',
      /**
       * Button dropping every Apple Pay payment of the list for good
       */
      discardAll: 'Tout abandonner',
      /**
       * In place of the merchant of an Apple Pay payment, when the bank did not give one
       */
      noMerchant: 'Commerçant inconnu',
      /**
       * In place of the amount of an Apple Pay payment, when the bank did not give one
       */
      noAmount: 'Aucun montant',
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
        'Saisissez automatiquement vos transactions Apple Pay dans naito Wallet avec Raccourcis.',
      /**
       * Button opening the ready-made automation in the Shortcuts app, or the steps to create it by hand. Also the title of those steps
       */
      add: "Ajouter l'automatisation",
      /**
       * Below the button adding the automation. Shortcuts adds every automation switched off
       */
      turnOn:
        "Dans Raccourcis, vérifiez quelles cartes la déclenchent, puis activez l'automatisation.",
      steps: {
        /**
         * First step of setting up the automation. Automation, Wallet and the + are named as in the Shortcuts app
         */
        trigger:
          'Dans Raccourcis, ouvrez Automatisation, touchez + et choisissez Wallet.',
        /**
         * Second step. "Run Immediately" is named as in the Shortcuts app
         */
        cards:
          'Sélectionnez vos cartes, choisissez Exécuter immédiatement, puis touchez Suivant.',
        /**
         * Third step. "Add payment" and "Review payment" are the names of the app's actions in Shortcuts
         */
        action:
          'Choisissez l\'action naito Wallet "Ajouter un paiement" pour enregistrer en silence, ou "Vérifier le paiement" pour ouvrir l\'appli et valider.',
        /**
         * Fourth step. "Shortcut Input", Amount, Merchant and "Card or Pass" are named as in the Shortcuts app
         */
        fields:
          "Réglez Montant, Commerçant et Carte sur ceux de l'entrée du raccourci (Montant, Commerçant, Carte ou Pass), puis choisissez le compte naito Wallet.",
      },
      /**
       * Button opening the Shortcuts app
       */
      open: 'Ouvrir Raccourcis',
    },
    settingsDemoWallets: {
      /**
       * Title of the settings section creating a demo wallet, a wallet of made-up data that stays on this device
       */
      title: 'Portefeuilles de démo',
      /**
       * Text of the settings section creating a demo wallet, a wallet of made-up data, above one button per kind of demo wallet
       */
      description:
        "Découvrez l'appli avec un portefeuille de données fictives. Il reste sur cet appareil et vous pouvez le supprimer à tout moment.",
      /**
       * Tooltip of the button of a kind of demo wallet this device already has, since there can only be one of each
       */
      exists: 'Vous avez déjà ce portefeuille de démo',
    },
    settingsTips: {
      /**
       * Title of the settings section about the tips that explain the app the first time the user meets a feature
       */
      title: 'Guide',
      /**
       * Label of the switch turning every tip on or off
       */
      show: 'Afficher le guide',
      /**
       * Button that shows again every tip the user already closed, and turns tips back on
       */
      showAgain: 'Relancer le guide',
      /**
       * Toast shown after the user asked to see every tip again. Each tip shows when the user next reaches what it explains
       */
      shownAgain: "Le guide reprendra au fil de votre utilisation de l'appli",
      /**
       * Title of the error toast shown when the tip settings could not be saved
       */
      failed: "Impossible d'enregistrer les paramètres des astuces",
    },
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'Se déconnecter ?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'Se déconnecter supprime de cet appareil tous les portefeuilles, opérations et modifications en attente. Seul ce qui a été synchronisé avec le serveur sera disponible à votre prochaine connexion.',
      /**
       * Warning in the logout modal for an account with no paid time, which the server deletes on a date interpolated as {date}. A button below it opens the window that switches to the offline version
       */
      deletion:
        "Votre compte n'est pas payé, il sera donc supprimé le {date}, avec tous les portefeuilles stockés sur le serveur. Pour garder vos portefeuilles sur cet appareil, passez plutôt à la version hors ligne.",
      rotating:
        "Cet appareil remplace la clé d'un portefeuille. Se déconnecter maintenant l'endommagerait. Elle ne pourrait être récupérée que si vous avez un autre appareil de confiance avec une copie complète de ce portefeuille.",
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        "{count} modification n'a pas encore été envoyée et sera perdue. | {count} modifications n'ont pas encore été envoyées et seront perdues.",
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        "Vous n'avez plus accès à {count} portefeuille encore stocké sur cet appareil, et il sera perdu. Gardez-en d'abord une copie. | Vous n'avez plus accès à {count} portefeuilles encore stockés sur cet appareil, et ils seront perdus. Gardez-en d'abord une copie.",
    },
    walletEntry: {
      /**
       * Badge next to the name of a demo wallet, a wallet of made-up data
       */
      demo: 'Démo',
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'Remplacement des clés…',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'Le remplacement des clés a été interrompu',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: "Vous n'avez plus accès à ce portefeuille",
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Un autre appareil remplace les clés…',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          "Partagé par quelqu'un que vous n'avez pas vérifié. Ouvrez un lien de salutation de cette personne pour l'utiliser",
        /**
         * Shown under the name of a wallet whose sharer replaced their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'La personne qui partage a remplacé ses clés. Vérifiez à nouveau son identité avec un nouveau lien de salutation pour utiliser ce portefeuille',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because they replaced their own keys since it was shared with them
         */
        unreadable:
          "Envoyez un autre lien de salutation à la personne qui partage pour qu'elle vérifie votre nouvelle identité",
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: 'Ouvrir ce portefeuille',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: 'Ce portefeuille ne peut pas être ouvert',
        /**
         * Tooltip of the link of a wallet whose key is being replaced, on this device or another. It can be opened again once the replacement is done
         */
        openRotating:
          'Ce portefeuille pourra être ouvert une fois ses clés remplacées',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'Reprendre le remplacement des clés',
        /**
         * Tooltip of the button that opens the modal to rename a wallet and change it's currency
         */
        edit: 'Modifier',
        /**
         * Tooltip of the button that writes a wallet to a file the user downloads, and the label of that action in the overflow menu
         */
        export: 'Exporter',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'Dupliquer',
        /**
         * Tooltip of the button that copies a wallet the user lost access to into a new one of their own, and the label of that action in the overflow menu
         */
        keepCopy: 'Garder une copie',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'Partagé avec vous par "{nickname}"',
    },
    walletLeaveDemoModal: {
      /**
       * Title of the modal shown when the user leaves a demo wallet, a wallet of made-up data, for any other page
       */
      title: 'Supprimer le portefeuille de démo ?',
      /**
       * Text of the modal shown when the user leaves a demo wallet, a wallet of made-up data, asking whether to delete it
       */
      body: 'Vous quittez le portefeuille de démo. Vous pouvez le supprimer maintenant et en créer un autre depuis les paramètres si besoin.',
      /**
       * Button of the modal shown when the user leaves a demo wallet, keeping the demo wallet and going on to the page the user asked for
       */
      keep: 'Le garder',
      /**
       * Title of the error toast shown when the demo wallet could not be deleted
       */
      failed: 'Impossible de supprimer le portefeuille de démo',
    },
    walletDemoModal: {
      /**
       * Title of the modal offering a demo wallet when the user creates their first wallet
       */
      title: "Essayer d'abord un portefeuille de démo ?",
      /**
       * Text of the modal offering a demo wallet when the user creates their first wallet. A demo wallet is a wallet of made-up data, which stays on this device
       */
      body: 'Explorer avec des exemples est souvent plus simple. Un portefeuille de démo contient des comptes, opérations et budgets fictifs qui restent sur cet appareil, et vous pouvez le supprimer à tout moment.',
      /**
       * Button of the modal offering a demo wallet, declining the demo and going on to create an empty wallet
       */
      decline: 'Non, créer un portefeuille vide',
      /**
       * Toast shown after the user declined the demo wallet
       */
      declined:
        'Vous pouvez créer un portefeuille de démo à tout moment depuis les paramètres.',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Créer',
      /**
       * Label of the button that submits the wallet creation form once a file was chosen, which fills the new wallet with what that file holds
       */
      import: 'Importer',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'Échec de la création du portefeuille',
      /**
       * Title of the error notification shown when the wallet could not be filled with what the chosen file holds
       */
      importFailed: "Échec de l'import du fichier",
      /**
       * Heading of the section of the wallet creation form where a file fills the new wallet
       */
      importTitle: 'Import',
      /**
       * Description under the heading of the import section of the wallet creation form, saying what choosing a file is for
       */
      importDescription:
        "Migrez depuis une autre appli de suivi d'argent ou restaurez une sauvegarde",
      /**
       * Name of the detected format of the chosen file, where the format is interpolated as {format} and the version of it the file was written in as {version}
       */
      formatVersion: '{format} (version {version})',
      /**
       * Shown in the import box of the wallet creation form once a file is chosen, saying how many records it would add to the wallet. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '{count} opération | {count} opérations',
      /**
       * Shown in the import box of the wallet creation form once a spreadsheet is chosen, saying the user picks its rows on the next page
       */
      rowsLater:
        'Choisissez les lignes à importer une fois le portefeuille créé',
      /**
       * Tooltip of the button that forgets the chosen file, so another one can be chosen
       */
      clear: 'Choisir un autre fichier',
      /**
       * Label of the field of the wallet creation form choosing which set of categories the new wallet starts with
       */
      template: 'Catégories',
      /**
       * Under the categories field of the wallet creation form. The set can't be swapped for another once the wallet exists, only edited
       */
      templateDescription:
        'Les catégories de départ du portefeuille. Vous pourrez les modifier ensuite',
      /**
       * Shown in the categories field of the wallet creation form once a backup of a wallet is chosen, which brings its own categories
       */
      templateFromFile: 'Depuis le fichier',
      templates: {
        /**
         * Option of the categories field of the wallet creation form: categories for personal finances, such as groceries or rent
         */
        personal: 'Personnel',
        /**
         * Option of the categories field of the wallet creation form: categories for a business, such as sales revenue or payroll
         */
        business: 'Professionnel',
        /**
         * Option of the categories field of the wallet creation form: only the few categories every wallet needs, such as transfers
         */
        empty: 'Vide',
      },
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'Exporter le portefeuille',
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'Fichier de portefeuille',
          /**
           * Under the wallet file choice of the export modal
           */
          description: "Un fichier que l'appli peut réimporter",
        },
        csv: {
          /**
           * Label of the export modal's choice writing a CSV file, holding the records only
           */
          label: 'CSV',
          /**
           * Under the CSV choice of the export modal
           */
          description: 'Les opérations, à ouvrir dans un tableur',
        },
      },
      csvDescriptions: {
        /**
         * Paragraph of the export modal, shown when exporting every record of the wallet as CSV, saying what the file holds
         */
        all: 'Le fichier contient toutes les opérations, une par ligne, avec leur compte, catégorie et étiquettes en toutes lettres. Les liens vers les paiements planifiés et les dettes sont perdus.',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows as CSV, saying what the file holds
         */
        filtered:
          'Le fichier contient les opérations affichées par la page, une par ligne, avec leur compte, catégorie et étiquettes en toutes lettres.',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'Le fichier contient tout le portefeuille : opérations, paiements planifiés, comptes, catégories, étiquettes et dettes.',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows, saying what the file holds
         */
        filtered:
          'Le fichier contient les opérations affichées par la page, et tout ce à quoi elles sont liées.',
      },
      elsewhere: {
        all: {
          /**
           * Line at the bottom of the export modal opened from the records page, which exports only the records the page shows. A link to the wallet list, which opens the export of the whole wallet, is interpolated as {page}
           */
          base: 'Pour exporter tout le portefeuille, allez dans {page}.',
          /**
           * Name of the link to the wallet list, interpolated at the bottom of the export modal
           */
          page: 'la liste des portefeuilles',
        },
        filtered: {
          /**
           * Line at the bottom of the export modal that exports the whole wallet. A link to the records page is interpolated as {page}
           */
          base: "Pour n'exporter que certaines opérations, filtrez-les depuis {page} et exportez de là.",
          /**
           * Name of the link to the records page, interpolated at the bottom of the export modal
           */
          page: 'la page des opérations',
        },
      },
      /**
       * Warning at the top of the export modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the file may be incomplete
       */
      incomplete:
        'Cet appareil ne détient peut-être pas tout "{name}" et n\'a pas pu télécharger ce qui manque peut-être, le fichier peut donc être incomplet.',
      /**
       * Shown in the export modal in place of the number of records to export while the wallet is still being read
       */
      counting: 'Comptage des opérations…',
      /**
       * Shown in the export modal, saying how many records the file would hold. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records:
        '{count} opération sera exportée | {count} opérations seront exportées',
      /**
       * Label of the button that saves the wallet to a file
       */
      export: 'Exporter',
      /**
       * Title of the error notification shown when the wallet could not be written to a file
       */
      failed: "Échec de l'export du portefeuille",
    },
    importChooserModal: {
      /**
       * Title of the modal shown in the Android app when another app opens a file with it, through "Open with" or "Share"
       */
      title: 'Importer un fichier',
      /**
       * Below the title of the modal asking which wallet to import a file into. The file's name is interpolated as {name}
       */
      description: 'Choisissez le portefeuille dans lequel importer "{name}".',
      /**
       * Button below the list of wallets that creates a new wallet from the file
       */
      newWallet: 'Nouveau portefeuille depuis ce fichier',
    },
    importDropzone: {
      /**
       * Label of the box where the user drops or chooses a file to import, in the wallet creation form and on the import page
       */
      label: 'Déposer ou parcourir un fichier',
      /**
       * Shown in the file import box in place of its label while the chosen file is being read. Reading a file of years of records takes a moment
       */
      reading: 'Lecture du fichier…',
    },
    importDropzoneNote: {
      /**
       * Shown under the file import box, listing every kind of file and app we read. The list is interpolated as {formats}. Each app is spelled the way the app spells its own name
       */
      formats: 'Formats pris en charge : {formats}',
      /**
       * Label of the link to the support page, shown under the file import box after the message saying the chosen file is of no format the app can read
       */
      support: 'Demandez-nous de le prendre en charge',
      failures: {
        /**
         * Shown under the file import box when no format recognises the chosen file, followed by a link to the support page
         */
        unsupported: 'Nous ne connaissons pas encore ce format de fichier.',
        /**
         * Shown under the file import box when the chosen file was exported from a newer version of the app than this one
         */
        newerVersion:
          "Ce fichier a été exporté depuis une version plus récente de l'appli. Mettez l'appli à jour pour l'importer",
        /**
         * Shown under the file import box when the chosen file is of a format we read, but damaged, so there is nothing we can take out of it
         */
        malformed: 'Ce fichier est endommagé et illisible',
        /**
         * Shown under the file import box when the chosen file is too large for the app to read at all
         */
        tooLarge: 'Ce fichier est trop volumineux pour être lu',
      },
    },
    importHistoryModal: {
      /**
       * Title of the modal confirming that the app forgets how the user set up past imports
       */
      title: "Oublier l'historique des imports ?",
      /**
       * Paragraph of the modal saying what forgetting the import history changes
       */
      description:
        'Vous devrez à nouveau configurer les prochains fichiers que vous importez. Les opérations déjà importées restent telles quelles.',
      /**
       * Label of the button confirming
       */
      forget: 'Oublier',
      /**
       * Title of the error notification shown when the import history could not be forgotten
       */
      failed: "Impossible d'oublier l'historique des imports",
    },
    importRowsModal: {
      /**
       * Title of the import modal, followed by the name of the current step once the chosen file is ready
       */
      title: 'Importer',
      /**
       * Shown above the columns of a spreadsheet exported by the Money Manager app, pointing to its backup file, which imports with more details. ".mmbak" is the extension of that file
       */
      moneyManagerBackup:
        "Ce tableur Money Manager omet les opérations récurrentes et ce qu'un transfert ajoute à un compte dans une autre devise. Importez plutôt son fichier de sauvegarde (.mmbak) pour tout conserver.",
      steps: {
        /**
         * Title of the import modal while the user checks how we read the file, and answers what we couldn't detect
         */
        columns: 'Votre fichier',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'Correspondances',
        /**
         * Title of the import modal while the user turns on or off what the import does on its own, such as finding recurring payments
         */
        smart: 'Options intelligentes',
        /**
         * Title of the import modal while the user picks the rows to import
         */
        rows: 'Lignes',
      },
      /**
       * Shown with a spinner when the import modal opens, while it gets the chosen file ready. Reading a template and the wallet's accounts, categories and labels can take a moment
       */
      preparing: 'Préparation de votre import…',
      /**
       * Name of the current step in the title of the import modal, followed by its position. The step name is interpolated as {step}, its number as {current} and the number of steps as {total}
       */
      stepNumber: '{step} ({current}/{total})',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'Feuille',
      /**
       * Shown on a step of the import modal when the app filled in the earlier steps from how the user set up a similar file before
       */
      skipped:
        'Vous avez déjà importé un fichier similaire, nous avons donc rempli les étapes précédentes automatiquement.',
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'Choisir les catégories automatiquement',
      /**
       * Label of the switch that replaces the payee of each row by the name the wallet already uses for it, such as "Migros" for "MIGROS 4471"
       */
      walletPayees: 'Utiliser les créanciers de votre portefeuille',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns:
        'Choisissez une colonne contenant la date et une contenant le montant.',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'Compte importé',
      /**
       * Shown when an account the import creates has a currency other than the wallet's, and the user hasn't given its exchange rate yet
       */
      needsRates: 'Indiquez le taux de change de chaque nouvelle devise.',
      /**
       * Label of the button going back one step
       */
      back: 'Retour',
      /**
       * Label of the button going to the next step
       */
      next: 'Suivant',
      /**
       * Label of the button importing the picked rows. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      import: 'Importer {count} ligne | Importer {count} lignes',
      /**
       * Title of the error notification shown when the file could not be read or imported
       */
      failed: "Échec de l'import du fichier",
      /**
       * Title of the error notification shown when the rows were imported, but remembering how the file was read for next time failed
       */
      templateFailed: 'Impossible de retenir comment ce fichier a été lu',
      /**
       * Title of the confirmation shown when the user closes the import modal before importing
       */
      discardTitle: "Abandonner l'import ?",
      /**
       * Body of the confirmation shown when the user closes the import modal before importing
       */
      discardDescription:
        'Les colonnes, la correspondance et les lignes choisies pour ce fichier seront perdues.',
      /**
       * Button of the confirmation that closes it and returns to the import modal
       */
      keepImporting: "Continuer l'import",
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Warnings and Skipped are the names of tabs
       */
      rowsDescription:
        'Toutes les lignes choisies seront importées. Les lignes que nous n\'avons pas pu classer vont dans "Manquantes", et vous pourrez les corriger après l\'import. Consultez Avertissements pour les lignes qui semblent étranges, et Ignorées pour celles que nous avons écartées par erreur.',
    },
    importCheck: {
      /**
       * Heading above the questions about the file that we could not answer by reading it
       */
      questionsTitle: 'Quelques questions',
      which: {
        date: 'Quelle colonne contient la date ?',
        amount: 'Quelle colonne contient le montant ?',
      },
      /**
       * Placeholder of the field picking a column of the file
       */
      pickColumn: 'Choisir une colonne',
      /**
       * Label of the field picking how the file writes dates. Each option shows a date of the file read that way
       */
      dateOrder: 'Quelle date est correcte ?',
      /**
       * Label of the field picking which mark separates the cents in the file's amounts. Each option shows an amount of the file read that way
       */
      decimal: 'Quel montant est correct ?',
      /**
       * Heading above the first rows of the file, shown as the file writes them
       */
      previewTitle: 'Aperçu',
      /**
       * Under the heading of the preview, saying it shows only the first rows of the file, so the user can tell the file holds what they expect. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewDescription:
        "La première ligne de votre fichier, pour vérifier qu'elle contient bien ce que vous attendez. | Les {count} premières lignes de votre fichier, pour vérifier qu'elles contiennent bien ce que vous attendez.",
      /**
       * Under the heading of the preview when the file has no more rows than the preview shows, so it lists all of them. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewAll:
        "La ligne de votre fichier, pour vérifier qu'elle contient bien ce que vous attendez. | Les {count} lignes de votre fichier, pour vérifier qu'elles contiennent bien ce que vous attendez.",
      /**
       * Button showing every setting of how we read the file: the sheet, the header row, the formats and what each column holds
       */
      advanced: 'Avancé',
    },
    importColumns: {
      /**
       * Label of the switch that offers every kind of content for each column, not only those its values look like
       */
      allRoles: 'Afficher tous les types de colonne',
      /**
       * Shown above a column whose file has no header, with the column's position as {position}
       */
      column: 'Colonne {position}',
      roles: {
        ignore: 'Ignorer',
        date: 'Date',
        amount: 'Montant',
        credit: "Entrée d'argent",
        debit: "Sortie d'argent",
        payee: 'Créancier',
        description: 'Description',
        account: 'Compte',
        category: 'Catégorie',
        subcategory: 'Sous-catégorie',
        labels: 'Étiquettes',
        currency: 'Devise',
        kind: 'Revenu ou dépense',
        transfer: 'Transfert',
        pending: 'En attente',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'Analyse',
      /**
       * Label of the number field saying how many rows at the top of the file come before the records, such as a title and the row naming the columns
       */
      header: 'Lignes à ignorer',
      /**
       * Under the input of the number field saying how many rows at the top of the file come before the records
       */
      headerDescription:
        'Combien de lignes en haut de votre fichier ne sont pas des opérations. La dernière nomme les colonnes. Indiquez 0 si votre fichier commence par des opérations.',
      /**
       * Label of the field picking in which order the file writes dates
       */
      dateOrder: 'Format de date',
      dateOrders: {
        dmy: "Jour d'abord (03.11.2026)",
        mdy: "Mois d'abord (11/03/2026)",
        ymd: "Année d'abord (2026-11-03)",
      },
      /**
       * Label of the field picking which mark separates the cents in the file's amounts
       */
      decimal: 'Format des nombres',
      decimals: {
        dot: 'Point (1,234.50)',
        comma: 'Virgule (1.234,50)',
      },
      /**
       * Label of the switch that reads the payee out of the description and removes card numbers and references from it
       */
      cleanText: 'Séparer le créancier de la description',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'Nous avons associé les éléments de votre fichier à votre portefeuille. Modifiez toute association qui vous semble erronée.',
      /**
       * Heading of the column listing the accounts, categories and labels as the file names them
       */
      inFile: 'Dans votre fichier',
      /**
       * Heading of the column listing what each value of the file becomes in the wallet
       */
      inWallet: 'Dans votre portefeuille',
      /**
       * Heading of the exchange rates of the currencies new to the wallet, which the accounts the import creates hold
       */
      ratesTitle: 'Taux de change',
      /**
       * Under the heading of the exchange rates
       */
      ratesDescription:
        "Ces comptes détiennent une devise nouvelle pour votre portefeuille. Indiquez sa valeur dans votre devise principale, pour que les totaux s'additionnent.",
      /**
       * Heading of the accounts the file names
       */
      accounts: 'Comptes',
      /**
       * Heading of the categories the file names
       */
      categories: 'Catégories',
      /**
       * Heading of the labels the file names
       */
      labels: 'Étiquettes',
      /**
       * Shown in place of an account name, for the rows of a file that names no account
       */
      unnamedAccount: 'Lignes sans compte',
      /**
       * Choice that creates the value in the wallet
       */
      create: 'Le créer',
      /**
       * Choice that leaves the value out. An ignored category leaves the row to the automatic categories
       */
      ignore: 'Ignorer',
    },
    importRecurring: {
      /**
       * Label of the switch that turns the recurring payments found in the file into planned payments
       */
      label: 'Détecter les paiements récurrents',
      /**
       * Button opening the list of recurring payments found, when all are kept. The number found is interpolated as {n}
       */
      detected: '{n} détecté | {n} détectés',
      /**
       * Button opening the list of recurring payments found, when the user left some out. The number kept is interpolated as {selected}, the number found as {n}
       */
      selected: '{selected}/{n} sélectionné | {selected}/{n} sélectionnés',
      /**
       * Title of the picker listing every recurring payment found, where the user picks those to keep
       */
      title: 'Paiements récurrents',
    },
    importRecurringRow: {
      /**
       * Under a recurring payment found, in place of how often it repeats, when the user turned off the option: its payments are imported as records, without a planned payment
       */
      individual: 'Opérations individuelles',
      /**
       * Under a recurring payment found, how many payments it holds, interpolated as {n}, and the date of the first one as {date}
       */
      payments:
        '{n} paiement depuis le {date} | {n} paiements depuis le {date}',
    },
    importRows: {
      tabs: {
        toImport: 'À importer',
        warnings: 'Avertissements',
        skipped: 'Ignorées',
      },
      hints: {
        toImport:
          "Nous avons choisi les catégories d'après vos anciennes opérations et des mots-clés. Modifiez celles qui semblent erronées.",
        warnings:
          'Vérifiez la raison sur chaque ligne, et retirez celles que vous ne voulez pas importer.',
        skipped: 'Ajoutez celles que vous voulez, sauf les lignes illisibles.',
      },
      empty: {
        toImport: 'Aucune ligne ne sera importée.',
        warnings: 'Aucune ligne à importer ne demande un second regard !',
        skipped: 'Toutes les lignes seront importées !',
      },
      /**
       * Shown with a celebration icon under the last row of a long list
       */
      end: "C'était la dernière !",
      /**
       * Label of the button adding every row of the skipped tab to the import
       */
      addAll: "Tout ajouter à l'import",
      /**
       * Label of the button removing every row of the selected tab from the import
       */
      removeAll: "Tout retirer de l'import",
      /**
       * Accessible name of the checkbox picking a row
       */
      check: 'Importer cette ligne',
      statuses: {
        duplicate: 'Doublon possible',
        imported: 'Existe déjà',
        deleted: 'Supprimée avant',
        unreadable: 'Illisible',
      },
      /**
       * Badge on a row dated in the future, imported as a planned payment that becomes a record on its date
       */
      planned: 'Planifié',
      /**
       * Badge on a row paying an existing planned payment, whose name is interpolated as {planned}. Importing it confirms that payment
       */
      validates: 'Paie {planned}',
      /**
       * Under a row paying a one-time planned payment, such as a pending card payment, at another amount, followed by the amount the planned payment or its record had. The row stays unchecked so the user picks which amount to keep
       */
      changedFrom: 'Montant modifié, avant :',
      /**
       * Badge on a row the bank has yet to book, such as a card payment it only reserved. It is imported as a planned payment that waits until the bank books it
       */
      pending: 'En attente',
      /**
       * Badge on a row that is one payment of a recurring payment the import found. It is imported as a record linked to a new planned payment
       */
      recurring: 'Récurrent',
      /**
       * Under a row that may duplicate an existing record, followed by that record's amount. The record's date is interpolated as {date}, its payee or description as {text}
       */
      duplicateOf: 'Comme le {date} : {text}',
      /**
       * Badge on a row whose currency is not its account's
       */
      otherCurrency: 'Autre devise',
      /**
       * Tooltip of the badge on a row whose currency is not its account's
       */
      currencyMismatch:
        'La devise du fichier ne correspond pas à celle du compte. La valeur sera importée telle quelle, et pourrait être fausse.',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Modifier le portefeuille',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Enregistrer',
      /**
       * Label of the field shown when the user changes the main currency of a wallet: what one unit of the new main currency, interpolated as {currency}, is worth in the previous one, interpolated as {previous}
       */
      rate: 'Valeur de 1 {currency} en {previous}',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'Échec du renommage du portefeuille',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy made by duplicating a wallet would be incomplete
       */
      title: 'Dupliquer un portefeuille incomplet ?',
      /**
       * Paragraph of the duplicate modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the copy may be incomplete
       */
      incomplete:
        'Cet appareil ne détient peut-être pas tout "{name}" et n\'a pas pu télécharger ce qui manque peut-être, la copie peut donc être incomplète.',
      /**
       * Label of the button that duplicates the wallet despite the copy being incomplete
       */
      fork: 'Dupliquer quand même',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'Partager "{name}"',
      /**
       * Shown in place of the list of people a wallet is shared with, when the owner shared it with nobody
       */
      empty: 'Partagé avec personne',
      /**
       * Button under the list of people a wallet is shared with, shown when every known user of the current user already has access or they have none. Opens the page where they add one
       */
      addPeer: 'Vérifier un nouvel utilisateur',
      /**
       * Button of the share modal that gives the wallet a new key, opening a modal where the owner confirms who keeps access. Used when an API key reaching the wallet leaked
       */
      rotate: 'Remplacer la clé',
      /**
       * Tooltip of the button that gives the wallet a new key
       */
      rotateTooltip:
        "Donner une nouvelle clé au portefeuille, par exemple si une clé d'API qui y accédait a fuité",
      /**
       * Button under the list of people the wallet is shared with, opening a form to share it with one more known user
       */
      add: 'Partager avec un utilisateur connu',
      /**
       * Tooltip of the icon button that takes the access of a known user to the wallet away
       */
      revoke: "Révoquer l'accès",
      /**
       * Notification shown once the owner changed the access level of a known user in the list, where the nickname of the known user is interpolated as {nickname} and the new access level, worded as general.accessLevel, as {level}
       */
      levelChanged: '{nickname} : accès défini sur "{level}"',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'Échec du partage',
    },
    walletShareFormModal: {
      /**
       * Title of the modal sharing a wallet with one more known user
       */
      title: 'Partager avec un utilisateur connu',
      /**
       * Placeholder of the selector naming the known user to share the wallet with, and title of its list. It only lists known users who don't have access yet
       */
      peer: 'Choisir un utilisateur connu',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'Supprimer le portefeuille',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'Quitter le portefeuille',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting:
        'Supprimer "{name}" le retire, avec tout son contenu, de cet appareil.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        "Toutes les personnes avec qui vous l'avez partagé le perdent aussi et ne reçoivent plus vos modifications. Celles qui en ont déjà une copie sur leur appareil peuvent décider de la garder, et vous n'y pouvez rien.",
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'Vous ne retirez que votre propre accès à "{name}". Son propriétaire le garde et peut le partager à nouveau avec vous.',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'Échec de la suppression',
    },
    walletAccessModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      titleRevoke: "Révoquer l'accès",
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user who replaced their keys, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: 'Partager à nouveau avec {nickname}',
      /**
       * Paragraph of the access modal opened by replacing a wallet's key, where the name of the wallet is interpolated as {name}
       */
      rotating:
        "\"{name}\" reçoit une nouvelle clé, afin qu'une clé d'API ayant fuité ne puisse pas lire ce que vous ajoutez désormais. Vos clés d'API qui y accédaient perdent cet accès. Toutes les personnes que vous décochez perdent l'accès.",
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when they give the wallet a new key, and label of its button that confirms it
       */
      rotate: 'Remplacer la clé',
      /**
       * Tooltip of the button that confirms giving the wallet a new key
       */
      rotateTooltip:
        'Donner une nouvelle clé au portefeuille, pour toutes les personnes cochées',
      /**
       * Title of the error notification shown when the wallet's key could not be replaced
       */
      failedRotate: 'Échec du remplacement de la clé',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'Toutes les personnes que vous décochez perdent l\'accès à "{name}", qui reçoit une nouvelle clé. Elles gardent la copie déjà présente sur leur appareil et ne reçoivent plus de modifications.',
      /**
       * Paragraph of the access modal opened by revoking the only person a wallet is shared with, where the name of the wallet is interpolated as {name} and the name the user gave that person as {nickname}
       */
      revokingOne:
        '"{nickname}" perd l\'accès à "{name}", qui reçoit une nouvelle clé. La personne garde la copie déjà présente sur son appareil et ne reçoit plus de modifications.',
      /**
       * Paragraph of the access modal opened by sharing again with a known user who replaced their keys since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '{nickname} a remplacé ses clés depuis son dernier accès, "{name}" reçoit donc une nouvelle clé. Toutes les personnes que vous décochez perdent l\'accès.',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        "Vérifiez la version et la date de vérification de chaque personne qui garde l'accès. Si l'une n'a pas la version que vous avez vérifiée, annulez et vérifiez-la à nouveau avec un lien de salutation. {more}",
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: "Retirer l'accès de toutes les personnes décochées",
      /**
       * Tooltip of the button that confirms sharing the wallet again under a new key
       */
      shareTooltip:
        'Donner une nouvelle clé au portefeuille, pour toutes les personnes cochées',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failedRevoke: 'Échec de la révocation',
      /**
       * Title of the error notification shown when the wallet could not be shared again under a new key
       */
      failedShare: 'Échec du partage',
    },
    walletTakeOverRotationModal: {
      /**
       * Title of the modal asking the owner to confirm taking over a key rotation another device started and never finished
       */
      title: 'Reprendre le remplacement des clés ?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro:
        'Un autre appareil a commencé à donner une nouvelle clé à "{name}" et n\'a pas terminé.',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        "Toutes les personnes que vous laissez cochées reçoivent la nouvelle clé. Vérifiez la version et la date de vérification de chacune. Si l'une n'a pas la version que vous avez vérifiée, décochez-la : elle perd l'accès, et vous pourrez partager à nouveau le portefeuille avec elle ensuite. {more}",
      /**
       * Label of the button that confirms taking over the key rotation
       */
      takeOver: 'Reprendre',
      /**
       * Tooltip of the button that confirms taking over the key rotation
       */
      takeOverTooltip: 'Remplacer la clé avec les données de cet appareil',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'Échec de la reprise du remplacement des clés',
    },
    shareAccessLevel: {
      /**
       * Accessible name of the field choosing whether a known user can view or edit a wallet. Also read by screen readers as the title of its list of options on a touch screen
       */
      label: "Niveau d'accès",
    },
    pendingUploads: {
      /**
       * Shown while a long change, such as a password change or a key replacement, waits for this device's changes to upload. The number of changes still waiting is interpolated as {count}
       */
      count:
        "{count} modification en attente d'envoi | {count} modifications en attente d'envoi",
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user who replaced their keys since the current user verified them
       */
      stale:
        "L'identité de cet utilisateur a changé depuis votre dernière vérification",
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable:
        "L'accès au serveur est nécessaire pour vérifier les identités",
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        "Le dernier pseudo que vous avez choisi pour cet utilisateur. S'il ne correspond pas, quelque chose cloche.",
      /**
       * Badge showing the version of a known user, a number that counts up each time the current user verifies them again
       */
      version: 'version {version}',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        "Ce numéro augmente à chaque nouvelle vérification de cet utilisateur. S'il diminue un jour, quelque chose cloche.",
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'La date à laquelle vous avez vérifié cette version de cet utilisateur. Si elle ne correspond pas, quelque chose cloche.',
      versionTip: {
        /**
         * Title of the tip on the version badge of a known user, shown the first time the user sees someone they verified
         */
        title: 'Version de vérification',
        /**
         * Text of the tip on the version badge of a known user. Reverifying is checking again the identity of someone who replaced their keys. A link to the documentation follows
         */
        body: "Ce numéro augmente chaque fois que vous vérifiez à nouveau cet utilisateur. Ne partagez pas avec lui s'il diminue un jour : cela signifie que quelque chose cloche.",
      },
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'Oublier cet utilisateur ?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        'Oublier "{nickname}" le retire de vos utilisateurs connus. Vous ne pourrez plus partager de portefeuilles avec lui, et devrez le vérifier avec un nouveau lien de salutation avant de pouvoir le refaire.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'Chaque portefeuille partagé avec "{nickname}" reçoit d\'abord une nouvelle clé, son accès prend donc fin avant que vous l\'oubliiez. Elle garde la copie déjà présente sur son appareil et ne reçoit plus de modifications.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        "Vérifiez la version et la date de vérification de chaque personne qui garde l'accès. Si l'une n'a pas la version que vous avez vérifiée, annulez et vérifiez-la à nouveau avec un lien de salutation avant d'oublier cet utilisateur. {more}",
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'Les portefeuilles que "{nickname}" a partagés avec vous restent sur cet appareil et deviennent inutilisables, jusqu\'à ce que vous la vérifiiez à nouveau avec un nouveau lien de salutation. Cochez ceux que vous voulez retirer de cet appareil. Si vous gardez un portefeuille sans accès, vous pourrez encore le dupliquer ou le supprimer plus tard.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'Renoncer à votre accès et le retirer de cet appareil',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'Vos portefeuilles sont encore en cours de téléchargement. Attendez la fin, pour ne manquer aucun portefeuille partagé avec cet utilisateur.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Donner de nouvelles clés à vos portefeuilles nécessite une session sur un appareil de confiance. Reconnectez-vous en faisant confiance à cet appareil pour oublier cet utilisateur.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Donner de nouvelles clés à vos portefeuilles nécessite le serveur. Oublier cet utilisateur refonctionnera une fois de nouveau en ligne.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        "Un des portefeuilles partagés avec cet utilisateur ne peut pas être modifié pour l'instant. Vérifiez vos portefeuilles sur la page d'accueil, puis réessayez.",
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Remplacement de la clé de "{name}", {current} sur {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: 'Retrait de "{name}" de cet appareil',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: 'Oubli de "{nickname}"',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed:
        "Échec de l'oubli de cet utilisateur, qui reste un utilisateur connu.",
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'Donner une nouvelle clé à chaque portefeuille partagé avec cet utilisateur, puis le retirer de vos utilisateurs connus',
    },
    shareRekeyModal: {
      /**
       * Title of the modal asking the user to give a new key to the wallets they shared with a known user whose new keys they just verified, where the name the current user gave the known user is interpolated as {nickname}
       */
      title: 'Partager à nouveau avec "{nickname}"',
      /**
       * Paragraph of the rekey modal explaining why the wallets need a new key, where the name the current user gave the known user is interpolated as {nickname}
       */
      intro:
        'Ces portefeuilles sont encore partagés avec les anciennes clés de "{nickname}", que toute personne détenant son ancien mot de passe peut ouvrir. Chacun reçoit une nouvelle clé, pour toutes les personnes que vous laissez cochées, "{nickname}" comprise.',
      /**
       * Paragraph of the rekey modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        "Vérifiez la version et la date de vérification de chaque personne qui garde l'accès. Si l'une n'a pas la version que vous avez vérifiée, annulez et vérifiez-la à nouveau avec un lien de salutation. {more}",
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        "Donner de nouvelles clés à vos portefeuilles nécessite une session sur un appareil de confiance. Reconnectez-vous d'abord en faisant confiance à cet appareil.",
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Donner de nouvelles clés à vos portefeuilles nécessite le serveur. Cela refonctionnera une fois de nouveau en ligne.',
      /**
       * Shown in place of the confirmation when one of the wallets cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        "Un de ces portefeuilles ne peut pas être modifié pour l'instant. Vérifiez vos portefeuilles sur la page d'accueil, puis réessayez.",
      /**
       * Progress shown while a wallet is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Remplacement de la clé de "{name}", {current} sur {total}',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'Échec du remplacement des clés',
      /**
       * Tooltip of the button that confirms giving the wallets a new key
       */
      confirmTooltip:
        'Donner une nouvelle clé à chacun de ces portefeuilles, pour toutes les personnes que vous laissez cochées',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'Votre lien de salutation',
      description: {
        /**
         * Paragraph of the greeting link modal explaining how to hand the link over
         *
         * A link to the naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'Faites scanner ce QR code en personne à la personne de confiance, ou envoyez-lui le lien ci-dessous par un {channel}.',
        /**
         * Name of the link to the naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
         */
        channel: 'canal sécurisé',
      },
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'Copier le lien',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'Copier le lien de salutation dans le presse-papiers',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'Lien de salutation copié',
      /**
       * Label of the button that opens the phone's share sheet with the greeting link, and title of that share sheet
       */
      share: 'Partager le lien',
      /**
       * Title of the error notification shown when the phone's share sheet could not open
       */
      shareFailed: 'Impossible de partager le lien',
      /**
       * Accessible name of the QR code holding the greeting link
       */
      qr: 'QR code de votre lien de salutation',
    },
    shareScanModal: {
      /**
       * Title of the modal that scans someone else's greeting link
       */
      title: 'Scanner un lien de salutation',
      /**
       * Paragraph of the scanning modal explaining what to point the camera at
       */
      description:
        'Pointez votre caméra vers le QR code que vous montre la personne de confiance, ou choisissez une photo de celui-ci.',
      /**
       * Message shown when the browser has no camera interface at all, so scanning can only be done from a photo
       */
      unsupported:
        'Ce navigateur ne peut pas utiliser de caméra. Choisissez plutôt une photo du QR code.',
      /**
       * Message shown when the user refused the camera permission
       */
      denied:
        "L'accès à la caméra a été refusé. Autorisez-le dans les réglages de votre navigateur, ou choisissez plutôt une photo du QR code.",
      /**
       * Message shown when the device has no camera to offer, or another app is holding it
       */
      unavailable:
        "Aucune caméra n'est disponible. Choisissez plutôt une photo du QR code.",
      /**
       * Message shown when a QR code was read but carries something other than a greeting link
       */
      wrongCode: "Ce QR code n'est pas un lien de salutation.",
      /**
       * Message shown when the chosen photo holds no QR code we could read
       */
      noCode: 'Aucun QR code trouvé dans cette photo.',
      /**
       * Status line shown under the camera preview while it watches for a QR code to read
       */
      scanning: "Recherche d'un QR code…",
      /**
       * Label of the button that picks a photo of a QR code to scan
       */
      photo: 'Choisir une photo',
    },
    navFeedback: {
      /**
       * Tooltip of the header button shown during the open beta, which opens a modal explaining how to report a problem or send feedback
       */
      tooltip: 'Envoyez-nous vos retours pendant la bêta !',
      /**
       * Title of the modal the feedback button opens during the open beta
       */
      title: 'Retours sur la bêta',
      /**
       * First paragraph of the feedback modal, above its three steps
       */
      description:
        'Merci de nous aider pendant la bêta ! Juste après un problème :',
      /**
       * First step of the feedback modal
       */
      screenshot: "Faites une capture d'écran du problème.",
      /**
       * Second step of the feedback modal, above the button that downloads the debug report. The report is a file listing what the app did lately and the state of the device's data, without its content
       */
      report:
        "Si vous acceptez de révéler quel compte est le vôtre, téléchargez le rapport de débogage. Il ne contient aucune donnée personnelle, mais il nous permet d'identifier votre compte. N'hésitez pas à vérifier vous-même son contenu avant de l'envoyer.",
      /**
       * Label of the button in the feedback modal that downloads the debug report
       */
      download: 'Télécharger le rapport de débogage',
      /**
       * Third step of the feedback modal, above the button opening the support page
       */
      send: "Envoyez les deux à notre support et expliquez ce qui s'est mal passé et ce que vous avez fait.",
      wentWell:
        "Rien ne s'est mal passé ? Bonne nouvelle ! N'hésitez pas à nous envoyer aussi vos questions, vos retours et vos idées de fonctionnalités.",
      /**
       * Label of the button in the feedback modal that opens the support page in a new tab
       */
      contact: 'Contacter le support',
      /**
       * Title of the error notification shown when the debug report could not be built or saved. Its description says why
       */
      downloadFailed: 'Impossible de télécharger le rapport de débogage',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'Se connecter à votre compte',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'Se déconnecter de votre compte sur cet appareil',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: 'Changer la langue et le thème',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * A link to the naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: "N'acceptez que les salutations de personnes que vous connaissez, transmises par des canaux sécurisés. {more}",
    },
    alertSubscription: {
      demo: {
        /**
         * Title of the banner shown on every page of a demo wallet, a wallet of made-up data, in place of any other banner
         */
        title: 'Portefeuille de démo',
        /**
         * Text of the banner shown on every page of a demo wallet, a wallet of made-up data
         */
        description: "Ses données sont fictives, pour découvrir l'appli.",
      },
      /**
       * Button of the notices about the account's paid time in the Android and iOS apps, which opens the subscription page to subscribe through Google Play or the App Store
       */
      subscribe: "S'abonner",
      syncReminder: {
        /**
         * Title of the notice shown on every page 3 months after a device used without an account first stored data, then once a year
         */
        title: 'Cet appareil détient la seule copie de vos données',
        /**
         * Body of the notice shown on every page 3 months after a device used without an account first stored data, then once a year. Its buttons export every wallet and open the signup page
         */
        description:
          'Si vous le perdez, vos portefeuilles disparaissent. Téléchargez une sauvegarde, ou créez un compte pour les synchroniser sur vos autres appareils, chiffrés de bout en bout.',
        /**
         * Button of the notice that the device holds the only copy of its data, which exports every wallet on the device, one file each
         */
        export: 'Télécharger une sauvegarde',
      },
      neverPaid: {
        /**
         * Title of the notice shown at the top of every page when the account never paid, so changes made on this device don't upload
         */
        title: "Votre compte n'est pas activé",
        /**
         * Body of the notice shown at the top of every page when the account never paid. The day we delete the account if it still hasn't paid is interpolated as {date}
         */
        description:
          'Ajoutez du temps avant le {date}, ou nous supprimons votre compte et vous repassez à la version hors ligne.',
      },
      expired: {
        /**
         * Title of the notice shown at the top of every page when the paid time and the grace period after it ended, so changes made on this device don't upload. The day the paid time ended is interpolated as {date}
         */
        title: "Votre temps s'est écoulé le {date}",
        /**
         * Body of the notice shown at the top of every page when the paid time and the grace period after it ended, so nothing syncs. The day we delete the account and the wallets it owns is interpolated as {date}
         */
        description:
          "Rien ne se synchronise tant que vous n'ajoutez pas de temps. Nous supprimons votre compte et ses portefeuilles le {date}.",
      },
      readWindow: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but support lets the account download for a while so the user can get their data back
         */
        title: 'Vos données sont de nouveau disponibles',
        /**
         * Body of that notice. The last day the account can download is interpolated as {date}
         */
        description:
          'Exportez vos portefeuilles avant le {date}, ou ajoutez du temps pour resynchroniser.',
      },
      grace: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days
         */
        title: "Votre temps s'est écoulé",
        /**
         * Body of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days. The day it stops syncing is interpolated as {date}
         */
        description:
          "Votre compte continue de se synchroniser jusqu'au {date}.",
      },
      storageFull: {
        /**
         * Title of the notice shown at the top of every page when the account used all of its storage, so changes made on this device no longer upload
         */
        title: 'Votre stockage est plein',
        /**
         * Body of the notice shown at the top of every page when the account used all of its storage. Deleting data barely frees any, so only support can help
         */
        description:
          'Nous sommes désolés pour la gêne. Contactez le support pour continuer à synchroniser.',
        /**
         * Button of that notice, which opens the support page
         */
        action: 'Contacter le support',
      },
      ownerStorageFull: {
        /**
         * Title of the notice shown on the pages of a wallet someone else shared with the user, when that person used all of their storage, so changes to the wallet no longer upload
         */
        title: "Le propriétaire du portefeuille n'a plus de stockage",
        /**
         * Body of that notice
         */
        description:
          "Vos modifications de ce portefeuille restent sur cet appareil jusqu'à ce que son propriétaire ait plus de stockage.",
      },
    },
    copyButton: {
      /**
       * Tooltip of the button next to a value, such as an IBAN, that copies it to the clipboard
       */
      copy: 'Copier',
      /**
       * Tooltip of that button for a moment after it copied the value
       */
      copied: 'Copié',
    },
    depositInstructionsModal: {
      /**
       * Label of the code the user has to write in the payment message or on the paper sent with cash, so we can find their payment
       */
      transactionId: 'ID de transaction',
      /**
       * Label of the name of the bank account's holder
       */
      holder: 'Bénéficiaire',
      /**
       * Label of the street of the bank account holder's postal address, or of the address to send cash to
       */
      street: 'Rue',
      /**
       * Label of the building number of that postal address
       */
      number: 'Numéro',
      /**
       * Label of the postcode of that postal address
       */
      postcode: 'Code postal',
      /**
       * Label of the city of that postal address
       */
      city: 'Ville',
      /**
       * Label of the country of that postal address
       */
      country: 'Pays',
      iban: {
        /**
         *  Tooltip of the button and title of the modal explaining how to pay a deposit by bank transfer
         */
        title: 'Instructions IBAN',
        steps: {
          '1': 'Dans votre e-banking, créez un virement SEPA, ou en Suisse, un paiement national.',
          '2': 'Copiez les détails ci-dessous.',
          '3': "Indiquez bien l'ID de transaction comme communication. Sans lui, nous ne pouvons pas savoir qui a payé.",
          '4': 'Nous ajoutons du temps à votre compte selon le montant exact reçu, converti en CHF le jour de la réception.',
        },
      },
      cash: {
        /**
         * Tooltip of the button and title of the modal explaining how to pay a deposit with cash sent by mail
         */
        title: "Instructions pour l'envoi d'espèces",
        /**
         * Label of the button that prints a page to put in the envelope with the cash, showing our postal address for the envelope's window and the transaction ID
         */
        print: 'Imprimer le bordereau',
        /**
         * Tooltip of the button that prints the slip to put in the envelope with the cash, saying which paper and envelopes it fits
         */
        printTooltip:
          'Pour du papier A4 plié en deux ou en trois, et des enveloppes à fenêtre à gauche ou à droite.',
        steps: {
          '1': 'Mettez dans une enveloppe le montant que vous voulez payer en espèces. Nous acceptons les francs suisses et les euros.',
          '2': "Imprimez le bordereau ci-dessous, ou écrivez l'ID de transaction sur une feuille, et mettez-le dans l'enveloppe. Si l'ID de transaction manque ou est illisible, nous ne pouvons pas savoir qui a payé.",
          '3': "L'enveloppe et son contenu seront détruits. Ne mettez rien d'autre dans l'enveloppe.",
          '4': "Utilisez l'adresse postale ci-dessous pour nous envoyer l'enveloppe. Aucune remise en main propre possible.",
          '5': 'Nous ajoutons du temps à votre compte selon le montant exact reçu, converti en CHF le jour de la réception.',
          '6': 'Nous ne pouvons pas vous donner de reçu pour des espèces.',
        },
      },
      showAgain:
        'Vous pouvez revoir ces instructions sur la page Abonnement, dans vos recharges en attente.',
    },
    depositPendingModal: {
      /**
       * Title of the modal listing the user's automatic top-ups and the ones waiting for a payment
       */
      title: 'Vos recharges',
      /**
       * Shown at the top of the modal listing the user's deposits, above the list
       */
      description:
        "Pour revoir les instructions de paiement, cliquez sur l'icône d'espèces ou de banque correspondante.",
      /**
       * Title of the error shown when a top-up could not be cancelled
       */
      cancelFailed: "Impossible d'annuler la recharge",
    },
    depositEntry: {
      /**
       * Name of a deposit paid once, in the list of the user's deposits
       */
      oneTime: 'Unique',
      /**
       * Name of a top-up paid again at an interval, in the list of the user's top-ups
       */
      recurring: 'Automatique',
      /**
       * Badge on a one-time deposit, where the last day we keep it while no payment arrives is interpolated as {date}
       */
      expires: 'Expire le {date}',
      /**
       * Badge on a recurring deposit, where the day its next payment is due is interpolated as {date}
       */
      next: 'Prochaine le {date}',
      /**
       * Badge on a recurring deposit whose payment did not arrive, where the day it was due is interpolated as {date}
       */
      expired: 'Expirée le {date}',
      /**
       * Tooltip of the button on a Bitcoin deposit that opens its payment page again
       */
      openPaymentPage: 'Ouvrir la page de paiement',
      status: {
        /**
         * Note on a recurring card or TWINT deposit whose renewal charge failed. We try again a few times
         */
        chargeFailed: "Nous n'avons pas pu débiter votre moyen de paiement.",
        /**
         * Note on a recurring bank transfer deposit whose payment did not arrive by its due day
         */
        missed: "Le paiement automatique n'est pas arrivé.",
        /**
         * Note on a deposit whose payment the payment provider is processing
         */
        processing: 'Le paiement est en cours de traitement.',
        /**
         * Note on a one-time bank transfer, cash or Bitcoin deposit whose payment has not arrived yet, or on a recurring bank transfer deposit whose payment is due today
         */
        waiting: "En attente de l'arrivée du paiement.",
        /**
         * Note on a recurring bank transfer deposit whose first payment has not arrived yet
         */
        waitingFirst: "En attente de l'arrivée du premier paiement.",
        /**
         * Note on a one-time deposit through the payment provider whose payment did not complete, such as when the user left the payment page
         */
        notReceived: "Le paiement n'est pas arrivé.",
        /**
         * Note on a recurring deposit through the payment provider whose first payment did not complete, such as when the user left the payment page
         */
        firstNotReceived: "Le premier paiement n'est pas arrivé.",
      },
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'Pour éviter toute perte de données, vous ne pouvez changer votre mot de passe que depuis un appareil de confiance. Reconnectez-vous et cochez "{trust}". {more}',
      /**
       * Tooltip of the link to the naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Changer de mot de passe',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'naito Wallet est gratuit',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: "Gratuit, {forever}. Seule la synchronisation et le partage chiffrés en temps réel vous manquent. Envie de les avoir ? Créez un compte et payez autant de mois que vous voulez, à {price}. Nous vous rappellerons de faire une sauvegarde et vous préviendrons quand une nouvelle version sort. Sinon, c'est le seul message agaçant que vous verrez dans toute l'appli. Maintenant, profitez-en !",
      /**
       * Name of the link to the page explaining naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'pour toujours',
      /**
       * Tooltip of the link to the naito Wallet documentation about commitments
       */
      foreverTooltip: 'Lire les engagements de naito Wallet',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'Créer un compte',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'Essayez naito Wallet sans compte',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        "Vous pouvez utiliser naito Wallet sans compte jusqu'au {date}. Ensuite, créez un compte pour garder vos portefeuilles et les synchroniser entre vos appareils.",
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'Période',
      groups: {
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'Périodes civiles',
        /**
         * Heading of the spans as long as a calendar period but starting on a day the user picks, such as a month from the 25th, in the span selector
         */
        cycles: 'Début personnalisé',
      },
      /**
       * Name of the span covering every moment, which only the records page offers
       */
      allTime: "Tout l'historique",
      /**
       * Name of the span covering the days the user picks, in the span selector
       */
      custom: 'Personnalisée',
      /**
       * Accessible name of the field choosing the first day of a custom span
       */
      from: 'Date de début',
      /**
       * Accessible name of the field choosing the last day of a custom span, which is included
       */
      to: 'Date de fin',
      /**
       * Accessible name of the select next to the span selector choosing the day a span from the group "Periods from a chosen day" starts on: a weekday, a day of the month or a month
       */
      start: 'Commence le',
      /**
       * Option of the select choosing the day of the month a span starts on, where the day is interpolated as {day}. A day past the end of a shorter month starts on its last day
       */
      startDay: 'Jour {day}',
      cycles: {
        /**
         * Name of a span of one week starting on a weekday the user picks in a select next to it, in the span selector
         */
        week: 'Semaine à partir du',
        /**
         * Name of a span of one month starting on a day of the month the user picks in a select next to it, in the span selector
         */
        month: 'Mois à partir du',
        /**
         * Name of a span of three months starting on a month the user picks in a select next to it, in the span selector
         */
        quarter: 'Trimestre à partir de',
        /**
         * Name of a span of six months starting on a month the user picks in a select next to it, in the span selector
         */
        halfyear: 'Semestre à partir de',
        /**
         * Name of a span of twelve months starting on a month the user picks in a select next to it, in the span selector
         */
        year: 'Année à partir de',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'Période précédente',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'Période suivante',
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: 'Jour',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: 'Semaine',
        /**
         * Name of the calendar month as a span the list of records can cover
         */
        month: 'Mois',
        /**
         * Name of the calendar quarter as a span the list of records can cover
         */
        quarter: 'Trimestre',
        /**
         * Name of the calendar year as a span the list of records can cover
         */
        year: 'Année',
      },
      relative: {
        day: {
          /**
           * Shown when the list of records covers the current day
           */
          current: "Aujourd'hui",
          /**
           * Shown when the list of records covers the day before the current one
           */
          previous: 'Hier',
          /**
           * Shown when the list of records covers an earlier day, where how many days back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Il y a {count} jour | Il y a {count} jours',
        },
        week: {
          /**
           * Shown when the list of records covers the current week
           */
          current: 'Cette semaine',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: 'Semaine dernière',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Il y a {count} semaine | Il y a {count} semaines',
        },
        month: {
          /**
           * Shown when the list of records covers the current month
           */
          current: 'Ce mois',
          /**
           * Shown when the list of records covers the month before the current one
           */
          previous: 'Mois dernier',
          /**
           * Shown when the list of records covers an earlier month, where how many months back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Il y a {count} mois | Il y a {count} mois',
        },
        quarter: {
          /**
           * Shown when the list of records covers the current quarter
           */
          current: 'Ce trimestre',
          /**
           * Shown when the list of records covers the quarter before the current one
           */
          previous: 'Trimestre dernier',
          /**
           * Shown when the list of records covers an earlier quarter, where how many quarters back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Il y a {count} trimestre | Il y a {count} trimestres',
        },
        halfyear: {
          /**
           * Shown when the list of records covers the current six months of a span from the group "Periods from a chosen day"
           */
          current: 'Ce semestre',
          /**
           * Shown when the list of records covers the six months before the current ones
           */
          previous: 'Dernier semestre',
          /**
           * Shown when the list of records covers earlier six months, where how many half-years back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Il y a {count} semestre | Il y a {count} semestres',
        },
        year: {
          /**
           * Shown when the list of records covers the current year
           */
          current: 'Cette année',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: 'Année dernière',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'Il y a {count} an | Il y a {count} ans',
        },
      },
    },
    statisticsBalance: {
      /**
       * Title of the chart drawing what the wallet held over the period
       */
      trend: 'Évolution du solde',
      /**
       * Title of the chart drawing what each account held at the end of the period
       */
      perAccount: 'Solde par compte',
      /**
       * Shown in place of the chart drawing what each account held at the end of the period, when the filter leaves no account to draw
       */
      noAccounts: 'Aucun compte à afficher',
    },
    statisticsCashFlow: {
      /**
       * Title of the figures and the chart comparing what came in with what went out over the period
       */
      title: 'Flux de trésorerie',
      /**
       * Label of the money that came in over the period
       */
      income: 'Revenus',
      /**
       * Label of the money that went out over the period
       */
      expense: 'Dépenses',
      /**
       * Title of the chart drawing what came in and what went out over the period, with the difference as a line
       */
      trend: 'Évolution du flux de trésorerie',
      /**
       * Title of the chart comparing the period with the one before it and with the same period a year ago
       */
      comparison: 'Comparaison',
      /**
       * Accessible name of the control choosing which figure the three periods are compared on
       */
      comparedOn: 'Comparer sur',
      compared: {
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what the periods were left with: what came in less what went out
         */
        net: 'Flux de trésorerie',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what came in over the periods
         */
        income: 'Revenus',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what went out over the periods
         */
        expense: 'Dépenses',
      },
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen
       */
      thisPeriod: 'Cette période',
      /**
       * Name of the line of the cash flow comparison chart drawing the period before the one on screen
       */
      lastPeriod: 'Période précédente',
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen, a year earlier
       */
      lastYear: 'Année dernière',
    },
    statisticsExpenses: {
      /**
       * Title of the chart splitting the expenses of the period, which the user can open a category of
       */
      perCategory: 'Dépenses par catégorie',
      /**
       * Accessible name of the control choosing whether the expenses are split by category or by label
       */
      groupedBy: 'Regrouper par',
      grouping: {
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the category each record is filed under
         */
        categories: 'Catégories',
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the labels each record carries
         */
        labels: 'Étiquettes',
      },
      /**
       * Step of the trail back to the whole period, shown before the category the user opened
       */
      everyCategory: 'Toutes les catégories',
      /**
       * Step of the trail back to the whole period, shown before the label the user picked in the expenses chart split by label
       */
      everyLabel: 'Toutes les étiquettes',
      /**
       * Title of the chart drawing what each category spent over the buckets of the period
       */
      stacks: 'Sur la période',
      /**
       * Title of the list of the biggest expenses of the period
       */
      highest: 'Plus grosses dépenses',
      /**
       * Title of the chart drawing the categories that spent the most, each one on its own
       */
      main: 'Principales catégories spécifiques',
      /**
       * Title of the chart comparing what each expense budget spent over the shown period with what it expected
       */
      budgets: 'Budgets',
      /**
       * Bar of the budgets chart holding what the budget's records spent over the shown period
       */
      budgetSpent: 'Dépensé',
      /**
       * Bar of the budgets chart holding what the budget expected over the shown period
       */
      budgetExpected: 'Budgété',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'Aucune dépense sur cette période',
      tip: {
        /**
         * Title of the first step of the tip on the statistics page, pointing at the pie of expenses
         */
        pieTitle: 'Ouvrir une part',
        /**
         * Text of the first step of the tip on the statistics page, on the pie of expenses per category
         */
        pieBody: 'Cliquez sur une part pour voir ses sous-catégories.',
        /**
         * Title of the second step of the tip on the statistics page, pointing at the select switching the pie between categories and labels
         */
        groupingTitle: 'Totaux par étiquette',
        /**
         * Text of the second step of the tip on the statistics page. A record has one category and any number of labels
         */
        groupingBody:
          'Passez le graphique aux étiquettes pour voir le total de chaque étiquette, quelle que soit la catégorie de ses opérations.',
        /**
         * Title of the third step of the tip on the statistics page, pointing at the pie again
         */
        adjustmentsTitle: 'Les ajustements ne sont pas comptés',
        /**
         * Text of the third step of the tip on the statistics page. "Adjustments" is the category of the records the app creates when the user corrects an account's balance
         */
        adjustmentsBody:
          "Les opérations d'ajustement, comme lorsque vous corrigez le solde actuel de vos comptes, ne sont pas comptées dans les statistiques.",
      },
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments and budgets come to until the end of the period ahead, per category
       */
      payments: 'Paiements de la prochaine période',
      /**
       * Figure holding what every planned payment and budget comes to until the end of the period ahead
       */
      plannedTotal: 'Prévu',
      /**
       * Dataset of the payments chart holding what a budget still expects, after its records and planned payments. {name} is the name of the budget
       */
      remaining: '{name}, reste du budget',
      /**
       * Dataset of the payments chart holding records outside any running budget. {name} is the name of the category
       */
      recorded: '{name}, enregistré',
      /**
       * Shown in place of the chart drawing what the planned payments and budgets come to, when nothing is planned or budgeted for the period ahead
       */
      noPayments: 'Rien de prévu ni de budgété pour la prochaine période',
      /**
       * Step of the trail back to every period of the payments chart, shown before the period the user opened
       */
      everyPeriod: 'Toutes les périodes',
      tip: {
        /**
         * Title of the tip on the statistics page, pointing at the chart of the payments expected per period
         */
        paymentsTitle: 'Ouvrir une période',
        /**
         * Text of the tip on the statistics page, on the chart of the payments expected per period
         */
        paymentsBody:
          'Cliquez sur une colonne pour voir ses revenus et dépenses en détail.',
      },
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'Solde en fin de prochaine période',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'Maintenant',
      /**
       * Bar of the chart drawing what the accounts held at the end of the period ahead, once that period is over, holding what they held when it started
       */
      periodStart: 'Début de période',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets bring in until then
       */
      income: 'Revenus prévus',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets take out until then
       */
      expense: 'Dépenses prévues',
      /**
       * Accessible name of the line of the payments chart holding the income minus the expenses of each bar
       */
      net: 'Net',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts would hold once the period ahead is over
       */
      final: 'Fin de période',
    },
    statisticsReports: {
      /**
       * Title of the table holding the figures of what came in and what went out over the period
       */
      cashFlow: 'Flux de trésorerie',
      /**
       * Column of the cash flow table of the reports, holding the records that brought money in
       */
      income: 'Revenus',
      /**
       * Column of the cash flow table of the reports, holding the records that took money out
       */
      expense: 'Dépenses',
      /**
       * Row of the cash flow table of the reports, holding how many records brought money in and how many took it out
       */
      count: 'Opérations',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out per day of the period, which stays a day whatever the period is
       */
      dailyAverage: 'Moyenne par jour',
      /**
       * Row of the cash flow table of the reports, holding what one record bringing money in, and one taking it out, is worth on average
       */
      recordAverage: 'Par opération',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out in total
       */
      total: 'Total',
      /**
       * Figure holding what the period was left with, which is what came in less what went out
       */
      net: 'Flux de trésorerie',
      /**
       * Title of the table holding what each category came to over the period
       */
      book: 'Livre des opérations',
      /**
       * Line of the records book table of the reports, holding what every category comes to
       */
      grandTotal: 'Total',
      /**
       * Tooltip of a category row with subcategories. Tapping the row shows them
       */
      open: 'Afficher ou masquer les sous-catégories',
      /**
       * Shown in the records book table of the reports in place of the income or the expenses side when no category holds anything on it
       */
      noCategories: 'Rien de ce côté',
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: 'Supprimer le compte "{name}" ?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting:
        'Ses opérations et paiements planifiés sont supprimés avec lui.',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'Impossible de supprimer le compte',
    },
    labelFormModal: {
      /**
       * Placeholder of the name field of the label form
       */
      namePlaceholder: 'Travail',
      /**
       * Title of the error notification shown when storing the label fails
       */
      failed: "Impossible d'enregistrer l'étiquette",
    },
    labelPicker: {
      /**
       * Shown in the dropdown of the labels field of the record form when no label has the typed name, before a preview of the label it creates and selects
       */
      create: 'Créer',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: 'Supprimer l\'étiquette "{name}" ?',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'Elle est retirée des opérations, paiements planifiés et budgets auxquels elle était associée.',
      /**
       * Paragraph of the modal warning that deleting the label also deletes the budgets that only counted records with this label. {n} is the number of budgets
       */
      budgets:
        'Le budget qui ne compte que cette étiquette est aussi supprimé. | Les {n} budgets qui ne comptent que cette étiquette sont aussi supprimés.',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: "Impossible de supprimer l'étiquette",
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'Jeanne Dupont',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'Billets de concert',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: "Impossible d'enregistrer la dette",
    },
    debtItem: {
      /**
       * Line under a debt's amount giving what is left once every planned payment on the debt is recorded, interpolated as {amount}
       */
      projected: 'Après planifiés : {amount}',
      /**
       * Line under a debt's amount giving what is left once the planned payments of the next year are recorded, when some planned payments on the debt go on longer. The amount is interpolated as {amount}
       */
      projectedYear: 'Après 1 an : {amount}',
    },
    unlockModal: {
      /**
       * Title of the modal and label of the button that submits the unlock form
       */
      unlock: 'Déverrouiller',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Échec du déverrouillage',
      /**
       * Label of the password field. The username of the locked account is interpolated as {username}
       */
      password: 'Mot de passe pour "{username}"',
      /**
       * Tooltip of the button in the unlock modal that exports every wallet this device holds, for a user who forgot their password. The files hold only what the device downloaded, so some may be incomplete
       */
      recoverTooltip:
        'Mot de passe oublié ? Téléchargez ce que cet appareil détient de vos portefeuilles',
    },
    walletExportAll: {
      /**
       * Label of the button that exports every wallet on this device, once the wallets were exported. The button can't be pressed again
       */
      exported: 'Portefeuilles exportés',
      /**
       * Title of the error notification shown when exporting every wallet on this device fails
       */
      failed: "Échec de l'export des portefeuilles",
      /**
       * Title of the notification shown when the user asks to export every wallet, but this device holds none
       */
      nothing: 'Aucun portefeuille sur cet appareil',
    },
    walletExportListModal: {
      /**
       * Text of the modal listing every wallet, each with a button saving its export file. The modal closes once every wallet was saved
       */
      description: 'Exportez chaque portefeuille dans son propre fichier.',
      /**
       * Button of a row of the wallet list, saving that wallet's export file. Shows a check once saved
       */
      export: 'Exporter',
    },
    settingsDeleteAccountModal: {
      /**
       * Notice at the top of the account deletion modal, proposing to switch to the offline version instead, which keeps the wallets on this device
       */
      offline:
        "Vous voulez supprimer votre compte mais continuer à utiliser l'appli hors ligne ? Passez plutôt à la version hors ligne !",
      /**
       * Title of the modal that confirms deleting the account
       */
      title: 'Supprimer votre compte ?',
      /**
       * Item of the list of warnings in the account deletion modal, saying the deletion can't be undone
       */
      permanent:
        "C'est définitif. Personne ne pourra récupérer votre compte ni ses portefeuilles ensuite.",
      /**
       * Paragraph of the account deletion modal, above the button that exports every wallet. A link to the documentation about portability, named "in another app", is interpolated as {portability}
       */
      backup:
        "Exportez d'abord vos portefeuilles pour en garder une copie. Vous pourrez les réimporter dans un nouveau compte, les utiliser hors ligne ou {portability}.",
      /**
       * Name of the link to the documentation about portability, interpolated in the paragraph of the account deletion modal, which ends with "use them offline or in another app"
       */
      portability: 'dans une autre appli',
      /**
       * Tooltip of the link to the naito Wallet documentation about portability
       */
      portabilityTooltip: 'En savoir plus sur la portabilité de naito Wallet',
      /**
       * Label of the button in the account deletion modal that opens the list of every wallet on this device, to export each to its own file
       */
      export: 'Exporter tous les portefeuilles',
      /**
       * Warning in the account deletion modal after the export, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        "Cet appareil ne détient peut-être pas tout {names} et n'a pas pu télécharger ce qui manque peut-être, les fichiers peuvent donc être incomplets.",
      /**
       * Label of the button that deletes the account
       */
      delete: 'Supprimer mon compte',
    },
    subscriptionOffer: {
      /**
       * Heading of the card presenting the subscription, on the subscription page and on the paywall of the iOS app, saying there is only one plan
       */
      tagline: 'Prix unique',
      /**
       * Shown below the price to indicate that value added tax is included in the price
       */
      note: 'TVA incluse',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying it includes everything the app does without an account
       */
      freeFeatures: 'Toutes les fonctions gratuites',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying the server can't read the user's data and needs no personal details
       */
      zeroTrust: 'Confiance zéro, anonyme',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      e2ee: 'Chiffrement de bout en bout',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      sync: 'Synchronisation en temps réel',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      share: 'Partage de portefeuilles',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying how much data the server stores for the account
       */
      storage: '100 Mo de stockage',
      /**
       * Tooltip of the info icon beside the storage item. The icon links to the documentation explaining why 100 MB is enough storage
       */
      storageDetails: 'Pourquoi 100 Mo suffisent',
    },
    subscriptionStoreOffer: {
      renewal: {
        /**
         * Paragraph under the price of the subscription in the Android app. Google requires that it says the subscription renews automatically and how to cancel it
         */
        google:
          "L'abonnement se renouvelle automatiquement. Vous pouvez le résilier à tout moment dans Google Play.",
        /**
         * Paragraph under the price of the subscription in the iOS app. Apple requires that it says the subscription renews automatically and how to cancel it
         */
        apple:
          "L'abonnement se renouvelle automatiquement. Résiliez-le au moins 24 heures avant la fin de la période en cours dans les réglages de votre appareil.",
      },
      /**
       * Label of the button in the Android and iOS apps that buys the subscription
       */
      subscribe: "S'abonner",
      /**
       * Label of the button in the Android and iOS apps that buys the subscription when it starts with a free trial
       */
      startTrial: "Démarrer l'essai gratuit",
      /**
       * Label of the button in the Android and iOS apps that looks for a subscription the user's Google or Apple account already holds
       */
      restore: 'Restaurer les achats',
      /**
       * Title of the error shown when the price of the subscription could not be loaded from Google Play or the App Store
       */
      productFailed: 'Impossible de charger le prix',
      /**
       * Title of the error shown when buying the subscription through Google Play or the App Store failed
       */
      buyFailed: "Impossible de finaliser l'achat",
      nothingRestored: {
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Google account
         */
        google: 'Aucun abonnement trouvé sur votre compte Google',
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Apple account
         */
        apple: 'Aucun abonnement trouvé sur votre compte Apple',
      },
    },
    subscriptionOfflineModal: {
      /**
       * Title of the modal that deletes the account and keeps its wallets on this device, to use the app without an account
       */
      title: 'Passer à la version hors ligne ?',
    },
    subscriptionOfflineForm: {
      /**
       * Item of the list in the switch to offline modal, saying every wallet on this device stays, shared ones included, as wallets only the user has
       */
      kept: 'Tous les portefeuilles de cet appareil y restent, y compris ceux partagés avec vous, comme des portefeuilles que vous seul·e avez.',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'Votre compte est supprimé. Vos autres appareils de confiance gardent leur propre copie.',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        "Cet appareil ne détient peut-être pas tout {names} et n'a pas pu télécharger ce qui manque peut-être. Passez quand même à la version hors ligne pour garder ce qu'il détient.",
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'Passer à la version hors ligne',
    },
    settingsSupportProof: {
      /**
       * Label of the button opening the window where the user enters a code support gave them in a ticket, to prove the account is theirs
       */
      title: 'Prouver votre compte au support',
      /**
       * Label of the button the user presses after reading the warning about proving the account to support, to show the field for the code
       */
      continue: "J'ai compris, continuer",
      warning: {
        /**
         * Description of the warning above the form proving the account to support. Proving it lets support restore access to the data or refund paid time
         */
        description:
          "Le support de naito.one a seulement besoin de savoir quel compte est le vôtre pour rembourser votre temps payé, ou pour vous laisser télécharger à nouveau vos portefeuilles après l'expiration de votre abonnement. Dans ces cas, il vous donne un code dans votre ticket. Le saisir lie votre compte à ce ticket, vous n'êtes donc plus anonyme, mais le support ne peut toujours pas voir vos portefeuilles. Ne saisissez jamais un code reçu autrement.",
      },
      /**
       * Label of the field where the user types the code support gave them
       */
      code: 'Code du support',
      /**
       * Label of the checkbox the user has to tick before proving the account to support
       */
      understood:
        "Je comprends que cette fonction rompt l'anonymat de mon compte, mais que mes données ne restent lisibles que par moi.",
      /**
       * Label of the button that sends the code to prove the account to support
       */
      submit: 'Prouver que ce compte est le mien',
      /**
       * Notification shown once the code was accepted. Support can now see which account the ticket is about
       */
      proven:
        'La preuve a été envoyée. Demandez à votre agent du support de la vérifier.',
      /**
       * Title of the error notification when the code could not be sent
       */
      failed: "Impossible d'envoyer le code",
    },
    shareApiAccessModal: {
      /**
       * Title of the modal that explains API keys before the user turns API access on
       */
      title: 'Accès API',
      /**
       * Paragraph of the API access modal saying what an API key does
       */
      what: "Avec l'accès API, vous pouvez créer des clés d'API qui permettent à des programmes externes d'interagir avec naito Wallet.",
      /**
       * Paragraph of the API access modal saying that the key is shown once and is as sensitive as the wallets it reaches
       */
      secret:
        "Toute personne détenant une de vos clés d'API peut lire ou modifier les portefeuilles que vous avez sélectionnés. Elle est donc aussi sensible que votre mot de passe !",
      /**
       * Paragraph of the API access modal saying what revoking a key does, and that a wallet's key changing cuts the API key off it
       */
      revoke:
        "Révoquer une clé d'API remplace les clés des portefeuilles que vous possédez et auxquels elle accédait, pour protéger vos données. Quand la clé d'un portefeuille change pour une autre raison, vos clés d'API perdent l'accès à ce portefeuille et vous devez en créer de nouvelles.",
      /**
       * Warning of the API access modal about wallets other users shared with the current user, whose keys only their owner can change
       */
      trust:
        'Si une clé d\'API qui accède à un portefeuille partagé avec vous a fuité, révoquez-la et demandez au propriétaire d\'utiliser "Remplacer la clé" dans la fenêtre de partage du portefeuille. Sinon, les données passées et futures sont en danger.',
      /**
       * Label of the button that closes the API access modal without turning API access on
       */
      leaveOff: 'Laisser désactivé',
      /**
       * Label of the button that turns API access on, in the API access modal
       */
      confirm: 'Activer',
    },
    apiKeyCreateModal: {
      /**
       * Warning in the modal creating an API key, against scammers asking for a key
       */
      warning:
        "Le support de naito Wallet ne vous demandera jamais de créer une clé d'API. N'en créez une que si vous savez ce que vous faites. Ne la donnez jamais à une personne ou un programme en qui vous n'avez pas confiance : elle peut consulter, et éventuellement modifier, tous les portefeuilles que vous avez sélectionnés.",
      /**
       * Title of the modal creating an API key
       */
      title: "Créer une clé d'API",
      /**
       * Label of the field naming an API key
       */
      name: 'Nom',
      /**
       * Hint under the field naming an API key
       */
      nameHint: 'Vous seul·e le voyez, pour distinguer vos clés',
      /**
       * Heading of the list of wallets an API key can reach, in the modal creating one
       */
      wallets: 'Portefeuilles',
      /**
       * Hint under the heading of the wallets an API key can reach. The access level of a wallet can't be higher than the user's own
       */
      walletsHint:
        'Choisissez les portefeuilles que la clé peut consulter ou modifier',
      /**
       * Label of the button that creates the API key
       */
      create: 'Créer',
      /**
       * Title of the error toast when creating an API key failed
       */
      failed: "Impossible de créer la clé d'API",
    },
    apiKeyShownModal: {
      /**
       * Title of the modal showing a newly created API key
       */
      title: "Votre nouvelle clé d'API",
      /**
       * Paragraph of the modal showing a new API key, saying it is never shown again
       */
      once: "Copiez-la maintenant. Vous ne pourrez plus l'afficher une fois la fenêtre fermée.",
    },
    apiKeyWalletBadge: {
      /**
       * Tooltip of the badge of a wallet an API key can read but not change, on the API keys page
       */
      read: 'Cette clé peut consulter le portefeuille, mais pas le modifier',
      /**
       * Tooltip of the badge of a wallet an API key can read and change, on the API keys page
       */
      write: 'Cette clé peut consulter et modifier le portefeuille',
      /**
       * Tooltip of the badge of a wallet an API key can no longer reach, because the wallet's key was replaced, on the API keys page
       */
      lostTooltip:
        'Cette clé a perdu le portefeuille quand sa clé a été remplacée. Créez une nouvelle clé pour y accéder à nouveau',
    },
    apiKeyRevokeModal: {
      /**
       * Title of the modal revoking an API key
       */
      title: "Révoquer la clé d'API",
      /**
       * Paragraph of the revoke modal saying what revoking does
       */
      warning: 'La clé cesse de fonctionner immédiatement.',
      /**
       * Title of the revoke modal when the user turns API access off, which revokes every API key
       */
      allTitle: "Désactiver l'accès API",
      /**
       * Paragraph of the revoke modal when the user turns API access off, saying that every API key is revoked
       */
      allWarning:
        "Toutes vos clés d'API sont révoquées et cessent de fonctionner immédiatement.",
      /**
       * Paragraph of the revoke modal introducing the list of wallets the user owns whose keys are replaced, so a copy of the API key can't open their new rows
       */
      rotates:
        "Nous remplaçons aussi les clés de ces portefeuilles, afin que quiconque connaissait la clé d'API ne puisse pas lire ce que vous ajoutez désormais :",
      /**
       * Paragraph of the revoke modal for an account without paid time, which can't replace wallet keys. The key is only deleted
       */
      unpaid:
        "Sans temps payé, nous ne pouvons pas remplacer les clés des portefeuilles auxquels elle accédait : quiconque l'a copiée peut encore lire leurs nouvelles lignes s'il les obtient par un autre moyen. Nous ne faisons que supprimer la clé.",
      /**
       * Paragraph of the revoke modal introducing the list of wallets others shared with the user, which the API key reached
       */
      shared:
        'Seuls leurs propriétaires peuvent remplacer les clés de ces portefeuilles. Si la clé d\'API a fuité, demandez-leur d\'utiliser "Remplacer la clé" dans la fenêtre de partage de :',
      /**
       * Shown in the revoke modal while the wallets are still loading
       */
      blockedSyncing: 'Chargement de vos portefeuilles…',
      /**
       * Shown in the revoke modal on a device that isn't trusted, which can't change wallet keys
       */
      blockedUntrusted:
        "Changer les clés des portefeuilles exige un appareil de confiance. Révoquez la clé depuis l'un d'eux.",
      /**
       * Shown in the revoke modal while offline
       */
      blockedOffline: 'Vous devez être en ligne pour révoquer une clé.',
      /**
       * Shown in the revoke modal when one of the wallets is being rotated or can't be changed right now
       */
      blockedUnavailable:
        "L'un de ces portefeuilles ne peut pas être modifié pour l'instant. Réessayez quand il sera disponible.",
      /**
       * Progress of the revoke modal while it changes a wallet's key. {name} is the wallet's name, {current} and {total} count the wallets
       */
      rotating: 'Changement de la clé de {name} ({current}/{total})…',
      /**
       * Progress of the revoke modal while it deletes the API keys
       */
      deleting: 'Suppression des clés…',
      /**
       * Label of the button that revokes the API key
       */
      revoke: 'Révoquer',
      /**
       * Label of the button that revokes every API key and turns API access off
       */
      allRevoke: 'Désactiver',
      /**
       * Title of the error toast when revoking failed. Confirming again continues where it stopped
       */
      failed: "Impossible de révoquer la clé d'API",
    },
    settingsBackupModal: {
      android: {
        /**
         * Title of the modal that explains Android backups before the user turns them on, in the Android app
         */
        title: 'Sauvegarde Google',
        /**
         * Paragraph of the Android backup modal saying when Android backs up and how the user gets the data back
         */
        what: 'Android copie les données de cette appli dans votre compte Google environ une fois par jour, quand le téléphone charge en Wi-Fi. Un nouveau téléphone connecté au même compte Google les restaure à sa configuration.',
        /**
         * Paragraph of the Android backup modal saying that Google alone decides how the backup is encrypted, and pointing the user to Google's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          "Google décide comment la sauvegarde est stockée et chiffrée, et qui peut la lire. Lisez son fonctionnement dans {help} avant de l'activer.",
        /**
         * Text of the link to Google's help page about Android backups, in the Android backup modal's encryption paragraph
         */
        help: "les pages d'aide de Google",
        /**
         * Warning of the Android backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          "Vous faites confiance à Google et à votre verrouillage d'écran pour cette copie. Elle n'est pas couverte par nos conditions d'utilisation ni notre politique de confidentialité : celles de Google s'appliquent, et nous ne pouvons ni la voir, ni la supprimer, ni la restaurer.",
        /**
         * Note of the Android backup modal for phones without Google services, such as custom Android versions, which may send backups to another service
         */
        otherServices:
          'Les téléphones sans services Google peuvent sauvegarder vers un autre service, avec le chiffrement propre à ce service.',
      },
      ios: {
        /**
         * Title of the modal that explains iCloud backups before the user turns them on, in the iOS app
         */
        title: 'Sauvegarde iCloud',
        /**
         * Paragraph of the iCloud backup modal saying when iOS backs up and how the user gets the data back. iOS also puts the data in backups made with a computer
         */
        what: 'Votre appareil copie les données de cette appli dans iCloud environ une fois par jour, quand il charge en Wi-Fi écran verrouillé, et dans les sauvegardes faites avec un ordinateur. Un nouvel appareil connecté au même compte Apple les restaure à sa configuration.',
        /**
         * Paragraph of the iCloud backup modal saying that Apple alone decides how the backup is encrypted, and pointing the user to Apple's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          "Apple décide comment la sauvegarde est stockée et chiffrée, et qui peut la lire. Lisez son fonctionnement dans {help} avant de l'activer.",
        /**
         * Text of the link to Apple's help page about iCloud data security, in the iCloud backup modal's encryption paragraph
         */
        help: "les pages d'aide d'Apple",
        /**
         * Warning of the iCloud backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          "Vous faites confiance à Apple et à votre compte Apple pour cette copie. Elle n'est pas couverte par nos conditions d'utilisation ni notre politique de confidentialité : celles d'Apple s'appliquent, et nous ne pouvons ni la voir, ni la supprimer, ni la restaurer.",
      },
      /**
       * Paragraph of the backup modal saying what the backup holds. The app stores wallets on the phone without its own end-to-end encryption, and never stores the password or the keys
       */
      contents:
        'La sauvegarde contient vos portefeuilles tels que cet appareil les stocke, sans le chiffrement de bout en bout de naito Wallet. Elle ne contient ni votre mot de passe ni vos clés, vous avez donc encore besoin de votre mot de passe pour déverrouiller votre compte après la restauration.',
      /**
       * Button of the backup modal that turns backups on
       */
      confirm: 'Activer les sauvegardes',
    },
    settingsPreferences: {
      /**
       * Title of the menu section that allows setting display preferences for the current device
       */
      preferences: 'Préférences',
      /**
       * Label of the setting that blurs every amount the app shows, so nobody next to the user can read them
       */
      hideAmounts: 'Masquer les montants',
      backup: {
        /**
         * Label of the setting, in the Android app, that lets Android copy the app's data to the user's Google account, so a new phone can restore it. Turning it on opens a modal explaining it first
         */
        android: 'Sauvegarde Google',
        /**
         * Label of the setting, in the iOS app, that lets iOS copy the app's data to the user's iCloud, so a new iPhone or iPad can restore it. Turning it on opens a modal explaining it first
         */
        ios: 'Sauvegarde iCloud',
      },
      /**
       * Label of the setting that sets the locale used specifically to display numbers
       */
      numberLocale: 'Format des nombres',
      /**
       * Option of the number locale preference that formats numbers like the interface language does
       */
      defaultNumberLocale: 'Par défaut',
    },
    depositModal: {
      /**
       * Label of the field in the top-up modal choosing between a one-time and an automatic top-up
       */
      type: 'Type',
      oneTime: {
        /**
         * Option of the deposit type field for a single payment
         */
        label: 'Recharge unique',
        /**
         * Shown under the option of the deposit type field for a single payment
         */
        description:
          'Payez autant de mois que vous voulez. Rien ne se renouvelle.',
      },
      recurring: {
        /**
         * Option of the deposit type field for a payment repeated automatically
         */
        label: 'Recharge automatique',
        /**
         * Shown under the option of the deposit type field for a payment repeated automatically
         */
        description: "Repaie à l'intervalle choisi. Annulable à tout moment.",
      },
      /**
       * Label of the field in the deposit modal where the user enters how much to pay for a one-time deposit
       */
      amount: 'Montant',
      /**
       * Label of the select in the deposit modal choosing how many months pass between the payments of a recurring deposit
       */
      interval: 'Intervalle',
      /**
       * Shown under the amount of a one-time deposit, above the day the paid time will end after the deposit. The time the amount pays for, such as "3 months", is interpolated as {added}
       */
      newExpiration: "+{added}, payé jusqu'au :",
      /**
       * Shown under the interval of a recurring deposit, above the amount each payment charges. The day of the second payment is interpolated as {date}
       */
      amountBilled: 'Facturé maintenant, prochain le {date} :',
      method: {
        /**
         * Label of the field in the deposit modal choosing how to pay
         */
        title: 'Moyen de paiement',
        iban: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'IBAN',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Payez vers un IBAN par virement SEPA',
        },
        twint: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'TWINT',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Payez avec TWINT en Suisse',
        },
        visa: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Visa',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Payer avec Visa',
        },
        mastercard: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Payer avec Mastercard',
        },
        'american-express': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'American Express',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Payer avec American Express',
        },
        alipay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Alipay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Payer avec Alipay',
        },
        'wechat-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'WeChat Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Payer avec WeChat Pay',
        },
        btcpay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'BTCPay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Payez en crypto avec Bitcoin',
        },
        cash: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'Espèces par courrier',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Envoyez-nous des espèces en CHF ou EUR par la poste',
        },
      },
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when it can't make automatic top-ups
       */
      noRecurring: 'Ne gère pas les recharges automatiques',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when the amount is below the minimum it takes because of its fees. The minimum, such as "CHF 10.00", is interpolated as {min}
       */
      hasMinimum: 'Minimum de {min} à cause des frais',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when this server isn't set up to take it
       */
      unavailable: 'Indisponible',
      acceptTerms: {
        /**
         * Label of the checkbox in the deposit modal accepting the Payment Policy and giving up the EU right of withdrawal. We credit the payment as soon as it arrives, so the user can't withdraw afterwards
         *
         * A link to the Payment Policy, named "payment terms", is interpolated as {terms}
         */
        base: "J'accepte les {terms}, et demande que mon paiement soit crédité immédiatement, ce qui met fin à mon droit de rétractation",
        /**
         * Name of the link to the Payment Policy, interpolated in the label of the deposit modal checkbox that starts with "I accept the payment terms"
         */
        terms: 'conditions de paiement',
      },
      /**
       * Label of the button that starts the deposit, where the name of the selected payment method is interpolated as {method}
       */
      proceed: 'Continuer avec {method}',
      /**
       * Title of the error notification shown when starting a deposit failed
       */
      payFailed: 'Impossible de lancer le paiement',
      /**
       * Shown full screen while the browser loads the payment provider's page
       */
      redirecting: 'Redirection vers la page de paiement…',
    },
    depositResult: {
      /**
       * Shown when coming back from the payment provider after the payment failed or the user cancelled it
       */
      failed: "Le paiement a échoué ou a été annulé. Rien n'a été débité.",
      /**
       * Shown while waiting for the payment provider to confirm the payment
       */
      waiting: 'En attente de la confirmation du paiement…',
      /**
       * Shown once the payment was added to the account
       */
      credited: 'Paiement reçu. Merci !',
      /**
       * Shown when the payment provider didn't confirm the payment within two minutes
       */
      timeout:
        "Le paiement n'est pas encore confirmé. S'il a abouti, il apparaîtra plus tard sur votre compte.",
      /**
       * Shown when we couldn't check whether the payment arrived, for example because the server was unreachable. The payment itself may have gone through
       */
      error:
        "Nous n'avons pas pu vérifier le paiement. S'il a abouti, il apparaîtra plus tard sur votre compte.",
      /**
       * Shown when coming back from the Bitcoin payment page. We credit the payment once the Bitcoin network confirms it, which usually takes up to an hour
       */
      btcpay:
        "Votre paiement apparaîtra sur votre compte quand le réseau Bitcoin l'aura confirmé, en général en moins d'une heure.",
      /**
       * Label of the button that opens the print dialog, where the user can save the payment confirmation as a PDF
       */
      save: 'Enregistrer en PDF',
      receipt: {
        /**
         * Shown under the notice when the app couldn't confirm a payment made on a payment provider's page, such as by card or TWINT. {support} is a link to the support form, with the text of `support`
         */
        base: "Pour des raisons techniques, vous ne pourrez pas obtenir de reçu plus tard dans l'appli. Si vous en avez besoin, demandez à {support}.",
        /**
         * Text of the link to the support form, inside `base`
         */
        support: 'notre support',
      },
      /**
       * Title of the printed payment confirmation
       */
      printName: 'Confirmation de paiement naito Wallet',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'Confirmation de paiement naito Wallet {date}',
    },
    depositConfirmation: {
      /**
       * Label of the code identifying the payment, shown on the payment confirmation
       */
      transactionId: 'ID de transaction',
      /**
       * Label of the date and time the payment was received
       */
      date: 'Date',
      /**
       * Label of the amount paid, in Swiss Francs
       */
      amount: 'Montant',
      /**
       * Label of the price of one month of subscription when the user paid
       */
      monthlyPrice: 'Prix par mois',
      /**
       * Label of how much subscription time the payment adds, such as "3 months"
       */
      time: 'Temps payé',
      /**
       * Label of how often an automatic top-up charges the user again
       */
      renews: 'Renouvellement',
      /**
       * How often an automatic top-up charges the user again. {interval} is a duration, such as "3 months"
       */
      renewsEvery: 'Tous les {interval}',
      /**
       * Label of the dates the payment pays for
       */
      period: 'Période payée',
      /**
       * The dates the payment pays for. {from} and {to} are dates
       */
      periodRange: 'Du {from} au {to}',
      /**
       * Label of who received the payment: name, postal address and email
       */
      payee: 'Payé à',
    },
  },
  iosShortcuts: {
    addPayment: {
      /**
       * Name of the Shortcuts action that records a payment without opening the app, typically run by an automation when the user pays with a card in Apple Wallet
       */
      title: 'Ajouter un paiement',
      /**
       * Description of the Shortcuts action that records a payment without opening the app
       */
      description:
        "Enregistre un paiement dans naito Wallet sans ouvrir l'appli.",
    },
    reviewPayment: {
      /**
       * Name of the Shortcuts action that opens the app with a new record filled in from a payment, for the user to check and save
       */
      title: 'Vérifier le paiement',
      /**
       * Description of the Shortcuts action that opens the app with a new record filled in from a payment
       */
      description:
        'Ouvre naito Wallet avec votre paiement prérempli, à modifier ou valider.',
    },
    parameters: {
      /**
       * Label of the Shortcuts actions' field for the amount paid
       */
      amount: 'Montant',
      /**
       * Label of the Shortcuts actions' field for the currency of the amount paid
       */
      currency: 'Devise',
      /**
       * Label of the Shortcuts actions' field for the shop or person paid
       */
      merchant: 'Commerçant',
      /**
       * Label of the Shortcuts actions' field for the name of the card paid with, as Apple Wallet gives it
       */
      card: 'Carte',
      /**
       * Label of the Shortcuts actions' field for the app account the payment is recorded in. Also the name Shortcuts gives to this kind of value
       */
      account: 'Compte',
    },
    accounts: {
      /**
       * Choice of the account field that lets the user pick the account in the app instead
       */
      other: 'Autre',
      /**
       * Name shown for an account an automation was set up with, which the app no longer lists, for example because it was deleted
       */
      unknown: 'Compte inconnu',
    },
  },
} as const
