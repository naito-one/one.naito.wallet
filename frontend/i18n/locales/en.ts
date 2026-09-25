export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'Local-first, E2EE personal finance app',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'Cannot be empty',
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'Must be checked',
  },
  general: {
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'Accessibility',
    /**
     * Label of the language selector
     */
    language: 'Language',
    /**
     * Label of the theme selector
     */
    theme: 'Theme',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'Logout',
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'Login',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Cancel',
    accessLevel: {
      /**
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'Can read',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Can write',
    },
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'Login',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'Username',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'Password',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Trust this device',
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'I forgot my password :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Create an account',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Use offline without account',
    },
    signup: {
      /**
       * Shown above the signup form and as a label of the form submit button
       */
      signup: 'Signup',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'Confirm password',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'Generate another',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'Generating...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'I read {manual} and I understand the implications of forgetting my password',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'the manual',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'I understand Naito One cannot contact me through my account for legal updates, and I take full responsability to stay informed through one of the {channels}',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: 'public channels',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Use existing account',
    },
    index: {
      /**
       * Title of the page, shown as tooltip in the nav
       */
      index: 'Home',
      /**
       * Label of the button to create a new wallet on the home page
       */
      create: 'Create wallet',
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotating: 'Key rotation in progress...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        resumable: 'Key rotation was interrupted',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'You no longer have access to this wallet',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotatingElsewhere: 'Key rotation in progress on another device...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          "Shared by someone you haven't verified. Open a greeting link from them to use it",
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          "The sharer's keys changed. Verify their identity again with a new greeting link to use this wallet",
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          'Send another greeting link to the sharer so they can verify your new identity',
      },
      actions: {
        /**
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: 'Continue the rotation',
        /**
         * Tooltip of the button that opens the modal to share a wallet with a known user
         */
        share: 'Share',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: 'Rename',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one
         */
        fork: 'Fork',
        /**
         * Tooltip of the button that deletes a wallet the current user owns, for everyone it was shared with
         */
        delete: 'Delete',
        /**
         * Tooltip of the button that removes the current user's own access to a wallet somebody else owns
         */
        leave: 'Leave',
      },
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Shared wallet',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (fork)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'Forking failed',
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Greeting',
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'Log out?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'Logging out deletes every wallet, record and queued change from this device. Only what was synced to the server will be available next time you login.',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'A wallet is getting a new key on this device. Logging out now would corrupt it. It could only be recovered if you have another trusted device with a full copy of that wallet.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        "{count} change hasn't been uploaded yet and will be lost. | {count} changes haven't been uploaded yet and will be lost.",
    },
    walletCreateModal: {
      /**
       * Title of the modal that creates a wallet
       */
      title: 'Create wallet',
      /**
       * Label of the wallet name field, in the modals that create and rename a wallet
       */
      name: 'Name',
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Create',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'Creating the wallet failed',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Rename wallet',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Save',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'Renaming the wallet failed',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'Share {name}',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: 'Known user',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname} (version {version})',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers:
        'Add someone to your known users with their greeting link first.',
      /**
       * Label of the button that submits the sharing form
       */
      share: 'Share',
      /**
       * Label of the button that takes the access of a known user away, which opens a confirmation modal
       */
      revoke: 'Revoke',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'Sharing failed',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: 'Continue the key rotation?',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'The key rotation of {name} was started on this device by a session that has since ended, and its data waits here. Only continue if you started it on this device. If another device is rotating it right now, continuing here stalls that rotation.',
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: 'Continue',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: 'Continuing the rotation failed',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'Unlock user "{username}"',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'Unlock',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Unlocking failed',
    },
  },
} as const
