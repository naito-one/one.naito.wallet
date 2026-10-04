export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'Local-First- und E2EE-App für persönliche Finanzen',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'Darf nicht leer sein',
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'Muss angekreuzt sein',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: 'Muss mit „{field}“ übereinstimmen',
  },
  general: {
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
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'Anmelden',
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
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Abbrechen',
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: 'Schliessen',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: 'Teilen',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: 'Entziehen',
    /**
     * Label of every button that deletes a wallet the current user owns, for everyone it was shared with: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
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
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'Ich habe mein Passwort vergessen :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Konto erstellen',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Offline ohne Konto nutzen',
    },
    signup: {
      /**
       * Title of the signup page, also shown above the signup form and as a label of the form submit button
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
        generate: 'Neuen generieren',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'Wird generiert...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Ich habe {manual} gelesen und verstehe die Folgen eines vergessenen Passworts',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'das Handbuch',
          /**
           * Tooltip of the link to the Naito Wallet user manual in the signup form
           */
          manualTooltip: 'Das Handbuch von Naito Wallet lesen',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Ich verstehe, dass Naito One mich über mein Konto nicht über rechtliche Änderungen informieren kann, und ich übernehme die volle Verantwortung, mich über einen der {channels} auf dem Laufenden zu halten',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: 'öffentlichen Kanäle',
          /**
           * Tooltip of the link to the page listing public channels of Naito Wallet in the signup form
           */
          channelsTooltip:
            'Wege ansehen, um rechtliche und Produktneuigkeiten von Naito Wallet zu verfolgen',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Bestehendes Konto verwenden',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'Start',
      /**
       * Label of the button to create a new wallet on the home page
       */
      create: 'Wallet erstellen',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'Ein leeres Wallet erstellen, das nur Sie lesen können',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Geteiltes Wallet',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (Kopie)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'Duplizieren fehlgeschlagen',
      /**
       * Title of the success notification shown when keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      offlineSuccess:
        'Synchronisiert „{name}“ immer, damit es vollständig offline verfügbar ist',
      /**
       * Title of the success notification shown when no longer keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      notOfflineSuccess:
        'Synchronisiert „{name}“ nur bei Nutzung. Offline können einige Daten fehlen',
      /**
       * Title of the error notification shown when keeping a wallet available offline, or no longer doing so, could not be stored
       */
      offlineFailed: 'Ändern der Offline-Verfügbarkeit fehlgeschlagen',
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
        title: 'Ihr Begrüssungslink',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'Erstellen Sie einen Link zum Teilen, damit andere Ihre Identität verifizieren und Wallets mit Ihnen teilen können',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'Spitzname',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'Link holen',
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
        description: 'Personen, deren Identität Sie bereits verifiziert haben',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'Noch niemand. Öffnen Sie den Begrüssungslink einer Person, um sie hinzuzufügen, oder scannen Sie unten ihren QR-Code.',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Person per QR-Code hinzufügen',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'Die Kamera öffnen, um den Begrüssungs-QR-Code einer Person vor Ort zu scannen',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Begrüssung',
      /**
       * Shown under the title when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'Sie haben diese Person bereits verifiziert',
      /**
       * Shown under the title when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'Eine Person stellt sich vor als: „{nickname}“',
      /**
       * Shown under the title when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'Eine Person, die Sie bereits verifiziert haben, stellt sich vor als: „{nickname}“',
      /**
       * Shown under the title when the greeting link cannot be read
       */
      damaged: 'Dieser Begrüssungslink ist unvollständig oder beschädigt',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'Bisheriger Eintrag für dieselbe Person',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'Ihr Spitzname für diese Person',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'Ihr neuer Spitzname für diese Person',
      /**
       * Label of the button that stores a new known user
       */
      add: 'Zu bekannten Personen hinzufügen',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip:
        'Diese Person verifizieren und zu Ihren bekannten Personen hinzufügen',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'Eintrag aktualisieren',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip:
        'Die neuen Schlüssel dieser Person verifizieren und ihren Eintrag ersetzen',
      /**
       * Label of the button that returns to the share page
       */
      back: 'Zurück',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'Person verifiziert',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription:
        'Spitzname: „{nickname}“ (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'Verifizierung fehlgeschlagen',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'Einstellungen',
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'Passwort ändern',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'Das Ändern Ihres Passworts verschlüsselt alle Ihre Wallets neu. Sie müssen allen, die ein Wallet mit Ihnen teilen, einen neuen Begrüssungslink senden, damit sie den Zugriff wiederherstellen können',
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
            'Ich verstehe, dass ich bei Verlust dieses Geräts während des Passwortwechsels den Zugriff auf alle meine Daten verliere, selbst wenn ich mich an meine Passwörter erinnere, es sei denn, ein anderes vertrauenswürdiges Gerät hält die Daten offline. Ein unterbrochener Wechsel kann immer fortgesetzt werden.',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'Das Ändern Ihres Passworts braucht eine Sitzung auf einem vertrauenswürdigen Gerät. Melden Sie sich erneut an und vertrauen Sie diesem Gerät.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'Ein Wallet erhält gerade einen neuen Schlüssel. Warten Sie, bis das abgeschlossen ist, bevor Sie Ihr Passwort ändern.',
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
        rotating: '„{name}“ erhält einen neuen Schlüssel...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'Passwort geändert',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'Ändern Ihres Passworts fehlgeschlagen',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'Ihren Wallets neue Schlüssel zu geben ist fehlgeschlagen, wird erneut versucht',
        confirm: {
          /**
           * Title of the modal asking the user to confirm who keeps access to the wallets they own
           */
          title: 'Wer behält den Zugriff?',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'Alle, die Sie angekreuzt lassen, erhalten wieder Zugriff auf Ihre Wallets unter Ihren neuen Schlüsseln. Prüfen Sie Version und Verifizierungsdatum jeder Person. Ist eine davon nicht die Version, die Sie verifiziert haben, wählen Sie sie ab: Sie verlieren den Zugriff, und Sie können sie später wieder mit einem Begrüssungslink verifizieren und das Wallet erneut mit ihnen teilen. {more}',
          /**
           * Name of the link to the page explaining what the server can and cannot do
           *
           * Content interpolated in the string above as a link
           */
          more: 'Mehr erfahren',
          /**
           * Tooltip of the link to the Naito Wallet documentation about what the server can and cannot do
           *
           * Check official documentation name in the corresponding language
           */
          moreTooltip: 'Bedrohungsmodell',
          /**
           * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
           */
          wallet: 'Wallet „{name}“',
        },
      },
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'Abmelden?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'Beim Abmelden werden alle Wallets, Buchungen und ausstehenden Änderungen von diesem Gerät gelöscht. Beim nächsten Anmelden ist nur noch verfügbar, was mit dem Server synchronisiert wurde.',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'Ein Wallet erhält auf diesem Gerät gerade einen neuen Schlüssel. Jetzt abzumelden würde es beschädigen. Wiederherstellen liesse es sich nur mit einem anderen vertrauenswürdigen Gerät, das eine vollständige Kopie dieses Wallets hat.',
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
        'Sie haben keinen Zugriff mehr auf {count} Wallet, das noch auf diesem Gerät gespeichert ist, und es wird verloren gehen. Duplizieren Sie es zuerst, um es zu behalten. | Sie haben keinen Zugriff mehr auf {count} Wallets, die noch auf diesem Gerät gespeichert sind, und sie werden verloren gehen. Duplizieren Sie sie zuerst, um sie zu behalten.',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'Schlüsselwechsel läuft...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'Der Schlüsselwechsel wurde unterbrochen',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'Sie haben keinen Zugriff mehr auf dieses Wallet',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Schlüsselwechsel läuft auf einem anderen Gerät...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'Geteilt von jemandem, den Sie nicht verifiziert haben. Öffnen Sie einen Begrüssungslink von dieser Person, um es zu nutzen',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'Die Schlüssel der teilenden Person haben sich geändert. Verifizieren Sie ihre Identität erneut mit einem neuen Begrüssungslink, um dieses Wallet zu nutzen',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          'Senden Sie der teilenden Person einen neuen Begrüssungslink, damit sie Ihre neue Identität verifizieren kann',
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
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: 'Den Schlüsselwechsel fortsetzen',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: 'Umbenennen',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'Duplizieren',
        /**
         * Tooltip of the checkbox on a wallet row that keeps every row of that wallet downloaded on this device
         */
        offline:
          'Immer synchronisieren, damit es vollständig offline verfügbar ist. Nutzt mehr Speicherplatz, Netzwerk und Akku',
        /**
         * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: 'Weitere Aktionen',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'Von „{nickname}“ mit Ihnen geteilt',
    },
    walletCreateModal: {
      /**
       * Title of the modal that creates a wallet
       */
      title: 'Wallet erstellen',
      /**
       * Label of the wallet name field, in the modals that create and rename a wallet
       */
      name: 'Name',
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Erstellen',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'Erstellen des Wallets fehlgeschlagen',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Wallet umbenennen',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Speichern',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'Umbenennen des Wallets fehlgeschlagen',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy a fork would make is incomplete
       */
      title: 'Unvollständiges Wallet duplizieren?',
      /**
       * Paragraph of the fork modal explaining that this device doesn't hold the whole wallet, whose name is interpolated as {name}, so the fork might be incomplete
       */
      incomplete:
        'Dieses Gerät hat nicht die vollständige Kopie von „{name}“ und kann den Rest nicht herunterladen, daher wird die Duplizierung unvollständig sein. Daran können Sie nichts ändern.',
      /**
       * Label of the button that forks the wallet despite the copy being incomplete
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
        'Fügen Sie zuerst jemanden mit dessen Begrüssungslink zu Ihren bekannten Personen hinzu.',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: 'Dieser Person den gewählten Zugriff auf das Wallet geben',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'Dieser Person den Zugriff auf das Wallet entziehen',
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
        '„{name}“ zu löschen entfernt es mit allem darin von diesem Gerät.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'Alle Personen, mit denen Sie es geteilt haben, verlieren es ebenfalls und erhalten keine Änderungen mehr von Ihnen. Wer schon eine Kopie auf dem Gerät hat, kann sie behalten, und dagegen lässt sich nichts machen.',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'Sie entfernen nur Ihren eigenen Zugriff auf „{name}“. Die Person, der es gehört, behält es und kann es erneut mit Ihnen teilen.',
      /**
       * Tooltip of the button that confirms deleting the wallet
       */
      deleteTooltip: 'Dieses Wallet für alle löschen, mit denen es geteilt ist',
      /**
       * Tooltip of the button that confirms giving up the current user's own access to the wallet
       */
      leaveTooltip: 'Ihren eigenen Zugriff auf dieses Wallet entfernen',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'Löschen fehlgeschlagen',
    },
    walletRevokeModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      title: 'Zugriff entziehen',
      /**
       * Paragraph of the revoke modal explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'Alle Personen, die Sie abwählen, verlieren den Zugriff auf „{name}“, das einen neuen Schlüssel erhält. Sie behalten die Kopie, die schon auf ihrem Gerät liegt, und erhalten keine weitere Änderung.',
      /**
       * Paragraph of the revoke modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Prüfen Sie Version und Verifizierungsdatum aller Personen, die den Zugriff behalten. Ist eine davon nicht die Version, die Sie verifiziert haben, brechen Sie ab und verifizieren Sie diese Person vor dem Entziehen erneut mit einem Begrüssungslink.',
      /**
       * Shown under the name of each known user in the revoke modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'Version {version}, verifiziert am {verifiedAt}',
      /**
       * Shown in place of the version or the verification date of a known user the current user no longer has
       */
      unknown: '?',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'Allen den Zugriff entziehen, die Sie abgewählt haben',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failed: 'Entziehen fehlgeschlagen',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: 'Den Schlüsselwechsel fortsetzen?',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'Der Schlüsselwechsel von „{name}“ wurde auf diesem Gerät von einer inzwischen beendeten Sitzung gestartet, und seine Daten warten hier. Setzen Sie ihn nur fort, wenn Sie ihn auf diesem Gerät gestartet haben. Wechselt gerade ein anderes Gerät den Schlüssel, blockiert ein Fortsetzen hier diesen Wechsel.',
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: 'Fortsetzen',
      /**
       * Tooltip of the button that confirms continuing the key rotation
       */
      continueTooltip: 'Den Schlüsselwechsel auf diesem Gerät fortsetzen',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: 'Fortsetzen des Schlüsselwechsels fehlgeschlagen',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale:
        'Die Identität dieser Person hat sich seit Ihrer letzten Verifizierung geändert',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'Serverzugriff ist nötig, um Benutzeridentitäten zu prüfen',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'Der Spitzname, den Sie zuletzt für diese Person gewählt haben. Stimmt er nicht, stimmt etwas nicht.',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'Diese Zahl steigt jedes Mal, wenn Sie diese Person erneut verifizieren. Sinkt sie jemals, stimmt etwas nicht.',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'Das Datum, an dem Sie diese Version dieser Person verifiziert haben. Stimmt es nicht, stimmt etwas nicht.',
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
        '„{nickname}“ zu vergessen entfernt diese Person aus Ihren bekannten Personen. Sie können keine Wallets mehr mit ihr teilen, und die Wallets, die sie mit Ihnen geteilt hat, lassen sich nicht mehr nutzen, bis Sie sie mit einem neuen Begrüssungslink erneut verifizieren.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'Jedes Wallet, das Sie mit „{nickname}“ geteilt haben, erhält zuerst einen neuen Schlüssel, damit ihr Zugriff endet, bevor Sie sie vergessen. Sie behalten die Kopie, die schon auf ihrem Gerät liegt, und erhalten keine weitere Änderung. Das dauert länger, je mehr diese Wallets enthalten, also lassen Sie dies offen, bis es fertig ist.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'Prüfen Sie Version und Verifizierungsdatum aller Personen, die den Zugriff behalten. Ist eine davon nicht die Version, die Sie verifiziert haben, brechen Sie ab und verifizieren Sie diese Person erneut mit einem Begrüssungslink, bevor Sie diese Person vergessen. {more}',
      /**
       * Name of the link to the page explaining what the server can and cannot do
       *
       * Content interpolated in the string above as a link
       */
      more: 'Mehr erfahren',
      /**
       * Tooltip of the link to the Naito Wallet documentation about what the server can and cannot do
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Bedrohungsmodell',
      /**
       * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
       */
      wallet: 'Wallet „{name}“',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'Die Wallets, die „{nickname}“ mit Ihnen geteilt hat, bleiben auf diesem Gerät und werden unbenutzbar, bis Sie sie erneut mit einem neuen Begrüssungslink verifizieren. Ihre Schlüssel gehören ihnen, daher kann das Vergessen ihren Zugriff nicht entziehen. Wählen Sie stattdessen die aus, die Sie von diesem Gerät entfernen möchten.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'Ihren Zugriff aufgeben und es von diesem Gerät entfernen',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'Ihre Wallets werden noch heruntergeladen. Warten Sie, bis das abgeschlossen ist, damit kein mit dieser Person geteiltes Wallet übersehen wird.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Ihren Wallets neue Schlüssel zu geben braucht eine Sitzung auf einem vertrauenswürdigen Gerät. Melden Sie sich erneut an und vertrauen Sie diesem Gerät, um diese Person zu vergessen.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Ihren Wallets neue Schlüssel zu geben braucht den Server. Das Vergessen dieser Person funktioniert wieder, sobald Sie wieder online sind.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'Eines der Wallets, die Sie mit dieser Person geteilt haben, kann gerade nicht geändert werden. Prüfen Sie Ihre Wallets auf der Startseite und versuchen Sie es erneut.',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '„{name}“ erhält einen neuen Schlüssel, {current} von {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '„{name}“ wird von diesem Gerät entfernt',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '„{nickname}“ wird vergessen',
      /**
       * Shown beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '{count} Änderungen warten auf den Upload',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed:
        'Vergessen dieser Person fehlgeschlagen, sie ist weiterhin eine bekannte Person.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip: 'Diese Person aus Ihren bekannten Personen entfernen',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'Ihr Begrüssungslink',
      /**
       * Paragraph of the greeting link modal explaining how to hand the link over
       */
      description:
        'Lassen Sie die Person, der Sie vertrauen, diesen QR-Code persönlich scannen, oder senden Sie ihr den Link unten über einen sicheren Kanal.',
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'Link kopieren',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'Den Begrüssungslink in die Zwischenablage kopieren',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'Begrüssungslink kopiert',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'Bei Ihrem Konto anmelden',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'Von Ihrem Konto auf diesem Gerät abmelden',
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
       * Base text in which the content below is interpolated as a link
       */
      base: 'Nehmen Sie Begrüssungen nur von Personen an, die Sie kennen, und nur über sichere Kanäle. {more}',
      /**
       * Name of the link to the page explaining what a secure channel is
       *
       * Content interpolated in the string above as a link
       */
      more: 'Mehr erfahren',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Ein Wallet sicher teilen: Sichere Kanäle',
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * Base text in which the label of the login page's trust checkbox is interpolated as {trust}, and the content below as a link
       */
      base: 'Um Datenverlust zu verhindern, können Sie Ihr Passwort nur von einem vertrauenswürdigen Gerät aus ändern. Melden Sie sich erneut an und kreuzen Sie „{trust}“ an. {more}',
      /**
       * Name of the link to the page explaining what a trusted device is
       *
       * Content interpolated in the string above as a link
       */
      more: 'Mehr erfahren',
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
      title: 'Hinweis zur kostenlosen Offline-Version',
      /**
       * Body of the offline notice
       *
       * Base text in which the two contents below are interpolated as links
       */
      base: 'Sie nutzen die Offline-Version von Naito Wallet, die {source} ist und für immer bleibt. Keine Funktion fehlt oder ist eingeschränkt, ausser dass Sie Ihre Wallets nicht synchronisieren und teilen können. Wenn Sie Echtzeit-Synchronisierung mit Ende-zu-Ende-Verschlüsselung aktivieren und die Menschen hinter Naito Wallet unterstützen möchten, denken Sie über {account} nach!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments
       *
       * Content interpolated in the string above as a link
       */
      source: 'kostenlos und Open Source',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      sourceTooltip: 'Die Verpflichtungen von Naito Wallet lesen',
      /**
       * Name of the link to the signup page
       *
       * Content interpolated in the base string as a link
       */
      account: 'ein Konto zu erstellen',
      /**
       * Tooltip of the link to the signup page
       */
      accountTooltip:
        'Ein Konto erstellen, um Ihre Wallets zu synchronisieren und zu teilen',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'Konto „{username}“ entsperren',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'Entsperren',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Entsperren fehlgeschlagen',
    },
  },
} as const
