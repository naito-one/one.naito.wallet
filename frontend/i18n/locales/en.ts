import type { ErrorKey } from '../../app/lib/shared'

export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'Local-first, encrypted money tracking',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'Cannot be empty',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: 'Must match "{field}"',
    /**
     * Message for a string that is too short. The minimum number of characters is interpolated as {min}
     */
    minLength: 'Min {min} characters',
    /**
     * Message for a string that is too long. The maximum number of characters is interpolated as {max}
     */
    maxLength: 'Max {max} characters',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'Must be a number',
    /**
     * Generic message for validating a field that counts something, so it has to be a whole number of at least 1
     */
    count: 'Must be a whole number of at least 1',
    /**
     * Generic message for validating a field that has to be a number above zero, such as an exchange rate
     */
    positive: 'Must be a number above 0',
    /**
     * Message for a date of a record that comes after the current moment. Only planned payments can be in the future
     */
    notFuture: 'Cannot be in the future',
  },
  errors: {
    /**
     * Shown when signing up with a username another account already has
     */
    usernameTaken: 'This username is already taken. Generate another one.',
    /**
     * Shown when a client makes too many signup, login or username requests in a short time, so the server refuses more for a while
     */
    tooManyRequests: 'Too many attempts. Try again in a few minutes.',
    /**
     * Shown when signing up without an invite link on a server that only takes accounts with one
     */
    registrationClosed:
      'This server only takes new accounts through an invite link. Ask its administrator for one.',
    /**
     * Shown when signing up with an invite link that was already used, has expired, or was made for another username
     */
    inviteInvalid:
      'This invite link was already used, has expired, or is for another username. Ask for a new one.',
    /**
     * Shown when signing up during the open beta once every seat of it is taken. {date} is the launch date, when the open beta ends and signing up opens again
     */
    openBetaFull:
      "We're sorry, every open beta seat is taken. Come back on {date}, when naito Wallet launches!",
    /**
     * Shown when cancelling a Bitcoin top-up whose payment was already sent
     */
    depositPaying:
      'This payment is on its way. It will be added to your account once confirmed.',
    /**
     * Shown when logging in with a username that has no account, or with the wrong password
     */
    wrongCredentials: 'Wrong username or password',
    /**
     * Shown when the server has no account for a user, such as the one a greeting link introduces
     */
    userNotFound: "This user's account doesn't exist",
    /**
     * Shown when another session of the same user is changing the keys of a wallet. Only one session can change them at a time
     */
    rotationHeldElsewhere:
      'Another session is changing the keys of this wallet',
    /**
     * Shown when creating an API key from a device that hasn't yet received a wallet's new key, after the wallet's key changed on another device. Trying again a moment later works
     */
    apiKeyStaleGrant:
      "A wallet's key changed and this device is still catching up. Try again in a moment.",
    /**
     * Shown when the password typed to unlock the session or to change the password is not the user's current password
     */
    wrongPassword: 'Wrong password',
    /**
     * Shown when the user opens a greeting link they created themselves. A greeting link introduces a user to someone else
     */
    greetingIntroducesYou: 'This greeting link introduces you',
    /**
     * Shown when the keys the server holds for the user a greeting link introduces are not the keys in the link. The server may be lying, so the user can't be trusted
     */
    greetingKeysMismatch:
      "The keys the server holds for this user don't match the greeting link, so they can't be trusted",
    /**
     * Shown when the keys the server holds for a user were not signed by that user. The server may be lying, so the user can't be trusted
     */
    publishedKeysInvalid:
      "The keys the server holds for this user aren't signed by them, so they can't be trusted",
    /**
     * Shown when a known user's keys are no longer the ones the current user verified, because they changed their password or the server is lying. {nickname} is the name the current user gave them
     */
    peerKeysChanged:
      'The keys of {nickname} changed since you verified them. Verify them again with a new greeting link.',
    /**
     * Shown as an error when the server refuses to share a wallet, change the password or replace a wallet's key, because the account has no time paid. Also shown in the modals that unshare or rotate wallets, as the reason their confirmation is disabled. The grace period after the paid time ends doesn't count
     */
    paymentRequired:
      'Sharing wallets and updating your password need time on your account.',
    /**
     * Shown when the code the user typed to prove the account to support doesn't have the shape of one
     */
    proofCodeMalformed:
      'This is not a code from support. Copy it again from your ticket.',
    /**
     * Shown when the code the user typed to prove the account to support was already used by another account
     */
    proofCodeTaken: 'This code was already used. Ask support for a new one.',
    /**
     * Shown when a request could not reach the server
     */
    network: "Couldn't reach the server. Check your connection and try again.",
    /**
     * Shown for any error without a more precise message, such as a bug
     */
    unknown: 'Something went wrong',
  } satisfies Record<ErrorKey, string>,
  general: {
    /**
     * Shown when the API keys couldn't be loaded, as the title of an error toast and in place of their list
     */
    apiKeysLoadFailed: "Couldn't load the API keys",
    /**
     * Shown while the device has no network, in place of the list of API keys, and as the tooltip of a disabled control that needs the server, such as the button adding paid time to the account
     */
    unavailableOffline: 'Not available while offline',
    tabs: {
      /**
       * Tab of the items still running or starting later, such as the planned payments with a payment to come or waiting for approval, or the budgets not over yet
       */
      active: 'Active',
      /**
       * Tab of the items that are over, such as the planned payments with nothing left to come or approve, or the budgets whose last period is over
       */
      ended: 'Ended',
    },
    /**
     * Shown in place of the date of an imported row whose date could not be read
     */
    noDate: 'No date',
    /**
     * Label of the username field in the login and signup forms, and of the disabled field showing it in the settings
     */
    username: 'Username',
    debts: {
      /**
       * What a debt where the user lent money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      lent: '{payee} owes me',
      /**
       * What a debt where the user borrowed money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      borrowed: 'I owe {payee}',
      /**
       * What a debt that is settled or was closed says, in the debts list. The payee's name is interpolated as {payee}
       */
      closed: 'Settled with {payee}',
    },
    translationNotice: {
      /**
       * Title of the toast shown when the app opens or switches to a language no native speaker has proofread yet
       */
      title: 'Translation under review',
      /**
       * Body of that toast
       */
      description:
        'A native speaker is reviewing this language and it will be updated soon. We apologize for any poor translations.',
    },
    openBetaToast: {
      /**
       * Title of the toast shown after signing up or logging in during the open beta
       */
      title: "You're part of the open beta!",
      /**
       * Body of the toast shown after signing up or logging in during the open beta. The feedback button is a square icon button at the top of the screen, which opens the support page. {date} is when the open beta ends
       */
      description:
        'Until {date}, please report any issues or share comments with the feedback button at the top left. Enjoy naito Wallet!',
      /**
       * Title of the toast shown once after signing up during the open beta, to an account that got free months
       */
      seatTitle: 'Thanks for being one of our first testers!',
      /**
       * Body of the toast shown once after signing up during the open beta, to an account that got free months. The feedback button is a square icon button at the top of the screen, which opens the support page. {n} is how many months the account got for free, {date} is when the open beta ends
       */
      seatDescription:
        'As thanks, your account is free for {n} month. Until {date}, please report any issues or share comments with the feedback button at the top left. | As thanks, your account is free for {n} months. Until {date}, please report any issues or share comments with the feedback button at the top left.',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'naito Wallet {version} is out',
      description: {
        /**
         * Body of the update toast in the Android app downloaded from GitHub
         */
        github: 'Download the new APK from GitHub to update the app.',
        /**
         * Body of the update toast in the Android app installed from Google Play
         */
        google: 'Update the app on Google Play.',
        /**
         * Body of the update toast in the iOS app
         */
        apple: 'Update the app on the App Store.',
      },
      /**
       * Button of the update toast in the Android app downloaded from GitHub, which opens the release's page on GitHub
       */
      download: 'Download',
      /**
       * Button of the update toast in the store apps, which opens the app's page in the store
       */
      update: 'Update',
    },
    /**
     * Tooltip of the link to the naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip: 'How to safely share a wallet: Secure channels',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'naito Wallet encrypts your data in your browser, so it needs JavaScript. Please enable it for this site.',
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: 'More actions',
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee:
      'Also set the other record from "{payee}" to "{category}"? | Also set the {count} other records from "{payee}" to "{category}"?',
    /**
     * Offer shown after the user picks a category for a record, when planned payments of the same {payee}, with money going the same way, would take {category} too. {what} is `plannedPayments`, or `recordsAndPlanned` when other records would too
     */
    samePayeeAlso: 'Also set {what} from "{payee}" to "{category}"?',
    /**
     * In `samePayeeAlso`, the other records that would take the category. The number is interpolated as {count}
     */
    otherRecords: 'the other record | the {count} other records',
    /**
     * In `samePayeeAlso`, the planned payments that would take the category. The number is interpolated as {count}
     */
    plannedPayments: 'the planned payment | the {count} planned payments',
    /**
     * In `samePayeeAlso`, when both other records and planned payments would take the category. {records} is `otherRecords`, {planned} is `plannedPayments`
     */
    recordsAndPlanned: '{records} and {planned}',
    /**
     * Offer shown after the user changed the spelling of a payee in the record form. Accepting renames {from} to {to} on the {count} other records, planned payments and debts spelled {from}, whatever the case, accents and punctuation. When {to} is {from} without its store number, the entries with other store numbers count too
     */
    renameSamePayee:
      'Also rename "{from}" to "{to}" in the other entry? | Also rename "{from}" to "{to}" in the {count} other entries?',
    /**
     * Button accepting the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    acceptSamePayee: 'Yes',
    /**
     * Button dismissing the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    declineSamePayee: 'No',
    offlineTrialEnded: {
      /**
       * Title of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      title: 'Your trial without an account ended',
      /**
       * Body of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      description:
        'Create an account or log in to keep using naito Wallet. Your wallets will move to your account, or you can recover them and stop using the app.',
    },
    /**
     * Label of the button that exports every wallet this device holds, one file each. Shown in the unlock modal, where it needs no password, on the paywall of the Android and iOS apps, and on their login and signup pages once their trial without an account ended
     */
    recoverData: 'Recover my data',
    /**
     * How long the free trial of the subscription lasts, on the paywall of the store apps. {n} is a number of days
     */
    freeTrial: '{n} day free | {n} days free',
    recurrences: {
      /**
       * How often a planned payment repeats, in the recurrence field of the record form and in the list of planned payments. {n} is the number of days between two payments
       */
      daily: 'Every day | Every {n} days',
      /**
       * How often a planned payment repeats. {n} is the number of weeks between two payments
       */
      weekly: 'Every week | Every {n} weeks',
      /**
       * How often a planned payment repeats. {n} is the number of months between two payments
       */
      monthly: 'Every month | Every {n} months',
      /**
       * How often a planned payment repeats. {n} is the number of years between two payments
       */
      yearly: 'Every year | Every {n} years',
      /**
       * A weekly recurrence and its days. {every} is a text like "Every 2 weeks", {days} a list of weekday names like "Monday and Wednesday"
       */
      onWeekdays: '{every} on {days}',
      /**
       * A monthly recurrence and the day of the month it pays on. {every} is a text like "Every 2 months"
       */
      onDay: '{every} on day {day}',
      /**
       * A monthly recurrence starting on the 29th or 30th. It pays on the last day of the months too short to have that day. {every} is a text like "Every 2 months"
       */
      onDayOrLast: '{every} on day {day}, or the last day of shorter months',
      /**
       * A monthly recurrence starting on the 31st. It pays on the last day of every month. {every} is a text like "Every 2 months"
       */
      onLastDay: '{every} on the last day',
      onWeekOfMonth: {
        /**
         * A monthly recurrence paying on the first given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        first: '{every} on the first {weekday}',
        /**
         * A monthly recurrence paying on the second given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        second: '{every} on the second {weekday}',
        /**
         * A monthly recurrence paying on the third given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        third: '{every} on the third {weekday}',
        /**
         * A monthly recurrence paying on the fourth given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        fourth: '{every} on the fourth {weekday}',
        /**
         * A monthly recurrence paying on the last given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        last: '{every} on the last {weekday}',
      },
      /**
       * A recurrence that ends on a date. {schedule} is a text like "Every month on day 15", {date} the last date that can have a payment
       */
      until: '{schedule}, until {date}',
      /**
       * A recurrence that ends after a number of payments. {schedule} is a text like "Every month on day 15", {n} the number of payments
       */
      count: '{schedule}, once | {schedule}, {n} times',
      /**
       * Shown in place of the recurrence of a planned payment that happens only once
       */
      once: 'Once',
    },
    /**
     * Shown in place of the category of a record or a planned payment whose category this device does not hold
     */
    unknownCategory: 'Unknown category',
    /**
     * Shown in place of various dates and numbers that we don't know or can't parse
     */
    unknown: '?',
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
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: 'Your changes are still being saved',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        'The last changes you made are not stored on this device yet. Wait a moment, then leave again.',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet and writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'Saving your changes to this device keeps failing. Your most recent changes exist only in this tab, and closing it would lose them.',
    },
    /**
     * Label of the buttons that open the window to delete the account and keep its wallets on this device
     */
    switchOffline: 'Switch to offline version',
    storeOtherAccount: {
      /**
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      title: 'This subscription belongs to another account',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      description:
        'Your store account already pays for another naito Wallet account. Log in to that account, or subscribe with another store account.',
    },
    accountDeletion: {
      /**
       * Item of the list of warnings in the modals that delete the account, saying everyone the user shared their wallets with is asked whether to delete them or keep a copy
       */
      shared:
        'Everyone you shared your wallets with will be prompted to delete them or keep a copy.',
      /**
       * Item of the list of warnings in the modals that delete the account, saying the paid time left on the account is not refunded
       */
      paidTime: 'Any time left on your account is lost.',
      /**
       * Label of the text field in the modals that delete the account, where the user types their username, interpolated as {username}, to enable the button
       */
      confirmUsername: 'To confirm, type "{username}" in the box below',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'Failed to delete your account',
      paymentMethodNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        title: 'Your payment method may still be saved',
        /**
         * Description of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        description:
          'Your account is deleted, but we could not delete the payment method saved for your recurring payment. We will keep trying. Contact us if you want to be sure it is never charged again.',
      },
      subscriptionNotCancelled: {
        /**
         * Title of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        title: 'Your subscription may still renew',
        /**
         * Description of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        description:
          'Your account is deleted, but Google Play did not cancel your subscription. We will keep trying. Cancel it in Google Play to be sure it never renews.',
      },
      /**
       * Item of the list of warnings in the modals that delete the account, shown when the account has an App Store subscription, which we can't cancel for the user
       */
      appleSubscription:
        "Deleting your account doesn't cancel your App Store subscription. Cancel it in your device's settings first.",
    },
    accountDeleted: {
      /**
       * Title of the toast shown when this device found its account deleted, such as after a year without payment, and kept the wallets as wallets without an account
       */
      title: 'Your account no longer exists',
      /**
       * Description of the toast shown when this device found its account deleted and kept the wallets as wallets without an account
       */
      description:
        'You are now using the offline version. Your wallets where kept on this device.',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'You have been logged out',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'This session was ended by another device, or it expired. Log in again to carry on.',
    },
    changesRefused: {
      /**
       * Title of the toast shown when the server refused some of the user's changes for good, such as an edit to a wallet they may only read. The changes were discarded and will not be retried
       */
      title: 'Some changes were not saved',
      /**
       * Description of the toast shown when the server refused some of the user's changes for good. {n} is how many changes were discarded
       */
      description:
        'The server refused one of your changes, so it was discarded. | The server refused {n} of your changes, so they were discarded.',
    },
    appUpdate: {
      /**
       * Title of the toast shown once a new version of the app has been downloaded in the background. It stays until the user reloads or dismisses it
       */
      title: 'New release ready!',
      /**
       * Description of the toast offering the new version. Reloading switches every open tab of the app to it at once
       */
      description: 'Reload to use it.',
      /**
       * Button of the new version toast that reloads the app into the new version
       */
      reload: 'Reload',
      /**
       * Link at the end of the new version toast's description that opens the list of changes on the naito.one website, in a new tab
       */
      changelog: "See what's new",
    },
    clockAhead: {
      /**
       * Title of the toast shown while the server refuses the user's changes because the date and time of their device are ahead of the server's. It stays until the clock is correct
       */
      title: "Your device's clock is ahead",
      /**
       * Description of the toast shown while the device's clock is ahead of the server's. The changes stay on the device and are saved once the clock is correct
       */
      description:
        "Changes made on this device can't be saved until its date and time are correct.",
    },
    inAppBrowser: {
      /**
       * Title of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app, which show links in a browser of their own. It stays until the user dismisses it
       */
      title: 'Open naito Wallet in your browser',
      /**
       * Description of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app. The menu is the one of that app, usually three dots in a corner of the screen
       */
      description:
        "This page is open inside another app, so what you enter here may be lost and won't show up in your browser. Use the menu in the corner to open it in your browser.",
      /**
       * Button of the in-app browser toast that opens this page in the user's browser. Only shown on Android
       */
      open: 'Open in browser',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: "This wallet doesn't exist",
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description:
        'It may have been deleted, or the link may be wrong. Open it from the list of your wallets instead.',
    },
    walletRotating: {
      /**
       * Title of the toast shown when the user opens a wallet whose key is being replaced, on this device or another. The user is sent to the wallets overview at the same time
       */
      title: 'This wallet is getting new keys',
      /**
       * Description of the toast shown when the user opens a wallet whose key is being replaced. The user is sent to the wallets overview at the same time
       */
      description: 'You can open it again once the replacement is done.',
    },
    rotationsResumed: {
      /**
       * Title of the toast shown at startup when this device continues replacing the key of wallets, which a previous visit left unfinished, such as after a reload during a password change. It goes away once every replacement is done
       */
      title: 'Continuing to replace wallet keys',
      /**
       * Description of the toast shown at startup when this device continues replacing the key of wallets a previous visit left unfinished. It goes away once every replacement is done
       */
      description:
        'This device was interrupted while giving wallets a new key. Keep the app open until it is done.',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: "This debt doesn't exist",
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        "It may have been deleted, or the link may be wrong. Open it from the list of the wallet's debts instead.",
    },
    plannedNotFound: {
      /**
       * Title of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      title: "This planned payment doesn't exist",
      /**
       * Description of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      description:
        "It may have been deleted, or the link may be wrong. Open it from the list of the wallet's planned payments instead.",
    },
    budgetNotFound: {
      /**
       * Title of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      title: "This budget doesn't exist",
      /**
       * Description of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      description:
        "It may have been deleted, or the link may be wrong. Open it from the list of the wallet's budgets instead.",
    },
    /**
     * Placeholder and accessible name of the box the user types text to look for in, on the records and statistics pages
     */
    searchRecords: 'Search payee or description',
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'Search',
    /**
     * Placeholder of a search field that narrows a list to what matches it, and offers to create an item named after the search when nothing matches
     */
    searchOrCreate: 'Search or create',
    /**
     * Option of a filter that leaves every item in the list
     */
    all: 'All',
    sorts: {
      /**
       * Option ordering a list by name, from A to Z
       */
      name: 'By name',
      /**
       * Option ordering a list newest first
       */
      recent: 'Most recent',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'Cancel',
    /**
     * Label of the button that drops something for good without saving it: the changes of a form, an import, or an Apple Pay payment
     */
    discard: 'Discard',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      'Only take over if the other device is lost. If it is still replacing the keys, wait for it instead. Taking over keeps only what this device holds, plus what it can still open on the server. Changes only the other device holds are lost for good. {more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      "I understand that changes only the other device holds and rows that already have the new key but aren't on this device are lost for good",
    /**
     * Shown in every modal whose confirmation gives wallets a new key, such as revoking access, forgetting a user or changing the password. Re-encrypting a wallet's rows takes longer the more it holds, and closing the app stops it until it is resumed
     */
    rotationDuration:
      'Giving wallets a new key takes longer the more they hold, so keep this open until it is done.',
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: 'Close',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: 'Share',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: 'Revoke',
    /**
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
     */
    delete: 'Delete',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: 'Leave',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: 'Forget',
    accessLevel: {
      /**
       * Access level that lets a known user see a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'Can view',
      /**
       * Access level that lets a known user see and change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'Can edit',
    },
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: 'Confirm',
    /**
     * Label of every button that goes back one step: the button of the greeting page and the tooltip of the back button in a wallet's header
     */
    back: 'Go back',
    /**
     * Tooltip and accessible name of the button that opens and closes the sidebar of a wallet
     */
    toggleSidebar: 'Toggle the sidebar',
    /**
     * Name of every link to the naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'Learn more',
    /**
     * Tooltip of every link to the naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'Checking known users',
    /**
     * Tooltip of the link to the naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'Key replacement',
    /**
     * Tooltip of the link to the naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'No password recovery',
    /**
     * Name of the link to the naito.one Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: 'Terms of Service',
    /**
     * Name of the link to the naito.one Privacy Policy, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    privacyPolicy: 'Privacy Policy',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'Wallet "{name}"',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'No records to show.',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'Create wallet',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'Create account',
    /**
     * Tooltip of the buttons that open the modal creating an account: the one at the end of the accounts page and the one on a wallet's overview
     */
    createAccountTooltip:
      'Add a place your money is kept, such as a bank account or cash',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: 'Edit account',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: 'Create label',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: 'Edit label',
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: 'Create category',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'Edit category',
    /**
     * Button opening the form of a new budget, and title of that form
     */
    createBudget: 'Create budget',
    /**
     * Button opening the form of an existing budget, and title of that form
     */
    editBudget: 'Edit budget',
    /**
     * Name of a budget counting every expense, when the user gave it no name and it has no category or label
     */
    allExpenses: 'All expenses',
    /**
     * Name of a budget counting every income, when the user gave it no name and it has no category or label
     */
    allIncome: 'All income',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: 'Create debt',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: 'Edit debt',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: 'Create record',
    /**
     * Label of every button that creates a planned payment: the floating button of the planned payments page, and the title and submit button of the modal it opens
     */
    createPlanned: 'Create planned payment',
    /**
     * Tooltip of the buttons that create a record, a debt or a planned payment. Shown while they are disabled because the wallet has no account yet
     */
    requiresAccount: 'You must create your first account before adding records',
    /**
     * Shown in the record list in place of the category of a transfer between two of the wallet's accounts, and used as the name of the wallet's transfers category when a wallet is created
     */
    transfer: 'Transfer',
    /**
     * Shown in the record list in place of the category of a transfer to or from somewhere the wallet does not track
     */
    transferOutside: 'Transfer outside',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another of the user's wallets, named {wallet}
     */
    transferToWallet: 'Transfer to "{wallet}"',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another of the user's wallets, named {wallet}
     */
    transferFromWallet: 'Transfer from "{wallet}"',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferToOtherWallet: 'Transfer to another wallet',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferFromOtherWallet: 'Transfer from another wallet',
    /**
     * Option offered on both sides of a transfer, standing for somewhere the wallet does not track, so that money can be moved in from or out to it
     */
    outside: 'Outside',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title of the modal it opens
     */
    editRecord: 'Edit record',
    /**
     * Label of the button that saves changes to an existing record
     */
    saveRecord: 'Save record',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'Add a record',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'Name',
    /**
     * Label of the currency field of every form that has one: the wallet and account forms
     */
    currency: 'Currency',
    /**
     * Label of the currency field of the wallet forms. The wallet's totals are shown in this currency, converting the accounts in other currencies
     */
    mainCurrency: 'Main currency',
    /**
     * Description under the main currency field of the wallet forms
     */
    mainCurrencyDescription:
      'Currency in which to show totals, debts and statistics. Can be changed at any time. Accounts can be in any currencies regardless',
    /**
     * Warning in the forms importing a file whose accounts are in several currencies, listed as {currencies}. An account in a currency new to the wallet is converted one to one until the user sets its exchange rate
     */
    checkRates:
      'This file holds accounts in {currencies}. Check the exchange rate of each account once imported.',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: 'Color',
    /**
     * Label of the field naming who the money goes to: in the record form while the entry takes money out, and on a debt while I owe the person, in the debt form, the record form and the split picker. Also names that field wherever the direction isn't known: the column role of an import, the preview of a cleaned payee, and the search field
     */
    payee: 'Payee',
    /**
     * Label of the field naming who the money comes from: in the record form while the entry brings money in, and on a debt while the person owes me, in the debt form, the record form and the split picker
     */
    payer: 'Payer',
    /**
     * Label of the free text field describing a record or a debt
     */
    description: 'Description',
    /**
     * Label of the amount field of the record and debt forms. A negative amount is money spent and a positive one is money received
     */
    amount: 'Amount',
    /**
     * Label of the account field of the record and debt forms
     */
    account: 'Account',
    /**
     * Label of the date field of the debt forms
     */
    date: 'Date',
    /**
     * Label of the category field of a record, and title of the category picker
     */
    category: 'Category',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'Labels',
    /**
     * Shown in the dropdown of a labels field when it has no label to list. The wallet may have no labels, or the search may match no label
     */
    noLabels: 'No labels',
    /**
     * Shown in place of the value of a field the user has not picked anything for yet
     */
    choose: 'Choose…',
    /**
     * Title of the error notification shown when the payments that have come due could not be recorded
     */
    materialiseFailed: 'Could not record the payments that are due',
    plannedTip: {
      /**
       * Title of the tip shown after the user saved their first planned payment, pointing at the menu entry that lists them
       */
      title: 'Saved under Planned payments',
      /**
       * Text of the tip on the "Planned payments" menu entry. Validating turns one occurrence of the planned payment into a record
       */
      body: 'It becomes a record once you validate it, or by itself with "Auto validate".',
    },
    paymentsRecorded: {
      /**
       * Title of the notification shown when the iPhone app opens and records the Apple Pay transactions the Shortcuts automation queued since. The count is interpolated as {n}, and the name of the wallet they were recorded in as {wallet}
       */
      title:
        '{n} Apple Pay transaction recorded in "{wallet}" while you were away | {n} Apple Pay transactions recorded in "{wallet}" while you were away',
      /**
       * Button of that notification, opening the records page filtered to the recorded transactions
       */
      show: 'Show',
    },
    paymentsTip: {
      /**
       * Title of the notification shown once in the iPhone app, after the user typed an expense by hand, suggesting the Apple Pay automation
       */
      title: 'Apple Pay automation',
      /**
       * Text of the notification suggesting the Apple Pay automation
       */
      description:
        'With Shortcuts, you can enter Apple Pay transactions in naito Wallet automatically.',
      /**
       * Button of that notification, opening the Apple Pay section of the settings
       */
      setUp: 'Set up',
    },
    categoriesLabelsTip: {
      /**
       * Title of the tip shown the first time the user opens the categories page or the labels page
       */
      title: 'Categories and labels',
      /**
       * Text of the tip on the categories and labels pages. A record has one category and any number of labels
       */
      body: 'Categories sort records. Labels follow records across categories, such as a trip, a project or a habit.',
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
        business: 'Small business',
      },
      /**
       * Title of the error toast shown when a demo wallet could not be created
       */
      failed: 'Could not create the demo wallet',
    },
  },
  categories: {
    /**
     * Categories every wallet has, whichever set of categories it started with. Shown wherever the category appears, until the user renames it
     */
    required: {
      /**
       * Name of the category of transfers between accounts
       */
      transfers: 'Transfers',
      /**
       * Name of the category of opening balances and balance corrections
       */
      adjustments: 'Adjustments',
      /**
       * Name of the category of debt records where money leaves the wallet, such as lending or repaying
       */
      loanInterests: 'Loan, interests',
      /**
       * Name of the category of debt records where money arrives, such as borrowing or being repaid
       */
      lendingRenting: 'Lending, renting',
      /**
       * Name of the category of records nobody categorised yet, such as imported ones
       */
      missing: 'Missing',
    },
    /**
     * Default categories of a wallet for personal finances. Shown wherever the category appears, until the user renames it
     */
    personal: {
      /**
       * Name of a category, at the root of the tree
       */
      foodDrinks: 'Food, drinks',
      /**
       * Name of a category, under "Food, drinks"
       */
      barCafe: 'Bar, cafe',
      /**
       * Name of a category, under "Food, drinks"
       */
      groceries: 'Groceries',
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
      clothesShoes: 'Clothes, shoes',
      /**
       * Name of a category, under "Shopping"
       */
      electronicsAccessories: 'Electronics, accessories',
      /**
       * Name of a category, under "Shopping"
       */
      homeGarden: 'Home, garden',
      /**
       * Name of a category, under "Shopping"
       */
      petsAnimals: 'Pets, animals',
      /**
       * Name of a category, under "Shopping"
       */
      stationeryTools: 'Stationery, tools',
      /**
       * Name of a category, at the root of the tree
       */
      housing: 'Housing',
      /**
       * Name of a category, under "Housing"
       */
      energyUtilities: 'Energy, utilities',
      /**
       * Name of a category, under "Housing"
       */
      maintenanceRepairs: 'Maintenance, repairs',
      /**
       * Name of a category, under "Housing"
       */
      mortgage: 'Mortgage',
      /**
       * Name of a category, under "Housing"
       */
      propertyInsurance: 'Property insurance',
      /**
       * Name of a category, under "Housing"
       */
      rent: 'Rent',
      /**
       * Name of a category, under "Housing"
       */
      services: 'Services',
      /**
       * Name of a category, at the root of the tree
       */
      transportation: 'Transportation',
      /**
       * Name of a category, under "Transportation"
       */
      businessTrips: 'Business trips',
      /**
       * Name of a category, under "Transportation"
       */
      longDistance: 'Long distance',
      /**
       * Name of a category, under "Transportation"
       */
      publicTransport: 'Public transport',
      /**
       * Name of a category, under "Transportation"
       */
      taxi: 'Taxi',
      /**
       * Name of a category, at the root of the tree
       */
      vehicle: 'Vehicle',
      /**
       * Name of a category, under "Vehicle"
       */
      fuelElectricity: 'Fuel, electricity',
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
      rentals: 'Rentals',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleInsurance: 'Vehicle insurance',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleMaintenance: 'Vehicle maintenance',
      /**
       * Name of a category, at the root of the tree
       */
      lifeEntertainment: 'Life, entertainment',
      /**
       * Name of a category, under "Life, entertainement"
       */
      activeSportFitness: 'Active sport, fitness',
      /**
       * Name of a category, under "Life, entertainement"
       */
      booksAudioSubscriptions: 'Books, audio, subscriptions',
      /**
       * Name of a category, under "Life, entertainement"
       */
      charityGifts: 'Charity, gifts',
      /**
       * Name of a category, under "Life, entertainement"
       */
      cultureSportEvents: 'Culture, sport events',
      /**
       * Name of a category, under "Life, entertainement"
       */
      educationDevelopment: 'Education, development',
      /**
       * Name of a category, under "Life, entertainement"
       */
      healthCareDoctor: 'Health care, doctor',
      /**
       * Name of a category, under "Life, entertainement"
       */
      hobbies: 'Hobbies',
      /**
       * Name of a category, under "Life, entertainement"
       */
      holidayTripsHotels: 'Holiday, trips, hotels',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lifeEvents: 'Life events',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lotteryGambling: 'Lottery, gambling',
      /**
       * Name of a category, under "Life, entertainement"
       */
      tvStreaming: 'TV, streaming',
      /**
       * Name of a category, under "Life, entertainement"
       */
      wellnessBeauty: 'Wellness, beauty',
      /**
       * Name of a category, at the root of the tree
       */
      communicationPc: 'Communication, PC',
      /**
       * Name of a category, under "Communication, PC"
       */
      internet: 'Internet',
      /**
       * Name of a category, under "Communication, PC"
       */
      phoneCellPhone: 'Phone, cell phone',
      /**
       * Name of a category, under "Communication, PC"
       */
      postalServices: 'Postal services',
      /**
       * Name of a category, under "Communication, PC"
       */
      softwareAppsGames: 'Software, apps, games',
      /**
       * Name of a category, at the root of the tree
       */
      financialExpenses: 'Financial expenses',
      /**
       * Name of a category, under "Financial expenses"
       */
      advisory: 'Advisory',
      /**
       * Name of a category, under "Financial expenses"
       */
      chargesFees: 'Charges, Fees',
      /**
       * Name of a category, under "Financial expenses"
       */
      fines: 'Fines',
      /**
       * Name of a category, under "Financial expenses"
       */
      insurances: 'Insurances',
      /**
       * Name of a category, under "Financial expenses"
       */
      taxes: 'Taxes',
      /**
       * Name of a category, at the root of the tree
       */
      investments: 'Investments',
      /**
       * Name of a category, under "Investments"
       */
      collections: 'Collections',
      /**
       * Name of a category, under "Investments"
       */
      financialInvestments: 'Financial investments',
      /**
       * Name of a category, under "Investments"
       */
      realty: 'Realty',
      /**
       * Name of a category, under "Investments"
       */
      savings: 'Savings',
      /**
       * Name of a category, under "Investments"
       */
      vehiclesChattels: 'Vehicles, chattels',
      /**
       * Name of a category, at the root of the tree
       */
      income: 'Income',
      /**
       * Name of a category, under "Income"
       */
      checksCoupons: 'Checks, coupons',
      /**
       * Name of a category, under "Income"
       */
      duesGrants: 'Dues, grants',
      /**
       * Name of a category, under "Income"
       */
      gifts: 'Gifts',
      /**
       * Name of a category, under "Income"
       */
      interestsDividends: 'Interests, dividends',
      /**
       * Name of a category, under "Income"
       */
      incomeLotteryGambling: 'Lottery, gambling',
      /**
       * Name of a category, under "Income"
       */
      refunds: 'Refunds (tax, purchase)',
      /**
       * Name of a category, under "Income"
       */
      rentalIncome: 'Rental income',
      /**
       * Name of a category, under "Income"
       */
      sale: 'Sale',
      /**
       * Name of a category, under "Income"
       */
      wageInvoices: 'Wage, invoices',
      /**
       * Name of a category, at the root of the tree
       */
      others: 'Others',
    },
    /**
     * Default categories of a wallet for a business. Shown wherever the category appears, until the user renames it
     */
    business: {
      /**
       * Name of a category, at the root of the tree
       */
      salesRevenue: 'Sales revenue',
      /**
       * Name of a category, under "Sales revenue"
       */
      products: 'Products',
      /**
       * Name of a category, under "Sales revenue"
       */
      services: 'Services',
      /**
       * Name of a category, at the root of the tree
       */
      otherRevenue: 'Other revenue',
      /**
       * Name of a category, under "Other revenue"
       */
      interestCapitalGains: 'Interest, capital gains',
      /**
       * Name of a category, under "Other revenue"
       */
      miscellaneousRevenue: 'Miscellaneous revenue',
      /**
       * Name of a category, under "Other revenue"
       */
      refunds: 'Refunds (tax)',
      /**
       * Name of a category, at the root of the tree
       */
      newFunding: 'New funding',
      /**
       * Name of a category, under "New funding"
       */
      newEquityInvestments: 'New equity investments',
      /**
       * Name of a category, under "New funding"
       */
      newNotesBonds: 'New notes, bonds',
      /**
       * Name of a category, at the root of the tree
       */
      spaceEquipment: 'Space, equipment',
      /**
       * Name of a category, under "Space, equipment"
       */
      equipmentRent: 'Equipment rent, leasing',
      /**
       * Name of a category, under "Space, equipment"
       */
      repairsMaintenance: 'Repairs, maintenance',
      /**
       * Name of a category, under "Space, equipment"
       */
      spaceRent: 'Space rent',
      /**
       * Name of a category, under "Space, equipment"
       */
      utilities: 'Utilities',
      /**
       * Name of a category, at the root of the tree
       */
      payrollTravel: 'Payroll, travel',
      /**
       * Name of a category, under "Payroll, travel"
       */
      contractors: 'Contractors',
      /**
       * Name of a category, under "Payroll, travel"
       */
      educationTeamEvents: 'Education, team events',
      /**
       * Name of a category, under "Payroll, travel"
       */
      employees: 'Employees',
      /**
       * Name of a category, under "Payroll, travel"
       */
      travelExpenses: 'Travel expenses',
      /**
       * Name of a category, at the root of the tree
       */
      inventoryPurchase: 'Inventory purchase',
      /**
       * Name of a category, under "Inventory purchase"
       */
      goodsForSale: 'Goods for sale',
      /**
       * Name of a category, under "Inventory purchase"
       */
      material: 'Material',
      /**
       * Name of a category, under "Inventory purchase"
       */
      otherSupplies: 'Other supplies',
      /**
       * Name of a category, under "Inventory purchase"
       */
      parts: 'Parts',
      /**
       * Name of a category, at the root of the tree
       */
      operationalServices: 'Operational services',
      /**
       * Name of a category, under "Operational services"
       */
      customerServices: 'Customer services',
      /**
       * Name of a category, under "Operational services"
       */
      logisticsServices: 'Logistics services',
      /**
       * Name of a category, under "Operational services"
       */
      marketingSalesServices: 'Marketing, sales services',
      /**
       * Name of a category, under "Operational services"
       */
      operationsComputingServices: 'Operations, computing services',
      /**
       * Name of a category, under "Operational services"
       */
      otherKeyServices: 'Other key services',
      /**
       * Name of a category, at the root of the tree
       */
      otherBillsCharges: 'Other bills, charges',
      /**
       * Name of a category, under "Other bills, charges"
       */
      accountingLegalServices: 'Accounting, legal services',
      /**
       * Name of a category, under "Other bills, charges"
       */
      interestChargesInsurance: 'Interest, charges, insurance',
      /**
       * Name of a category, under "Other bills, charges"
       */
      otherAdminExpenses: 'Other admin expenses',
      /**
       * Name of a category, under "Other bills, charges"
       */
      softwareTelecom: 'Software, telecom',
      /**
       * Name of a category, under "Other bills, charges"
       */
      taxes: 'Taxes',
      /**
       * Name of a category, at the root of the tree
       */
      loansRepayment: 'Loans repayment',
      /**
       * Name of a category, under "Loans repayment"
       */
      notesBonds: 'Notes, bonds',
      /**
       * Name of a category, at the root of the tree
       */
      assetsPurchase: 'Assets purchase',
      /**
       * Name of a category, under "Assets purchase"
       */
      equipmentTools: 'Equipment, tools',
      /**
       * Name of a category, under "Assets purchase"
       */
      informationTechnology: 'Information technology',
      /**
       * Name of a category, under "Assets purchase"
       */
      licences: 'Licences',
      /**
       * Name of a category, under "Assets purchase"
       */
      machinesVehicles: 'Machines, vehicles',
      /**
       * Name of a category, under "Assets purchase"
       */
      propertyFurniture: 'Property, furniture',
    },
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'Login',
      /**
       * Description search engines and link previews show for the login page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Log in to sync your wallets between your devices and with the people you share them with. End-to-end encrypted, so nobody else can read them, us included.',
      form: {
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'Password',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'Trust this device',
        /**
         * Tooltip of the link to the naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
         *
         * Check official documentation name in the corresponding language
         */
        trustTooltip: 'Trusted and untrusted devices',
        /**
         * Shown under the trust checkbox in the login and signup forms when it is checked and locked, because the wallets created on this device without an account move to the account
         */
        trustForced:
          'Required to keep the wallets already on this device, which move to your account.',
      },
      /**
       * Label of the button on the login page that opens the documentation about what the user can still do without their password. No one can reset the password, so it must not read like a password reset
       */
      recoveryOptions: 'Recovery options',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'Create an account',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'Use offline without account',
      /**
       * Title of the error notification shown when logging in or unlocking fails. Its description says why
       */
      failed: 'Login failed',
    },
    signup: {
      /**
       * Title of the signup page, shown above the signup form. Also the label of the form's submit button, and of the button opening the signup page under the offer on the subscription page
       */
      signup: 'Signup',
      /**
       * Description search engines and link previews show for the signup page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Create an account with no name, no email and no phone number. Sync and share your wallets, end-to-end encrypted and stored in Switzerland.',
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
        /**
         * Shown under the username field in the signup form
         */
        saveUsername: "Save it with your password. You'll need both to log in.",
        /**
         * Label of the checkbox in the signup form and in the password change form confirming the user understands that nobody can recover their data if they forget their password
         *
         * A link to the naito Wallet documentation about it, named "Learn more", is interpolated as {more}
         */
        noRecovery:
          'I understand that nobody can recover my data if I forget my password. {more}',
        /**
         * Label of the checkbox in the signup form accepting the Terms of Service and the Privacy Policy
         *
         * A link to the Terms of Service, named "Terms of Service", is interpolated as {terms}, and a link to the Privacy Policy, named "Privacy Policy", as {privacy}
         */
        acceptTerms: 'I have read and accept the {terms} and the {privacy}',
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'Use existing account',
      /**
       * Title of the error notification shown when creating the account fails. Its description says why
       */
      failed: 'Signup failed',
      /**
       * Title of the error notification shown when the server could not generate a username for the signup form. Its description says why
       */
      generateFailed: 'Could not generate a username',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'Home',
      /**
       * Title of the home page in search results, link previews and the browser tab. About 60 characters at most, since longer ones are cut
       */
      searchTitle: 'naito Wallet: private budget app, no bank login',
      /**
       * Description search engines and link previews show for the home page. About 155 characters at most, since longer ones are cut
       */
      description:
        'Private budget app and expense tracker, with no bank login, no AI and no ads. Import your bank’s file, track debts with friends. Free in your browser.',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'Create a new empty wallet only you can read',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'No wallet yet. Create your first one!',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'Shared wallet',
      /**
       * Name given to the copy made when duplicating a wallet, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (copy)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'Duplicating failed',
      tip: {
        /**
         * Title of the tip on the only wallet of the home page, shown once the user has their first wallet
         */
        title: 'Your first wallet',
        /**
         * Text of the tip on the only wallet of the home page, inviting the user to open it
         */
        body: 'Congratulations on your first wallet! Open it to add your accounts.',
      },
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: 'Share',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'Your greeting link',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'Generate a shareable link so others can verify your identity and share wallets with you',
        /**
         * Shown above the nickname field to explain where it will be seen and what it defaults to
         */
        hint: 'The name others see when they open your link. Defaults to your username',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'Nickname',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'Get link',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip:
          'Create a link and QR code that introduces you under this nickname',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'Known users',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'Users whose identities you previously verified',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          "Nobody yet. Open someone's greeting link to add them, or scan their QR code below.",
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'Add user from QR code',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'Open the camera to scan the greeting QR code of someone you are with',
      },
      apiAccess: {
        /**
         * Heading of the share page's section about API keys, which let the user's own programs read or write some of their wallets
         */
        title: 'API access',
        /**
         * Shown under the heading of the API access section
         */
        description: 'Let external programs interact with naito Wallet',
        /**
         * Label of the button that opens the page managing API keys
         */
        manage: 'Manage API keys',
        /**
         * Tooltip and accessible name of the switch left of the button managing API keys. The switch turns API access on for this device. Turning it on opens a modal explaining API access first. Turning it off revokes every key
         */
        enable: 'Enable API access',
      },
    },
    'share-api': {
      /**
       * Title of the page that manages API keys, which let a program of the user read or write some of their wallets
       */
      'share-api': 'API keys',
      /**
       * Shown under the title of the API keys page
       */
      description:
        'Advanced users only. Create one key for each external program that needs to access some of your wallets. Remove any unused key to keep your data safe',
      /**
       * Shown instead of the list of API keys when the user has none
       */
      empty: 'No API keys yet',
      /**
       * Label of the button that opens the modal creating an API key
       */
      create: 'Create API key',
      /**
       * Shown under an API key's name, with when a program last used it. {date} is a date and time
       */
      lastUsed: 'Last used {date}',
      /**
       * Shown under an API key's name when no program used it yet
       */
      neverUsed: 'Never used',
      /**
       * Warning on an API key that can no longer reach some of its wallets, because their key was replaced. Shown in place of when the key was last used
       */
      lost: 'Some wallets are no longer accessible. Create a new key',
      /**
       * Name shown for an API key whose details can't be decrypted, which only happens if the server tampered with them
       */
      unreadable: 'Unreadable key',
      /**
       * Label of the icon button that revokes an API key
       */
      revoke: 'Revoke',
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'Greeting',
      /**
       * Shown under the title of the greeting page when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'You already verified this user',
      /**
       * Shown under the title of the greeting page when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'A user is introducing themselves as: "{nickname}"',
      /**
       * Shown under the title of the greeting page when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'A user you previously verified is introducing themselves as: "{nickname}"',
      /**
       * Shown under the title of the greeting page when the greeting link cannot be read
       */
      damaged: 'This greeting link is incomplete or damaged',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'Previous entry for the same user',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'Your nickname for them',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'Your new nickname for them',
      /**
       * Label of the button that stores a new known user
       */
      add: 'Add to known users',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: 'Verify this user and add them to your known users',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'Update known user',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip: 'Verify the new keys of this user and replace their entry',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'User verified',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription: 'Nickname: "{nickname}" (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'Verification failed',
    },
    subscription: {
      /**
       * Title of the page where the user pays for their account, also shown as label in the nav
       */
      subscription: 'Subscription',
      paymentsOff: {
        /**
         * Title of the alert on the subscription page when the server the app syncs with takes no payments, such as a self-hosted one
         */
        title: 'Payments are off',
        /**
         * Text of the alert on the subscription page when the server takes no payments. Its accounts never expire, so the offer below is greyed out
         */
        description:
          "This server doesn't take payments. Its accounts don't expire.",
      },
      /**
       * Subtitle of the subscription page
       */
      description: 'Add time to your account',
      /**
       * Notice under the card presenting the subscription, saying what naito Wallet is not. Its name can be mistaken for a payment or cryptocurrency wallet
       */
      disclaimer:
        'naito Wallet is a tool to record your money. It is not a bank, a payment service or a cryptocurrency wallet, and it never holds or moves money. Nothing it shows is financial advice.',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'Stop paying and delete your account. Your wallets stay on this device',
      status: {
        /**
         * State of an account with paid time left, where the last paid day is interpolated as {date}
         */
        paidUntil: 'Paid until {date}',
        /**
         * State of an account whose paid time ended, where the day it ended is interpolated as {date}. Also shown during the grace period, while the account still syncs
         */
        expiredOn: 'Time ran out on {date}',
      },
      /**
       * Button under the account's state on the subscription page, shown while the user has automatic top-ups or pending payments. It opens their list
       */
      pending: 'Automatic and pending top-ups',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'Could not load your top-ups',
      cancelledInStore: {
        /**
         * Alert on the subscription page, when the user cancelled their Google Play subscription. It still pays until its end
         */
        google: "Your Google Play subscription is cancelled and won't renew.",
        /**
         * Alert on the subscription page, when the user cancelled their App Store subscription. It still pays until its end
         */
        apple: "Your App Store subscription is cancelled and won't renew.",
      },
      managedInStore: {
        /**
         * Alert on the subscription page of the website, when the account pays through a Google Play subscription
         */
        google:
          'Your subscription renews through Google Play. Manage or cancel it in the Google Play app.',
        /**
         * Alert on the subscription page of the website, when the account pays through an App Store subscription
         */
        apple:
          "Your subscription renews through the App Store. Manage or cancel it in your device's settings.",
      },
      offer: {
        /**
         * Shown right after the monthly price of the subscription, such as "CHF 3"
         */
        perMonth: '/month',
        /**
         * Label of the button that opens the top-up modal. Also the title of that modal, and the action of the notice shown at the top of every page
         */
        addTime: 'Add time',
        manage: {
          /**
           * Label of the button that opens the Google Play page where the user manages or cancels their subscription
           */
          google: 'Manage in Google Play',
          /**
           * Label of the button that opens the App Store page where the user manages or cancels their subscription
           */
          apple: 'Manage in the App Store',
        },
      },
    },
    paywall: {
      /**
       * Title of the page of the Android and iOS apps that sells the subscription, shown after signup and whenever the account has no paid time
       */
      paywall: 'Subscribe',
      /**
       * Label of the button on the paywall that opens the modal deleting the user's account
       */
      deleteAccount: 'Delete account',
      /**
       * Name of the link to the naito.one Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: 'Terms of Service',
      /**
       * Name of the link to the naito.one Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'Privacy Policy',
      /**
       * Name of the link to the naito.one Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'Store Subscription Policy',
      /**
       * Name of the link to the naito.one support page, at the bottom of the paywall
       */
      support: 'Support',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'Settings',
      links: {
        /**
         * Heading of the section of the settings page that lists the pages of the naito.one website: documentation, support and legal documents
         */
        title: 'Help and legal',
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
        payment: 'Payment Policy',
        /**
         * Name of the link to the naito.one Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'Store Subscription Policy',
        /**
         * Name of the link to the naito.one legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
         *
         * Check official document name in the corresponding language
         */
        legalNotice: 'Legal notice',
      },
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'Change password',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'Changing your password will re-encrypt all your wallets. You will have to send new greeting links to everyone who is sharing a wallet with you to recover access',
        form: {
          /**
           * Shown under the disabled username field of the change password form
           */
          usernameHelp: 'Your username cannot be changed',
          /**
           * Label of the current password field in the change password form
           */
          password: 'Current password',
          /**
           * Label of the new password field in the change password form
           */
          newPassword: 'New password',
          /**
           * Label of the new password confirmation field in the change password form
           */
          confirmNewPassword: 'Confirm new password',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            'I understand that if this device is lost while replacing my keys, I lose access to all my data even if I remember my passwords, unless another trusted device holds the data offline. An interrupted key replacement can always be resumed.',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'Changing your password needs a session on a trusted device. Log in again and trust this device.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'The key of a wallet is being replaced. Wait until that is done before changing your password.',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}:',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'Replacing your account keys...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: 'Giving "{name}" a new key...',
        /**
         * Progress shown while the rotation of a wallet another device started is taken over, before the password changes, where the name of the wallet is interpolated as {name}
         */
        takingOver: 'Taking over the key replacement of "{name}"...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'Password changed',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'Changing your password failed',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed: 'Giving your wallets new keys failed, trying again',
        confirm: {
          /**
           * Title of the modal shown before the password changes, asking the user to confirm everything the key rotations need, such as who keeps access to the wallets they own
           */
          title: 'Confirm the password change',
          /**
           * Paragraph of the password change confirmation, shown when API access is on. The password change deletes every API key, because someone who knew the old password could have created one
           */
          apiKeys:
            'Your API keys are deleted, since anyone who knew your old password could have created one. Create new keys afterwards from the Share page.',
          /**
           * Title of the same modal while the password changes and the wallets get new keys, which needs nothing from the user
           */
          changing: 'Changing your password',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            "Everyone you keep checked gets access to your wallets again under your new keys. Check the version and the verification date of each one. If one of them isn't the version you verified, uncheck them: they lose access, and you can verify them again with a greeting link and share the wallet with them again afterwards. {more}",
          /**
           * Paragraph of the confirmation modal naming the wallets another device started giving a new key and never finished, whose rotation the password change takes over. The quoted names of the wallets are interpolated as {names}
           */
          takeOver:
            'Another device started replacing the keys of {names} and has not finished. Changing your password takes that key replacement over first.',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            "Another device is replacing the keys of wallets {ids}, and this device doesn't store them. They stay locked until that device finishes.",
        },
      },
      deleteAccount: {
        /**
         * Label of the button on the settings page that opens the modal confirming the deletion of the account
         */
        title: 'Delete account',
        /**
         * Tooltip of the button that opens the modal confirming the deletion of the account
         */
        description:
          'Open a modal to confirm the deletion of your account and every wallet you own, with the option to export them first.',
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': 'Overview',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': 'Accounts',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: 'No accounts yet. Create your first one!',
      /**
       * Shown in place of the list when the wallet has accounts but none matches the search
       */
      noMatch: 'No account matches.',
      /**
       * Option ordering the accounts by their current balance, highest first
       */
      sortBalance: 'By balance',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'Records',
      /**
       * Shown under the title of the records page in place of its dates when the page shows records of all time
       */
      allTime: 'All time',
      /**
       * Button at the bottom of the filter sheet of the records page, which opens the export modal for the records the page shows
       */
      export: 'Export visible records',
      /**
       * Title of the alert shown on the records page after an import, until the user closes it. The number of rows imported is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '{count} row imported | {count} rows imported',
      /**
       * In the alert shown after an import, when some imported rows got no category, so they went under the "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedMissing:
        'We could not pick a category for {count} of them. | We could not pick a category for {count} of them.',
      /**
       * In the alert shown after an import, when some imported rows are transfers whose other account the file doesn't name, so they went to "Outside", meaning out of the wallet. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedOutside:
        '{count} transfer went outside the wallet. If it went to one of your accounts, edit the record to pick it. | {count} transfers went outside the wallet. If they went to your other accounts, edit the records to pick them.',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported transfers going outside the wallet
       */
      showOutside: 'Show transfers',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported rows under the "Missing" category
       */
      showMissing: 'Show missing',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'Statistics',
      tabs: {
        /**
         * Label of the tab of the statistics page showing what the wallet holds and how that moved over the period
         */
        balance: 'Balance',
        /**
         * Label of the tab of the statistics page showing what the planned payments of the period ahead come to
         */
        projections: 'Projections',
        /**
         * Label of the tab of the statistics page showing what came in and what went out over the period
         */
        cashFlow: 'Cash flow',
        /**
         * Label of the tab of the statistics page showing where the money of the period went
         */
        expenses: 'Expenses',
        /**
         * Label of the tab of the statistics page showing the figures of the period as tables
         */
        reports: 'Reports',
      },
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'Planned payments',
      /**
       * Shown under the title of the planned payments page, saying the list has no span to choose: it holds every planned payment, whenever it falls due
       */
      showsAll: 'The planned payment of all periods',
      /**
       * Shown in place of the list when the wallet has no planned payment
       */
      empty: 'This wallet has no planned payment.',
      /**
       * Shown in place of the list when the wallet has planned payments but none matches the filter and the search
       */
      noMatch: 'No planned payment matches.',
      kinds: {
        /**
         * Option of the filter that leaves only the planned payments bringing money in
         */
        income: 'Income',
        /**
         * Option of the filter that leaves only the planned payments taking money out
         */
        expense: 'Expenses',
        /**
         * Option of the filter that leaves only the planned transfers
         */
        transfer: 'Transfers',
      },
      /**
       * Option ordering the planned payments by when they next come round, soonest first
       */
      sortNext: 'By next date',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has planned payments but none of them is active
         */
        active: 'No planned payment is active.',
        /**
         * Shown in place of the list when the wallet has planned payments but none of them has ended
         */
        ended: 'No planned payment has ended.',
      },
      openTip: {
        /**
         * Title of the tip on the first planned payment of the list
         */
        title: 'Open a planned payment',
        /**
         * Text of the tip on the first planned payment of the list
         */
        body: 'Click a planned payment to see its details, its upcoming dates and the records it already made.',
      },
      formTip: {
        /**
         * Title of the tip on the date and repeat fields of the form, shown the first time the user creates a planned payment from this page
         */
        title: 'Once or repeating',
        /**
         * Text of the tip on the date and repeat fields of the form. The form is the one used for records everywhere in the app
         */
        body: "It's the same form as for records. A planned payment can happen once on a future date, or repeat.",
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Link under the planned payment to a debt it repays or adds to, with the person's name interpolated as {payee}
       */
      debt: 'Debt with {payee}',
      /**
       * Title of the page of one planned payment of a wallet
       */
      'wallets-walletId-planned-plannedId': 'Planned payment',
      /**
       * Label of the button turning one payment that has come due into a record
       */
      validate: 'Record it',
      /**
       * Label of the button saying the user does not want one payment of a planned payment
       */
      dismiss: 'Skip this payment',
      /**
       * Label of the button that wants a skipped payment after all
       */
      restore: 'Unskip this payment',
      /**
       * Shown under the date of a payment the user said they do not want
       */
      dismissed: 'Skipped',
      /**
       * Shown under the date of the next payment, which has not come due yet
       */
      upcoming: 'Still to come',
      /**
       * Shown under the date of the next payment of a planned payment that validates itself. That payment becomes a record on its own when its date passes
       */
      upcomingAuto: 'Will get recorded automatically',
      /**
       * Shown under the date of a payment that has come due and is waiting for the user to confirm it
       */
      waiting: 'Pending your approval',
      /**
       * Title of the error notification shown when skipping a payment, or wanting it again, could not be stored
       */
      dismissFailed: 'Could not change this payment',
      /**
       * Tooltip of the button that ends the recurrence of a planned payment today, so it plans nothing more
       */
      archive: 'Archive',
      /**
       * Tooltip of the button on an archived planned payment that makes its recurrence never end again
       */
      unarchive: 'Unarchive',
      /**
       * Title of the error notification shown when archiving or unarchiving a planned payment could not be stored
       */
      archiveFailed: 'Could not archive this planned payment',
      /**
       * Body of the modal confirming that a planned payment is archived
       */
      archiveWarning:
        'The recurrence will end today. No payment will be planned after today, the payments already recorded are kept and any pending payments can still be approved.',
      /**
       * Body of the modal confirming that an archived planned payment is unarchived
       */
      unarchiveWarning:
        'The recurrence will no longer have an end date, so payments are planned again. Could create many new payments pending approval.',
    },
    'wallets-walletId-budgets': {
      /**
       * Title of the budgets page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-budgets': 'Budgets',
      /**
       * Shown in place of the list when the wallet has no budget
       */
      empty: 'This wallet has no budget.',
      /**
       * Shown in place of the list when the wallet has budgets but none matches the filter and the search
       */
      noMatch: 'No budget matches.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has budgets but all of them ended
         */
        active: 'No budget is active.',
        /**
         * Shown in place of the list when the wallet has budgets but none of them ended
         */
        ended: 'No budget has ended.',
      },
      /**
       * Tooltip of the button at the end of the budgets page that opens the form of a new budget
       */
      createTooltip:
        'Set how much you expect to spend or receive in a category or with certain labels, recurring or for a specific period',
      /**
       * Sort of the budgets by how much of the current period's amount they already spent or received
       */
      sortSpent: 'Spent',
    },
    'wallets-walletId-budgets-budgetId': {
      /**
       * Title of the page of one budget
       */
      'wallets-walletId-budgets-budgetId': 'Budget',
      /**
       * Heading of the chart of what the budget's past periods spent or received, against the amount each one expected
       */
      periods: 'Past periods',
      /**
       * Bars of the chart of the past periods: what the matching records came to in each period
       */
      spent: 'Recorded',
      /**
       * Line of the chart of the past periods: the amount each period expected
       */
      expected: 'Budgeted',
      /**
       * Line of the chart of the past periods of a budget that rolls over: the amount each period had, with what earlier periods left or overspent
       */
      available: 'With rollover',
      /**
       * Button before the dates of the shown period, which shows the period before it
       */
      older: 'Earlier period',
      /**
       * Button after the dates of the shown period, which shows the period after it
       */
      newer: 'Later period',
      /**
       * Heading of the planned payments the budget counts
       */
      planned: 'Planned payments',
      /**
       * Heading of the records the budget counts in the shown period
       */
      records: 'Records of this period',
      /**
       * Shown in place of the records when the shown period has none the budget counts
       */
      noRecords: 'Nothing recorded in this period.',
      /**
       * Floating button opening the form of a new planned payment counted in the budget
       */
      planPayment: 'Plan a payment',
      /**
       * Floating button deleting the budget, and title of the modal confirming it
       */
      delete: 'Delete budget',
      /**
       * Body of the modal confirming the deletion of a budget
       */
      deleteWarning:
        'The budget and its history are deleted. Its records stay.',
      /**
       * Second paragraph of the modal confirming the deletion of a budget. {link} is the endInsteadLink text, which opens the budget form
       */
      endInstead: 'To keep its history, {link} instead.',
      /**
       * Link of the endInstead paragraph, which closes the modal and opens the budget form
       */
      endInsteadLink: 'set an end date',
      /**
       * Error toast shown when the budget could not be deleted
       */
      deleteFailed: 'Could not delete the budget',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': 'Debts',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: 'Lent',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: 'Borrowed',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: 'Closed',
      tabs: {
        /**
         * Tab of the debts that are still running, lent or borrowed
         */
        open: 'Open',
        /**
         * Tab of the debts that are settled or were closed
         */
        closed: 'Closed',
      },
      /**
       * Shown in place of the list when the wallet has no debt
       */
      empty: 'This wallet has no debt.',
      /**
       * Shown in place of the list when the wallet has debts but none matches the filter and the search
       */
      noMatch: 'No debt matches.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has debts but none of them is still running
         */
        open: 'No debt is open.',
        /**
         * Shown in place of the list when the wallet has debts but none of them is settled or closed
         */
        closed: 'No debt is closed.',
      },
      /**
       * Tooltip of the button at the end of the debts page that opens the modal creating a debt, while the wallet has an account
       */
      createTooltip:
        'Keep track of money you lent or borrowed until it is paid back',
      /**
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt, the money lent, borrowed or paid back
       */
      lend: 'Lend or borrow money',
      /**
       * Tooltip of the "Lend or borrow money" button of the modal opened by "Create debt"
       */
      lendTooltip: 'Record money that changed hands, and open a debt for it',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share someone owes the user
       */
      split: 'Split a payment',
      /**
       * Tooltip of the "Split a payment" button of the modal opened by "Create debt"
       */
      splitTooltip: 'Record a payment you share with others',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share the user owes for the whole amount
       */
      paidForMe: 'Someone paid for me',
      /**
       * Tooltip of the "Someone paid for me" button of the modal opened by "Create debt"
       */
      paidForMeTooltip:
        'Record a payment someone made for you, which you now owe them',
      /**
       * First row of the picker opened by "Split a payment" or "Someone paid for me", opening the form of a new payment instead of a recorded one
       */
      newPayment: 'New payment',
      /**
       * Title of the picker of the records that can be split, opened by "Split an existing payment"
       */
      pickRecord: 'Pick the payment',
      openTip: {
        /**
         * Title of the tip on the first debt of the list
         */
        title: 'Open a debt',
        /**
         * Text of the tip on the first debt of the list
         */
        body: 'Click a debt to see its records, edit it or plan its repayment.',
      },
      formTip: {
        /**
         * Title of the tip on the record form, shown the first time the user adds a debt from this page
         */
        title: 'The same form as records',
        /**
         * Text of the tip on the record form opened from the debts page. The wallet overview is the wallet's home page, whose add button offers the same choices
         */
        body: "A debt is made of records, so it's the same form on purpose. You can also add debts from the wallet overview.",
      },
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': 'Debt',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '({state})',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: 'Forgive the debt',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: 'Ignore the debt',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: 'Reopen the debt',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        'Every record of the debt remains, but it moves to the "closed" section even though it\'s not settled. Its planned repayments are deleted, and planned payments split with this debt stop contributing to it. You can reopen it later.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'The debt moves back to the "open" section.',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'Could not change the debt',
      /**
       * Label of the button opening the form of a planned payment that pays the debt back, by default in full a month from now
       */
      planRepayment: 'Plan a repayment',
      /**
       * Heading of the planned payments that repay the debt or add to it, above the list of its records
       */
      planned: 'Planned',
      /**
       * Heading of the records of the debt, under its planned payments
       */
      records: 'Records',
      /**
       * Title of the modal shown when the debt's balance just reached zero while repayments are still planned
       */
      settledTitle: 'Debt settled',
      /**
       * Body of the modal shown when the debt's balance just reached zero while repayments are still planned. {n} is how many are planned
       */
      settledQuestion:
        'This debt is settled, but a repayment is still planned. Delete it? | This debt is settled, but {n} repayments are still planned. Delete them?',
      /**
       * Button of the modal shown when the debt is settled, keeping the planned repayments
       */
      keepRepayments: 'Keep',
      /**
       * Button of the modal shown when the debt is settled, deleting the planned repayments
       */
      deleteRepayments: 'Delete',
      /**
       * Title of the error notification shown when deleting the planned repayments of a settled debt fails
       */
      deleteRepaymentsFailed: 'Could not delete the planned repayments',
      tip: {
        /**
         * Title of the first step of the tip on a debt's page, pointing at the button editing the debt
         */
        editTitle: 'Edit the debt',
        /**
         * Text of the first step of the tip on a debt's page. A debt is a list of records, each with a description of its own
         */
        editBody:
          'Editing the debt changes its name and details, while each record keeps its own description.',
        /**
         * Title of the second step of the tip on a debt's page, pointing at the "Plan a repayment" button
         */
        planTitle: 'Plan a repayment',
        /**
         * Text of the second step of the tip on a debt's page, on the button that opens the form of a planned payment settling the debt
         */
        planBody:
          "Schedule the repayment of what's left of this debt, at once or in several payments.",
      },
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'Categories',
      /**
       * Tooltip of the button at the end of the categories page that opens the modal creating a category
       */
      createTooltip: 'Add a category to sort your records by',
      /**
       * Shown in place of the tree when no category matches the search
       */
      noMatch: 'No category matches.',
      /**
       * Heading of the section at the end of the categories page listing the categories the wallet needs, such as transfers and adjustments, which can't be deleted
       */
      needed: 'Needed by the wallet',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'Labels',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: 'No label yet. Create your first one!',
      /**
       * Shown in place of the list when the wallet has labels but none matches the search
       */
      noMatch: 'No label matches.',
      /**
       * Tooltip of the button at the end of the labels page that opens the modal creating a label
       */
      createTooltip: 'Add a label to tag records across categories',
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
      demo: "A demo wallet's data is made up, so nothing can be imported into it.",
      /**
       * Under the import heading, saying which files the dropzone takes
       */
      importDescription:
        'Add records from spreadsheets and other money tracking apps into this wallet',
      /**
       * Info box at the top of the import page, pointing to the home page, where a wallet can be created from a file
       *
       * A link to the home page, named "home page", is interpolated as {home}
       */
      newWallet:
        'To import as a new wallet instead, use the "Create wallet" modal from the {home}.',
      /**
       * Name of the link to the home page, interpolated in the info box at the top of the import page
       */
      homePage: 'home page',
      /**
       * Heading of the section about what the app remembers from past imports
       */
      historyTitle: 'Import history',
      /**
       * Under the import history heading
       */
      historyDescription:
        'The app remembers how you set up each kind of file, in all your wallets, so the next one like it imports even smarter.',
      /**
       * Label of the button that opens the modal forgetting the import history
       */
      forgetHistory: 'Forget import history',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'Cash',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'Opening balance',
      /**
       * Label of the exchange rate field of an account in another currency than the wallet's main currency: what one unit of the account's currency, interpolated as {currency}, is worth in the main currency, interpolated as {main}
       */
      rate: 'Value of 1 {currency} in {main}',
      /**
       * Description under the exchange rate field of the account form. Every account of the currency, interpolated as {currency}, shares one rate
       */
      rateDescription:
        'Every account in {currency} shares this rate, so changing it here changes it for all of them',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription:
        'Stored as a record under the "Adjustments" category',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'Opening balance date',
      /**
       * Label of the field holding what the account holds at a moment the user picks, shown while editing an account
       */
      currentBalance: 'Current balance',
      /**
       * Description under the current balance field, explaining that stating one books a record under the "Adjustments" category and that leaving the field empty changes nothing
       */
      currentBalanceDescription:
        'Adjust the balance to the current real balance with "Adjustments" records. Leave it empty to keep the balance as it is',
      /**
       * Label of the field holding the moment the stated current balance is counted at, shown while editing an account
       */
      currentBalanceDate: 'Balance as of',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: 'Could not save the account',
      rateTip: {
        /**
         * Title of the tip on the exchange rate field, shown the first time the user picks a currency other than the wallet's main one
         */
        title: 'Exchange rate',
        /**
         * Text of the tip on the exchange rate field and the button beside it, which looks the rate up online
         */
        body: "This rate converts the account's total into the main currency, and the button beside it looks it up for you anonymously. You can change it at any time. Each transfer keeps its own custom rate from the day it was made.",
      },
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server, which the user knows as the cloud
       */
      busy: 'Syncing with the cloud',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'Offline',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server, which the user knows as the cloud
       */
      online: 'Your device and the cloud are in sync',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, but support lets it download for a while so the user can export their data. The changes made on this device don't upload
       */
      expired: 'Read-only: no time left',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, so nothing downloads or uploads
       */
      suspended: 'Not syncing: no time left',
      /**
       * Tooltip of the sync indicator in the header when the server refuses uploads because the storage of the user, or of the owner of a wallet shared with them, is full. Changes from the server still download
       */
      storageFull: 'Read-only: storage full',
      /**
       * Tooltip of the sync indicator in the header after sync hit an error that only a bug in the app explains. It stays until the app reloads
       */
      failed: 'Unexpected error: contact support',
    },
    categoryPicker: {
      /**
       * Label of the category button when several categories are picked, where {n} is how many
       */
      count: '{n} category | {n} categories',
    },
    itemPicker: {
      /**
       * Label of a picker's button when several items are picked, where {n} is how many
       */
      count: '{n} selected | {n} selected',
      /**
       * Shown in a picker when no item matches the search
       */
      empty: 'No match',
      /**
       * Button of a picker of several items that unpicks every picked item
       */
      clear: 'Clear',
      /**
       * Button of a picker of several items that closes it once the user picked the items they want
       */
      done: 'Done',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'Icon',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'Inside',
      /**
       * Option of the category form field choosing the parent category, which puts the category at the top level, under no other
       */
      noParent: 'No category',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'The wallet needs this category, so it can be renamed but not deleted.',
      /**
       * Shown in the category form for the transfers category, whose name the record list does not show, so the user can change neither its name nor the fact it exists
       */
      named:
        'The wallet needs this category, and the app names it, so only its colour and icon can be changed.',
      /**
       * Button beside the colour field of the category form, shown when the category's colour differs from the one of the category it sits under. Sets the colour to that one
       */
      parentColor: "Use parent's colour",
      /**
       * Button inside the name field of the category form, shown when the user renamed one of the categories the wallet started with. Gives it back its default name, which then follows the app's language
       */
      defaultName: 'Use the default name',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'Could not store the category',
    },
    categoryTreeNode: {
      /**
       * Tooltip of the button on a row of the categories page that creates a category inside that one
       */
      create: 'Add a sub-category',
      /**
       * Tooltip of the lock shown in place of the delete button on a category the wallet needs, such as transfers or adjustments
       */
      needed: "The wallet needs this category, so it can't be deleted",
      /**
       * Tooltip of the lock shown in place of the delete button on a category holding, somewhere under it, a category the wallet needs
       */
      holdsNeeded:
        "A category inside it is needed by the wallet, so it can't be deleted",
    },
    categoryChipIcon: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: 'From a planned payment',
      /**
       * Screen reader text on a record that is someone's share of a record split with them. Sighted users only see an icon
       */
      share: 'Share of a split record',
    },
    categoryIconPicker: {
      /**
       * Button of the category form that opens the list of icons to choose the category's icon from. The chosen icon is shown beside it
       */
      choose: 'Choose',
      /**
       * Placeholder of the field searching the list of icons by their English name
       */
      search: 'Search icons in English',
      /**
       * Hint below the icons found by a search, also shown alone when none matched. It suggests searching generic and alternative words. In the translations, keep the examples in English, as the icons can only be searched for in English
       */
      broader:
        "Didn't find what you want? Try generic and alternative words (photo instead of picture, bowl instead of food)",
    },
    budgetItem: {
      /**
       * What a budget spent or received in its current period, against what it expects. {spent} and {amount} are amounts
       */
      spent: '{spent} of {amount}',
      /**
       * Days left in the budget's current period. {n} is the number of days
       */
      daysLeft: 'Last day | {n} days left',
      /**
       * Shown in place of the days left by a budget whose first period is yet to come. {date} is its start
       */
      startsOn: 'Starts on {date}',
      /**
       * Shown in place of the days left by a budget whose last period is over. {date} is its end
       */
      endedOn: 'Ended on {date}',
      /**
       * Badge on a budget whose periods carry what they leave or overspend into the next ones
       */
      rollsOver: 'Rolls over',
      /**
       * Shown in place of the days left when the user looks at a past period of a budget that goes on
       */
      past: 'Past period',
      /**
       * Shown under the progress of an expense budget that spent more than it expects. {amount} is how much more
       */
      over: '{amount} over',
      /**
       * Shown under the progress of a budget that hasn't reached what it expects. {amount} is how much is missing
       */
      left: '{amount} left',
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
        expense: 'Expenses',
        /**
         * Tab of the budget form for a budget counting income, and option of the budgets page's filter that leaves only those budgets
         */
        income: 'Income',
      },
      /**
       * Label of the field naming the budget
       */
      name: 'Name',
      /**
       * Help of the name field, which may stay empty
       */
      nameHelp: 'Optional, defaults to category name or labels',
      /**
       * Label of the field holding what the budget expects in each period
       */
      amount: 'Amount per period',
      /**
       * Help of the amounts of the budget, listed with the period each one starts from
       */
      amountHelp: 'Each amount applies from its period until the next one',
      /**
       * Switch making what a budget's period leaves or overspends add to, or take from, the periods after it
       */
      rollover: 'Roll over',
      /**
       * Help of the switch making what a budget's period leaves or overspends carry into the periods after it, until the next amount starts
       */
      rolloverHelp:
        'What a period leaves or overspends carries into the next ones, until the next amount',
      /**
       * Period an amount applies from. {date} is the start of that period
       */
      from: 'From {date}',
      /**
       * Accessible name of the field choosing the period a new amount applies from
       */
      period: 'First period',
      /**
       * Button inside an amount that fills it with what the matching records came to per period while that amount applies, over the last 12 months at most
       */
      average: 'Fill with the average of the matching records',
      /**
       * Button removing one amount. The amount before it then applies until the next one
       */
      deleteAmount: 'Delete amount',
      /**
       * Button adding an amount that applies from a period the user picks
       */
      addAmount: 'Add an amount',
      /**
       * Label of the field choosing the category the budget counts
       */
      category: 'Category',
      /**
       * Choice of the category field that counts records of every category
       */
      anyCategory: 'Any category',
      /**
       * Help of the labels field
       */
      labelsHelp: 'Counts records with at least one of them',
      /**
       * Label of the field holding the start of the budget's first period
       */
      start: 'Start',
      /**
       * Label of the field choosing how long each period of the budget lasts
       */
      repeats: 'Period',
      /**
       * Choice of the period field for a budget with a single period, from its start to its end, such as a trip
       */
      once: 'Once, until the end date',
      periods: {
        /**
         * Choice of the period field. {n} is the number of days each period lasts
         */
        daily: 'Every day | Every {n} days',
        /**
         * Choice of the period field. {n} is the number of weeks each period lasts
         */
        weekly: 'Every week | Every {n} weeks',
        /**
         * Choice of the period field. {n} is the number of months each period lasts
         */
        monthly: 'Every month | Every {n} months',
        /**
         * Choice of the period field. {n} is the number of years each period lasts
         */
        yearly: 'Every year | Every {n} years',
      },
      /**
       * Accessible name of the field beside the period, holding how many days, weeks, months or years each period lasts
       */
      interval: 'Length',
      /**
       * Label of the field holding the day the budget stops, excluded
       */
      end: 'End',
      /**
       * Error of the end field when it is not after the start
       */
      endBeforeStart: 'Must be after the start',
      /**
       * Label of the field holding the amount prefilled on the records added from the budget
       */
      recordValue: 'Amount per record',
      /**
       * Help of the amount per record field
       */
      recordValueHelp: 'Prefilled on the records you add from the budget',
      /**
       * Error toast shown when the budget could not be saved
       */
      failed: 'Could not save the budget',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'Delete the category "{name}"?',
      /**
       * Shown in the delete modal above the list of the category's sub-categories, which are deleted with it
       */
      branch: 'Its sub-categories are deleted too:',
      /**
       * Label of the field choosing where the records of the deleted category and its sub-categories go, when they hold records but no planned payment. {n} is the number of records
       */
      movingRecords: 'Its record moves to | Its {n} records move to',
      /**
       * Label of the field choosing where the planned payments of the deleted category and its sub-categories go, when they hold planned payments but no record. {n} is the number of planned payments
       */
      movingPlanned:
        'Its planned payment moves to | Its {n} planned payments move to',
      /**
       * Label of the field choosing where the budgets of the deleted category and its sub-categories go, when they hold budgets but no record or planned payment. {n} is the number of budgets
       */
      movingBudgets: 'Its budget moves to | Its {n} budgets move to',
      /**
       * Label of the field choosing where the contents of the deleted category and its sub-categories go, when they hold several kinds of things. {contents} is a list of `records`, `planned` and `budgets`, such as "3 records and 1 budget"
       */
      movingSeveral: 'Its {contents} move to',
      /**
       * Number of records, inserted into `movingSeveral`. {n} is the number
       */
      records: '{n} record | {n} records',
      /**
       * Number of planned payments, inserted into `movingSeveral`. {n} is the number
       */
      planned: '{n} planned payment | {n} planned payments',
      /**
       * Number of budgets, inserted into `movingSeveral`. {n} is the number
       */
      budgets: '{n} budget | {n} budgets',
      /**
       * Title of the list choosing which category the records, planned payments and budgets move to
       */
      destination: 'Move them to',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'Could not delete the category',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: 'List of accounts',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: 'Manage accounts',
      filter: {
        /**
         * Tooltip of an account tile. Clicking narrows the page to that one account. Holding or Shift+clicking adds it to the accounts shown
         */
        only: 'Show only this account, hold or Shift+click to show several',
        /**
         * Tooltip of the only account tile the page is narrowed to, and button replacing the new account button while the page is narrowed. Both widen the page back to every account
         */
        all: 'Show all accounts',
      },
      tip: {
        /**
         * Title of the tip on the button creating an account, shown while the wallet has none
         */
        title: 'Create your first account',
        /**
         * Text of the tip on the button creating an account, saying what an account is
         */
        body: 'An account is where your money is, such as a bank account, a card or cash. Records need one.',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'Latest records',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'Show records of the last',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: 'All accounts',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: 'New record',
      /**
       * Title of the question shown when the user closes, without saving, the record form the iPhone app filled from an Apple Pay payment
       */
      paymentClosedTitle: 'Record this transaction later?',
      /**
       * Body of the question shown when the user closes, without saving, the record form filled from an Apple Pay payment
       */
      paymentClosedDescription:
        'Later offers this Apple Pay transaction again the next time you open the app. Discard drops it for good.',
      /**
       * Button keeping the Apple Pay payment, to offer it again the next time the app opens
       */
      later: 'Later',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'Accounts',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's categories
       */
      categories: 'Categories',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's labels
       */
      labels: 'Labels',
      /**
       * Accessible name of the tabs narrowing the records to income, expenses or transfers
       */
      kind: 'Kind of records',
      kinds: {
        /**
         * Tab showing every kind of record
         */
        all: 'All',
        /**
         * Tab showing only the records bringing money in, transfers left out
         */
        income: 'Income',
        /**
         * Tab showing only the records taking money out, transfers left out
         */
        expense: 'Expenses',
        /**
         * Tab showing only the transfers, between the wallet's accounts or with the outside
         */
        transfer: 'Transfers',
      },
    },
    colorInput: {
      /**
       * Accessible name of the colour swatch of a colour field, which opens the colour picker
       */
      choose: 'Choose a color',
      /**
       * Tooltip of the button at the end of a colour field that empties it, so the default colour is used
       */
      clear: 'Use the default color',
    },
    currencyInput: {
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: 'Use {currency}',
      /**
       * Tooltip and accessible name of the button next to the currency picker, shown when the chosen currency is a custom one. It opens a modal to rename it or change its decimals
       */
      edit: 'Edit currency',
    },
    currencyModal: {
      /**
       * Option of the decimals field in the custom currency modal, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} decimal | {count} decimals',
      /**
       * Label of the field in the custom currency modal setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'Decimals',
      /**
       * Message under the fields of the custom currency modal, when the wallet already uses that currency. The currency's name before the edit is interpolated as {currency}
       */
      shared: 'Applies to everything in this wallet in {currency}',
      /**
       * Error under the name field of the custom currency modal, when the name is a currency the wallet already uses or a standard one. The typed name is interpolated as {currency}
       */
      exists: '{currency} already exists. Pick it from the list',
      /**
       * Title of the modal adding a currency that isn't in the list, such as a cryptocurrency or loyalty points, or renaming one
       */
      title: 'Custom currency',
    },
    rateSearchButton: {
      /**
       * Tooltip and accessible name of the button next to an exchange rate field. It opens a web search for what one unit of {from} is worth in {to}
       */
      label: 'Look up the rate of {from} in {to} anonymously',
    },
    recordFormModal: {
      /**
       * Title and submit button of the form when the new entry creates a debt and is a planned payment at the same time
       */
      createDebtAndPlanned: 'Create debt and planned payment',
      /**
       * Offer shown after the user edited a transfer whose other side is in their wallet {wallet}, when that side now has another date or amount. Accepting gives it the date, and the amount when both accounts have the same currency
       */
      matchPeer: 'Update the other side in "{wallet}" to match?',
      /**
       * Button accepting the offer to update the other side of a transfer in another wallet
       */
      acceptMatchPeer: 'Update',
      /**
       * Offer shown after the user deleted a transfer whose other side is in their wallet {wallet}, or sent it somewhere else. Accepting deletes that other side
       */
      deletePeer: 'Also delete the other side in "{wallet}"?',
      /**
       * Button accepting the offer to delete the other side of a transfer in another wallet
       */
      acceptDeletePeer: 'Delete',
      /**
       * Button dismissing the offer to update or delete the other side of a transfer in another wallet
       */
      declinePeer: 'Keep',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'Groceries Ltd.',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'Monthly groceries',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: 'Delete record',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'This record will be deleted on every device holding this wallet.',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'Both halves of this transfer will be deleted, on every device holding this wallet.',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: 'Could not save the record',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: 'Could not delete the record',
      /**
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'This start date cannot be used',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        'Moving the start date re-plans every payment after it, so it has to come after the last payment already recorded. Nothing already recorded is changed.',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'Edit planned payment',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'Record this payment',
      /**
       * Title of the form, and label of the button opening it, when the next payment of a planned payment that validates itself is turned into a record before its date
       */
      validateEarly: 'Record this payment early',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'This date has passed',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        'The date you picked has passed, so this will be recorded as an ordinary entry rather than planned. Cancel to change the date.',
      /**
       * Title of the modal shown when an entry added from a budget is dated outside that budget, so the budget doesn't count it
       */
      outsideBudgetTitle: 'Outside the budget',
      /**
       * Paragraph of the modal shown when an entry added from a budget is dated outside that budget
       */
      outsideBudgetWarning:
        'The date you picked is before the budget starts or after it ends, so the budget will not count this entry. Cancel to change the date.',
      /**
       * Title of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureTitle: 'This date is in the future',
      /**
       * Paragraph of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureWarning:
        'The date you picked is in the future, so this will be a planned payment rather than a record. Cancel to change the date.',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'This planned payment will be deleted on every device holding this wallet. The entries it already recorded are kept.',
      /**
       * Label of the button deleting a planned payment, and title of the modal confirming it
       */
      deletePlanned: 'Delete planned payment',
      /**
       * Title of the error notification shown when the planned payment could not be deleted
       */
      deletePlannedFailed: 'Could not delete the planned payment',
      /**
       * Tooltip of the disabled button moving part of a record to another category, when the record is a transfer or on a debt, or when it has no amount left to move
       */
      movePartBlocked: 'Nothing can be moved',
      /**
       * Title of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardTitle: 'Close without saving?',
      /**
       * Body of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardWarning:
        'You moved part of this record to another category, which lowered its amount. If you close without saving, the move is lost and the record keeps its original amount.',
      /**
       * Button of the confirmation that closes it and returns to the record form
       */
      keepEditing: 'Keep editing',
    },
    recordMovePartModal: {
      /**
       * Hint of the amount to move: the field also takes a calculation with + - * and /, and shows its result. Keep the example as it is
       */
      calculate: 'You can do math, such as 4.5+12',
      /**
       * Title of the modal moving part of the amount of a record to another category, and label of the button opening it
       */
      title: 'Move part to another category',
      /**
       * Description of the modal moving part of the amount of a record to another category
       */
      description:
        'The part becomes its own record when you save, with the same date, account and payee.',
      /**
       * Under the amount field, while it holds no amount that can move. {amount} is the amount the moved part has to stay below
       */
      limit: 'Less than {amount}',
      /**
       * Under the amount field. {amount} is what stays on the record once the part has moved
       */
      rest: '{amount} stays on this record',
      /**
       * Button moving the part to the category
       */
      move: 'Move',
      tip: {
        /**
         * Title of the tip shown the first time the user opens the modal
         */
        title: 'Move or split?',
        /**
         * Text of the tip, telling moving a part apart from sharing a payment with other people. {split} is the label of the record form's button for the latter, `recordShares.add`
         */
        body: 'Move when part of this record should be in another category, like socks and groceries bought together. If instead the expense is shared with someone, close this and use "{split}" in the record instead.',
      },
    },
    recordFormKinds: {
      /**
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: 'Switch the kind of record',
      kinds: {
        /**
         * Option of the record form field choosing the kind of record, for money coming into the wallet
         */
        income: 'Income',
        /**
         * Option of the record form field choosing the kind of record, for money going out of the wallet
         */
        expense: 'Expense',
        /**
         * Option of the record form field choosing the kind of record, for money moving between two accounts, or in or out of the wallet without being earned or spent
         */
        transfer: 'Transfer',
        /**
         * Option of the record form field choosing the kind of record, for an entry on a debt whose amount is fixed to bring the debt back to zero
         */
        settle: 'Settle',
      },
    },
    recordFormAmounts: {
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'Received amount',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'Exchange rate',
      /**
       * Tooltip of the amount of the other side of a transfer to another of the user's wallets, named {wallet}, when the user clicks it. That amount can only be changed in that wallet
       */
      peerAmount: 'Change this amount in "{wallet}"',
    },
    recordFormSides: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'From account',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'To account',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: 'Must be the other side of the transfer',
      /**
       * Message shown under the second side of a transfer when neither side is an account of the wallet the form is open in, such as Outside and an account of another wallet
       */
      noWalletSide: 'One side must be an account of this wallet',
      /**
       * Message shown under a side of a transfer when the user picks an account of the wallet that holds the transfer's other side, while that side hasn't downloaded to this device
       */
      peerNotLoaded:
        "The other side in this wallet hasn't downloaded yet, try again once online",
      /**
       * Message shown under the second side of a transfer that would become a planned payment, when one side is an account of another wallet
       */
      plannedOtherWallet: "A planned transfer can't use another wallet yet",
      /**
       * Label above the account a transfer takes money from, when that account is in another of the user's wallets, named {wallet}
       */
      fromWallet: 'From {wallet}',
      /**
       * Label above the account a transfer puts money into, when that account is in another of the user's wallets, named {wallet}
       */
      toWallet: 'To "{wallet}"',
    },
    recordFormSchedule: {
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'Date and time',
      /**
       * Option of the recurrence dropdown making an entry a normal one-time entry
       */
      oneTime: 'One-time',
      /**
       * Label of the field choosing the interval of a recurring entry
       */
      recurrence: 'Recurrence',
      /**
       * Option of the recurrence dropdown opening the recurrence picker, to choose how often the entry repeats
       */
      chooseRecurrence: 'Choose recurrence',
      /**
       * Option of the recurrence dropdown of a recurring entry, opening the recurrence picker to change how often the entry repeats
       */
      editRecurrence: 'Edit recurrence',
      recurrenceFromPlanned: {
        /**
         * Description under the recurrence field when editing a record created from a planned payment, whose recurrence and auto-validation can't be changed from the record
         *
         * A link to the planned payment's page is interpolated as {page}
         */
        base: 'This record comes from a planned payment. Change its recurrence and auto-validation on {page}',
        /**
         * Name of the link to the page of the planned payment a record was created from, interpolated in the description under the recurrence field
         */
        page: "the planned payment's page",
      },
      /**
       * Label of the switch that lets each occurrence of a recurring payment become a record on its own once its date has passed
       */
      autoValidate: 'Auto validate',
      autoValidateTip: {
        /**
         * Title of the tip on the auto validate checkbox, shown the first time the user makes a record recurring
         */
        title: 'Auto validate',
        /**
         * Text of the tip on the auto validate checkbox. Validating a payment turns it into a record
         */
        body: 'Unticked, you validate each payment yourself. Ticked, each payment becomes a record on its own once its date has passed. Either way, you can still validate a payment early, or edit one that was validated automatically.',
      },
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'Start date and time',
      /**
       * Label of the field holding when a one-time planned payment is due, as long as no recurrence is chosen
       */
      futureDate: 'Future date and time',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        'A new start date has to come after every payment already recorded',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'Invalid date and time',
    },
    recordFormDebt: {
      /**
       * Label of the button that books the entry on a debt, as money lent to or borrowed from someone, and title of the modal listing the debts to pick from
       */
      linkDebt: 'Lend/Borrow',
      /**
       * Tooltip of the disabled button that books the entry on a debt, shown when the entry is a transfer, which can't be booked on a debt
       */
      linkDebtTransfer: 'Cannot link a transfer to a debt',
      /**
       * Label of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebt: 'New debt',
      /**
       * Tooltip of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebtTooltip: 'Open a new debt and link this entry to it',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: 'Debt with: {name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: 'Unlink from debt',
    },
    recordShares: {
      /**
       * Label of the list of people a record is split with, each owing part of it or having paid part of it
       */
      title: 'Split with',
      /**
       * Button in the person picker creating a new debt with the name typed in the search, interpolated as {payee}
       */
      createDebt: 'New debt with {payee}',
      /**
       * Accessible name of the amount of a share. Its placeholder is the currency code
       */
      amount: 'Amount',
      /**
       * Option of a share where the person owes the user that amount, as they paid it for them
       */
      owesMe: 'owes me',
      /**
       * Option of a share where the user owes the person that amount, as they paid it for the user
       */
      iOwe: 'I owe',
      /**
       * Button at the bottom of the person picker of a split share, which removes the share
       */
      remove: 'Remove share',
      /**
       * Line under the shares giving the part of the total that is the user's own, interpolated as {amount}
       */
      part: 'Your part: {amount}',
      /**
       * Button beside the user's part giving every share and the user's part the same amount
       */
      splitEvenly: 'Split evenly',
      /**
       * Tooltip of the button splitting the total evenly. Warns that it replaces the amount of every share
       */
      splitEvenlyTooltip:
        'Give everyone, you included, the same part of the total',
      /**
       * Button adding a person to share the record with
       */
      add: 'Split',
      /**
       * Short error beside the title of the shares when one has no person or no amount above zero
       */
      incomplete: 'Missing person or amount',
      /**
       * Short error beside the title of the shares when two of them are with the same person
       */
      twice: 'Same person twice',
      /**
       * Short error beside the title of the shares when what others owe the user is the whole amount or more, leaving the user no part
       */
      owedTooMuch: 'Owed shares too high',
      /**
       * Short error beside the title of the shares when what others paid for the user is more than the amount
       */
      paidTooMuch: 'Paid shares too high',
      tip: {
        /**
         * Title of the tip shown once the user split a record with someone for the first time
         */
        title: 'Splitting a record',
        /**
         * Text of the tip on the shares of a record. "Owes me" and "I owe" are the two options of the select on each share
         */
        body: 'You paid 90 for dinner with two friends who each owe you a third: record one 90 expense and add each friend for 30 under "owes me". Only your share counts in the category, and each friend\'s debt goes up. "I owe" covers the reverse, like a friend paying for your pizza or a purchase you\'ll finish paying later.',
      },
    },
    recordItem: {
      /**
       * Screen reader text before the full amount shown under a split record's own part, the amount a bank statement shows
       */
      total: 'Full amount, before the split',
    },
    recordRecurrenceModal: {
      /**
       * Title of the modal where the user chooses how often a planned payment repeats
       */
      title: 'Recurrence',
      /**
       * Label of the row choosing how many days, weeks, months or years separate two payments, as in "Every 2 months"
       */
      every: 'Every',
      periods: {
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few days, as in "Every 2 days"
         */
        daily: 'day | days',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few weeks, as in "Every 2 weeks"
         */
        weekly: 'week | weeks',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few months, as in "Every 2 months"
         */
        monthly: 'month | months',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few years, as in "Every 2 years"
         */
        yearly: 'year | years',
      },
      /**
       * Label of the select choosing the weekdays of a weekly recurrence
       */
      weekdays: 'On',
      /**
       * Option of a monthly recurrence paying on the day of the month of the start date. {day} is that day, like 15
       */
      sameDay: 'Same day each month, the {day}',
      sameWeekday: {
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the first given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        first: 'Every first {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the second given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        second: 'Every second {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the third given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        third: 'Every third {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the fourth given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        fourth: 'Every fourth {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the last given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        last: 'Every last {weekday}',
      },
      /**
       * Label of the select choosing when the recurrence stops
       */
      ending: 'Ends',
      endings: {
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which never stops
         */
        never: 'Never',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops on a date the user picks
         */
        until: 'On a date',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops after a number of payments the user picks
         */
        count: 'After some payments',
      },
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the date of the last payment of a planned payment, included
       */
      until: 'Last payment on or before',
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the number of payments of a planned payment, the first one included
       */
      count: 'Number of payments',
      /**
       * Error shown in the recurrence modal when the date of the last payment of a planned payment comes before its start date
       */
      untilBeforeStart: 'Pick a date after the start date',
      /**
       * Button closing the recurrence modal and putting the chosen recurrence in the record form
       */
      done: 'Done',
    },
    plannedItem: {
      /**
       * Shown in place of the name of a planned payment that has none, which a one-off payment needs no description for
       */
      unnamed: 'Planned payment',
      /**
       * Shown in place of the recurrence of a planned payment that has no payment left to come
       */
      ended: 'Ended',
      /**
       * Badge counting the payments of one planned payment that have come due and are waiting for the user to confirm them
       */
      waiting: '{n} waiting | {n} waiting | {n} waiting',
      /**
       * Badge on a planned payment whose payments become records on their own when their date passes. The user doesn't have to approve them
       */
      autoValidates: 'Auto validates',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'Sort',
      /**
       * Accessible name of the handle above the filter bar, which opens and closes the drawer holding the other filters
       */
      filters: 'Filters',
      /**
       * Button at the end of the filter bar putting every filter but the span back to showing everything, the search included
       */
      clear: 'Clear filters',
      /**
       * Tooltip of the button at the end of a search box that empties it
       */
      clearSearch: 'Clear search',
      /**
       * Tooltip and accessible name of the button standing for the search and the clear button on a phone, while the span selector takes their room. Pressing it shows them again
       */
      more: 'Search and clear filters',
    },
    persistenceModal: {
      /**
       * Title of the modal shown after login or signup in the web app, before the app asks the browser to keep its data. Some browsers then ask the user whether to allow it
       */
      title: 'Data persistence',
      /**
       * Text of the modal shown before the app asks the browser to keep its data
       */
      description:
        'Your browser could decide to delete your wallets if your disk space runs low. To prevent this, we will now request that it persists your data. Some browsers will ask you permission when you click continue.',
      /**
       * Button of the modal that closes it, after which the browser may ask its question
       */
      continue: 'Continue',
    },
    databaseRescueModal: {
      /**
       * Title of the modal shown when this device couldn't update its local database to the app's new version. The app can't be used until the user resets it
       */
      title: "Local data can't be updated",
      /**
       * Text of the modal shown when this device couldn't update its local database to the app's new version
       */
      description:
        "This device couldn't update its local data to this version of the app. Your data is still there, but the app can't use it until you reset it.",
      /**
       * Text of the modal shown when this device couldn't update its local database, saying what to do. The reset button stays disabled until the user downloaded the backup
       */
      steps:
        "Download a backup first, then reset. The wallets stored on the server will download again, and the app offers to restore those that don't from the backup. Changes that hadn't uploaded yet are only in the backup.",
      /**
       * Text of the modal shown when this device couldn't update its local database and holds no wallets, so the user can reset without a backup. Replaces the two other texts
       */
      nothingToBackUp:
        "This device couldn't update its local data to this version of the app. There are no wallets to back up on it, so you can reset its data right away.",
      /**
       * Button opening the list of wallets to download one export file each from, before the user resets the local data. Shows a check once every wallet was downloaded
       */
      backUp: 'Download backup',
      /**
       * Button deleting the local data that couldn't be updated, then reloading the app
       */
      reset: 'Reset local data',
      /**
       * Title of the error shown when the backup couldn't be made. The user can still reset
       */
      backupFailed: "The backup couldn't be made",
      /**
       * Title of the error shown when the local data couldn't be deleted, usually because the app is open in another tab
       */
      resetFailed: "Couldn't reset. Close the app's other tabs and try again",
    },
    databaseRestoreModal: {
      /**
       * Title of the modal, or of the notification, shown after the local data was reset
       */
      title: 'Local data reset',
      /**
       * Text of the modal shown after the local data was reset, asking for the backup files to restore the wallets no account holds
       */
      description:
        'The reset worked. Choose the backup files you downloaded to restore the wallets that were only on this device. The wallets stored on the server download again by themselves.',
      /**
       * Text of the notification shown after the local data was reset, when the user is logged in and no wallet needs the backup
       */
      downloading: 'Your wallets download again from the server.',
      /**
       * Button opening the file picker to choose the backup files
       */
      restore: 'Restore from backup',
      /**
       * Button closing the modal without restoring anything. It doesn't show again
       */
      skip: 'Skip',
      /**
       * Notification shown once the wallets were restored from the backup
       */
      restored: '{n} wallet restored | {n} wallets restored',
      /**
       * Title of the error shown when restoring from the backup failed
       */
      failed: "The wallets couldn't be restored",
    },
    unsupportedDeviceModal: {
      /**
       * Title of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      title: 'The app closed unexpectedly',
      /**
       * Text of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      description:
        'You might have closed it too fast, or your device might not have enough memory.',
      /**
       * Recommendation shown in the modal, below the text suggesting why the app closed. Firefox Mobile is the Android browser, which runs the web app on such phones
       */
      firefox:
        'If it keeps failing, we recommend using the web app in Firefox Mobile.',
      /**
       * Button of the modal, in the Android app only, opening the web app in the phone's browser
       */
      openWebApp: 'Open the web app',
      /**
       * Button of the modal, loading the local database again
       */
      tryAgain: 'Try again',
    },
    tipHost: {
      /**
       * Accessible name of the button closing a tip, which then never shows again
       */
      close: 'Close the tip',
      /**
       * Button of every tip that stops showing tips until the user turns them back on in the settings
       */
      turnOff: 'Turn off tour',
      /**
       * Button of a tip with several steps, going back to the previous step
       */
      back: 'Back',
      /**
       * Button of a tip with several steps, going to the next step
       */
      next: 'Next',
      /**
       * Button of the last step of a tip, closing it for good
       */
      gotIt: 'Got it',
      /**
       * Title of the toast shown after the user turned tips off
       */
      turnedOff: 'Tour disabled',
      /**
       * Text of the toast shown after the user turned tips off
       */
      turnedOffDescription:
        'You can enable it again or restart it in the settings.',
    },
    paymentUnfiledModal: {
      /**
       * Title of the modal listing the Apple Pay payments the iPhone app could not record by itself, because the user did not pick an account for them in Shortcuts or the account is gone
       */
      title: 'Apple Pay transactions',
      /**
       * Below the title of the modal listing the Apple Pay payments waiting for a wallet
       */
      description: 'Choose the wallet of each transaction to record it.',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the list of wallets to record it in. Also the hidden name of that list
       */
      choose: 'Choose wallet',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the record form filled from it, when the user has a single wallet
       */
      record: 'Record',
      /**
       * Title of the confirmation before dropping one Apple Pay payment of the list
       */
      discardTitle: 'Discard this transaction?',
      /**
       * Body of the confirmation before dropping one Apple Pay payment of the list
       */
      discardDescription: "It won't be recorded or offered again.",
      /**
       * Title of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeTitle: 'Record these transactions later?',
      /**
       * Body of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeDescription:
        'Later lists them again the next time you open the app. Discard all drops them for good.',
      /**
       * Button keeping every Apple Pay payment of the list, to list them again the next time the app opens
       */
      later: 'Later',
      /**
       * Button dropping every Apple Pay payment of the list for good
       */
      discardAll: 'Discard all',
      /**
       * In place of the merchant of an Apple Pay payment, when the bank did not give one
       */
      noMerchant: 'Unknown merchant',
      /**
       * In place of the amount of an Apple Pay payment, when the bank did not give one
       */
      noAmount: 'No amount',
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
        'Enter Apple Pay transactions in naito Wallet automatically with Shortcuts.',
      /**
       * Button opening the ready-made automation in the Shortcuts app, or the steps to create it by hand. Also the title of those steps
       */
      add: 'Add the automation',
      /**
       * Below the button adding the automation. Shortcuts adds every automation switched off
       */
      turnOn:
        'In Shortcuts, check which cards run it, then turn the automation on.',
      steps: {
        /**
         * First step of setting up the automation. Automation, Wallet and the + are named as in the Shortcuts app
         */
        trigger: 'In Shortcuts, open Automation, tap + and choose Wallet.',
        /**
         * Second step. "Run Immediately" is named as in the Shortcuts app
         */
        cards: 'Pick your cards, choose Run Immediately, then tap Next.',
        /**
         * Third step. "Add payment" and "Review payment" are the names of the app's actions in Shortcuts
         */
        action:
          'Choose the naito Wallet action "Add payment" to silently record, or "Review payment" to open the app and validate.',
        /**
         * Fourth step. "Shortcut Input", Amount, Merchant and "Card or Pass" are named as in the Shortcuts app
         */
        fields:
          "Set Amount, Merchant and Card to the Shortcut Input's Amount, Merchant and Card or Pass, and pick the naito Wallet account.",
      },
      /**
       * Button opening the Shortcuts app
       */
      open: 'Open Shortcuts',
    },
    settingsDemoWallets: {
      /**
       * Title of the settings section creating a demo wallet, a wallet of made-up data that stays on this device
       */
      title: 'Demo wallets',
      /**
       * Text of the settings section creating a demo wallet, a wallet of made-up data, above one button per kind of demo wallet
       */
      description:
        'Explore the app with a wallet of made-up data. It stays on this device, and you can delete it at any time.',
      /**
       * Tooltip of the button of a kind of demo wallet this device already has, since there can only be one of each
       */
      exists: 'You already have this demo wallet',
    },
    settingsTips: {
      /**
       * Title of the settings section about the tips that explain the app the first time the user meets a feature
       */
      title: 'Tour',
      /**
       * Label of the switch turning every tip on or off
       */
      show: 'Show tour',
      /**
       * Button that shows again every tip the user already closed, and turns tips back on
       */
      showAgain: 'Restart the tour',
      /**
       * Toast shown after the user asked to see every tip again. Each tip shows when the user next reaches what it explains
       */
      shownAgain: 'The tour will start over as you use the app',
      /**
       * Title of the error toast shown when the tip settings could not be saved
       */
      failed: 'Could not save the tip settings',
    },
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
      /**
       * Warning in the logout modal for an account with no paid time, which the server deletes on a date interpolated as {date}. A button below it opens the window that switches to the offline version
       */
      deletion:
        'Your account is not paid, so it will be deleted on {date}, with every wallet stored on the server. To keep your wallets on this device, switch to the offline version instead.',
      rotating:
        'This device is replacing the key of a wallet. Logging out now would corrupt it. It could only be recovered if you have another trusted device with a full copy of that wallet.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        "{count} change hasn't been uploaded yet and will be lost. | {count} changes haven't been uploaded yet and will be lost.",
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'You no longer have access to {count} wallet that is still stored on this device, and it will be lost. Keep a copy of it first. | You no longer have access to {count} wallets that are still stored on this device, and they will be lost. Keep a copy of them first.',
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
        rotatingHere: 'Replacing the keys...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'Key replacement was interrupted',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'You no longer have access to this wallet',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'Another device is replacing the keys...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          "Shared by someone you haven't verified. Open a greeting link from them to use it",
        /**
         * Shown under the name of a wallet whose sharer replaced their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'The sharer replaced their keys. Verify their identity again with a new greeting link to use this wallet',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because they replaced their own keys since it was shared with them
         */
        unreadable:
          'Send another greeting link to the sharer so they can verify your new identity',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: 'Open this wallet',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: 'This wallet cannot be opened',
        /**
         * Tooltip of the link of a wallet whose key is being replaced, on this device or another. It can be opened again once the replacement is done
         */
        openRotating: 'This wallet can be opened once its keys are replaced',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'Take over the key replacement',
        /**
         * Tooltip of the button that opens the modal to rename a wallet and change it's currency
         */
        edit: 'Edit',
        /**
         * Tooltip of the button that writes a wallet to a file the user downloads, and the label of that action in the overflow menu
         */
        export: 'Export',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'Duplicate',
        /**
         * Tooltip of the button that copies a wallet the user lost access to into a new one of their own, and the label of that action in the overflow menu
         */
        keepCopy: 'Keep copy',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'Shared with you by "{nickname}"',
    },
    walletLeaveDemoModal: {
      /**
       * Title of the modal shown when the user leaves a demo wallet, a wallet of made-up data, for any other page
       */
      title: 'Delete the demo wallet?',
      /**
       * Text of the modal shown when the user leaves a demo wallet, a wallet of made-up data, asking whether to delete it
       */
      body: 'You are leaving the demo wallet. You can delete it now, and create another one from the settings if you need it again.',
      /**
       * Button of the modal shown when the user leaves a demo wallet, keeping the demo wallet and going on to the page the user asked for
       */
      keep: 'Keep it',
      /**
       * Title of the error toast shown when the demo wallet could not be deleted
       */
      failed: 'Could not delete the demo wallet',
    },
    walletDemoModal: {
      /**
       * Title of the modal offering a demo wallet when the user creates their first wallet
       */
      title: 'Try a demo wallet first?',
      /**
       * Text of the modal offering a demo wallet when the user creates their first wallet. A demo wallet is a wallet of made-up data, which stays on this device
       */
      body: 'Some people find it easier to explore with examples. A demo wallet is filled with made-up accounts, records and budgets that stay on this device, and you can delete it at any time.',
      /**
       * Button of the modal offering a demo wallet, declining the demo and going on to create an empty wallet
       */
      decline: 'No, create an empty wallet',
      /**
       * Toast shown after the user declined the demo wallet
       */
      declined: 'You can create a demo wallet at any time from the settings.',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'Create',
      /**
       * Label of the button that submits the wallet creation form once a file was chosen, which fills the new wallet with what that file holds
       */
      import: 'Import',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'Creating the wallet failed',
      /**
       * Title of the error notification shown when the wallet could not be filled with what the chosen file holds
       */
      importFailed: 'Importing the file failed',
      /**
       * Heading of the section of the wallet creation form where a file fills the new wallet
       */
      importTitle: 'Import',
      /**
       * Description under the heading of the import section of the wallet creation form, saying what choosing a file is for
       */
      importDescription:
        'Migrate from another money tracking app or restore a backup',
      /**
       * Name of the detected format of the chosen file, where the format is interpolated as {format} and the version of it the file was written in as {version}
       */
      formatVersion: '{format} (version {version})',
      /**
       * Shown in the import box of the wallet creation form once a file is chosen, saying how many records it would add to the wallet. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '{count} record | {count} records',
      /**
       * Shown in the import box of the wallet creation form once a spreadsheet is chosen, saying the user picks its rows on the next page
       */
      rowsLater: 'Choose the rows to import once the wallet is created',
      /**
       * Tooltip of the button that forgets the chosen file, so another one can be chosen
       */
      clear: 'Choose another file',
      /**
       * Label of the field of the wallet creation form choosing which set of categories the new wallet starts with
       */
      template: 'Categories',
      /**
       * Under the categories field of the wallet creation form. The set can't be swapped for another once the wallet exists, only edited
       */
      templateDescription:
        'The categories the wallet starts with. You can edit them later',
      /**
       * Shown in the categories field of the wallet creation form once a backup of a wallet is chosen, which brings its own categories
       */
      templateFromFile: 'From the file',
      templates: {
        /**
         * Option of the categories field of the wallet creation form: categories for personal finances, such as groceries or rent
         */
        personal: 'Personal',
        /**
         * Option of the categories field of the wallet creation form: categories for a business, such as sales revenue or payroll
         */
        business: 'Business',
        /**
         * Option of the categories field of the wallet creation form: only the few categories every wallet needs, such as transfers
         */
        empty: 'Empty',
      },
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'Export wallet',
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'Wallet file',
          /**
           * Under the wallet file choice of the export modal
           */
          description: 'A file the app can import again',
        },
        csv: {
          /**
           * Label of the export modal's choice writing a CSV file, holding the records only
           */
          label: 'CSV',
          /**
           * Under the CSV choice of the export modal
           */
          description: 'The records, to open in a spreadsheet',
        },
      },
      csvDescriptions: {
        /**
         * Paragraph of the export modal, shown when exporting every record of the wallet as CSV, saying what the file holds
         */
        all: 'The file holds every record, one per row, with its account, category and labels written out. Links to planned payments and debts are lost.',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows as CSV, saying what the file holds
         */
        filtered:
          'The file holds the records the page shows, one per row, with their account, category and labels written out.',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'The file holds everything in the wallet: every record, planned payment, account, category, label and debt.',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows, saying what the file holds
         */
        filtered:
          'The file holds the records the page shows, and everything they are linked to.',
      },
      elsewhere: {
        all: {
          /**
           * Line at the bottom of the export modal opened from the records page, which exports only the records the page shows. A link to the wallet list, which opens the export of the whole wallet, is interpolated as {page}
           */
          base: 'To export the whole wallet, go to {page}.',
          /**
           * Name of the link to the wallet list, interpolated at the bottom of the export modal
           */
          page: 'the wallet list',
        },
        filtered: {
          /**
           * Line at the bottom of the export modal that exports the whole wallet. A link to the records page is interpolated as {page}
           */
          base: 'To export only some records, filter them on {page} and export from there.',
          /**
           * Name of the link to the records page, interpolated at the bottom of the export modal
           */
          page: 'the records page',
        },
      },
      /**
       * Warning at the top of the export modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the file may be incomplete
       */
      incomplete:
        'This device may not hold all of "{name}", and could not download what may be missing, so the file may be incomplete.',
      /**
       * Shown in the export modal in place of the number of records to export while the wallet is still being read
       */
      counting: 'Counting records...',
      /**
       * Shown in the export modal, saying how many records the file would hold. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records:
        '{count} record will be exported | {count} records will be exported',
      /**
       * Label of the button that saves the wallet to a file
       */
      export: 'Export',
      /**
       * Title of the error notification shown when the wallet could not be written to a file
       */
      failed: 'Exporting the wallet failed',
    },
    importChooserModal: {
      /**
       * Title of the modal shown in the Android app when another app opens a file with it, through "Open with" or "Share"
       */
      title: 'Import file',
      /**
       * Below the title of the modal asking which wallet to import a file into. The file's name is interpolated as {name}
       */
      description: 'Choose the wallet to import "{name}" into.',
      /**
       * Button below the list of wallets that creates a new wallet from the file
       */
      newWallet: 'New wallet from this file',
    },
    importDropzone: {
      /**
       * Label of the box where the user drops or chooses a file to import, in the wallet creation form and on the import page
       */
      label: 'Drop or browse file',
      /**
       * Shown in the file import box in place of its label while the chosen file is being read. Reading a file of years of records takes a moment
       */
      reading: 'Reading the file...',
    },
    importDropzoneNote: {
      /**
       * Shown under the file import box, listing every kind of file and app we read. The list is interpolated as {formats}. Each app is spelled the way the app spells its own name
       */
      formats: 'Supported formats: {formats}',
      /**
       * Label of the link to the support page, shown under the file import box after the message saying the chosen file is of no format the app can read
       */
      support: 'Ask us to support it',
      failures: {
        /**
         * Shown under the file import box when no format recognises the chosen file, followed by a link to the support page
         */
        unsupported: 'We do not know this file format yet.',
        /**
         * Shown under the file import box when the chosen file was exported from a newer version of the app than this one
         */
        newerVersion:
          'This file was exported from a newer version of the app. Update the app to import it',
        /**
         * Shown under the file import box when the chosen file is of a format we read, but damaged, so there is nothing we can take out of it
         */
        malformed: 'This file is damaged and cannot be read',
        /**
         * Shown under the file import box when the chosen file is too large for the app to read at all
         */
        tooLarge: 'This file is too large to read',
      },
    },
    importHistoryModal: {
      /**
       * Title of the modal confirming that the app forgets how the user set up past imports
       */
      title: 'Forget import history?',
      /**
       * Paragraph of the modal saying what forgetting the import history changes
       */
      description:
        'You will set up the next files you import again. Records already imported stay as they are.',
      /**
       * Label of the button confirming
       */
      forget: 'Forget',
      /**
       * Title of the error notification shown when the import history could not be forgotten
       */
      failed: 'Could not forget the import history',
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
        'This Money Manager spreadsheet leaves out repeating transactions, and what a transfer adds to an account in another currency. Import its backup file (.mmbak) instead to keep everything.',
      steps: {
        /**
         * Title of the import modal while the user checks how we read the file, and answers what we couldn't detect
         */
        columns: 'Your file',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'Mapping',
        /**
         * Title of the import modal while the user turns on or off what the import does on its own, such as finding recurring payments
         */
        smart: 'Smart options',
        /**
         * Title of the import modal while the user picks the rows to import
         */
        rows: 'Rows',
      },
      /**
       * Shown with a spinner when the import modal opens, while it gets the chosen file ready. Reading a template and the wallet's accounts, categories and labels can take a moment
       */
      preparing: 'Preparing your import...',
      /**
       * Name of the current step in the title of the import modal, followed by its position. The step name is interpolated as {step}, its number as {current} and the number of steps as {total}
       */
      stepNumber: '{step} ({current}/{total})',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'Sheet',
      /**
       * Shown on a step of the import modal when the app filled in the earlier steps from how the user set up a similar file before
       */
      skipped:
        "You've imported a similar file before, so we filled the previous steps automatically.",
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'Pick categories automatically',
      /**
       * Label of the switch that replaces the payee of each row by the name the wallet already uses for it, such as "Migros" for "MIGROS 4471"
       */
      walletPayees: 'Use the payee names of your wallet',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns:
        'Pick a column holding the date and one holding the amount.',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'Imported account',
      /**
       * Shown when an account the import creates has a currency other than the wallet's, and the user hasn't given its exchange rate yet
       */
      needsRates: 'Give the exchange rate of each new currency.',
      /**
       * Label of the button going back one step
       */
      back: 'Back',
      /**
       * Label of the button going to the next step
       */
      next: 'Next',
      /**
       * Label of the button importing the picked rows. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      import: 'Import {count} row | Import {count} rows',
      /**
       * Title of the error notification shown when the file could not be read or imported
       */
      failed: 'Importing the file failed',
      /**
       * Title of the error notification shown when the rows were imported, but remembering how the file was read for next time failed
       */
      templateFailed: 'Could not remember how this file was read',
      /**
       * Title of the confirmation shown when the user closes the import modal before importing
       */
      discardTitle: 'Discard the import?',
      /**
       * Body of the confirmation shown when the user closes the import modal before importing
       */
      discardDescription:
        'The columns, mapping and rows you chose for this file will be lost.',
      /**
       * Button of the confirmation that closes it and returns to the import modal
       */
      keepImporting: 'Keep importing',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Warnings and Skipped are the names of tabs
       */
      rowsDescription:
        'Every picked row will be imported. Rows we could not categorise go to "Missing", and you can fix them after the import. Check Warnings for rows that look odd, and Skipped for rows we left out by mistake.',
    },
    importCheck: {
      /**
       * Heading above the questions about the file that we could not answer by reading it
       */
      questionsTitle: 'A few questions',
      /**
       * Label of the field picking the column of the file that holds a value, by what the column holds
       */
      which: {
        date: 'Which column holds the date?',
        amount: 'Which column holds the amount?',
      },
      /**
       * Placeholder of the field picking a column of the file
       */
      pickColumn: 'Pick a column',
      /**
       * Label of the field picking how the file writes dates. Each option shows a date of the file read that way
       */
      dateOrder: 'Which date is right?',
      /**
       * Label of the field picking which mark separates the cents in the file's amounts. Each option shows an amount of the file read that way
       */
      decimal: 'Which amount is right?',
      /**
       * Heading above the first rows of the file, shown as the file writes them
       */
      previewTitle: 'Preview',
      /**
       * Under the heading of the preview, saying it shows only the first rows of the file, so the user can tell the file holds what they expect. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewDescription:
        'The first {count} row of your file, to check it holds what you expect. | The first {count} rows of your file, to check they hold what you expect.',
      /**
       * Under the heading of the preview when the file has no more rows than the preview shows, so it lists all of them. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewAll:
        'The {count} row of your file, to check it holds what you expect. | The {count} rows of your file, to check they hold what you expect.',
      /**
       * Button showing every setting of how we read the file: the sheet, the header row, the formats and what each column holds
       */
      advanced: 'Advanced',
    },
    importColumns: {
      /**
       * Label of the switch that offers every kind of content for each column, not only those its values look like
       */
      allRoles: 'Show every column type',
      /**
       * Shown above a column whose file has no header, with the column's position as {position}
       */
      column: 'Column {position}',
      /**
       * What a column of the file holds, picked above each column
       */
      roles: {
        ignore: 'Ignore',
        date: 'Date',
        amount: 'Amount',
        credit: 'Money in',
        debit: 'Money out',
        payee: 'Payee',
        description: 'Description',
        account: 'Account',
        category: 'Category',
        subcategory: 'Subcategory',
        labels: 'Labels',
        currency: 'Currency',
        kind: 'Income or expense',
        transfer: 'Transfer',
        pending: 'Pending',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'Parsing',
      /**
       * Label of the number field saying how many rows at the top of the file come before the records, such as a title and the row naming the columns
       */
      header: 'Rows to skip',
      /**
       * Under the input of the number field saying how many rows at the top of the file come before the records
       */
      headerDescription:
        'How many rows at the top of your file are not records. The last of them names the columns. Set 0 if your file starts with records.',
      /**
       * Label of the field picking in which order the file writes dates
       */
      dateOrder: 'Date format',
      /**
       * Orders a file can write dates in, shown as examples of the 3rd of November 2026
       */
      dateOrders: {
        dmy: 'Day first (03.11.2026)',
        mdy: 'Month first (11/03/2026)',
        ymd: 'Year first (2026-11-03)',
      },
      /**
       * Label of the field picking which mark separates the cents in the file's amounts
       */
      decimal: 'Number format',
      /**
       * Decimal marks a file can use, shown as examples
       */
      decimals: {
        dot: 'Dot (1,234.50)',
        comma: 'Comma (1.234,50)',
      },
      /**
       * Label of the switch that reads the payee out of the description and removes card numbers and references from it
       */
      cleanText: 'Separate the payee from the description',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'We matched elements of your file to your wallet. Change any match that looks wrong.',
      /**
       * Heading of the column listing the accounts, categories and labels as the file names them
       */
      inFile: 'In your file',
      /**
       * Heading of the column listing what each value of the file becomes in the wallet
       */
      inWallet: 'In your wallet',
      /**
       * Heading of the exchange rates of the currencies new to the wallet, which the accounts the import creates hold
       */
      ratesTitle: 'Exchange rates',
      /**
       * Under the heading of the exchange rates
       */
      ratesDescription:
        'These accounts hold a currency new to your wallet. Give its value in your main currency, so the totals add up.',
      /**
       * Heading of the accounts the file names
       */
      accounts: 'Accounts',
      /**
       * Heading of the categories the file names
       */
      categories: 'Categories',
      /**
       * Heading of the labels the file names
       */
      labels: 'Labels',
      /**
       * Shown in place of an account name, for the rows of a file that names no account
       */
      unnamedAccount: 'Rows without an account',
      /**
       * Choice that creates the value in the wallet
       */
      create: 'Create it',
      /**
       * Choice that leaves the value out. An ignored category leaves the row to the automatic categories
       */
      ignore: 'Ignore',
    },
    importRecurring: {
      /**
       * Label of the switch that turns the recurring payments found in the file into planned payments
       */
      label: 'Detect recurring payments',
      /**
       * Button opening the list of recurring payments found, when all are kept. The number found is interpolated as {n}
       */
      detected: '{n} detected | {n} detected',
      /**
       * Button opening the list of recurring payments found, when the user left some out. The number kept is interpolated as {selected}, the number found as {n}
       */
      selected: '{selected}/{n} selected | {selected}/{n} selected',
      /**
       * Title of the picker listing every recurring payment found, where the user picks those to keep
       */
      title: 'Recurring payments',
    },
    importRecurringRow: {
      /**
       * Under a recurring payment found, in place of how often it repeats, when the user turned off the option: its payments are imported as records, without a planned payment
       */
      individual: 'Individual records',
      /**
       * Under a recurring payment found, how many payments it holds, interpolated as {n}, and the date of the first one as {date}
       */
      payments: '{n} payment since {date} | {n} payments since {date}',
    },
    importRows: {
      /**
       * Tabs of the import's rows step. Each tab shows how many rows it lists. To import lists every row to import, Warnings those of them worth a second look, and Skipped the rows left out
       */
      tabs: {
        toImport: 'To import',
        warnings: 'Warnings',
        skipped: 'Skipped',
      },
      /**
       * Under the tabs, telling the user what to do with the rows of the selected tab
       */
      hints: {
        toImport:
          'We picked categories from your past records and from keywords. Change any that look wrong.',
        warnings:
          'Check the reason on each row, and remove those you do not want to import.',
        skipped: 'Add the ones you want, except unreadable rows.',
      },
      /**
       * Shown with a celebration icon in place of the rows when the selected tab holds none
       */
      empty: {
        toImport: 'No row will be imported.',
        warnings: 'No row to import needs a second look!',
        skipped: 'Every row will be imported!',
      },
      /**
       * Shown with a celebration icon under the last row of a long list
       */
      end: 'That was the last of them!',
      /**
       * Label of the button adding every row of the skipped tab to the import
       */
      addAll: 'Add all to the import',
      /**
       * Label of the button removing every row of the selected tab from the import
       */
      removeAll: 'Remove all from the import',
      /**
       * Accessible name of the checkbox picking a row
       */
      check: 'Import this row',
      /**
       * Badge on a row, saying why it was left out of the import at first
       */
      statuses: {
        duplicate: 'Possible duplicate',
        imported: 'Already exists',
        deleted: 'Deleted before',
        unreadable: 'Unreadable',
      },
      /**
       * Badge on a row dated in the future, imported as a planned payment that becomes a record on its date
       */
      planned: 'Planned',
      /**
       * Badge on a row paying an existing planned payment, whose name is interpolated as {planned}. Importing it confirms that payment
       */
      validates: 'Pays {planned}',
      /**
       * Under a row paying a one-time planned payment, such as a pending card payment, at another amount, followed by the amount the planned payment or its record had. The row stays unchecked so the user picks which amount to keep
       */
      changedFrom: 'Amount changed from',
      /**
       * Badge on a row the bank has yet to book, such as a card payment it only reserved. It is imported as a planned payment that waits until the bank books it
       */
      pending: 'Pending',
      /**
       * Badge on a row that is one payment of a recurring payment the import found. It is imported as a record linked to a new planned payment
       */
      recurring: 'Recurring',
      /**
       * Under a row that may duplicate an existing record, followed by that record's amount. The record's date is interpolated as {date}, its payee or description as {text}
       */
      duplicateOf: 'Like {date}: {text}',
      /**
       * Badge on a row whose currency is not its account's
       */
      otherCurrency: 'Other currency',
      /**
       * Tooltip of the badge on a row whose currency is not its account's
       */
      currencyMismatch:
        "The currency from the file does not match the account's currency. The value will be imported as-is, and might be wrong.",
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'Edit wallet',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'Save',
      /**
       * Label of the field shown when the user changes the main currency of a wallet: what one unit of the new main currency, interpolated as {currency}, is worth in the previous one, interpolated as {previous}
       */
      rate: 'Value of 1 {currency} in {previous}',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'Renaming the wallet failed',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy made by duplicating a wallet would be incomplete
       */
      title: 'Duplicate an incomplete wallet?',
      /**
       * Paragraph of the duplicate modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the copy may be incomplete
       */
      incomplete:
        'This device may not hold all of "{name}", and could not download what may be missing, so the copy may be incomplete.',
      /**
       * Label of the button that duplicates the wallet despite the copy being incomplete
       */
      fork: 'Duplicate anyway',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with known users, where the name of the wallet is interpolated as {name}
       */
      title: 'Share "{name}"',
      /**
       * Shown in place of the list of people a wallet is shared with, when the owner shared it with nobody
       */
      empty: 'Not shared with anyone',
      /**
       * Button under the list of people a wallet is shared with, shown when every known user of the current user already has access or they have none. Opens the page where they add one
       */
      addPeer: 'Verify a new user',
      /**
       * Button of the share modal that gives the wallet a new key, opening a modal where the owner confirms who keeps access. Used when an API key reaching the wallet leaked
       */
      rotate: 'Replace key',
      /**
       * Tooltip of the button that gives the wallet a new key
       */
      rotateTooltip:
        'Give the wallet a new key, such as after an API key that reached it leaked',
      /**
       * Button under the list of people the wallet is shared with, opening a form to share it with one more known user
       */
      add: 'Share with a known user',
      /**
       * Tooltip of the icon button that takes the access of a known user to the wallet away
       */
      revoke: 'Revoke access',
      /**
       * Notification shown once the owner changed the access level of a known user in the list, where the nickname of the known user is interpolated as {nickname} and the new access level, worded as general.accessLevel, as {level}
       */
      levelChanged: '{nickname}: access set to "{level}"',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'Sharing failed',
    },
    walletShareFormModal: {
      /**
       * Title of the modal sharing a wallet with one more known user
       */
      title: 'Share with a known user',
      /**
       * Placeholder of the selector naming the known user to share the wallet with, and title of its list. It only lists known users who don't have access yet
       */
      peer: 'Choose a known user',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'Delete wallet',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'Leave wallet',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting:
        'Deleting "{name}" removes it and everything in it from this device.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'Everyone you shared it with loses it too, and stops receiving your changes. Whoever already has a copy on their device can decide to keep it, and nothing can be done about that.',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'You are only removing your own access to "{name}". Its owner keeps it, and can share it with you again.',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'Deleting failed',
    },
    walletAccessModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      titleRevoke: 'Revoke access',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user who replaced their keys, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: 'Share with {nickname} again',
      /**
       * Paragraph of the access modal opened by replacing a wallet's key, where the name of the wallet is interpolated as {name}
       */
      rotating:
        '"{name}" gets a new key, so a leaked API key can\'t read what you add from now on. Your API keys that reached it lose access to it. Everyone you uncheck loses access.',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when they give the wallet a new key, and label of its button that confirms it
       */
      rotate: 'Replace key',
      /**
       * Tooltip of the button that confirms giving the wallet a new key
       */
      rotateTooltip: 'Give the wallet a new key, for everyone checked',
      /**
       * Title of the error notification shown when the wallet's key could not be replaced
       */
      failedRotate: 'Replacing the key failed',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'Everyone you uncheck loses access to "{name}", which gets a new key. They keep the copy already on their device and receive no further change.',
      /**
       * Paragraph of the access modal opened by revoking the only person a wallet is shared with, where the name of the wallet is interpolated as {name} and the name the user gave that person as {nickname}
       */
      revokingOne:
        '"{nickname}" loses access to "{name}", which gets a new key. They keep the copy already on their device and receive no further change.',
      /**
       * Paragraph of the access modal opened by sharing again with a known user who replaced their keys since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '{nickname} replaced their keys since they last had access, so "{name}" gets a new key. Everyone you uncheck loses access to it.',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        "Check the version and the verification date of everyone who keeps access. If one of them isn't the version you verified, cancel and verify them again with a greeting link. {more}",
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'Take the access of everyone you unchecked away',
      /**
       * Tooltip of the button that confirms sharing the wallet again under a new key
       */
      shareTooltip: 'Give the wallet a new key, for everyone checked',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failedRevoke: 'Revoking failed',
      /**
       * Title of the error notification shown when the wallet could not be shared again under a new key
       */
      failedShare: 'Sharing failed',
    },
    walletTakeOverRotationModal: {
      /**
       * Title of the modal asking the owner to confirm taking over a key rotation another device started and never finished
       */
      title: 'Take over the key replacement?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro:
        'Another device started giving "{name}" a new key and has not finished.',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        "Everyone you keep checked gets the new key. Check the version and the verification date of each one. If one of them isn't the version you verified, uncheck them: they lose access, and you can share the wallet with them again afterwards. {more}",
      /**
       * Label of the button that confirms taking over the key rotation
       */
      takeOver: 'Take over',
      /**
       * Tooltip of the button that confirms taking over the key rotation
       */
      takeOverTooltip: 'Replace the key using the data this device holds',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'Taking over the key replacement failed',
    },
    shareAccessLevel: {
      /**
       * Accessible name of the field choosing whether a known user can view or edit a wallet. Also read by screen readers as the title of its list of options on a touch screen
       */
      label: 'Access level',
    },
    pendingUploads: {
      /**
       * Shown while a long change, such as a password change or a key replacement, waits for this device's changes to upload. The number of changes still waiting is interpolated as {count}
       */
      count:
        '{count} change waiting to upload | {count} changes waiting to upload',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user who replaced their keys since the current user verified them
       */
      stale: "This user's identity changed since you last verified them",
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'Server access is required to check user identities',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        "The nickname you last chose for this user. If it doesn't match, something isn't right.",
      /**
       * Badge showing the version of a known user, a number that counts up each time the current user verifies them again
       */
      version: 'version {version}',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        "This number counts up each time you reverify this user. If it ever decreases, something isn't right.",
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        "The date when you verified this version of this user. If it doesn't match, something isn't right.",
      versionTip: {
        /**
         * Title of the tip on the version badge of a known user, shown the first time the user sees someone they verified
         */
        title: 'Verification version',
        /**
         * Text of the tip on the version badge of a known user. Reverifying is checking again the identity of someone who replaced their keys. A link to the documentation follows
         */
        body: 'This number increments every time you reverify this user. Do not share with them if it ever decreases, as it means something fishy is going on.',
      },
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'Forget user?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        'Forgetting "{nickname}" removes them from your known users. You cannot share wallets with them anymore, and you have to verify them with a new greeting link before you can again.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'Every wallet you shared with "{nickname}" gets a new key first, so their access ends before you forget them. They keep the copy already on their device and receive no further change.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        "Check the version and the verification date of everyone who keeps access. If one of them isn't the version you verified, cancel and verify them again with a greeting link before forgetting this user. {more}",
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'The wallets "{nickname}" shared with you stay on this device and stop being usable, until you verify them again with a new greeting link. Check the ones you want removed from this device. If you keep a wallet with no access, you can still duplicate or delete it later.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'Give up your access and remove it from this device',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'Your wallets are still downloading. Wait until that is done, so no wallet shared with this user is missed.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Giving your wallets new keys needs a session on a trusted device. Log in again and trust this device to forget this user.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Giving your wallets new keys needs the server. Forgetting this user works again once you are back online.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'One of the wallets you shared with this user cannot be changed right now. Check your wallets on the home page, then try again.',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Replacing the key of "{name}", {current} of {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: 'Removing "{name}" from this device',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: 'Forgetting "{nickname}"',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'Forgetting this user failed, and they are still a known user.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'Give every wallet you shared with this user a new key, then remove them from your known users',
    },
    shareRekeyModal: {
      /**
       * Title of the modal asking the user to give a new key to the wallets they shared with a known user whose new keys they just verified, where the name the current user gave the known user is interpolated as {nickname}
       */
      title: 'Share again with "{nickname}"',
      /**
       * Paragraph of the rekey modal explaining why the wallets need a new key, where the name the current user gave the known user is interpolated as {nickname}
       */
      intro:
        'These wallets are still shared with the old keys of "{nickname}", which anyone holding their old password can open. Each one gets a new key, for everyone you keep checked, "{nickname}" included.',
      /**
       * Paragraph of the rekey modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        "Check the version and the verification date of everyone who keeps access. If one of them isn't the version you verified, cancel and verify them again with a greeting link. {more}",
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'Giving your wallets new keys needs a session on a trusted device. Log in again and trust this device first.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'Giving your wallets new keys needs the server. This works again once you are back online.',
      /**
       * Shown in place of the confirmation when one of the wallets cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'One of these wallets cannot be changed right now. Check your wallets on the home page, then try again.',
      /**
       * Progress shown while a wallet is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'Replacing the key of "{name}", {current} of {total}',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'Key replacement failed',
      /**
       * Tooltip of the button that confirms giving the wallets a new key
       */
      confirmTooltip:
        'Give each of these wallets a new key, for everyone you kept checked',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'Your greeting link',
      description: {
        /**
         * Paragraph of the greeting link modal explaining how to hand the link over
         *
         * A link to the naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'Have the person you trust scan this QR code in person, or send them the link below through a {channel}.',
        /**
         * Name of the link to the naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
         */
        channel: 'secure channel',
      },
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'Copy link',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'Copy the greeting link to the clipboard',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'Greeting link copied',
      /**
       * Label of the button that opens the phone's share sheet with the greeting link, and title of that share sheet
       */
      share: 'Share link',
      /**
       * Title of the error notification shown when the phone's share sheet could not open
       */
      shareFailed: 'Could not share the link',
      /**
       * Accessible name of the QR code holding the greeting link
       */
      qr: 'QR code of your greeting link',
    },
    shareScanModal: {
      /**
       * Title of the modal that scans someone else's greeting link
       */
      title: 'Scan a greeting link',
      /**
       * Paragraph of the scanning modal explaining what to point the camera at
       */
      description:
        'Point your camera at the QR code the person you trust is showing you, or pick a photo of it.',
      /**
       * Message shown when the browser has no camera interface at all, so scanning can only be done from a photo
       */
      unsupported:
        'This browser cannot use a camera. Pick a photo of the QR code instead.',
      /**
       * Message shown when the user refused the camera permission
       */
      denied:
        'Camera access was refused. Allow it in your browser settings, or pick a photo of the QR code instead.',
      /**
       * Message shown when the device has no camera to offer, or another app is holding it
       */
      unavailable:
        'No camera is available. Pick a photo of the QR code instead.',
      /**
       * Message shown when a QR code was read but carries something other than a greeting link
       */
      wrongCode: 'That QR code is not a greeting link.',
      /**
       * Message shown when the chosen photo holds no QR code we could read
       */
      noCode: 'No QR code was found in that photo.',
      /**
       * Status line shown under the camera preview while it watches for a QR code to read
       */
      scanning: 'Looking for a QR code…',
      /**
       * Label of the button that picks a photo of a QR code to scan
       */
      photo: 'Pick a photo',
    },
    navFeedback: {
      /**
       * Tooltip of the header button shown during the open beta, which opens a modal explaining how to report a problem or send feedback
       */
      tooltip: 'Send us feedback during the beta!',
      /**
       * Title of the modal the feedback button opens during the open beta
       */
      title: 'Beta feedback',
      /**
       * First paragraph of the feedback modal, above its three steps
       */
      description:
        'Thank you for helping us during the beta! Right after something goes wrong:',
      /**
       * First step of the feedback modal
       */
      screenshot: 'Take a screenshot of the problem.',
      /**
       * Second step of the feedback modal, above the button that downloads the debug report. The report is a file listing what the app did lately and the state of the device's data, without its content
       */
      report:
        'If you agree to expose which account is yours, download the debug report. It does not hold any personnal data but we can identify which account is yours. Feel free to check for yourself what it contains before sending.',
      /**
       * Label of the button in the feedback modal that downloads the debug report
       */
      download: 'Download debug report',
      /**
       * Third step of the feedback modal, above the button opening the support page
       */
      send: 'Send both to our support and explain what went wrong and what you did.',
      wentWell:
        'Nothing went wrong? Good to hear! Feel free to also send us your questions, feedback and feature requests!',
      /**
       * Label of the button in the feedback modal that opens the support page in a new tab
       */
      contact: 'Contact support',
      /**
       * Title of the error notification shown when the debug report could not be built or saved. Its description says why
       */
      downloadFailed: "Couldn't download the debug report",
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'Log in to your account',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'Log out of your account on this device',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: 'Change the language and the theme',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * A link to the naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: 'Only accept greetings from people you know, transmitted through secure channels. {more}',
    },
    alertSubscription: {
      demo: {
        /**
         * Title of the banner shown on every page of a demo wallet, a wallet of made-up data, in place of any other banner
         */
        title: 'Demo wallet',
        /**
         * Text of the banner shown on every page of a demo wallet, a wallet of made-up data
         */
        description: 'Its data is made up to explore the app.',
      },
      /**
       * Button of the notices about the account's paid time in the Android and iOS apps, which opens the subscription page to subscribe through Google Play or the App Store
       */
      subscribe: 'Subscribe',
      syncReminder: {
        /**
         * Title of the notice shown on every page 3 months after a device used without an account first stored data, then once a year
         */
        title: 'This device holds the only copy of your data',
        /**
         * Body of the notice shown on every page 3 months after a device used without an account first stored data, then once a year. Its buttons export every wallet and open the signup page
         */
        description:
          'If you lose it, your wallets are gone. Download a backup, or create an account to sync them to your other devices, end-to-end encrypted.',
        /**
         * Button of the notice that the device holds the only copy of its data, which exports every wallet on the device, one file each
         */
        export: 'Download a backup',
      },
      neverPaid: {
        /**
         * Title of the notice shown at the top of every page when the account never paid, so changes made on this device don't upload
         */
        title: 'Your account is not activated',
        /**
         * Body of the notice shown at the top of every page when the account never paid. The day we delete the account if it still hasn't paid is interpolated as {date}
         */
        description:
          'Add time before {date}, or we delete your account and you go back to the offline version.',
      },
      expired: {
        /**
         * Title of the notice shown at the top of every page when the paid time and the grace period after it ended, so changes made on this device don't upload. The day the paid time ended is interpolated as {date}
         */
        title: 'Your time ran out on {date}',
        /**
         * Body of the notice shown at the top of every page when the paid time and the grace period after it ended, so nothing syncs. The day we delete the account and the wallets it owns is interpolated as {date}
         */
        description:
          'Nothing syncs until you add time. We delete your account and its wallets on {date}.',
      },
      readWindow: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but support lets the account download for a while so the user can get their data back
         */
        title: 'Your data is available again',
        /**
         * Body of that notice. The last day the account can download is interpolated as {date}
         */
        description:
          'Export your wallets before {date}, or add time to sync again.',
      },
      grace: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days
         */
        title: 'Your time ran out',
        /**
         * Body of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days. The day it stops syncing is interpolated as {date}
         */
        description: 'Your account keeps syncing until {date}.',
      },
      storageFull: {
        /**
         * Title of the notice shown at the top of every page when the account used all of its storage, so changes made on this device no longer upload
         */
        title: 'Your storage is full',
        /**
         * Body of the notice shown at the top of every page when the account used all of its storage. Deleting data barely frees any, so only support can help
         */
        description:
          'We are sorry for the inconvenience. Contact support to keep syncing.',
        /**
         * Button of that notice, which opens the support page
         */
        action: 'Contact support',
      },
      ownerStorageFull: {
        /**
         * Title of the notice shown on the pages of a wallet someone else shared with the user, when that person used all of their storage, so changes to the wallet no longer upload
         */
        title: "The wallet's owner has no storage left",
        /**
         * Body of that notice
         */
        description:
          'Your changes to this wallet stay on this device until its owner gets more storage.',
      },
    },
    copyButton: {
      /**
       * Tooltip of the button next to a value, such as an IBAN, that copies it to the clipboard
       */
      copy: 'Copy',
      /**
       * Tooltip of that button for a moment after it copied the value
       */
      copied: 'Copied',
    },
    depositInstructionsModal: {
      /**
       * Label of the code the user has to write in the payment message or on the paper sent with cash, so we can find their payment
       */
      transactionId: 'Transaction ID',
      /**
       * Label of the name of the bank account's holder
       */
      holder: 'Payee',
      /**
       * Label of the street of the bank account holder's postal address, or of the address to send cash to
       */
      street: 'Street',
      /**
       * Label of the building number of that postal address
       */
      number: 'Number',
      /**
       * Label of the postcode of that postal address
       */
      postcode: 'Postcode',
      /**
       * Label of the city of that postal address
       */
      city: 'City',
      /**
       * Label of the country of that postal address
       */
      country: 'Country',
      iban: {
        /**
         *  Tooltip of the button and title of the modal explaining how to pay a deposit by bank transfer
         */
        title: 'IBAN instructions',
        /**
         * Numbered steps to pay a deposit by bank transfer, shown above the payment details
         */
        steps: {
          1: 'In your e-banking, create a SEPA Credit Transfer, or in Switzerland, create a domestic payment.',
          2: 'Copy the details below.',
          3: 'Make sure to enter the Transaction ID as communication. Without it, we cannot know who paid.',
          4: 'We add time to your account according to the exact amount received, converted to CHF on the day of reception.',
        },
      },
      cash: {
        /**
         * Tooltip of the button and title of the modal explaining how to pay a deposit with cash sent by mail
         */
        title: 'Posted cash instructions',
        /**
         * Label of the button that prints a page to put in the envelope with the cash, showing our postal address for the envelope's window and the transaction ID
         */
        print: 'Print slip',
        /**
         * Tooltip of the button that prints the slip to put in the envelope with the cash, saying which paper and envelopes it fits
         */
        printTooltip:
          'For A4 paper folded in two or three, and envelopes with a window on the left or right.',
        /**
         * Numbered steps to pay a deposit with cash sent by mail, shown above the postal address
         */
        steps: {
          1: 'Put the amount you want to pay as cash in an envelope. We accept Swiss Francs and Euros.',
          2: 'Print the slip below, or write the Transaction ID on a piece of paper, and put it in the envelope. If the Transaction ID is missing or illegible, we cannot know who paid.',
          3: 'The envelope and its content will be destroyed. Do not put anything else in the envelope.',
          4: 'Use the postal address below to send us the envelope. No in-person delivery possible.',
          5: 'We add time to your account according to the exact amount received, converted to CHF on the day of reception.',
          6: 'We cannot give you a receipt for cash.',
        },
      },
      showAgain:
        'You can access these instructions again on the Subscription page, through your pending top-ups.',
    },
    depositPendingModal: {
      /**
       * Title of the modal listing the user's automatic top-ups and the ones waiting for a payment
       */
      title: 'Your top-ups',
      /**
       * Shown at the top of the modal listing the user's deposits, above the list
       */
      description:
        'To show payment instructions again, click the corresponding cash or bank icon.',
      /**
       * Title of the error shown when a top-up could not be cancelled
       */
      cancelFailed: 'Could not cancel the top-up',
    },
    depositEntry: {
      /**
       * Name of a deposit paid once, in the list of the user's deposits
       */
      oneTime: 'One-time',
      /**
       * Name of a top-up paid again at an interval, in the list of the user's top-ups
       */
      recurring: 'Automatic',
      /**
       * Badge on a one-time deposit, where the last day we keep it while no payment arrives is interpolated as {date}
       */
      expires: 'Expires {date}',
      /**
       * Badge on a recurring deposit, where the day its next payment is due is interpolated as {date}
       */
      next: 'Next on {date}',
      /**
       * Badge on a recurring deposit whose payment did not arrive, where the day it was due is interpolated as {date}
       */
      expired: 'Expired {date}',
      /**
       * Tooltip of the button on a Bitcoin deposit that opens its payment page again
       */
      openPaymentPage: 'Open the payment page',
      status: {
        /**
         * Note on a recurring card or TWINT deposit whose renewal charge failed. We try again a few times
         */
        chargeFailed: 'We could not charge your payment method.',
        /**
         * Note on a recurring bank transfer deposit whose payment did not arrive by its due day
         */
        missed: 'The automatic payment did not come in.',
        /**
         * Note on a deposit whose payment the payment provider is processing
         */
        processing: 'The payment is being processed.',
        /**
         * Note on a one-time bank transfer, cash or Bitcoin deposit whose payment has not arrived yet, or on a recurring bank transfer deposit whose payment is due today
         */
        waiting: 'Waiting for the payment to arrive.',
        /**
         * Note on a recurring bank transfer deposit whose first payment has not arrived yet
         */
        waitingFirst: 'Waiting for the first payment to arrive.',
        /**
         * Note on a one-time deposit through the payment provider whose payment did not complete, such as when the user left the payment page
         */
        notReceived: 'The payment did not come in.',
        /**
         * Note on a recurring deposit through the payment provider whose first payment did not complete, such as when the user left the payment page
         */
        firstNotReceived: 'The first payment did not come in.',
      },
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'In order to prevent data loss, you may only change your password from a trusted device. Please sign in again and check "{trust}". {more}',
      /**
       * Tooltip of the link to the naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'Changing password',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'naito Wallet is free',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: "Free, {forever}. The only thing you're missing out on is realtime encrypted syncing and sharing. Want it? Create an account and pay for as many months as you like, at {price}. We will remind you to make a backup and tell you when a new version was released. Otherwise, this is the only annoying message you'll see across the entire app. Now enjoy!",
      /**
       * Name of the link to the page explaining naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'forever',
      /**
       * Tooltip of the link to the naito Wallet documentation about commitments
       */
      foreverTooltip: 'Read naito Wallet Commitments',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'Create an account',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'Try naito Wallet without an account',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        'You can use naito Wallet without an account until {date}. After that, create an account to keep your wallets and sync them between your devices.',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'Time span',
      groups: {
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'Calendar periods',
        /**
         * Heading of the spans as long as a calendar period but starting on a day the user picks, such as a month from the 25th, in the span selector
         */
        cycles: 'Custom start',
      },
      /**
       * Name of the span covering every moment, which only the records page offers
       */
      allTime: 'All time',
      /**
       * Name of the span covering the days the user picks, in the span selector
       */
      custom: 'Custom',
      /**
       * Accessible name of the field choosing the first day of a custom span
       */
      from: 'Start date',
      /**
       * Accessible name of the field choosing the last day of a custom span, which is included
       */
      to: 'End date',
      /**
       * Accessible name of the select next to the span selector choosing the day a span from the group "Periods from a chosen day" starts on: a weekday, a day of the month or a month
       */
      start: 'Starts on',
      /**
       * Option of the select choosing the day of the month a span starts on, where the day is interpolated as {day}. A day past the end of a shorter month starts on its last day
       */
      startDay: 'Day {day}',
      cycles: {
        /**
         * Name of a span of one week starting on a weekday the user picks in a select next to it, in the span selector
         */
        week: 'Week from',
        /**
         * Name of a span of one month starting on a day of the month the user picks in a select next to it, in the span selector
         */
        month: 'Month from',
        /**
         * Name of a span of three months starting on a month the user picks in a select next to it, in the span selector
         */
        quarter: 'Quarter from',
        /**
         * Name of a span of six months starting on a month the user picks in a select next to it, in the span selector
         */
        halfyear: 'Semester from',
        /**
         * Name of a span of twelve months starting on a month the user picks in a select next to it, in the span selector
         */
        year: 'Year from',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'Earlier period',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'Later period',
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: 'Day',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: 'Week',
        /**
         * Name of the calendar month as a span the list of records can cover
         */
        month: 'Month',
        /**
         * Name of the calendar quarter as a span the list of records can cover
         */
        quarter: 'Quarter',
        /**
         * Name of the calendar year as a span the list of records can cover
         */
        year: 'Year',
      },
      relative: {
        day: {
          /**
           * Shown when the list of records covers the current day
           */
          current: 'Today',
          /**
           * Shown when the list of records covers the day before the current one
           */
          previous: 'Yesterday',
          /**
           * Shown when the list of records covers an earlier day, where how many days back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} day ago | {count} days ago',
        },
        week: {
          /**
           * Shown when the list of records covers the current week
           */
          current: 'This week',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: 'Last week',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} week ago | {count} weeks ago',
        },
        month: {
          /**
           * Shown when the list of records covers the current month
           */
          current: 'This month',
          /**
           * Shown when the list of records covers the month before the current one
           */
          previous: 'Last month',
          /**
           * Shown when the list of records covers an earlier month, where how many months back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} month ago | {count} months ago',
        },
        quarter: {
          /**
           * Shown when the list of records covers the current quarter
           */
          current: 'This quarter',
          /**
           * Shown when the list of records covers the quarter before the current one
           */
          previous: 'Last quarter',
          /**
           * Shown when the list of records covers an earlier quarter, where how many quarters back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} quarter ago | {count} quarters ago',
        },
        halfyear: {
          /**
           * Shown when the list of records covers the current six months of a span from the group "Periods from a chosen day"
           */
          current: 'This semester',
          /**
           * Shown when the list of records covers the six months before the current ones
           */
          previous: 'Last semester',
          /**
           * Shown when the list of records covers earlier six months, where how many semesters back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} semester ago | {count} semesters ago',
        },
        year: {
          /**
           * Shown when the list of records covers the current year
           */
          current: 'This year',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: 'Last year',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} year ago | {count} years ago',
        },
      },
    },
    statisticsBalance: {
      /**
       * Title of the chart drawing what the wallet held over the period
       */
      trend: 'Balance trend',
      /**
       * Title of the chart drawing what each account held at the end of the period
       */
      perAccount: 'Balance per account',
      /**
       * Shown in place of the chart drawing what each account held at the end of the period, when the filter leaves no account to draw
       */
      noAccounts: 'No account to show',
    },
    statisticsCashFlow: {
      /**
       * Title of the figures and the chart comparing what came in with what went out over the period
       */
      title: 'Cash flow',
      /**
       * Label of the money that came in over the period
       */
      income: 'Income',
      /**
       * Label of the money that went out over the period
       */
      expense: 'Expenses',
      /**
       * Title of the chart drawing what came in and what went out over the period, with the difference as a line
       */
      trend: 'Cash flow trend',
      /**
       * Title of the chart comparing the period with the one before it and with the same period a year ago
       */
      comparison: 'Comparison',
      /**
       * Accessible name of the control choosing which figure the three periods are compared on
       */
      comparedOn: 'Compared on',
      compared: {
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what the periods were left with: what came in less what went out
         */
        net: 'Cash flow',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what came in over the periods
         */
        income: 'Income',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what went out over the periods
         */
        expense: 'Expenses',
      },
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen
       */
      thisPeriod: 'This period',
      /**
       * Name of the line of the cash flow comparison chart drawing the period before the one on screen
       */
      lastPeriod: 'Last period',
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen, a year earlier
       */
      lastYear: 'Last year',
    },
    statisticsExpenses: {
      /**
       * Title of the chart splitting the expenses of the period, which the user can open a category of
       */
      perCategory: 'Expenses per category',
      /**
       * Accessible name of the control choosing whether the expenses are split by category or by label
       */
      groupedBy: 'Grouped by',
      grouping: {
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the category each record is filed under
         */
        categories: 'Categories',
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the labels each record carries
         */
        labels: 'Labels',
      },
      /**
       * Step of the trail back to the whole period, shown before the category the user opened
       */
      everyCategory: 'All categories',
      /**
       * Step of the trail back to the whole period, shown before the label the user picked in the expenses chart split by label
       */
      everyLabel: 'All labels',
      /**
       * Title of the chart drawing what each category spent over the buckets of the period
       */
      stacks: 'Over the period',
      /**
       * Title of the list of the biggest expenses of the period
       */
      highest: 'Highest expenses',
      /**
       * Title of the chart drawing the categories that spent the most, each one on its own
       */
      main: 'Main specific categories',
      /**
       * Title of the chart comparing what each expense budget spent over the shown period with what it expected
       */
      budgets: 'Budgets',
      /**
       * Bar of the budgets chart holding what the budget's records spent over the shown period
       */
      budgetSpent: 'Spent',
      /**
       * Bar of the budgets chart holding what the budget expected over the shown period
       */
      budgetExpected: 'Budgeted',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'No expenses over this period',
      tip: {
        /**
         * Title of the first step of the tip on the statistics page, pointing at the pie of expenses
         */
        pieTitle: 'Open a slice',
        /**
         * Text of the first step of the tip on the statistics page, on the pie of expenses per category
         */
        pieBody: 'Click a slice to see its sub-categories.',
        /**
         * Title of the second step of the tip on the statistics page, pointing at the select switching the pie between categories and labels
         */
        groupingTitle: 'Totals per label',
        /**
         * Text of the second step of the tip on the statistics page. A record has one category and any number of labels
         */
        groupingBody:
          'Switch the pie to labels to see how much each label totals, whatever the category of its records.',
        /**
         * Title of the third step of the tip on the statistics page, pointing at the pie again
         */
        adjustmentsTitle: 'Adjustments are left out',
        /**
         * Text of the third step of the tip on the statistics page. "Adjustments" is the category of the records the app creates when the user corrects an account's balance
         */
        adjustmentsBody:
          'Adjustment records, such as when you correct the current balance of your accounts, are not counted in the statistics.',
      },
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments and budgets come to until the end of the period ahead, per category
       */
      payments: 'Payments next period',
      /**
       * Figure holding what every planned payment and budget comes to until the end of the period ahead
       */
      plannedTotal: 'Expected',
      /**
       * Dataset of the payments chart holding what a budget still expects, after its records and planned payments. {name} is the name of the budget
       */
      remaining: '{name}, rest of budget',
      /**
       * Dataset of the payments chart holding records outside any running budget. {name} is the name of the category
       */
      recorded: '{name}, recorded',
      /**
       * Shown in place of the chart drawing what the planned payments and budgets come to, when nothing is planned or budgeted for the period ahead
       */
      noPayments: 'Nothing planned or budgeted for the next period',
      /**
       * Step of the trail back to every period of the payments chart, shown before the period the user opened
       */
      everyPeriod: 'All periods',
      tip: {
        /**
         * Title of the tip on the statistics page, pointing at the chart of the payments expected per period
         */
        paymentsTitle: 'Open a period',
        /**
         * Text of the tip on the statistics page, on the chart of the payments expected per period
         */
        paymentsBody:
          'Click a column to see its income and expenses in detail.',
      },
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'Balance end of next period',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'Now',
      /**
       * Bar of the chart drawing what the accounts held at the end of the period ahead, once that period is over, holding what they held when it started
       */
      periodStart: 'Start of period',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets bring in until then
       */
      income: 'Expected income',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets take out until then
       */
      expense: 'Expected expenses',
      /**
       * Accessible name of the line of the payments chart holding the income minus the expenses of each bar
       */
      net: 'Net',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts would hold once the period ahead is over
       */
      final: 'End of period',
    },
    statisticsReports: {
      /**
       * Title of the table holding the figures of what came in and what went out over the period
       */
      cashFlow: 'Cash flow',
      /**
       * Column of the cash flow table of the reports, holding the records that brought money in
       */
      income: 'Income',
      /**
       * Column of the cash flow table of the reports, holding the records that took money out
       */
      expense: 'Expenses',
      /**
       * Row of the cash flow table of the reports, holding how many records brought money in and how many took it out
       */
      count: 'Records',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out per day of the period, which stays a day whatever the period is
       */
      dailyAverage: 'Daily average',
      /**
       * Row of the cash flow table of the reports, holding what one record bringing money in, and one taking it out, is worth on average
       */
      recordAverage: 'Per record',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out in total
       */
      total: 'Total',
      /**
       * Figure holding what the period was left with, which is what came in less what went out
       */
      net: 'Cash flow',
      /**
       * Title of the table holding what each category came to over the period
       */
      book: 'Records book',
      /**
       * Line of the records book table of the reports, holding what every category comes to
       */
      grandTotal: 'Total',
      /**
       * Tooltip of a category row with subcategories. Tapping the row shows them
       */
      open: 'Toggle the subcategories',
      /**
       * Shown in the records book table of the reports in place of the income or the expenses side when no category holds anything on it
       */
      noCategories: 'Nothing on this side',
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: 'Delete the account "{name}"?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: 'Its records and planned payments are deleted with it.',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'Could not delete the account',
    },
    labelFormModal: {
      /**
       * Placeholder of the name field of the label form
       */
      namePlaceholder: 'Work',
      /**
       * Title of the error notification shown when storing the label fails
       */
      failed: 'Could not store the label',
    },
    labelPicker: {
      /**
       * Shown in the dropdown of the labels field of the record form when no label has the typed name, before a preview of the label it creates and selects
       */
      create: 'Create',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: 'Delete the label "{name}"?',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'It removes it from records, planned payments and budgets it was associated with.',
      /**
       * Paragraph of the modal warning that deleting the label also deletes the budgets that only counted records with this label. {n} is the number of budgets
       */
      budgets:
        'The budget counting only this label is deleted too. | The {n} budgets counting only this label are deleted too.',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'Could not delete the label',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'Jane Doe',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'Concert tickets',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: 'Could not store the debt',
    },
    debtItem: {
      /**
       * Line under a debt's amount giving what is left once every planned payment on the debt is recorded, interpolated as {amount}
       */
      projected: 'After planned: {amount}',
      /**
       * Line under a debt's amount giving what is left once the planned payments of the next year are recorded, when some planned payments on the debt go on longer. The amount is interpolated as {amount}
       */
      projectedYear: 'After 1 year: {amount}',
    },
    unlockModal: {
      /**
       * Title of the modal and label of the button that submits the unlock form
       */
      unlock: 'Unlock',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'Unlocking failed',
      /**
       * Label of the password field. The username of the locked account is interpolated as {username}
       */
      password: 'Password for "{username}"',
      /**
       * Tooltip of the button in the unlock modal that exports every wallet this device holds, for a user who forgot their password. The files hold only what the device downloaded, so some may be incomplete
       */
      recoverTooltip:
        'Forgot your password? Download what this device holds of your wallets',
    },
    walletExportAll: {
      /**
       * Label of the button that exports every wallet on this device, once the wallets were exported. The button can't be pressed again
       */
      exported: 'Wallets exported',
      /**
       * Title of the error notification shown when exporting every wallet on this device fails
       */
      failed: 'Exporting the wallets failed',
      /**
       * Title of the notification shown when the user asks to export every wallet, but this device holds none
       */
      nothing: 'There are no wallets on this device',
    },
    walletExportListModal: {
      /**
       * Text of the modal listing every wallet, each with a button saving its export file. The modal closes once every wallet was saved
       */
      description: 'Export each wallet to its own file.',
      /**
       * Button of a row of the wallet list, saving that wallet's export file. Shows a check once saved
       */
      export: 'Export',
    },
    settingsDeleteAccountModal: {
      /**
       * Notice at the top of the account deletion modal, proposing to switch to the offline version instead, which keeps the wallets on this device
       */
      offline:
        'Want to delete your account but keep using the app offline? Switch to offline version instead!',
      /**
       * Title of the modal that confirms deleting the account
       */
      title: 'Delete your account?',
      /**
       * Item of the list of warnings in the account deletion modal, saying the deletion can't be undone
       */
      permanent:
        'This is permanent. Nobody can recover your account or its wallets afterwards.',
      /**
       * Paragraph of the account deletion modal, above the button that exports every wallet. A link to the documentation about portability, named "in another app", is interpolated as {portability}
       */
      backup:
        'Export your wallets first to keep a copy. You can import them again into a new account, use them offline or {portability}.',
      /**
       * Name of the link to the documentation about portability, interpolated in the paragraph of the account deletion modal, which ends with "use them offline or in another app"
       */
      portability: 'in another app',
      /**
       * Tooltip of the link to the naito Wallet documentation about portability
       */
      portabilityTooltip: 'Read about naito Wallet portability',
      /**
       * Label of the button in the account deletion modal that opens the list of every wallet on this device, to export each to its own file
       */
      export: 'Export all wallets',
      /**
       * Warning in the account deletion modal after the export, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'This device may not hold all of {names}, and could not download what may be missing, so their files may be incomplete.',
      /**
       * Label of the button that deletes the account
       */
      delete: 'Delete my account',
    },
    subscriptionOffer: {
      /**
       * Heading of the card presenting the subscription, on the subscription page and on the paywall of the iOS app, saying there is only one plan
       */
      tagline: 'Single price',
      /**
       * Shown below the price to indicate that value added tax is included in the price
       */
      note: 'VAT included',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying it includes everything the app does without an account
       */
      freeFeatures: 'All free features',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying the server can't read the user's data and needs no personal details
       */
      zeroTrust: 'Zero-trust, anonymous',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      e2ee: 'End-to-end encryption',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      sync: 'Real-time synchronization',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      share: 'Wallet sharing',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying how much data the server stores for the account
       */
      storage: '100MB storage',
      /**
       * Tooltip of the info icon beside the storage item. The icon links to the documentation explaining why 100 MB is enough storage
       */
      storageDetails: 'Why 100 MB is enough',
    },
    subscriptionStoreOffer: {
      renewal: {
        /**
         * Paragraph under the price of the subscription in the Android app. Google requires that it says the subscription renews automatically and how to cancel it
         */
        google:
          'The subscription renews automatically. You can cancel it at any time in Google Play.',
        /**
         * Paragraph under the price of the subscription in the iOS app. Apple requires that it says the subscription renews automatically and how to cancel it
         */
        apple:
          "The subscription renews automatically. Cancel it at least 24 hours before the end of the current period in your device's settings.",
      },
      /**
       * Label of the button in the Android and iOS apps that buys the subscription
       */
      subscribe: 'Subscribe',
      /**
       * Label of the button in the Android and iOS apps that buys the subscription when it starts with a free trial
       */
      startTrial: 'Start free trial',
      /**
       * Label of the button in the Android and iOS apps that looks for a subscription the user's Google or Apple account already holds
       */
      restore: 'Restore purchases',
      /**
       * Title of the error shown when the price of the subscription could not be loaded from Google Play or the App Store
       */
      productFailed: 'Could not load the price',
      /**
       * Title of the error shown when buying the subscription through Google Play or the App Store failed
       */
      buyFailed: 'Could not complete the purchase',
      nothingRestored: {
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Google account
         */
        google: 'No subscription found on your Google account',
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Apple account
         */
        apple: 'No subscription found on your Apple account',
      },
    },
    subscriptionOfflineModal: {
      /**
       * Title of the modal that deletes the account and keeps its wallets on this device, to use the app without an account
       */
      title: 'Switch to offline version?',
    },
    subscriptionOfflineForm: {
      /**
       * Item of the list in the switch to offline modal, saying every wallet on this device stays, shared ones included, as wallets only the user has
       */
      kept: 'Every wallet on this device stays here, including those shared with you, as wallets only you have.',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'Your account is deleted. Your other trusted devices keep their own copy.',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'This device may not hold all of {names}, and could not download what may be missing. Switch anyway to keep what it holds.',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'Switch to offline',
    },
    settingsSupportProof: {
      /**
       * Label of the button opening the window where the user enters a code support gave them in a ticket, to prove the account is theirs
       */
      title: 'Prove your account to support',
      /**
       * Label of the button the user presses after reading the warning about proving the account to support, to show the field for the code
       */
      continue: 'I understand, continue',
      warning: {
        /**
         * Description of the warning above the form proving the account to support. Proving it lets support restore access to the data or refund paid time
         */
        description:
          "naito.one Support only needs to know which account is yours to refund your paid time, or to let you download your wallets again after your subscription expired. In those cases, they give you a code in your ticket. Entering it links your account to that ticket, so you are not anonymous anymore, but support still can't see your wallets. Never enter a code you got any other way.",
      },
      /**
       * Label of the field where the user types the code support gave them
       */
      code: 'Code from support',
      /**
       * Label of the checkbox the user has to tick before proving the account to support
       */
      understood:
        'I understand that using this feature breaks the anonymity of my account, but that my data remains readable only by myself.',
      /**
       * Label of the button that sends the code to prove the account to support
       */
      submit: 'Prove this account is mine',
      /**
       * Notification shown once the code was accepted. Support can now see which account the ticket is about
       */
      proven: 'The proof has been sent. Ask your support agent to check it.',
      /**
       * Title of the error notification when the code could not be sent
       */
      failed: "Couldn't send the code",
    },
    shareApiAccessModal: {
      /**
       * Title of the modal that explains API keys before the user turns API access on
       */
      title: 'API access',
      /**
       * Paragraph of the API access modal saying what an API key does
       */
      what: 'With API access, you can create API keys that let external programs interact with naito Wallet.',
      /**
       * Paragraph of the API access modal saying that the key is shown once and is as sensitive as the wallets it reaches
       */
      secret:
        "Anyone who holds one of your API keys can read or write the wallets you selected. It's therefore as sensitive as your password!",
      /**
       * Paragraph of the API access modal saying what revoking a key does, and that a wallet's key changing cuts the API key off it
       */
      revoke:
        "Revoking an API key replaces the keys of the wallets you own that it reached, to keep your data secure. When a wallet's key changes for any other reason, your API keys lose access to it and you need to create new ones.",
      /**
       * Warning of the API access modal about wallets other users shared with the current user, whose keys only their owner can change
       */
      trust:
        'If an API key that reaches a wallet shared with you leaks, revoke it and ask the owner to use "Replace key" in the wallet\'s share window. Otherwise, past and future data is at risk.',
      /**
       * Label of the button that closes the API access modal without turning API access on
       */
      leaveOff: 'Leave off',
      /**
       * Label of the button that turns API access on, in the API access modal
       */
      confirm: 'Turn on',
    },
    apiKeyCreateModal: {
      /**
       * Warning in the modal creating an API key, against scammers asking for a key
       */
      warning:
        "naito Wallet support will never ask you to create an API key. Only create one if you know what you are doing. Never give it to a person or program you don't trust, since it can view, and possibly edit, every wallet you selected.",
      /**
       * Title of the modal creating an API key
       */
      title: 'Create API key',
      /**
       * Label of the field naming an API key
       */
      name: 'Name',
      /**
       * Hint under the field naming an API key
       */
      nameHint: 'Only you see it, to tell your keys apart',
      /**
       * Heading of the list of wallets an API key can reach, in the modal creating one
       */
      wallets: 'Wallets',
      /**
       * Hint under the heading of the wallets an API key can reach. The access level of a wallet can't be higher than the user's own
       */
      walletsHint: 'Choose which wallets the key can view or edit',
      /**
       * Label of the button that creates the API key
       */
      create: 'Create',
      /**
       * Title of the error toast when creating an API key failed
       */
      failed: "Couldn't create the API key",
    },
    apiKeyShownModal: {
      /**
       * Title of the modal showing a newly created API key
       */
      title: 'Your new API key',
      /**
       * Paragraph of the modal showing a new API key, saying it is never shown again
       */
      once: 'Copy it now. You cannot display it again once you close.',
    },
    apiKeyWalletBadge: {
      /**
       * Tooltip of the badge of a wallet an API key can read but not change, on the API keys page
       */
      read: 'This key can view the wallet, but not change it',
      /**
       * Tooltip of the badge of a wallet an API key can read and change, on the API keys page
       */
      write: 'This key can view and change the wallet',
      /**
       * Tooltip of the badge of a wallet an API key can no longer reach, because the wallet's key was replaced, on the API keys page
       */
      lostTooltip:
        "This key lost the wallet when the wallet's key was replaced. Create a new key to reach it again",
    },
    apiKeyRevokeModal: {
      /**
       * Title of the modal revoking an API key
       */
      title: 'Revoke API key',
      /**
       * Paragraph of the revoke modal saying what revoking does
       */
      warning: 'The key stops working at once.',
      /**
       * Title of the revoke modal when the user turns API access off, which revokes every API key
       */
      allTitle: 'Turn off API access',
      /**
       * Paragraph of the revoke modal when the user turns API access off, saying that every API key is revoked
       */
      allWarning: 'All your API keys are revoked and stop working at once.',
      /**
       * Paragraph of the revoke modal introducing the list of wallets the user owns whose keys are replaced, so a copy of the API key can't open their new rows
       */
      rotates:
        "We also replace the keys of these wallets, so whoever knew the API key can't read what you add from now on:",
      /**
       * Paragraph of the revoke modal for an account without paid time, which can't replace wallet keys. The key is only deleted
       */
      unpaid:
        "Without paid time we can't replace the keys of the wallets it reached, so whoever copied it can still read their new rows if they get them another way. We only delete the key.",
      /**
       * Paragraph of the revoke modal introducing the list of wallets others shared with the user, which the API key reached
       */
      shared:
        'Only their owners can replace the keys of these wallets. If the API key leaked, ask them to use "Replace key" in the share window of:',
      /**
       * Shown in the revoke modal while the wallets are still loading
       */
      blockedSyncing: 'Waiting for your wallets to load…',
      /**
       * Shown in the revoke modal on a device that isn't trusted, which can't change wallet keys
       */
      blockedUntrusted:
        'Changing wallet keys needs a trusted device. Revoke the key from one.',
      /**
       * Shown in the revoke modal while offline
       */
      blockedOffline: 'You need to be online to revoke a key.',
      /**
       * Shown in the revoke modal when one of the wallets is being rotated or can't be changed right now
       */
      blockedUnavailable:
        "One of these wallets can't be changed right now. Try again once it is available.",
      /**
       * Progress of the revoke modal while it changes a wallet's key. {name} is the wallet's name, {current} and {total} count the wallets
       */
      rotating: 'Changing the key of {name} ({current}/{total})…',
      /**
       * Progress of the revoke modal while it deletes the API keys
       */
      deleting: 'Deleting the keys…',
      /**
       * Label of the button that revokes the API key
       */
      revoke: 'Revoke',
      /**
       * Label of the button that revokes every API key and turns API access off
       */
      allRevoke: 'Turn off',
      /**
       * Title of the error toast when revoking failed. Confirming again continues where it stopped
       */
      failed: "Couldn't revoke the API key",
    },
    settingsBackupModal: {
      android: {
        /**
         * Title of the modal that explains Android backups before the user turns them on, in the Android app
         */
        title: 'Google backup',
        /**
         * Paragraph of the Android backup modal saying when Android backs up and how the user gets the data back
         */
        what: "Android copies this app's data to your Google account about once a day, while the phone charges on Wi-Fi. A new phone signed in to the same Google account restores it when you set it up.",
        /**
         * Paragraph of the Android backup modal saying that Google alone decides how the backup is encrypted, and pointing the user to Google's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'Google controls how the backup is stored and encrypted, and who can read it. Read how it works in {help} before turning it on.',
        /**
         * Text of the link to Google's help page about Android backups, in the Android backup modal's encryption paragraph
         */
        help: "Google's help pages",
        /**
         * Warning of the Android backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          "You trust Google and your screen lock with this copy. It is outside our terms of service and privacy policy: Google's terms apply, and we can't see, delete or restore it.",
        /**
         * Note of the Android backup modal for phones without Google services, such as custom Android versions, which may send backups to another service
         */
        otherServices:
          "Phones without Google services may back up to another service instead, under that service's own encryption.",
      },
      ios: {
        /**
         * Title of the modal that explains iCloud backups before the user turns them on, in the iOS app
         */
        title: 'iCloud backup',
        /**
         * Paragraph of the iCloud backup modal saying when iOS backs up and how the user gets the data back. iOS also puts the data in backups made with a computer
         */
        what: "Your device copies this app's data to iCloud about once a day, while it charges on Wi-Fi with the screen locked, and into backups made with a computer. A new device signed in to the same Apple Account restores it when you set it up.",
        /**
         * Paragraph of the iCloud backup modal saying that Apple alone decides how the backup is encrypted, and pointing the user to Apple's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'Apple controls how the backup is stored and encrypted, and who can read it. Read how it works in {help} before turning it on.',
        /**
         * Text of the link to Apple's help page about iCloud data security, in the iCloud backup modal's encryption paragraph
         */
        help: "Apple's help pages",
        /**
         * Warning of the iCloud backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          "You trust Apple and your Apple Account with this copy. It is outside our terms of service and privacy policy: Apple's terms apply, and we can't see, delete or restore it.",
      },
      /**
       * Paragraph of the backup modal saying what the backup holds. The app stores wallets on the phone without its own end-to-end encryption, and never stores the password or the keys
       */
      contents:
        "The backup holds your wallets as this device stores them, without naito Wallet's end-to-end encryption. It doesn't hold your password or your keys, so you still need your password to unlock your account after restoring.",
      /**
       * Button of the backup modal that turns backups on
       */
      confirm: 'Turn on backups',
    },
    settingsPreferences: {
      /**
       * Title of the menu section that allows setting display preferences for the current device
       */
      preferences: 'Preferences',
      /**
       * Label of the setting that blurs every amount the app shows, so nobody next to the user can read them
       */
      hideAmounts: 'Hide amounts',
      backup: {
        /**
         * Label of the setting, in the Android app, that lets Android copy the app's data to the user's Google account, so a new phone can restore it. Turning it on opens a modal explaining it first
         */
        android: 'Google backup',
        /**
         * Label of the setting, in the iOS app, that lets iOS copy the app's data to the user's iCloud, so a new iPhone or iPad can restore it. Turning it on opens a modal explaining it first
         */
        ios: 'iCloud backup',
      },
      /**
       * Label of the setting that sets the locale used specifically to display numbers
       */
      numberLocale: 'Number locale',
      /**
       * Option of the number locale preference that formats numbers like the interface language does
       */
      defaultNumberLocale: 'Default',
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
        label: 'One-time top-up',
        /**
         * Shown under the option of the deposit type field for a single payment
         */
        description: 'Pay for as many months as you like. Nothing renews.',
      },
      recurring: {
        /**
         * Option of the deposit type field for a payment repeated automatically
         */
        label: 'Automatic top-up',
        /**
         * Shown under the option of the deposit type field for a payment repeated automatically
         */
        description: 'Pays again at the interval you choose. Cancel anytime.',
      },
      /**
       * Label of the field in the deposit modal where the user enters how much to pay for a one-time deposit
       */
      amount: 'Amount',
      /**
       * Label of the select in the deposit modal choosing how many months pass between the payments of a recurring deposit
       */
      interval: 'Interval',
      /**
       * Shown under the amount of a one-time deposit, above the day the paid time will end after the deposit. The time the amount pays for, such as "3 months", is interpolated as {added}
       */
      newExpiration: '+{added}, paid until:',
      /**
       * Shown under the interval of a recurring deposit, above the amount each payment charges. The day of the second payment is interpolated as {date}
       */
      amountBilled: 'Billed now, next on {date}:',
      method: {
        /**
         * Label of the field in the deposit modal choosing how to pay
         */
        title: 'Method',
        iban: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'IBAN',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pay to an IBAN with a SEPA Bank Transfer',
        },
        twint: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'TWINT',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pay with TWINT in Switzerland',
        },
        visa: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Visa',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pay with Visa',
        },
        mastercard: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pay with Mastercard',
        },
        'american-express': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'American Express',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pay with American Express',
        },
        alipay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Alipay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pay with Alipay',
        },
        'wechat-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'WeChat Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pay with WeChat Pay',
        },
        btcpay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'BTCPay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Pay in crypto with Bitcoin',
        },
        cash: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'Posted cash',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Send us physical CHF or EUR cash by post',
        },
      },
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when it can't make automatic top-ups
       */
      noRecurring: "Doesn't support automatic top-ups",
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when the amount is below the minimum it takes because of its fees. The minimum, such as "CHF 10.00", is interpolated as {min}
       */
      hasMinimum: 'Subject to a minimum of {min} because of fees',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when this server isn't set up to take it
       */
      unavailable: 'Not available',
      acceptTerms: {
        /**
         * Label of the checkbox in the deposit modal accepting the Payment Policy and giving up the EU right of withdrawal. We credit the payment as soon as it arrives, so the user can't withdraw afterwards
         *
         * A link to the Payment Policy, named "payment terms", is interpolated as {terms}
         */
        base: 'I accept the {terms}, and ask for my payment to be credited at once, which ends my right of withdrawal',
        /**
         * Name of the link to the Payment Policy, interpolated in the label of the deposit modal checkbox that starts with "I accept the payment terms"
         */
        terms: 'payment terms',
      },
      /**
       * Label of the button that starts the deposit, where the name of the selected payment method is interpolated as {method}
       */
      proceed: 'Proceed with {method}',
      /**
       * Title of the error notification shown when starting a deposit failed
       */
      payFailed: "Couldn't start the payment",
      /**
       * Shown full screen while the browser loads the payment provider's page
       */
      redirecting: 'Taking you to the payment page…',
    },
    depositResult: {
      /**
       * Shown when coming back from the payment provider after the payment failed or the user cancelled it
       */
      failed: 'The payment failed or was cancelled. Nothing was charged.',
      /**
       * Shown while waiting for the payment provider to confirm the payment
       */
      waiting: 'Waiting for the payment to be confirmed…',
      /**
       * Shown once the payment was added to the account
       */
      credited: 'Payment received. Thank you!',
      /**
       * Shown when the payment provider didn't confirm the payment within two minutes
       */
      timeout:
        "The payment isn't confirmed yet. If it went through, it will show up on your account later.",
      /**
       * Shown when we couldn't check whether the payment arrived, for example because the server was unreachable. The payment itself may have gone through
       */
      error:
        "We couldn't check the payment. If it went through, it will show up on your account later.",
      /**
       * Shown when coming back from the Bitcoin payment page. We credit the payment once the Bitcoin network confirms it, which usually takes up to an hour
       */
      btcpay:
        'Your payment will show up on your account once the Bitcoin network confirms it, usually within an hour.',
      /**
       * Label of the button that opens the print dialog, where the user can save the payment confirmation as a PDF
       */
      save: 'Save as PDF',
      receipt: {
        /**
         * Shown under the notice when the app couldn't confirm a payment made on a payment provider's page, such as by card or TWINT. {support} is a link to the support form, with the text of `support`
         */
        base: "For technical reasons, you won't be able to get a receipt later in the app. If you need one, please ask {support}.",
        /**
         * Text of the link to the support form, inside `base`
         */
        support: 'our support',
      },
      /**
       * Title of the printed payment confirmation
       */
      printName: 'naito Wallet payment confirmation',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'naito Wallet payment confirmation {date}',
    },
    depositConfirmation: {
      /**
       * Label of the code identifying the payment, shown on the payment confirmation
       */
      transactionId: 'Transaction ID',
      /**
       * Label of the date and time the payment was received
       */
      date: 'Date',
      /**
       * Label of the amount paid, in Swiss Francs
       */
      amount: 'Amount',
      /**
       * Label of the price of one month of subscription when the user paid
       */
      monthlyPrice: 'Price per month',
      /**
       * Label of how much subscription time the payment adds, such as "3 months"
       */
      time: 'Time paid for',
      /**
       * Label of how often an automatic top-up charges the user again
       */
      renews: 'Renews',
      /**
       * How often an automatic top-up charges the user again. {interval} is a duration, such as "3 months"
       */
      renewsEvery: 'Every {interval}',
      /**
       * Label of the dates the payment pays for
       */
      period: 'Period paid',
      /**
       * The dates the payment pays for. {from} and {to} are dates
       */
      periodRange: '{from} to {to}',
      /**
       * Label of who received the payment: name, postal address and email
       */
      payee: 'Paid to',
    },
  },
  /**
   * Shown by the iOS Shortcuts app for the actions the iOS app offers, outside the app itself. Plain text only: no {placeholders} and no plural branches
   */
  iosShortcuts: {
    addPayment: {
      /**
       * Name of the Shortcuts action that records a payment without opening the app, typically run by an automation when the user pays with a card in Apple Wallet
       */
      title: 'Add payment',
      /**
       * Description of the Shortcuts action that records a payment without opening the app
       */
      description: 'Records a payment in naito Wallet without opening the app.',
    },
    reviewPayment: {
      /**
       * Name of the Shortcuts action that opens the app with a new record filled in from a payment, for the user to check and save
       */
      title: 'Review payment',
      /**
       * Description of the Shortcuts action that opens the app with a new record filled in from a payment
       */
      description:
        'Opens naito Wallet pre-filled with your payment for you to edit or validate.',
    },
    parameters: {
      /**
       * Label of the Shortcuts actions' field for the amount paid
       */
      amount: 'Amount',
      /**
       * Label of the Shortcuts actions' field for the currency of the amount paid
       */
      currency: 'Currency',
      /**
       * Label of the Shortcuts actions' field for the shop or person paid
       */
      merchant: 'Merchant',
      /**
       * Label of the Shortcuts actions' field for the name of the card paid with, as Apple Wallet gives it
       */
      card: 'Card',
      /**
       * Label of the Shortcuts actions' field for the app account the payment is recorded in. Also the name Shortcuts gives to this kind of value
       */
      account: 'Account',
    },
    accounts: {
      /**
       * Choice of the account field that lets the user pick the account in the app instead
       */
      other: 'Other',
      /**
       * Name shown for an account an automation was set up with, which the app no longer lists, for example because it was deleted
       */
      unknown: 'Unknown account',
    },
  },
} as const
