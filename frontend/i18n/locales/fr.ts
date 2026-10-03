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
     * Label of every button that deletes a wallet the current user owns, for everyone it was shared with: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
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
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'Peut lire',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Peut écrire',
    },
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
          /**
           * Tooltip of the link to the Naito Wallet user manual in the signup form
           */
          manualTooltip: 'Lire le manuel de Naito Wallet',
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
          /**
           * Tooltip of the link to the page listing public channels of Naito Wallet in the signup form
           */
          channelsTooltip:
            'Voir comment suivre les mises à jour légales et produit de Naito Wallet',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Utiliser un compte existant',
    },
    index: {
      /**
       * Title of the page, shown as tooltip in the nav
       */
      index: 'Accueil',
      /**
       * Label of the button to create a new wallet on the home page
       */
      create: 'Créer un portefeuille',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'Créer un portefeuille vide que vous seul pouvez lire',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Portefeuille partagé',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (copie)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'Échec de la duplication',
    },
    share: {
      /**
       * Title of the page, shown as tooltip in the nav
       */
      share: 'Partager',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'Votre lien de présentation',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          "Générez un lien à partager pour que d'autres vérifient votre identité et partagent des portefeuilles avec vous",
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'Surnom',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'Obtenir le lien',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip:
          'Créer un lien et un QR code qui vous présentent sous ce surnom',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'Personnes connues',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: "Les personnes dont vous avez déjà vérifié l'identité",
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          "Personne pour l'instant. Ouvrez le lien de présentation de quelqu'un pour l'ajouter, ou scannez son QR code ci-dessous.",
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Ajouter depuis un QR code',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          "Ouvrir la caméra pour scanner le QR code de présentation de quelqu'un près de vous",
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Présentation',
      /**
       * Shown under the title when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'Vous avez déjà vérifié cette personne',
      /**
       * Shown under the title when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: "Quelqu'un se présente sous le nom : « {nickname} »",
      /**
       * Shown under the title when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'Une personne que vous avez déjà vérifiée se présente sous le nom : « {nickname} »',
      /**
       * Shown under the title when the greeting link cannot be read
       */
      damaged: 'Ce lien de présentation est incomplet ou abîmé',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'Entrée précédente pour la même personne',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'Votre surnom pour cette personne',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'Votre nouveau surnom pour cette personne',
      /**
       * Label of the button that stores a new known user
       */
      add: 'Ajouter aux personnes connues',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip:
        "Vérifier cette personne et l'ajouter à vos personnes connues",
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: "Mettre à jour l'entrée",
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip:
        'Vérifier les nouvelles clés de cette personne et remplacer son entrée',
      /**
       * Label of the button that returns to the share page
       */
      back: 'Retour',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'Identité vérifiée',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription:
        'Surnom : « {nickname} » (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'Échec de la vérification',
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
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'Rotation de clé en cours...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'La rotation de clé a été interrompue',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: "Vous n'avez plus accès à ce portefeuille",
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Rotation de clé en cours sur un autre appareil...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          "Partagé par quelqu'un que vous n'avez pas vérifié. Ouvrez un lien de présentation de sa part pour l'utiliser",
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          "Les clés de la personne qui l'a partagé ont changé. Vérifiez son identité à nouveau avec un nouveau lien de présentation pour utiliser ce portefeuille",
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          "Envoyez un nouveau lien de présentation à la personne qui l'a partagé, pour qu'elle vérifie votre nouvelle identité",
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
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: 'Continuer la rotation',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: 'Renommer',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'Dupliquer',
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
      title: 'Créer un portefeuille',
      /**
       * Label of the wallet name field, in the modals that create and rename a wallet
       */
      name: 'Nom',
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Créer',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'Échec de la création du portefeuille',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Renommer le portefeuille',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Enregistrer',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'Échec du renommage du portefeuille',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'Partager {name}',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: 'Personne connue',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname} (version {version})',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers:
        "Ajoutez d'abord quelqu'un à vos personnes connues avec son lien de présentation.",
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: "Donner à cette personne l'accès choisi au portefeuille",
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'Retirer à cette personne son accès au portefeuille',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'Échec du partage',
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
        "Supprimer « {name} » le retire de cet appareil, avec tout ce qu'il contient.",
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        "Toutes les personnes avec qui vous l'avez partagé le perdent aussi et ne reçoivent plus vos modifications. Celles qui en ont déjà une copie sur leur appareil peuvent décider de la garder, et il n'y a rien à faire contre ça.",
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'Vous retirez seulement votre propre accès à « {name} ». La personne qui le possède le garde et peut le partager à nouveau avec vous.',
      /**
       * Tooltip of the button that confirms deleting the wallet
       */
      deleteTooltip:
        'Supprimer ce portefeuille pour toutes les personnes avec qui il est partagé',
      /**
       * Tooltip of the button that confirms giving up the current user's own access to the wallet
       */
      leaveTooltip: 'Retirer votre propre accès à ce portefeuille',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'Échec de la suppression',
    },
    walletRevokeModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      title: "Révoquer l'accès",
      /**
       * Paragraph of the revoke modal explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      warning:
        "Toute personne que vous décochez perd l'accès à {name}, qui reçoit une nouvelle clé. Elle garde la copie déjà présente sur son appareil et ne reçoit plus aucune modification.",
      /**
       * Paragraph of the revoke modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        "Vérifiez la version et la date de vérification de chaque personne qui garde l'accès. Si l'une d'elles n'est pas la version que vous avez vérifiée, annulez et vérifiez-la à nouveau avec un lien de présentation avant de révoquer.",
      /**
       * Shown under the name of each known user in the revoke modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'Version {version}, vérifiée le {verifiedAt}',
      /**
       * Shown in place of the version or the verification date of a known user the current user no longer has
       */
      unknown: '?',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip:
        "Retirer l'accès à toutes les personnes que vous avez décochées",
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failed: 'Échec de la révocation',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: 'Continuer la rotation de clé ?',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        "La rotation de clé de {name} a été lancée sur cet appareil par une session qui s'est terminée depuis, et ses données attendent ici. Ne continuez que si vous l'avez lancée sur cet appareil. Si un autre appareil est en train de la faire, continuer ici bloquera cette rotation.",
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: 'Continuer',
      /**
       * Tooltip of the button that confirms continuing the key rotation
       */
      continueTooltip: 'Continuer la rotation de clé sur cet appareil',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: 'Échec de la reprise de la rotation',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale:
        "L'identité de cette personne a changé depuis votre dernière vérification",
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'Oublier cette personne ?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        "Oublier « {nickname} » la retire de vos personnes connues. Vous ne pouvez plus partager de portefeuilles avec elle, et les portefeuilles qu'elle a partagés avec vous deviennent inutilisables, jusqu'à ce que vous la vérifiiez à nouveau avec un nouveau lien de présentation.",
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip: 'Retirer cette personne de vos personnes connues',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'Votre lien de présentation',
      /**
       * Paragraph of the greeting link modal explaining how to hand the link over
       */
      description:
        "Faites scanner ce QR code en personne à quelqu'un de confiance, ou envoyez-lui le lien ci-dessous par un canal sécurisé.",
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'Copier le lien',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'Copier le lien de présentation dans le presse-papiers',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'Lien de présentation copié',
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
       * Base text in which the content below is interpolated as a link
       */
      base: "N'acceptez que les présentations de personnes que vous connaissez, transmises par des canaux sécurisés. {more}",
      /**
       * Name of the link to the page explaining what a secure channel is
       *
       * Content interpolated in the string above as a link
       */
      more: 'En savoir plus',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip:
        'Comment partager un portefeuille en sécurité : les canaux sécurisés',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'À propos de la version hors ligne gratuite',
      /**
       * Body of the offline notice
       *
       * Base text in which the two contents below are interpolated as links
       */
      base: "Vous utilisez la version hors ligne de Naito Wallet, qui est et restera toujours {source}. Aucune fonctionnalité ne manque ni n'est limitée, à part l'impossibilité de synchroniser et de partager vos portefeuilles. Si vous souhaitez activer la synchronisation en temps réel et chiffrée de bout en bout, et soutenir les personnes derrière Naito Wallet, pensez à {account} !",
      /**
       * Name of the link to the page explaining Naito Wallet's commitments
       *
       * Content interpolated in the string above as a link
       */
      source: 'libre et open source',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      sourceTooltip: 'Lire les engagements de Naito Wallet',
      /**
       * Name of the link to the signup page
       *
       * Content interpolated in the base string as a link
       */
      account: 'créer un compte',
      /**
       * Tooltip of the link to the signup page
       */
      accountTooltip:
        'Créer un compte pour synchroniser et partager vos portefeuilles',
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
