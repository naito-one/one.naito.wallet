export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'लोकल-फ़र्स्ट, एन्क्रिप्टेड मनी ट्रैकिंग',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'यह खाली नहीं हो सकता',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: '"{field}" से मेल खाना चाहिए',
    /**
     * Message for a string that is too short. The minimum number of characters is interpolated as {min}
     */
    minLength: 'कम से कम {min} अक्षर',
    /**
     * Message for a string that is too long. The maximum number of characters is interpolated as {max}
     */
    maxLength: 'अधिकतम {max} अक्षर',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'संख्या होनी चाहिए',
    /**
     * Generic message for validating a field that counts something, so it has to be a whole number of at least 1
     */
    count: 'कम से कम 1 की पूर्ण संख्या होनी चाहिए',
    /**
     * Generic message for validating a field that has to be a number above zero, such as an exchange rate
     */
    positive: '0 से बड़ी संख्या होनी चाहिए',
  },
  errors: {
    /**
     * Shown when signing up with a username another account already has
     */
    usernameTaken: 'यह यूज़रनेम पहले से लिया जा चुका है। कोई दूसरा बनाएँ।',
    /**
     * Shown when a client makes too many signup, login or username requests in a short time, so the server refuses more for a while
     */
    tooManyRequests: 'बहुत ज़्यादा प्रयास हुए। कुछ मिनट बाद फिर कोशिश करें।',
    /**
     * Shown when signing up without an invite link on a server that only takes accounts with one
     */
    registrationClosed:
      'यह सर्वर नए खाते सिर्फ़ इनवाइट लिंक से बनाता है। इसके एडमिन से एक लिंक माँगें।',
    /**
     * Shown when signing up with an invite link that was already used, has expired, or was made for another username
     */
    inviteInvalid:
      'यह इनवाइट लिंक इस्तेमाल हो चुका है, समाप्त हो गया है, या किसी और यूज़रनेम के लिए है। नया लिंक माँगें।',
    /**
     * Shown when cancelling a Bitcoin top-up whose payment was already sent
     */
    depositPaying:
      'यह भुगतान रास्ते में है। पुष्टि होते ही यह आपके खाते में जुड़ जाएगा।',
    /**
     * Shown when logging in with a username that has no account, or with the wrong password
     */
    wrongCredentials: 'यूज़रनेम या पासवर्ड गलत है',
    /**
     * Shown when the server has no account for a user, such as the one a greeting link introduces
     */
    userNotFound: 'इस यूज़र का खाता मौजूद नहीं है',
    /**
     * Shown when another session of the same user is changing the keys of a wallet. Only one session can change them at a time
     */
    rotationHeldElsewhere: 'कोई दूसरा सेशन इस वॉलेट की कुंजियाँ बदल रहा है',
    /**
     * Shown when the password typed to unlock the session or to change the password is not the user's current password
     */
    wrongPassword: 'पासवर्ड गलत है',
    /**
     * Shown when the user opens a greeting link they created themselves. A greeting link introduces a user to someone else
     */
    greetingIntroducesYou: 'यह ग्रीटिंग लिंक आपका ही परिचय देता है',
    /**
     * Shown when the keys the server holds for the user a greeting link introduces are not the keys in the link. The server may be lying, so the user can't be trusted
     */
    greetingKeysMismatch:
      'सर्वर के पास इस यूज़र की जो कुंजियाँ हैं, वे ग्रीटिंग लिंक से मेल नहीं खातीं, इसलिए उन पर भरोसा नहीं किया जा सकता',
    /**
     * Shown when the keys the server holds for a user were not signed by that user. The server may be lying, so the user can't be trusted
     */
    publishedKeysInvalid:
      'सर्वर के पास इस यूज़र की जो कुंजियाँ हैं, उन पर यूज़र के हस्ताक्षर नहीं हैं, इसलिए उन पर भरोसा नहीं किया जा सकता',
    /**
     * Shown when a known user's keys are no longer the ones the current user verified, because they changed their password or the server is lying. {nickname} is the name the current user gave them
     */
    peerKeysChanged:
      'आपके सत्यापित करने के बाद {nickname} की कुंजियाँ बदल गई हैं। नए ग्रीटिंग लिंक से उन्हें दोबारा सत्यापित करें।',
    /**
     * Shown as a warning in the password change form and the modals that share, unshare or rotate wallets while the account has no time paid, and as an error when the server refuses one of these changes for that reason. The grace period after the paid time ends doesn't count
     */
    paymentRequired:
      'वॉलेट साझा करने और पासवर्ड बदलने के लिए आपके खाते में समय बाकी होना ज़रूरी है।',
    /**
     * Shown when the code the user typed to prove the account to support doesn't have the shape of one
     */
    proofCodeMalformed:
      'यह सपोर्ट का कोड नहीं है। इसे अपने टिकट से दोबारा कॉपी करें।',
    /**
     * Shown when the code the user typed to prove the account to support was already used by another account
     */
    proofCodeTaken:
      'यह कोड पहले इस्तेमाल हो चुका है। सपोर्ट से नया कोड माँगें।',
    /**
     * Shown when a request could not reach the server
     */
    network: 'सर्वर तक नहीं पहुँच सके। अपना कनेक्शन जाँचें और फिर कोशिश करें।',
    /**
     * Shown for any error without a more precise message, such as a bug
     */
    unknown: 'कुछ गड़बड़ हो गई',
  },
  general: {
    debts: {
      /**
       * What a debt where the user lent money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      lent: '{payee} पर मेरा बकाया',
      /**
       * What a debt where the user borrowed money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      borrowed: 'मुझ पर {payee} का बकाया',
      /**
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: 'चुकता',
    },
    openBetaToast: {
      /**
       * Title of the toast shown after signing up or logging in during the open beta
       */
      title: 'आप ओपन बीटा का हिस्सा हैं!',
      /**
       * Body of the toast shown after signing up or logging in during the open beta. The feedback button is a square icon button at the top of the screen, which opens the support page. {date} is when the open beta ends
       */
      description:
        '{date} तक, कोई समस्या हो या सुझाव देना हो तो ऊपर बाईं ओर के फ़ीडबैक बटन से बताएँ। Naito Wallet का आनंद लें!',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'Naito Wallet {version} आ गया है',
      description: {
        /**
         * Body of the update toast in the Android app downloaded from GitHub
         */
        github: 'ऐप अपडेट करने के लिए GitHub से नया APK डाउनलोड करें।',
        /**
         * Body of the update toast in the Android app installed from Google Play
         */
        google: 'Google Play पर ऐप अपडेट करें।',
        /**
         * Body of the update toast in the iOS app
         */
        apple: 'App Store पर ऐप अपडेट करें।',
      },
      /**
       * Button of the update toast in the Android app downloaded from GitHub, which opens the release's page on GitHub
       */
      download: 'डाउनलोड करें',
      /**
       * Button of the update toast in the store apps, which opens the app's page in the store
       */
      update: 'अपडेट करें',
    },
    seatToast: {
      /**
       * Title of the toast shown once after signing up, to one of the first accounts of the open beta, which got free months
       */
      title: 'हमारे पहले टेस्टरों में शामिल होने के लिए धन्यवाद!',
      /**
       * Body of the toast shown once after signing up, to one of the first accounts of the open beta. {n} is how many months the account got for free
       */
      description:
        'धन्यवाद के रूप में आपका खाता {n} महीने के लिए मुफ़्त है। | धन्यवाद के रूप में आपका खाता {n} महीने के लिए मुफ़्त है।',
    },
    /**
     * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip:
      'वॉलेट सुरक्षित रूप से कैसे साझा करें: सुरक्षित माध्यम',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'Naito Wallet आपका डेटा आपके ब्राउज़र में एन्क्रिप्ट करता है, इसलिए इसे JavaScript चाहिए। कृपया इस साइट के लिए इसे चालू करें।',
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: 'और कार्रवाइयाँ',
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee:
      'क्या "{payee}" की दूसरे रिकॉर्ड को भी "{category}" पर सेट करें? | क्या "{payee}" की बाकी {count} रिकॉर्ड को भी "{category}" पर सेट करें?',
    /**
     * Button accepting the offer to give the picked category to the other records of the same payee
     */
    acceptSamePayee: 'हाँ',
    /**
     * Button dismissing the offer to give the picked category to the other records of the same payee
     */
    declineSamePayee: 'नहीं',
    offlineTrialEnded: {
      /**
       * Title of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      title: 'बिना खाते की आपकी आज़माइश समाप्त हो गई',
      /**
       * Body of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      description:
        'Naito Wallet का उपयोग जारी रखने के लिए खाता बनाएँ या लॉग इन करें। आपके वॉलेट आपके खाते में चले जाएँगे, या आप उन्हें रिकवर करके ऐप का उपयोग बंद कर सकते हैं।',
    },
    /**
     * Label of the button that exports every wallet this device holds, one file each. Shown in the unlock modal, where it needs no password, on the paywall of the Android and iOS apps, and on their login and signup pages once their trial without an account ended
     */
    recoverData: 'मेरा डेटा रिकवर करें',
    /**
     * How long the free trial of the subscription lasts, on the paywall of the store apps. {n} is a number of days
     */
    freeTrial: '{n} दिन मुफ़्त | {n} दिन मुफ़्त',
    recurrences: {
      /**
       * How often a planned payment repeats, in the recurrence field of the record form and in the list of planned payments. {n} is the number of days between two payments
       */
      daily: 'हर दिन | हर {n} दिन',
      /**
       * How often a planned payment repeats. {n} is the number of weeks between two payments
       */
      weekly: 'हर हफ़्ते | हर {n} हफ़्ते',
      /**
       * How often a planned payment repeats. {n} is the number of months between two payments
       */
      monthly: 'हर महीने | हर {n} महीने',
      /**
       * How often a planned payment repeats. {n} is the number of years between two payments
       */
      yearly: 'हर साल | हर {n} साल',
      /**
       * A weekly recurrence and its days. {every} is a text like "Every 2 weeks", {days} a list of weekday names like "Monday and Wednesday"
       */
      onWeekdays: '{every}, {days} को',
      /**
       * A monthly recurrence and the day of the month it pays on. {every} is a text like "Every 2 months"
       */
      onDay: '{every}, तारीख़ {day} को',
      /**
       * A monthly recurrence starting on the 29th or 30th. It pays on the last day of the months too short to have that day. {every} is a text like "Every 2 months"
       */
      onDayOrLast: '{every}, तारीख़ {day} को, या छोटे महीनों के आख़िरी दिन',
      /**
       * A monthly recurrence starting on the 31st. It pays on the last day of every month. {every} is a text like "Every 2 months"
       */
      onLastDay: '{every}, आख़िरी दिन',
      onWeekOfMonth: {
        /**
         * A monthly recurrence paying on the first given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        first: '{every}, पहले {weekday} को',
        /**
         * A monthly recurrence paying on the second given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        second: '{every}, दूसरे {weekday} को',
        /**
         * A monthly recurrence paying on the third given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        third: '{every}, तीसरे {weekday} को',
        /**
         * A monthly recurrence paying on the fourth given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        fourth: '{every}, चौथे {weekday} को',
        /**
         * A monthly recurrence paying on the last given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        last: '{every}, आख़िरी {weekday} को',
      },
      /**
       * A recurrence that ends on a date. {schedule} is a text like "Every month on day 15", {date} the last date that can have a payment
       */
      until: '{schedule}, {date} तक',
      /**
       * A recurrence that ends after a number of payments. {schedule} is a text like "Every month on day 15", {n} the number of payments
       */
      count: '{schedule}, एक बार | {schedule}, {n} बार',
      /**
       * Shown in place of the recurrence of a planned payment that happens only once
       */
      once: 'एक बार',
    },
    /**
     * Shown in place of the category of a record or a planned payment whose category this device does not hold
     */
    unknownCategory: 'अज्ञात श्रेणी',
    /**
     * Shown in place of various dates and numbers that we don't know or can't parse
     */
    unknown: '?',
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'सुगम्यता',
    /**
     * Label of the language selector
     */
    language: 'भाषा',
    /**
     * Label of the theme selector
     */
    theme: 'थीम',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'लॉग आउट',
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: 'आपके बदलाव अभी सहेजे जा रहे हैं',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        'आपके हाल के बदलाव अभी इस डिवाइस पर सहेजे नहीं गए हैं। थोड़ा रुकें, फिर दोबारा बाहर निकलें।',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet and writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'आपके बदलाव इस डिवाइस पर सहेजे नहीं जा पा रहे। आपके सबसे हाल के बदलाव सिर्फ़ इस टैब में हैं, और इसे बंद करने पर खो जाएँगे।',
    },
    /**
     * Label of the buttons that open the window to delete the account and keep its wallets on this device
     */
    switchOffline: 'ऑफ़लाइन वर्शन पर जाएँ',
    storeOtherAccount: {
      /**
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      title: 'यह सब्सक्रिप्शन किसी दूसरे खाते का है',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      description:
        'आपका स्टोर खाता पहले से किसी दूसरे Naito Wallet खाते का भुगतान कर रहा है। उस खाते में लॉग इन करें, या किसी दूसरे स्टोर खाते से सब्सक्राइब करें।',
    },
    accountDeletion: {
      /**
       * Item of the list of warnings in the modals that delete the account, saying everyone the user shared their wallets with is asked whether to delete them or keep a copy
       */
      shared:
        'जिन सबके साथ आपने अपने वॉलेट साझा किए हैं, उनसे पूछा जाएगा कि वे उन्हें हटाएँ या एक कॉपी रखें।',
      /**
       * Item of the list of warnings in the modals that delete the account, saying the paid time left on the account is not refunded
       */
      paidTime: 'आपके खाते में बचा कोई भी समय खो जाएगा।',
      /**
       * Label of the text field in the modals that delete the account, where the user types their username, interpolated as {username}, to enable the button
       */
      confirmUsername: 'पुष्टि के लिए, नीचे दिए बॉक्स में "{username}" लिखें',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'आपका खाता हटाया नहीं जा सका',
      cardNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        title: 'आपका कार्ड अब भी सहेजा हुआ हो सकता है',
        /**
         * Description of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        description:
          'आपका खाता हट गया है, लेकिन आवर्ती भुगतान के लिए सहेजा गया कार्ड हम हटा नहीं सके। हम कोशिश करते रहेंगे। यह पक्का करना चाहें कि उससे दोबारा शुल्क न लगे, तो हमसे संपर्क करें।',
      },
      subscriptionNotCancelled: {
        /**
         * Title of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        title: 'आपका सब्सक्रिप्शन अब भी रिन्यू हो सकता है',
        /**
         * Description of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        description:
          'आपका खाता हट गया है, लेकिन Google Play ने आपका सब्सक्रिप्शन रद्द नहीं किया। हम कोशिश करते रहेंगे। पक्का करने के लिए इसे Google Play में रद्द करें।',
      },
      /**
       * Item of the list of warnings in the modals that delete the account, shown when the account has an App Store subscription, which we can't cancel for the user
       */
      appleSubscription:
        'खाता हटाने से आपका App Store सब्सक्रिप्शन रद्द नहीं होता। पहले इसे अपने डिवाइस की सेटिंग में रद्द करें।',
    },
    accountDeleted: {
      /**
       * Title of the toast shown when this device found its account deleted, such as after a year without payment, and kept the wallets as wallets without an account
       */
      title: 'आपका खाता अब मौजूद नहीं है',
      /**
       * Description of the toast shown when this device found its account deleted and kept the wallets as wallets without an account
       */
      description:
        'अब आप ऑफ़लाइन वर्शन इस्तेमाल कर रहे हैं। आपके वॉलेट इस डिवाइस पर रखे गए हैं।',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'आप लॉग आउट हो गए हैं',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'यह सेशन किसी दूसरे डिवाइस से समाप्त किया गया, या इसकी अवधि पूरी हो गई। जारी रखने के लिए फिर से लॉग इन करें।',
    },
    changesRefused: {
      /**
       * Title of the toast shown when the server refused some of the user's changes for good, such as an edit to a wallet they may only read. The changes were discarded and will not be retried
       */
      title: 'कुछ बदलाव सहेजे नहीं गए',
      /**
       * Description of the toast shown when the server refused some of the user's changes for good. {n} is how many changes were discarded
       */
      description:
        'सर्वर ने आपका एक बदलाव अस्वीकार कर दिया, इसलिए उसे हटा दिया गया। | सर्वर ने आपके {n} बदलाव अस्वीकार कर दिए, इसलिए उन्हें हटा दिया गया।',
    },
    appUpdate: {
      /**
       * Title of the toast shown once a new version of the app has been downloaded in the background. It stays until the user reloads or dismisses it
       */
      title: 'नया वर्शन तैयार है!',
      /**
       * Description of the toast offering the new version. Reloading switches every open tab of the app to it at once
       */
      description: 'इस्तेमाल करने के लिए रीलोड करें।',
      /**
       * Button of the new version toast that reloads the app into the new version
       */
      reload: 'रीलोड करें',
      /**
       * Link at the end of the new version toast's description that opens the list of changes on the Naito One website, in a new tab
       */
      changelog: 'नया क्या है देखें',
    },
    clockAhead: {
      /**
       * Title of the toast shown while the server refuses the user's changes because the date and time of their device are ahead of the server's. It stays until the clock is correct
       */
      title: 'आपके डिवाइस की घड़ी आगे है',
      /**
       * Description of the toast shown while the device's clock is ahead of the server's. The changes stay on the device and are saved once the clock is correct
       */
      description:
        'डिवाइस की तारीख़ और समय सही होने तक इस पर किए बदलाव सहेजे नहीं जा सकते।',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: 'यह वॉलेट मौजूद नहीं है',
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description:
        'हो सकता है इसे हटा दिया गया हो, या लिंक गलत हो। इसके बजाय अपने वॉलेट की सूची से इसे खोलें।',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: 'यह उधार मौजूद नहीं है',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        'हो सकता है इसे हटा दिया गया हो, या लिंक गलत हो। इसके बजाय वॉलेट के उधार की सूची से इसे खोलें।',
    },
    plannedNotFound: {
      /**
       * Title of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      title: 'यह नियोजित भुगतान मौजूद नहीं है',
      /**
       * Description of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      description:
        'हो सकता है इसे हटा दिया गया हो, या लिंक गलत हो। इसके बजाय वॉलेट के नियोजित भुगतानों की सूची से इसे खोलें।',
    },
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'खोजें',
    /**
     * Option of a filter that leaves every item in the list
     */
    all: 'सभी',
    sorts: {
      /**
       * Option ordering a list by name, from A to Z
       */
      name: 'नाम से',
      /**
       * Option ordering a list newest first
       */
      recent: 'सबसे हाल के',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'रद्द करें',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the Naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      'तभी कार्यभार लें जब दूसरा डिवाइस खो गया हो। अगर वह अभी भी रोटेट कर रहा है, तो उसका इंतज़ार करें। कार्यभार लेने पर सिर्फ़ वही रहता है जो इस डिवाइस के पास है, साथ में वह जो यह सर्वर से अब भी खोल सकता है। जो बदलाव सिर्फ़ दूसरे डिवाइस के पास हैं, वे हमेशा के लिए खो जाते हैं। {more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      'मुझे पता है कि जो बदलाव सिर्फ़ दूसरे डिवाइस के पास हैं और जो रोटेट हो चुकी पंक्तियाँ इस डिवाइस के पास नहीं हैं, वे हमेशा के लिए खो जाएँगी',
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: 'बंद करें',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: 'साझा करें',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: 'अधिकार हटाएँ',
    /**
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
     */
    delete: 'हटाएँ',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: 'छोड़ें',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: 'भूल जाएँ',
    accessLevel: {
      /**
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'पढ़ सकते हैं',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'लिख सकते हैं',
    },
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: 'पुष्टि करें',
    /**
     * Label of every button that goes back one step: the button of the greeting page and the tooltip of the back button in a wallet's header
     */
    back: 'वापस जाएँ',
    /**
     * Tooltip and accessible name of the button that opens and closes the sidebar of a wallet
     */
    toggleSidebar: 'साइडबार खोलें/बंद करें',
    /**
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'और जानें',
    /**
     * Tooltip of every link to the Naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'ज्ञात यूज़र जाँचना',
    /**
     * Tooltip of the link to the Naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'कुंजी रोटेशन',
    /**
     * Tooltip of the link to the Naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'पासवर्ड रिकवरी नहीं',
    /**
     * Name of the link to the Naito One Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: 'सेवा की शर्तें',
    /**
     * Name of the link to the Naito One Privacy Policy, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    privacyPolicy: 'गोपनीयता नीति',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'वॉलेट "{name}"',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'दिखाने के लिए कोई रिकॉर्ड नहीं।',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'वॉलेट बनाएँ',
    /**
     * Shown in place of the name of an import template the user didn't name, with the name of the sheet it reads as {sheet}
     */
    unnamedTemplate: 'बिना नाम का टेम्पलेट ({sheet})',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'खाता बनाएँ',
    /**
     * Tooltip of the buttons that open the modal creating an account: the one at the end of the accounts page and the one on a wallet's overview
     */
    createAccountTooltip:
      'वह जगह जोड़ें जहाँ आपका पैसा रहता है, जैसे बैंक खाता या नकद',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: 'खाता संपादित करें',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: 'लेबल बनाएँ',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: 'लेबल संपादित करें',
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: 'श्रेणी बनाएँ',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'श्रेणी संपादित करें',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: 'उधार बनाएँ',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: 'उधार संपादित करें',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: 'रिकॉर्ड बनाएँ',
    /**
     * Label of every button that creates a planned payment: the floating button of the planned payments page, and the title and submit button of the modal it opens
     */
    createPlanned: 'नियोजित भुगतान बनाएँ',
    /**
     * Tooltip of the buttons that create a record, a debt or a planned payment. Shown while they are disabled because the wallet has no account yet
     */
    requiresAccount: 'रिकॉर्ड जोड़ने से पहले आपको अपना पहला खाता बनाना होगा',
    /**
     * Shown in the record list in place of the category of a transfer between two of the wallet's accounts, and used as the name of the wallet's transfers category when a wallet is created
     */
    transfer: 'ट्रांसफ़र',
    /**
     * Shown in the record list in place of the category of a transfer to or from somewhere the wallet does not track
     */
    transferOutside: 'बाहर ट्रांसफ़र',
    /**
     * Option offered on both sides of a transfer, standing for somewhere the wallet does not track, so that money can be moved in from or out to it
     */
    outside: 'बाहर',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title of the modal it opens
     */
    editRecord: 'रिकॉर्ड संपादित करें',
    /**
     * Label of the button that saves changes to an existing record
     */
    saveRecord: 'रिकॉर्ड सहेजें',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'रिकॉर्ड जोड़ें',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'नाम',
    /**
     * Label of the currency field of every form that has one: the wallet and account forms
     */
    currency: 'मुद्रा',
    /**
     * Label of the currency field of the wallet forms. The wallet's totals are shown in this currency, converting the accounts in other currencies
     */
    mainCurrency: 'मुख्य मुद्रा',
    /**
     * Description under the main currency field of the wallet forms
     */
    mainCurrencyDescription:
      'वह मुद्रा जिसमें कुल योग, उधार और आँकड़े दिखें। कभी भी बदली जा सकती है। खाते किसी भी मुद्रा में हो सकते हैं',
    /**
     * Warning in the forms importing a file whose accounts are in several currencies, listed as {currencies}. An account in a currency new to the wallet is converted one to one until the user sets its exchange rate
     */
    checkRates:
      'इस फ़ाइल में {currencies} के खाते हैं। इम्पोर्ट के बाद हर खाते की विनिमय दर जाँचें।',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: 'रंग',
    /**
     * Label of the field naming who the money went to or came from, in the record and debt forms
     */
    payee: 'प्राप्तकर्ता',
    /**
     * Label of the free text field describing a record or a debt
     */
    description: 'विवरण',
    /**
     * Label of the amount field of the record and debt forms. A negative amount is money spent and a positive one is money received
     */
    amount: 'राशि',
    /**
     * Label of the account field of the record and debt forms
     */
    account: 'खाता',
    /**
     * Label of the date field of the debt forms
     */
    date: 'तारीख़',
    /**
     * Label of the category field of a record, and title of the category picker
     */
    category: 'श्रेणी',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'लेबल',
    /**
     * Shown in the dropdown of a labels field when it has no label to list. The wallet may have no labels, or the search may match no label
     */
    noLabels: 'कोई लेबल नहीं',
    /**
     * Shown in place of the value of a field the user has not picked anything for yet
     */
    choose: 'चुनें…',
    /**
     * Title of the error notification shown when the payments that have come due could not be recorded
     */
    materialiseFailed: 'देय भुगतान दर्ज नहीं किए जा सके',
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'लॉग इन',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'यूज़रनेम',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'पासवर्ड',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'इस डिवाइस पर भरोसा करें',
        /**
         * Tooltip of the link to the Naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
         *
         * Check official documentation name in the corresponding language
         */
        trustTooltip: 'भरोसेमंद और गैर-भरोसेमंद डिवाइस',
        /**
         * Shown under the trust checkbox in the login and signup forms when it is checked and locked, because the wallets created on this device without an account move to the account
         */
        trustForced:
          'इस डिवाइस पर पहले से मौजूद वॉलेट रखने के लिए ज़रूरी है, जो आपके खाते में चले जाते हैं।',
      },
      /**
       * Label of the button on the login page that opens the documentation about what the user can still do without their password. No one can reset the password, so it must not read like a password reset
       */
      recoveryOptions: 'रिकवरी के विकल्प',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'खाता बनाएँ',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'बिना खाते के ऑफ़लाइन इस्तेमाल करें',
      /**
       * Title of the error notification shown when logging in or unlocking fails. Its description says why
       */
      failed: 'लॉग इन नहीं हो सका',
    },
    signup: {
      /**
       * Title of the signup page, shown above the signup form. Also the label of the form's submit button, and of the button opening the signup page under the offer on the subscription page
       */
      signup: 'साइन अप',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'पासवर्ड की पुष्टि करें',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'दूसरा बनाएँ',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'बना रहे हैं...',
        /**
         * Shown under the username field in the signup form
         */
        saveUsername:
          'इसे अपने पासवर्ड के साथ सहेजें। लॉग इन के लिए दोनों चाहिए।',
        /**
         * Label of the checkbox in the signup form and in the password change form confirming the user understands that nobody can recover their data if they forget their password
         *
         * A link to the Naito Wallet documentation about it, named "Learn more", is interpolated as {more}
         */
        noRecovery:
          'मुझे पता है कि पासवर्ड भूलने पर मेरा डेटा कोई रिकवर नहीं कर सकता। {more}',
        /**
         * Label of the checkbox in the signup form accepting the Terms of Service and the Privacy Policy
         *
         * A link to the Terms of Service, named "Terms of Service", is interpolated as {terms}, and a link to the Privacy Policy, named "Privacy Policy", as {privacy}
         */
        acceptTerms:
          'मैंने {terms} और {privacy} पढ़ ली हैं और इन्हें स्वीकार किया है',
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'मौजूदा खाता इस्तेमाल करें',
      /**
       * Title of the error notification shown when creating the account fails. Its description says why
       */
      failed: 'साइन अप नहीं हो सका',
      /**
       * Title of the error notification shown when the server could not generate a username for the signup form. Its description says why
       */
      generateFailed: 'यूज़रनेम नहीं बनाया जा सका',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'होम',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'एक नया खाली वॉलेट बनाएँ, जिसे सिर्फ़ आप पढ़ सकें',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'अभी कोई वॉलेट नहीं। अपना पहला वॉलेट बनाएँ!',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'साझा वॉलेट',
      /**
       * Name given to the copy made when duplicating a wallet, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (कॉपी)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'डुप्लिकेट नहीं हो सका',
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: 'साझा करें',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'आपका ग्रीटिंग लिंक',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'साझा करने योग्य लिंक बनाएँ, ताकि दूसरे आपकी पहचान सत्यापित करें और आपके साथ वॉलेट साझा कर सकें',
        /**
         * Shown above the nickname field to explain where it will be seen and what it defaults to
         */
        hint: 'आपका लिंक खोलने पर दूसरों को यह नाम दिखता है। डिफ़ॉल्ट आपका यूज़रनेम है',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'उपनाम',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'लिंक पाएँ',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip: 'इस उपनाम से आपका परिचय देने वाला लिंक और QR कोड बनाएँ',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'ज्ञात यूज़र',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'वे यूज़र जिनकी पहचान आपने पहले सत्यापित की है',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'अभी कोई नहीं। किसी का ग्रीटिंग लिंक खोलकर उन्हें जोड़ें, या नीचे उनका QR कोड स्कैन करें।',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'QR कोड से यूज़र जोड़ें',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'अपने साथ मौजूद किसी का ग्रीटिंग QR कोड स्कैन करने के लिए कैमरा खोलें',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'ग्रीटिंग',
      /**
       * Shown under the title of the greeting page when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'आप इस यूज़र को पहले ही सत्यापित कर चुके हैं',
      /**
       * Shown under the title of the greeting page when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'एक यूज़र अपना परिचय इस रूप में दे रहा है: "{nickname}"',
      /**
       * Shown under the title of the greeting page when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'आपका पहले सत्यापित किया हुआ एक यूज़र अपना परिचय इस रूप में दे रहा है: "{nickname}"',
      /**
       * Shown under the title of the greeting page when the greeting link cannot be read
       */
      damaged: 'यह ग्रीटिंग लिंक अधूरा या खराब है',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'इसी यूज़र की पिछली प्रविष्टि',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'उनके लिए आपका उपनाम',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'उनके लिए आपका नया उपनाम',
      /**
       * Label of the button that stores a new known user
       */
      add: 'ज्ञात यूज़र में जोड़ें',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: 'इस यूज़र को सत्यापित करें और अपने ज्ञात यूज़र में जोड़ें',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'ज्ञात यूज़र अपडेट करें',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip:
        'इस यूज़र की नई कुंजियाँ सत्यापित करें और उनकी प्रविष्टि बदलें',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'यूज़र सत्यापित हुआ',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription: 'उपनाम: "{nickname}" (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'सत्यापन नहीं हो सका',
    },
    subscription: {
      /**
       * Title of the page where the user pays for their account, also shown as label in the nav
       */
      subscription: 'सब्सक्रिप्शन',
      paymentsOff: {
        /**
         * Title of the alert on the subscription page when the server the app syncs with takes no payments, such as a self-hosted one
         */
        title: 'भुगतान बंद हैं',
        /**
         * Text of the alert on the subscription page when the server takes no payments. Its accounts never expire, so the offer below is greyed out
         */
        description:
          'यह सर्वर भुगतान नहीं लेता। इसके खाते कभी समाप्त नहीं होते।',
      },
      /**
       * Subtitle of the subscription page
       */
      description: 'अपने खाते में समय जोड़ें',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'भुगतान बंद करें और अपना खाता हटाएँ। आपके वॉलेट इस डिवाइस पर रहेंगे',
      status: {
        /**
         * Heading of the state of the user's account on the subscription page
         */
        title: 'स्थिति',
        /**
         * State of an account that never paid
         */
        never: 'कोई समय बाकी नहीं',
        /**
         * State of an account that never expires and has nothing to pay
         */
        lifetime: 'कभी समाप्त नहीं होता',
        /**
         * State of an account with paid time left, where the last paid day is interpolated as {date}
         */
        paidUntil: '{date} तक भुगतान किया हुआ',
        /**
         * State of an account whose paid time ended, where the day it ended is interpolated as {date}. Also shown during the grace period, while the account still syncs
         */
        expiredOn: 'समय {date} को समाप्त हुआ',
      },
      /**
       * Tooltip of the button next to the account's state on the subscription page. The button opens the list of the user's automatic top-ups and pending payments
       */
      pending: 'स्वचालित और लंबित टॉप-अप देखें',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'आपके टॉप-अप लोड नहीं हो सके',
      managedInStore: {
        /**
         * Alert on the subscription page of the website, when the account pays through a Google Play subscription
         */
        google:
          'आपका सब्सक्रिप्शन Google Play से रिन्यू होता है। इसे Google Play ऐप में प्रबंधित या रद्द करें।',
        /**
         * Alert on the subscription page of the website, when the account pays through an App Store subscription
         */
        apple:
          'आपका सब्सक्रिप्शन App Store से रिन्यू होता है। इसे अपने डिवाइस की सेटिंग में प्रबंधित या रद्द करें।',
      },
      offer: {
        /**
         * Shown right after the monthly price of the subscription, such as "CHF 3"
         */
        perMonth: '/माह',
        /**
         * Label of the button that opens the top-up modal. Also the title of that modal, and the action of the notice shown at the top of every page
         */
        addTime: 'समय जोड़ें',
        manage: {
          /**
           * Label of the button that opens the Google Play page where the user manages or cancels their subscription
           */
          google: 'Google Play में प्रबंधित करें',
          /**
           * Label of the button that opens the App Store page where the user manages or cancels their subscription
           */
          apple: 'App Store में प्रबंधित करें',
        },
      },
    },
    paywall: {
      /**
       * Title of the page of the Android and iOS apps that sells the subscription, shown after signup and whenever the account has no paid time
       */
      paywall: 'सब्सक्राइब करें',
      /**
       * Label of the button on the paywall that opens the modal deleting the user's account
       */
      deleteAccount: 'खाता हटाएँ',
      /**
       * Name of the link to the Naito One Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: 'सेवा की शर्तें',
      /**
       * Name of the link to the Naito One Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'गोपनीयता नीति',
      /**
       * Name of the link to the Naito One Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'स्टोर सब्सक्रिप्शन नीति',
      /**
       * Name of the link to the Naito One support page, at the bottom of the paywall
       */
      support: 'सपोर्ट',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'सेटिंग',
      links: {
        /**
         * Heading of the section of the settings page that lists the pages of the Naito One website: documentation, support and legal documents
         */
        title: 'मदद और कानूनी जानकारी',
        /**
         * Name of the link to the Naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'दस्तावेज़ीकरण',
        /**
         * Name of the link to the Naito One support page, in the list of links on the settings page
         */
        support: 'सपोर्ट',
        /**
         * Name of the link to the Naito One Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'भुगतान नीति',
        /**
         * Name of the link to the Naito One Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'स्टोर सब्सक्रिप्शन नीति',
        /**
         * Name of the link to the Naito One legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
         *
         * Check official document name in the corresponding language
         */
        legalNotice: 'कानूनी सूचना',
      },
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'पासवर्ड बदलें',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'पासवर्ड बदलने पर आपके सभी वॉलेट दोबारा एन्क्रिप्ट होंगे। जिन सबके साथ आप वॉलेट साझा करते हैं, उन्हें पहुँच वापस पाने के लिए नए ग्रीटिंग लिंक भेजने होंगे',
        form: {
          /**
           * Label of the current password field in the change password form
           */
          password: 'मौजूदा पासवर्ड',
          /**
           * Label of the new password field in the change password form
           */
          newPassword: 'नया पासवर्ड',
          /**
           * Label of the new password confirmation field in the change password form
           */
          confirmNewPassword: 'नए पासवर्ड की पुष्टि करें',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            'मुझे पता है कि पासवर्ड रोटेशन के दौरान यह डिवाइस खो गया, तो पासवर्ड याद होने पर भी मेरी पहुँच मेरे सारे डेटा से चली जाएगी, जब तक कोई दूसरा भरोसेमंद डिवाइस डेटा ऑफ़लाइन न रखता हो। अधूरा रोटेशन हमेशा दोबारा शुरू किया जा सकता है।',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'पासवर्ड बदलने के लिए भरोसेमंद डिवाइस पर सेशन चाहिए। फिर से लॉग इन करें और इस डिवाइस पर भरोसा करें।',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'किसी वॉलेट की कुंजी रोटेट हो रही है। पासवर्ड बदलने से पहले उसके पूरा होने तक रुकें।',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}:',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'आपके खाते की कुंजियाँ बदली जा रही हैं...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: '"{name}" को नई कुंजी दी जा रही है...',
        /**
         * Progress shown while the rotation of a wallet another device started is taken over, before the password changes, where the name of the wallet is interpolated as {name}
         */
        takingOver: '"{name}" का कुंजी रोटेशन अपने हाथ में लिया जा रहा है...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'पासवर्ड बदल गया',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'पासवर्ड नहीं बदला जा सका',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'वॉलेट को नई कुंजियाँ नहीं मिल सकीं, फिर कोशिश हो रही है',
        confirm: {
          /**
           * Title of the modal shown before the password changes, asking the user to confirm everything the key rotations need, such as who keeps access to the wallets they own
           */
          title: 'पासवर्ड बदलने की पुष्टि करें',
          /**
           * Title of the same modal while the password changes and the wallets get new keys, which needs nothing from the user
           */
          changing: 'आपका पासवर्ड बदला जा रहा है',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'जिन्हें आप चिह्नित रखेंगे, उन सबको आपकी नई कुंजियों के तहत आपके वॉलेट तक फिर से पहुँच मिल जाएगी। हर एक का वर्शन और सत्यापन की तारीख़ जाँचें। अगर किसी का वर्शन वह नहीं है जो आपने सत्यापित किया था, तो उसे अनचेक करें: उनकी पहुँच चली जाएगी, और आप ग्रीटिंग लिंक से उन्हें फिर सत्यापित करके बाद में वॉलेट दोबारा साझा कर सकते हैं। {more}',
          /**
           * Paragraph of the confirmation modal naming the wallets another device started giving a new key and never finished, whose rotation the password change takes over. The quoted names of the wallets are interpolated as {names}
           */
          takeOver:
            'किसी दूसरे डिवाइस ने {names} की कुंजियाँ रोटेट करना शुरू किया था और पूरा नहीं किया। पासवर्ड बदलने पर पहले वह रोटेशन आपके हाथ में आ जाता है।',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            'कोई दूसरा डिवाइस वॉलेट {ids} की कुंजियाँ रोटेट कर रहा है, और यह डिवाइस उन्हें स्टोर नहीं करता। वह डिवाइस पूरा करे, तब तक वे लॉक रहेंगे।',
        },
      },
      deleteAccount: {
        /**
         * Label of the button on the settings page that opens the modal confirming the deletion of the account
         */
        title: 'खाता हटाएँ',
        /**
         * Tooltip of the button that opens the modal confirming the deletion of the account
         */
        description:
          'अपना खाता और अपने सभी वॉलेट हटाने की पुष्टि के लिए विंडो खोलें, पहले उन्हें एक्सपोर्ट करने का विकल्प भी है।',
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': 'अवलोकन',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': 'खाते',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: 'अभी तक कोई खाता नहीं। अपना पहला खाता बनाएँ!',
      /**
       * Shown in place of the list when the wallet has accounts but none matches the search
       */
      noMatch: 'कोई खाता मेल नहीं खाता।',
      /**
       * Option ordering the accounts by their current balance, highest first
       */
      sortBalance: 'शेष राशि से',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'रिकॉर्ड',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'आँकड़े',
      tabs: {
        /**
         * Label of the tab of the statistics page showing what the wallet holds and how that moved over the period
         */
        balance: 'शेष राशि',
        /**
         * Label of the tab of the statistics page showing what the planned payments of the period ahead come to
         */
        projections: 'अनुमान',
        /**
         * Label of the tab of the statistics page showing what came in and what went out over the period
         */
        cashFlow: 'नकदी प्रवाह',
        /**
         * Label of the tab of the statistics page showing where the money of the period went
         */
        expenses: 'खर्च',
        /**
         * Label of the tab of the statistics page showing the figures of the period as tables
         */
        reports: 'रिपोर्ट',
      },
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'नियोजित भुगतान',
      /**
       * Shown in place of the list when the wallet has no planned payment
       */
      empty: 'इस वॉलेट में कोई नियोजित भुगतान नहीं है।',
      /**
       * Shown in place of the list when the wallet has planned payments but none matches the filter and the search
       */
      noMatch: 'कोई नियोजित भुगतान मेल नहीं खाता।',
      kinds: {
        /**
         * Option of the filter that leaves only the planned payments bringing money in
         */
        income: 'आय',
        /**
         * Option of the filter that leaves only the planned payments taking money out
         */
        expense: 'खर्च',
        /**
         * Option of the filter that leaves only the planned transfers
         */
        transfer: 'ट्रांसफ़र',
      },
      /**
       * Option ordering the planned payments by when they next come round, soonest first
       */
      sortNext: 'अगली तारीख़ से',
      tabs: {
        /**
         * Tab of the planned payments that still have a payment to come or one waiting for the user's approval
         */
        active: 'सक्रिय',
        /**
         * Tab of the planned payments whose schedule is over and that have no payment waiting for the user's approval
         */
        ended: 'समाप्त',
      },
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has planned payments but none of them is active
         */
        active: 'कोई नियोजित भुगतान सक्रिय नहीं है।',
        /**
         * Shown in place of the list when the wallet has planned payments but none of them has ended
         */
        ended: 'कोई नियोजित भुगतान समाप्त नहीं हुआ है।',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Title of the page of one planned payment of a wallet
       */
      'wallets-walletId-planned-plannedId': 'नियोजित भुगतान',
      /**
       * Label of the button turning one payment that has come due into a record
       */
      validate: 'रिकॉर्ड करें',
      /**
       * Label of the button saying the user does not want one payment of a planned payment
       */
      dismiss: 'यह भुगतान छोड़ें',
      /**
       * Label of the button that wants a skipped payment after all
       */
      restore: 'यह भुगतान वापस लाएँ',
      /**
       * Shown under the date of a payment the user said they do not want
       */
      dismissed: 'छोड़ा गया',
      /**
       * Shown under the date of the next payment, which has not come due yet
       */
      upcoming: 'आना बाकी',
      /**
       * Shown under the date of a payment that has come due and is waiting for the user to confirm it
       */
      waiting: 'आपकी मंज़ूरी का इंतज़ार',
      /**
       * Title of the error notification shown when skipping a payment, or wanting it again, could not be stored
       */
      dismissFailed: 'यह भुगतान बदला नहीं जा सका',
      /**
       * Tooltip of the button that ends the recurrence of a planned payment today, so it plans nothing more
       */
      archive: 'संग्रहित करें',
      /**
       * Tooltip of the button on an archived planned payment that makes its recurrence never end again
       */
      unarchive: 'संग्रह से निकालें',
      /**
       * Title of the error notification shown when archiving or unarchiving a planned payment could not be stored
       */
      archiveFailed: 'यह नियोजित भुगतान संग्रहित नहीं हो सका',
      /**
       * Body of the modal confirming that a planned payment is archived
       */
      archiveWarning:
        'आवर्ती भुगतान आज समाप्त हो जाएगा। आज के बाद कोई भुगतान नियोजित नहीं होगा, दर्ज हो चुके भुगतान रखे जाएँगे और लंबित भुगतान अब भी मंज़ूर किए जा सकते हैं।',
      /**
       * Body of the modal confirming that an archived planned payment is unarchived
       */
      unarchiveWarning:
        'आवर्ती भुगतान की कोई अंतिम तारीख़ नहीं रहेगी, इसलिए भुगतान फिर नियोजित होंगे। मंज़ूरी के इंतज़ार में कई नए भुगतान बन सकते हैं।',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': 'उधार',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: 'दिया',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: 'लिया',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: 'बंद',
      tabs: {
        /**
         * Tab of the debts that are still running, lent or borrowed
         */
        open: 'खुले',
        /**
         * Tab of the debts that are settled or were closed
         */
        closed: 'बंद',
      },
      /**
       * Shown in place of the list when the wallet has no debt
       */
      empty: 'इस वॉलेट में कोई उधार नहीं है।',
      /**
       * Shown in place of the list when the wallet has debts but none matches the filter and the search
       */
      noMatch: 'कोई उधार मेल नहीं खाता।',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has debts but none of them is still running
         */
        open: 'कोई उधार खुला नहीं है।',
        /**
         * Shown in place of the list when the wallet has debts but none of them is settled or closed
         */
        closed: 'कोई उधार बंद नहीं है।',
      },
      /**
       * Tooltip of the button at the end of the debts page that opens the modal creating a debt, while the wallet has an account
       */
      createTooltip: 'दिया या लिया पैसा लौटाए जाने तक उसका हिसाब रखें',
      /**
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt
       */
      fromNewRecord: 'नए रिकॉर्ड से',
      /**
       * Tooltip of the "From a new record" button of the modal opened by "Create debt"
       */
      fromNewRecordTooltip:
        'दिया या लिया पैसा अभी दर्ज करें और उसके लिए उधार खोलें',
      /**
       * Button of the modal opened by "Create debt". Goes to the list of records, where the user links one of them to a new debt
       */
      fromExistingRecord: 'मौजूदा रिकॉर्ड से',
      /**
       * Tooltip of the "From an existing record" button of the modal opened by "Create debt"
       */
      fromExistingRecordTooltip:
        'अपना पहले बनाया रिकॉर्ड चुनें और उसके लिए उधार खोलें',
      /**
       * Title of the notification shown on the list of records after the user chose to create a debt from an existing record
       */
      pickRecordTitle: 'रिकॉर्ड चुनें',
      /**
       * Text of the notification shown on the list of records after the user chose to create a debt from an existing record. "Link to a debt" and "New debt" are the labels of the buttons in the record's form
       */
      pickRecordHelp:
        'जिस रिकॉर्ड से उधार शुरू होता है उसे खोलें, "उधार से जोड़ें" चुनें, फिर "नया उधार"।',
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': 'उधार',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '({state})',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: 'उधार माफ़ करें',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: 'उधार अनदेखा करें',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: 'उधार दोबारा खोलें',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        'उधार के सभी रिकॉर्ड रहेंगे, लेकिन चुकता न होने पर भी वह "बंद" भाग में चला जाएगा। आप इसे बाद में दोबारा खोल सकते हैं।',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'उधार वापस "खुले" भाग में चला जाएगा।',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'उधार बदला नहीं जा सका',
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'श्रेणियाँ',
      /**
       * Tooltip of the button at the end of the categories page that opens the modal creating a category
       */
      createTooltip: 'अपने रिकॉर्ड छाँटने के लिए श्रेणी जोड़ें',
      /**
       * Shown in place of the tree when no category matches the search
       */
      noMatch: 'कोई श्रेणी मेल नहीं खाती।',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'लेबल',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: 'अभी कोई लेबल नहीं। अपना पहला लेबल बनाएँ!',
      /**
       * Shown in place of the list when the wallet has labels but none matches the search
       */
      noMatch: 'कोई लेबल मेल नहीं खाता।',
      /**
       * Tooltip of the button at the end of the labels page that opens the modal creating a label
       */
      createTooltip: 'श्रेणियों से परे रिकॉर्ड टैग करने के लिए लेबल जोड़ें',
    },
    'wallets-walletId-import': {
      /**
       * Title of the page of a wallet that imports files into it and exports it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'इम्पोर्ट/एक्सपोर्ट',
      /**
       * Heading of the import section
       */
      importTitle: 'इम्पोर्ट',
      /**
       * Under the import heading, saying which files the dropzone takes
       */
      importDescription:
        'स्प्रेडशीट और दूसरे मनी ट्रैकिंग ऐप से रिकॉर्ड इस वॉलेट में जोड़ें',
      /**
       * Info box at the top of the import page, pointing to the home page, where a wallet can be created from a file
       *
       * A link to the home page, named "home page", is interpolated as {home}
       */
      newWallet:
        'नए वॉलेट के रूप में इम्पोर्ट करने के लिए {home} का "वॉलेट बनाएँ" विंडो इस्तेमाल करें।',
      /**
       * Name of the link to the home page, interpolated in the info box at the top of the import page
       */
      homePage: 'होम पेज',
      /**
       * Heading of the export section
       */
      exportTitle: 'एक्सपोर्ट',
      /**
       * Under the export heading
       */
      exportDescription:
        'बैकअप बनाने या दूसरे ऐप में इस्तेमाल करने के लिए इस वॉलेट को एक्सपोर्ट करें',
      /**
       * Label of the button that opens the modal exporting the wallet to a file
       */
      exportWallet: 'वॉलेट एक्सपोर्ट करें',
      /**
       * Heading of the list of import templates
       */
      templatesTitle: 'टेम्पलेट',
      /**
       * Under the templates heading, explaining what a template is
       */
      templatesDescription:
        'ऐप याद रखता है कि आप स्प्रेडशीट कैसे पढ़ते हैं, ताकि उसी ढाँचे की अगली फ़ाइल उसी तरह पढ़ी जाए। टेम्पलेट ऐसे बने हैं कि आपको उनके बारे में सोचना न पड़े',
      /**
       * Tooltip of the button that renames a template, and title of the modal doing it
       */
      rename: 'टेम्पलेट का नाम बदलें',
      /**
       * Label of the button that saves the new name of a template
       */
      save: 'सहेजें',
      /**
       * Title of the error notification shown when a template could not be renamed
       */
      templateFailed: 'टेम्पलेट बदला नहीं जा सका',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'नकद',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'प्रारंभिक शेष राशि',
      /**
       * Label of the exchange rate field of an account in another currency than the wallet's main currency: what one unit of the account's currency, interpolated as {currency}, is worth in the main currency, interpolated as {main}
       */
      rate: '1 {currency} का मान {main} में',
      /**
       * Description under the exchange rate field of the account form. Every account of the currency, interpolated as {currency}, shares one rate
       */
      rateDescription:
        '{currency} का हर खाता यही दर साझा करता है, इसलिए यहाँ बदलने पर सबके लिए बदल जाती है',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription:
        '"समायोजन" श्रेणी के अंतर्गत रिकॉर्ड के रूप में सहेजी जाती है',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'प्रारंभिक शेष राशि की तारीख़',
      /**
       * Label of the field holding what the account holds at a moment the user picks, shown while editing an account
       */
      currentBalance: 'मौजूदा शेष राशि',
      /**
       * Description under the current balance field, explaining that stating one books a record under the "Adjustments" category and that leaving the field empty changes nothing
       */
      currentBalanceDescription:
        '"समायोजन" रिकॉर्ड से शेष राशि को असली मौजूदा शेष राशि के अनुसार करें। शेष राशि जैसी है वैसी रखने के लिए खाली छोड़ें',
      /**
       * Label of the field holding the moment the stated current balance is counted at, shown while editing an account
       */
      currentBalanceDate: 'शेष राशि की तारीख़',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: 'खाता सहेजा नहीं जा सका',
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server
       */
      busy: 'सिंक हो रहा है',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'ऑफ़लाइन',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server
       */
      online: 'अप टू डेट',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, but support lets it download for a while so the user can export their data. The changes made on this device don't upload
       */
      expired: 'सिर्फ़ पढ़ने योग्य: समय बाकी नहीं',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, so nothing downloads or uploads
       */
      suspended: 'सिंक बंद: समय बाकी नहीं',
      /**
       * Tooltip of the sync indicator in the header when the server refuses uploads because the storage of the user, or of the owner of a wallet shared with them, is full. Changes from the server still download
       */
      storageFull: 'सिर्फ़ पढ़ने योग्य: स्टोरेज भरा है',
      /**
       * Tooltip of the sync indicator in the header after sync hit an error that only a bug in the app explains. It stays until the app reloads
       */
      failed: 'अनपेक्षित त्रुटि: सहायता से संपर्क करें',
    },
    categoryPicker: {
      /**
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: 'श्रेणी चुनें',
      /**
       * Label of the category button when several categories are picked, where {n} is how many
       */
      count: '{n} श्रेणी | {n} श्रेणियाँ',
    },
    itemPicker: {
      /**
       * Label of a picker's button when several items are picked, where {n} is how many
       */
      count: '{n} चुना गया | {n} चुने गए',
      /**
       * Shown in a picker when no item matches the search
       */
      empty: 'कोई मेल नहीं',
      /**
       * Button of a picker of several items that unpicks every picked item
       */
      clear: 'साफ़ करें',
      /**
       * Button of a picker of several items that closes it once the user picked the items they want
       */
      done: 'हो गया',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'आइकन',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'इसके अंदर',
      /**
       * Option of the category form field choosing the parent category, which puts the category at the top level, under no other
       */
      noParent: 'कोई श्रेणी नहीं',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'वॉलेट को इस श्रेणी की ज़रूरत है, इसलिए इसका नाम बदला जा सकता है, पर इसे हटाया नहीं जा सकता।',
      /**
       * Shown in the category form for the transfers category, whose name the record list does not show, so the user can change neither its name nor the fact it exists
       */
      named:
        'वॉलेट को इस श्रेणी की ज़रूरत है और इसका नाम ऐप तय करता है, इसलिए सिर्फ़ इसका रंग और आइकन बदले जा सकते हैं।',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'श्रेणी सहेजी नहीं जा सकी',
    },
    categoryIconPicker: {
      /**
       * Button of the category form that opens the list of icons to choose the category's icon from. The chosen icon is shown beside it
       */
      choose: 'चुनें',
      /**
       * Placeholder of the field searching the list of icons by their English name
       */
      search: 'अंग्रेज़ी में आइकन खोजें',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'श्रेणी "{name}" हटाएँ?',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        'इसके हर रिकॉर्ड और नियोजित भुगतान को किसी दूसरी श्रेणी में ले जाना होगा। चुनें कि वे कहाँ जाएँ।',
      /**
       * Label of the field choosing which category the records move to
       */
      destination: 'इन्हें यहाँ ले जाएँ',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'श्रेणी हटाई नहीं जा सकी',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: 'खातों की सूची',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: 'खाते प्रबंधित करें',
      filter: {
        /**
         * Tooltip of an account tile. Clicking narrows the page to that one account. Holding or Shift+clicking adds it to the accounts shown
         */
        only: 'सिर्फ़ यही खाता दिखाएँ; कई दिखाने के लिए दबाए रखें या Shift+क्लिक करें',
        /**
         * Tooltip of the only account tile the page is narrowed to, and button replacing the new account button while the page is narrowed. Both widen the page back to every account
         */
        all: 'सभी खाते दिखाएँ',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'नवीनतम रिकॉर्ड',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'पिछले इतने समय के रिकॉर्ड दिखाएँ',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: 'सभी खाते',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: 'नया रिकॉर्ड',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the box the user types text to look for in, on the records page
       */
      search: 'प्राप्तकर्ता या विवरण खोजें',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'खाते',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's categories
       */
      categories: 'श्रेणियाँ',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's labels
       */
      labels: 'लेबल',
      /**
       * Accessible name of the control narrowing the records to money coming in or money going out
       */
      sign: 'आय या खर्च',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which narrows to neither side. The records page starts on it
       */
      anySign: 'दोनों',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records bringing money in
       */
      income: 'आय',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records taking money out
       */
      expense: 'खर्च',
      /**
       * Button of the records page filter putting every part of it but the span back to showing everything
       */
      clear: 'साफ़ करें',
    },
    colorInput: {
      /**
       * Accessible name of the colour swatch of a colour field, which opens the colour picker
       */
      choose: 'रंग चुनें',
      /**
       * Tooltip of the button at the end of a colour field that empties it, so the default colour is used
       */
      clear: 'डिफ़ॉल्ट रंग इस्तेमाल करें',
    },
    currencyInput: {
      /**
       * Option of the field next to the currency picker, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} दशमलव | {count} दशमलव',
      /**
       * Accessible name of the field next to the currency picker, setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'दशमलव',
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: '{currency} इस्तेमाल करें',
    },
    rateSearchButton: {
      /**
       * Tooltip and accessible name of the button next to an exchange rate field. It opens a web search for what one unit of {from} is worth in {to}
       */
      label: '{from} की {to} में दर गुमनाम रूप से खोजें',
    },
    recordFormModal: {
      /**
       * Title and submit button of the form when the new entry creates a debt and is a planned payment at the same time
       */
      createDebtAndPlanned: 'उधार और नियोजित भुगतान बनाएँ',
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'इस खाते से',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'इस खाते में',
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'प्राप्त राशि',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'विनिमय दर',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: 'ट्रांसफ़र का दूसरा पक्ष होना चाहिए',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'किराना लिमिटेड',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'महीने का किराना',
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'तारीख़ और समय',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: 'रिकॉर्ड हटाएँ',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning: 'यह रिकॉर्ड इस वॉलेट वाले हर डिवाइस पर हटा दिया जाएगा।',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'इस ट्रांसफ़र के दोनों हिस्से इस वॉलेट वाले हर डिवाइस पर हटा दिए जाएँगे।',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: 'रिकॉर्ड सहेजा नहीं जा सका',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: 'रिकॉर्ड हटाया नहीं जा सका',
      /**
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: 'रिकॉर्ड का प्रकार बदलें',
      kinds: {
        /**
         * Option of the record form field choosing the kind of record, for money coming into the wallet
         */
        income: 'आय',
        /**
         * Option of the record form field choosing the kind of record, for money going out of the wallet
         */
        expense: 'खर्च',
        /**
         * Option of the record form field choosing the kind of record, for money moving between two accounts, or in or out of the wallet without being earned or spent
         */
        transfer: 'ट्रांसफ़र',
      },
      /**
       * Option of the recurrence dropdown making an entry a normal one-time entry
       */
      oneTime: 'एक बार',
      /**
       * Label of the field choosing the interval of a recurring entry
       */
      recurrence: 'आवृत्ति',
      /**
       * Option of the recurrence dropdown opening the recurrence picker, to choose how often the entry repeats
       */
      chooseRecurrence: 'आवृत्ति चुनें',
      /**
       * Option of the recurrence dropdown of a recurring entry, opening the recurrence picker to change how often the entry repeats
       */
      editRecurrence: 'आवृत्ति संपादित करें',
      recurrenceFromPlanned: {
        /**
         * Description under the recurrence field when editing a record created from a planned payment, whose recurrence and auto-validation can't be changed from the record
         *
         * A link to the planned payment's page is interpolated as {page}
         */
        base: 'यह रिकॉर्ड एक नियोजित भुगतान से आया है। इसकी आवृत्ति और स्वतः सत्यापन {page} पर बदलें',
        /**
         * Name of the link to the page of the planned payment a record was created from, interpolated in the description under the recurrence field
         */
        page: 'नियोजित भुगतान के पेज',
      },
      /**
       * Label of the switch that lets each occurrence of a recurring payment become a record on its own once its date has passed
       */
      autoValidate: 'स्वतः सत्यापित करें',
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'शुरू होने की तारीख़ और समय',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        'नई शुरुआती तारीख़ दर्ज हो चुके हर भुगतान के बाद की होनी चाहिए',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'अमान्य तारीख़ और समय',
      /**
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'यह शुरुआती तारीख़ इस्तेमाल नहीं हो सकती',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        'शुरुआती तारीख़ बदलने पर उसके बाद के हर भुगतान की दोबारा योजना बनती है, इसलिए वह दर्ज हो चुके आख़िरी भुगतान के बाद की होनी चाहिए। जो दर्ज हो चुका है, उसमें कुछ नहीं बदलता।',
      /**
       * Label of the button that books the entry on a debt, and title of the modal listing the debts to pick from
       */
      linkDebt: 'उधार से जोड़ें',
      /**
       * Tooltip of the disabled button that books the entry on a debt, shown when the entry is a transfer, which can't be booked on a debt
       */
      linkDebtTransfer: 'ट्रांसफ़र को उधार से नहीं जोड़ा जा सकता',
      /**
       * Label of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebt: 'नया उधार',
      /**
       * Tooltip of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebtTooltip: 'नया उधार खोलें और इस प्रविष्टि को उससे जोड़ें',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: 'उधार: {name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: 'उधार से हटाएँ',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'नियोजित भुगतान संपादित करें',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'यह भुगतान रिकॉर्ड करें',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'यह तारीख़ बीत चुकी है',
      /**
       * Title of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedTitle: 'क्या शेष राशि अप टू डेट है?',
      /**
       * Paragraph of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedQuestion:
        'क्या यह उधार खाते की शेष राशि में पहले से गिना जा चुका है? नहीं, तो शेष राशि बदल जाएगी।',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt without changing the account's balance
       */
      alreadyCounted: 'पहले से गिना गया',
      /**
       * Tooltip of the "Already counted" button of the modal asking whether the balance includes the debt
       */
      alreadyCountedTooltip:
        'उधार सहेजें और खाते की शेष राशि जैसी है वैसी रखें',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt and changes the account's balance by its amount
       */
      changeBalance: 'शेष राशि बदलें',
      /**
       * Tooltip of the "Change the balance" button of the modal asking whether the balance includes the debt
       */
      changeBalanceTooltip:
        'उधार सहेजें और खाते की शेष राशि को उसकी राशि जितना बदलें',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        'आपकी चुनी तारीख़ बीत चुकी है, इसलिए यह नियोजित न होकर सामान्य प्रविष्टि के रूप में दर्ज होगा। तारीख़ बदलने के लिए रद्द करें।',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'यह नियोजित भुगतान इस वॉलेट वाले हर डिवाइस पर हटा दिया जाएगा। इससे दर्ज हो चुकी प्रविष्टियाँ रखी जाएँगी।',
    },
    recordItem: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: 'नियोजित भुगतान से',
    },
    recordRecurrenceModal: {
      /**
       * Title of the modal where the user chooses how often a planned payment repeats
       */
      title: 'आवृत्ति',
      /**
       * Label of the row choosing how many days, weeks, months or years separate two payments, as in "Every 2 months"
       */
      every: 'हर',
      periods: {
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few days, as in "Every 2 days"
         */
        daily: 'दिन | दिन',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few weeks, as in "Every 2 weeks"
         */
        weekly: 'हफ़्ते | हफ़्ते',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few months, as in "Every 2 months"
         */
        monthly: 'महीने | महीने',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few years, as in "Every 2 years"
         */
        yearly: 'साल | साल',
      },
      /**
       * Label of the select choosing the weekdays of a weekly recurrence
       */
      weekdays: 'इन दिनों',
      /**
       * Option of a monthly recurrence paying on the day of the month of the start date. {day} is that day, like 15
       */
      sameDay: 'हर महीने उसी दिन, {day} को',
      sameWeekday: {
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the first given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        first: 'हर पहला {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the second given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        second: 'हर दूसरा {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the third given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        third: 'हर तीसरा {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the fourth given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        fourth: 'हर चौथा {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the last given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        last: 'हर आख़िरी {weekday}',
      },
      /**
       * Label of the select choosing when the recurrence stops
       */
      ending: 'समाप्ति',
      endings: {
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which never stops
         */
        never: 'कभी नहीं',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops on a date the user picks
         */
        until: 'किसी तारीख़ को',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops after a number of payments the user picks
         */
        count: 'कुछ भुगतानों के बाद',
      },
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the date of the last payment of a planned payment, included
       */
      until: 'आख़िरी भुगतान इस तारीख़ को या पहले',
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the number of payments of a planned payment, the first one included
       */
      count: 'भुगतानों की संख्या',
      /**
       * Error shown in the recurrence modal when the date of the last payment of a planned payment comes before its start date
       */
      untilBeforeStart: 'शुरुआती तारीख़ के बाद की तारीख़ चुनें',
      /**
       * Button closing the recurrence modal and putting the chosen recurrence in the record form
       */
      done: 'हो गया',
    },
    plannedItem: {
      /**
       * Shown in place of the name of a planned payment that has none, which a one-off payment needs no description for
       */
      unnamed: 'नियोजित भुगतान',
      /**
       * Shown in place of the recurrence of a planned payment that has no payment left to come
       */
      ended: 'समाप्त',
      /**
       * Badge counting the payments of one planned payment that have come due and are waiting for the user to confirm them
       */
      waiting: '{n} प्रतीक्षा में | {n} प्रतीक्षा में',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'क्रमबद्ध करें',
    },
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'लॉग आउट करें?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'लॉग आउट करने पर इस डिवाइस से हर वॉलेट, रिकॉर्ड और कतार में लगा बदलाव हट जाता है। अगली बार लॉग इन करने पर सिर्फ़ वही मिलेगा जो सर्वर से सिंक हो चुका था।',
      /**
       * Warning in the logout modal for an account with no paid time, which the server deletes on a date interpolated as {date}. A button below it opens the window that switches to the offline version
       */
      deletion:
        'आपके खाते का भुगतान नहीं हुआ है, इसलिए सर्वर पर रखे हर वॉलेट के साथ वह {date} को हटा दिया जाएगा। वॉलेट इस डिवाइस पर रखने के लिए इसके बजाय ऑफ़लाइन वर्शन पर जाएँ।',
      rotating:
        'इस डिवाइस पर एक वॉलेट की कुंजी रोटेट हो रही है। अभी लॉग आउट करने से वह खराब हो जाएगी। वह तभी रिकवर हो सकती है जब आपके पास उस वॉलेट की पूरी कॉपी वाला कोई दूसरा भरोसेमंद डिवाइस हो।',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        '{count} बदलाव अभी अपलोड नहीं हुआ है और खो जाएगा। | {count} बदलाव अभी अपलोड नहीं हुए हैं और खो जाएँगे।',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'इस डिवाइस पर रखे {count} वॉलेट तक अब आपकी पहुँच नहीं है, और वह खो जाएगा। पहले उसकी कॉपी रख लें। | इस डिवाइस पर रखे {count} वॉलेट तक अब आपकी पहुँच नहीं है, और वे खो जाएँगे। पहले उनकी कॉपी रख लें।',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'कुंजी रोटेशन जारी है...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'कुंजी रोटेशन बीच में रुक गया',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'इस वॉलेट तक अब आपकी पहुँच नहीं है',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'किसी दूसरे डिवाइस पर कुंजी रोटेशन जारी है...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'ऐसे व्यक्ति ने साझा किया है जिसे आपने सत्यापित नहीं किया। इस्तेमाल के लिए उनका ग्रीटिंग लिंक खोलें',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'साझा करने वाले की कुंजियाँ बदल गई हैं। इस वॉलेट के लिए नए ग्रीटिंग लिंक से उनकी पहचान फिर सत्यापित करें',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          'साझा करने वाले को एक और ग्रीटिंग लिंक भेजें, ताकि वे आपकी नई पहचान सत्यापित कर सकें',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: 'यह वॉलेट खोलें',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: 'यह वॉलेट खोला नहीं जा सकता',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'कुंजी रोटेशन अपने हाथ में लें',
        /**
         * Tooltip of the button that opens the modal to rename a wallet and change it's currency
         */
        edit: 'संपादित करें',
        /**
         * Tooltip of the button that writes a wallet to a file the user downloads, and the label of that action in the overflow menu
         */
        export: 'एक्सपोर्ट',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'डुप्लिकेट करें',
        /**
         * Tooltip of the button that copies a wallet the user lost access to into a new one of their own, and the label of that action in the overflow menu
         */
        keepCopy: 'कॉपी रखें',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: '"{nickname}" ने आपके साथ साझा किया',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'बनाएँ',
      /**
       * Label of the button that submits the wallet creation form once a file was chosen, which fills the new wallet with what that file holds
       */
      import: 'इम्पोर्ट',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'वॉलेट बनाया नहीं जा सका',
      /**
       * Title of the error notification shown when the wallet could not be filled with what the chosen file holds
       */
      importFailed: 'फ़ाइल इम्पोर्ट नहीं हो सकी',
      /**
       * Heading of the section of the wallet creation form where a file fills the new wallet
       */
      importTitle: 'इम्पोर्ट',
      /**
       * Description under the heading of the import section of the wallet creation form, saying what choosing a file is for
       */
      importDescription:
        'किसी दूसरे मनी ट्रैकिंग ऐप से आएँ या बैकअप रीस्टोर करें',
      /**
       * Name of the detected format of the chosen file, where the format is interpolated as {format} and the version of it the file was written in as {version}
       */
      formatVersion: '{format} (वर्शन {version})',
      /**
       * Shown in the import box of the wallet creation form once a file is chosen, saying how many records it would add to the wallet. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records: '{count} रिकॉर्ड | {count} रिकॉर्ड',
      /**
       * Shown in the import box of the wallet creation form once a spreadsheet is chosen, saying the user picks its rows on the next page
       */
      rowsLater: 'वॉलेट बनने के बाद इम्पोर्ट की पंक्तियाँ चुनें',
      /**
       * Tooltip of the button that forgets the chosen file, so another one can be chosen
       */
      clear: 'दूसरी फ़ाइल चुनें',
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'वॉलेट एक्सपोर्ट करें',
      modes: {
        /**
         * Label of the tab of the export modal that exports everything in the wallet
         */
        all: 'सब एक्सपोर्ट करें',
        /**
         * Label of the tab of the export modal that exports only the records a filter narrows the wallet to
         */
        filtered: 'फ़िल्टर किया एक्सपोर्ट',
      },
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'वॉलेट फ़ाइल',
          /**
           * Under the wallet file choice of the export modal
           */
          description: 'पूरा बैकअप, जिसे ऐप दोबारा इम्पोर्ट कर सकता है',
        },
        csv: {
          /**
           * Label of the export modal's choice writing a CSV file, holding the records only
           */
          label: 'CSV',
          /**
           * Under the CSV choice of the export modal
           */
          description: 'रिकॉर्ड, स्प्रेडशीट में खोलने के लिए',
        },
      },
      csvDescriptions: {
        /**
         * Paragraph of the export modal, shown when exporting every record of the wallet as CSV, saying what the file holds
         */
        all: 'फ़ाइल में हर रिकॉर्ड एक पंक्ति में होता है, खाते, श्रेणी और लेबल के नाम के साथ। नियोजित भुगतान और उधार से जुड़ाव खो जाते हैं।',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to as CSV, saying what the file holds
         */
        filtered:
          'फ़ाइल में वे रिकॉर्ड होते हैं जो आप यहाँ चुनते हैं, हर एक पंक्ति में, खाते, श्रेणी और लेबल के नाम के साथ।',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'फ़ाइल में वॉलेट की हर चीज़ होती है: हर रिकॉर्ड, नियोजित भुगतान, खाता, श्रेणी, लेबल और उधार।',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to, saying what the file holds
         */
        filtered:
          'फ़ाइल में वे रिकॉर्ड होते हैं जो आप यहाँ चुनते हैं, और वह सब जिसका वे नाम लेते हैं।',
      },
      /**
       * Warning at the top of the export modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the file may be incomplete
       */
      incomplete:
        'हो सकता है इस डिवाइस के पास "{name}" का पूरा हिस्सा न हो, और जो कम हो सकता है उसे यह डाउनलोड नहीं कर सका, इसलिए फ़ाइल अधूरी हो सकती है।',
      /**
       * Shown in the export modal in place of the number of records to export while the wallet is still being read
       */
      counting: 'रिकॉर्ड गिने जा रहे हैं...',
      /**
       * Shown in the export modal, saying how many records the file would hold. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records:
        '{count} रिकॉर्ड एक्सपोर्ट होगा | {count} रिकॉर्ड एक्सपोर्ट होंगे',
      /**
       * Label of the button that saves the wallet to a file
       */
      export: 'एक्सपोर्ट',
      /**
       * Title of the error notification shown when the wallet could not be written to a file
       */
      failed: 'वॉलेट एक्सपोर्ट नहीं हो सका',
    },
    importChooserModal: {
      /**
       * Title of the modal shown in the Android app when another app opens a file with it, through "Open with" or "Share"
       */
      title: 'फ़ाइल इम्पोर्ट करें',
      /**
       * Below the title of the modal asking which wallet to import a file into. The file's name is interpolated as {name}
       */
      description: 'चुनें कि "{name}" किस वॉलेट में इम्पोर्ट करना है।',
      /**
       * Button below the list of wallets that creates a new wallet from the file
       */
      newWallet: 'इस फ़ाइल से नया वॉलेट',
    },
    importDropzone: {
      /**
       * Label of the box where the user drops or chooses a file to import, in the wallet creation form and on the import page
       */
      label: 'फ़ाइल यहाँ छोड़ें या चुनें',
      /**
       * Shown in the file import box in place of its label while the chosen file is being read. Reading a file of years of records takes a moment
       */
      reading: 'फ़ाइल पढ़ी जा रही है...',
    },
    importDropzoneNote: {
      /**
       * Shown under the file import box, listing every kind of file and app we read. The list is interpolated as {formats}. Each app is spelled the way the app spells its own name
       */
      formats: 'समर्थित फ़ॉर्मैट: {formats}',
      /**
       * How an app we don't read a file from yet is named in the list of supported formats, where its name is interpolated as {format}
       */
      planned: '{format} (जल्द)',
      /**
       * Label of the link to the support page, shown under the file import box after the message saying the chosen file is of no format the app can read
       */
      support: 'हमसे इसे समर्थित करने को कहें',
      failures: {
        /**
         * Shown under the file import box when no format recognises the chosen file, followed by a link to the support page
         */
        unsupported: 'हम इस फ़ाइल फ़ॉर्मैट को अभी नहीं जानते।',
        /**
         * Shown under the file import box when the chosen file was exported from a newer version of the app than this one
         */
        newerVersion:
          'यह फ़ाइल ऐप के नए वर्शन से एक्सपोर्ट की गई थी। इम्पोर्ट करने के लिए ऐप अपडेट करें',
        /**
         * Shown under the file import box when the chosen file is of a format we read, but damaged, so there is nothing we can take out of it
         */
        malformed: 'यह फ़ाइल खराब है और पढ़ी नहीं जा सकती',
        /**
         * Shown under the file import box when the chosen file is too large for the app to read at all
         */
        tooLarge: 'यह फ़ाइल पढ़ने के लिए बहुत बड़ी है',
      },
    },
    importTemplateDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an import template. The name of the template is interpolated as {name}
       */
      title: 'टेम्पलेट "{name}" हटाएँ?',
      /**
       * Paragraph of the modal saying what deleting an import template changes
       */
      deleting:
        'इसकी फ़ाइलें इम्पोर्ट करने के बारे में पहले लिए गए फ़ैसले खो जाएँगे।',
      /**
       * Title of the error notification shown when deleting the import template fails
       */
      failed: 'टेम्पलेट हटाया नहीं जा सका',
    },
    importRowsModal: {
      /**
       * Title of the import modal, followed by the name of the current step once the chosen file is ready
       */
      title: 'इम्पोर्टर',
      /**
       * Shown above the columns of a spreadsheet exported by the Money Manager app, pointing to its backup file, which imports with more details. ".mmbak" is the extension of that file
       */
      moneyManagerBackup:
        'यह Money Manager स्प्रेडशीट दोहराए जाने वाले लेन-देन और दूसरी मुद्रा के खाते में ट्रांसफ़र से जुड़ी रकम छोड़ देती है। सब कुछ रखने के लिए इसके बजाय इसकी बैकअप फ़ाइल (.mmbak) इम्पोर्ट करें।',
      steps: {
        /**
         * Title of the import modal while the user says what each column of the file holds
         */
        columns: 'कॉलम',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'खाते, श्रेणियाँ और लेबल',
        /**
         * Title of the import modal while the user picks the rows to import
         */
        rows: 'पंक्तियाँ',
      },
      /**
       * Shown with a spinner when the import modal opens, while it gets the chosen file ready. Reading a template and the wallet's accounts, categories and labels can take a moment
       */
      preparing: 'आपका इम्पोर्ट तैयार हो रहा है...',
      /**
       * Name of the current step in the title of the import modal, followed by its position. The step name is interpolated as {step}, its number as {current} and the number of steps as {total}
       */
      stepNumber: '{step} ({current}/{total})',
      /**
       * Heading on the first step of the import modal, above the table where the user says what each column of the file holds
       */
      mappingTitle: 'मैपिंग',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'शीट',
      /**
       * Shown under the columns when a template the user saved before reads this file
       */
      templateUsed: 'इस जैसी फ़ाइलों के टेम्पलेट से पढ़ा गया।',
      skipped: {
        /**
         * Shown on the second step of the import modal when it opened there, because a template the user saved before read the columns
         */
        mapping: 'टेम्पलेट इस्तेमाल होने से चरण 1 छोड़ दिया गया।',
        /**
         * Shown on the third step of the import modal when it opened there, because a template the user saved before read the columns and every account, category and label
         */
        rows: 'टेम्पलेट इस्तेमाल होने से चरण 1 और 2 छोड़ दिए गए।',
      },
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'श्रेणियाँ अपने आप चुनें',
      /**
       * Under the switch picking categories automatically
       */
      autoCategoriseDescription:
        'पहले उसी प्राप्तकर्ता के लिए आपकी इस्तेमाल की श्रेणियों से, फिर कीवर्ड से। बाकी आने वाला पैसा "आय" में जाता है, या खरीदारी जैसा लगे तो "रिफ़ंड" में, और बाकी जाने वाला पैसा "अनुपलब्ध" में।',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: 'तारीख़ वाला एक कॉलम और राशि वाला एक कॉलम चुनें।',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'इम्पोर्ट किया खाता',
      /**
       * Label of the field naming the template saved with the import
       */
      templateName: 'अपने टेम्पलेट का नाम',
      /**
       * Under the template name field
       */
      templateNameDescription: 'वैकल्पिक, बाद में पहचानने के लिए',
      /**
       * Shown when some picked rows have no category, because the wallet has no "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      uncategorised:
        '{count} पंक्ति के लिए श्रेणी चुनें | {count} पंक्तियों के लिए श्रेणी चुनें',
      /**
       * Label of the button going back one step
       */
      back: 'पीछे',
      /**
       * Label of the button going to the next step
       */
      next: 'आगे',
      /**
       * Label of the button importing the picked rows. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      import: '{count} पंक्ति इम्पोर्ट करें | {count} पंक्तियाँ इम्पोर्ट करें',
      /**
       * Title of the notification shown once the rows are imported. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '{count} पंक्ति इम्पोर्ट हुई | {count} पंक्तियाँ इम्पोर्ट हुईं',
      /**
       * Title of the error notification shown when the file could not be read or imported
       */
      failed: 'फ़ाइल इम्पोर्ट नहीं हो सकी',
      /**
       * Title of the error notification shown when the rows were imported, but remembering how the file was read for next time failed
       */
      templateFailed: 'याद नहीं रखा जा सका कि यह फ़ाइल कैसे पढ़ी गई',
      /**
       * Title of the confirmation shown when the user closes the import modal before importing
       */
      discardTitle: 'इम्पोर्ट छोड़ दें?',
      /**
       * Body of the confirmation shown when the user closes the import modal before importing
       */
      discardDescription:
        'इस फ़ाइल के लिए आपके चुने कॉलम, मैपिंग और पंक्तियाँ खो जाएँगी।',
      /**
       * Button of the confirmation that closes it and returns to the import modal
       */
      keepImporting: 'इम्पोर्ट जारी रखें',
      /**
       * Button of the confirmation that closes the import modal without importing
       */
      discard: 'छोड़ दें',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Categorised, Missing, Warnings and Skipped are the names of the tabs
       */
      rowsDescription:
        '"छोड़ी गई" को छोड़कर हर पंक्ति इम्पोर्ट होगी। हमने जहाँ हो सका श्रेणी चुनी है, बाकी आप अभी या बाद में ठीक कर सकते हैं। इम्पोर्ट से पहले अजीब दिखने वाली पंक्तियों के लिए "चेतावनियाँ" और गलती से छूटी पंक्तियों के लिए "छोड़ी गई" देखें।',
    },
    importColumns: {
      /**
       * Above the columns of the file
       */
      description:
        'हमने अपने आप सबसे अच्छे पैरामीटर चुनने की कोशिश की है। जाँचें कि कॉलम सही मैप हुए हैं। "अनदेखा करें" वाले कॉलम इम्पोर्ट नहीं होते।',
      /**
       * Shown above a column whose file has no header, with the column's position as {position}
       */
      column: 'कॉलम {position}',
      roles: {
        ignore: 'अनदेखा करें',
        date: 'तारीख़',
        amount: 'राशि',
        credit: 'आने वाला पैसा',
        debit: 'जाने वाला पैसा',
        payee: 'प्राप्तकर्ता',
        description: 'विवरण',
        account: 'खाता',
        category: 'श्रेणी',
        subcategory: 'उप-श्रेणी',
        labels: 'लेबल',
        currency: 'मुद्रा',
        kind: 'आय या खर्च',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'पार्सिंग',
      /**
       * Heading above the switches that find the payee in the description and pick a category for each row
       */
      smartImportTitle: 'स्मार्ट इम्पोर्ट विकल्प',
      /**
       * Label of the field holding which row of the file names the columns
       */
      header: 'हेडर पंक्तियाँ',
      /**
       * Label of the field picking in which order the file writes dates
       */
      dateOrder: 'तारीख़ का फ़ॉर्मैट',
      dateOrders: {
        dmy: 'पहले दिन (03.11.2026)',
        mdy: 'पहले महीना (11/03/2026)',
        ymd: 'पहले साल (2026-11-03)',
      },
      /**
       * Label of the field picking which mark separates the cents in the file's amounts
       */
      decimal: 'संख्या का फ़ॉर्मैट',
      decimals: {
        dot: 'बिंदु (1,234.50)',
        comma: 'अल्पविराम (1.234,50)',
      },
      /**
       * Label of the switch that reads the payee out of the description and removes card numbers and references from it
       */
      cleanText: 'प्राप्तकर्ता को विवरण से अलग करें',
      /**
       * Under the switch finding the payee
       */
      cleanTextDescription:
        'दुकानदार को प्राप्तकर्ता वाले फ़ील्ड में ले जाता है। विवरण से कार्ड नंबर, संदर्भ और तारीख़ें भी हटाता है। बंद करने पर ऊपर चुना कच्चा कॉलम विवरण बनता है और प्राप्तकर्ता खाली रहता है।',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'हमने मौजूदा तत्वों से अपने आप मैप करने की कोशिश की है। जाँचें कि तत्व सही मैप हुए हैं। अगर वे मौजूद नहीं हैं, तो आप नए बनाने के लिए सेट कर सकते हैं।',
      /**
       * Heading of the accounts the file names
       */
      accounts: 'खाते',
      /**
       * Heading of the categories the file names
       */
      categories: 'श्रेणियाँ',
      /**
       * Heading of the labels the file names
       */
      labels: 'लेबल',
      /**
       * Shown in place of an account name, for the rows of a file that names no account
       */
      unnamedAccount: 'बिना खाते की पंक्तियाँ',
      /**
       * Choice that creates the value in the wallet
       */
      create: 'इसे बनाएँ',
      /**
       * Choice that leaves the value out. An ignored category leaves the row to the automatic categories
       */
      ignore: 'अनदेखा करें',
    },
    importRows: {
      tabs: {
        categorised: 'श्रेणी वाली',
        missing: 'अनुपलब्ध',
        warnings: 'चेतावनियाँ',
        skipped: 'छोड़ी गई',
      },
      hints: {
        categorised:
          'ये हमने आपके पिछले रिकॉर्ड और कीवर्ड से चुनी हैं। जो गलत लगें उन्हें बदलें।',
        missing:
          'श्रेणी चुनते ही पंक्ति इस सूची से हट जाती है। बाद में करने के लिए, रिकॉर्ड पेज को "अनुपलब्ध" श्रेणी से फ़िल्टर करें।',
        warnings:
          'हर पंक्ति का कारण देखें, और जिन्हें इम्पोर्ट नहीं करना उन्हें हटा दें।',
        skipped: 'जो चाहिए उन्हें जोड़ें, अपठनीय पंक्तियों को छोड़कर।',
      },
      empty: {
        categorised: 'इम्पोर्ट होने वाली किसी पंक्ति में अभी श्रेणी नहीं है।',
        missing: 'इम्पोर्ट होने वाली हर पंक्ति में श्रेणी है!',
        warnings:
          'इम्पोर्ट होने वाली किसी पंक्ति को दोबारा देखने की ज़रूरत नहीं!',
        skipped: 'हर पंक्ति इम्पोर्ट होगी!',
      },
      /**
       * Shown with a celebration icon under the last row of a long list
       */
      end: 'बस, यही आख़िरी थीं!',
      /**
       * Label of the button adding every row of the skipped tab to the import
       */
      addAll: 'सभी को इम्पोर्ट में जोड़ें',
      /**
       * Label of the button removing every row of the selected tab from the import
       */
      removeAll: 'सभी को इम्पोर्ट से हटाएँ',
      /**
       * Accessible name of the checkbox picking a row
       */
      check: 'यह पंक्ति इम्पोर्ट करें',
      /**
       * Shown in place of the date of a row whose date could not be read
       */
      noDate: 'तारीख़ नहीं',
      statuses: {
        duplicate: 'संभावित डुप्लिकेट',
        imported: 'पहले से मौजूद',
        deleted: 'पहले हटाई गई',
        unreadable: 'अपठनीय',
      },
      /**
       * Badge on a row dated in the future, imported as a planned payment that becomes a record on its date
       */
      planned: 'नियोजित',
      /**
       * Badge on a row whose currency is not its account's
       */
      otherCurrency: 'दूसरी मुद्रा',
      /**
       * Tooltip of the badge on a row whose currency is not its account's
       */
      currencyMismatch:
        'फ़ाइल की मुद्रा खाते की मुद्रा से मेल नहीं खाती। मान जैसा है वैसा इम्पोर्ट होगा, और गलत हो सकता है।',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'वॉलेट संपादित करें',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'सहेजें',
      /**
       * Label of the field shown when the user changes the main currency of a wallet: what one unit of the new main currency, interpolated as {currency}, is worth in the previous one, interpolated as {previous}
       */
      rate: '1 {currency} का मान {previous} में',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'वॉलेट का नाम बदला नहीं जा सका',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy made by duplicating a wallet would be incomplete
       */
      title: 'अधूरे वॉलेट को डुप्लिकेट करें?',
      /**
       * Paragraph of the duplicate modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the copy may be incomplete
       */
      incomplete:
        'हो सकता है इस डिवाइस के पास "{name}" का पूरा हिस्सा न हो, और जो कम हो सकता है उसे यह डाउनलोड नहीं कर सका, इसलिए कॉपी अधूरी हो सकती है।',
      /**
       * Label of the button that duplicates the wallet despite the copy being incomplete
       */
      fork: 'फिर भी डुप्लिकेट करें',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: '"{name}" साझा करें',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: 'ज्ञात यूज़र',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname} (वर्शन {version})',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers:
        'पहले किसी को उनके ग्रीटिंग लिंक से अपने ज्ञात यूज़र में जोड़ें।',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: 'इस ज्ञात यूज़र को वॉलेट की चुनी हुई पहुँच दें',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'इस यूज़र की वॉलेट तक पहुँच हटाएँ',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'साझा नहीं हो सका',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'वॉलेट हटाएँ',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'वॉलेट छोड़ें',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting: '"{name}" हटाने पर वह और उसकी हर चीज़ इस डिवाइस से हट जाती है।',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'जिन सबके साथ आपने इसे साझा किया था, उनसे भी यह चला जाता है, और उन्हें आपके बदलाव मिलना बंद हो जाता है। जिनके डिवाइस पर पहले से कॉपी है, वे उसे रखने का फ़ैसला कर सकते हैं, और इस पर कुछ नहीं किया जा सकता।',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'आप सिर्फ़ "{name}" तक अपनी पहुँच हटा रहे हैं। इसका मालिक इसे रखता है, और इसे आपके साथ फिर साझा कर सकता है।',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'हटाया नहीं जा सका',
    },
    walletAccessModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      titleRevoke: 'पहुँच हटाएँ',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user whose keys changed, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: '{nickname} के साथ फिर साझा करें',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'जिन्हें आप अनचेक करेंगे उनकी "{name}" तक पहुँच चली जाएगी, और उसे नई कुंजी मिलेगी। उनके डिवाइस पर पहले से मौजूद कॉपी उनके पास रहेगी और उन्हें आगे कोई बदलाव नहीं मिलेगा।',
      /**
       * Paragraph of the access modal opened by sharing again with a known user whose keys changed since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '{nickname} की कुंजियाँ उनकी पिछली पहुँच के बाद बदल गई हैं, इसलिए "{name}" को नई कुंजी मिलेगी। जिन्हें आप अनचेक करेंगे उनकी इस तक पहुँच चली जाएगी।',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'पहुँच रखने वाले हर व्यक्ति का वर्शन और सत्यापन की तारीख़ जाँचें। अगर किसी का वर्शन वह नहीं है जो आपने सत्यापित किया था, तो रद्द करें और ग्रीटिंग लिंक से उन्हें फिर सत्यापित करें। {more}',
      /**
       * Shown under the name of each known user in the access modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'वर्शन {version}, {verifiedAt} को सत्यापित',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'जिन्हें आपने अनचेक किया उन सबकी पहुँच हटाएँ',
      /**
       * Tooltip of the button that confirms sharing the wallet again under a new key
       */
      shareTooltip: 'चेक किए हर व्यक्ति के लिए वॉलेट को नई कुंजी दें',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failedRevoke: 'पहुँच हटाई नहीं जा सकी',
      /**
       * Title of the error notification shown when the wallet could not be shared again under a new key
       */
      failedShare: 'साझा नहीं हो सका',
    },
    walletTakeOverRotationModal: {
      /**
       * Title of the modal asking the owner to confirm taking over a key rotation another device started and never finished
       */
      title: 'कुंजी रोटेशन अपने हाथ में लें?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro:
        'किसी दूसरे डिवाइस ने "{name}" को नई कुंजी देना शुरू किया था और पूरा नहीं किया।',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'जिन्हें आप चिह्नित रखेंगे, उन सबको नई कुंजी मिलेगी। हर एक का वर्शन और सत्यापन की तारीख़ जाँचें। अगर किसी का वर्शन वह नहीं है जो आपने सत्यापित किया था, तो उसे अनचेक करें: उनकी पहुँच चली जाएगी, और आप बाद में वॉलेट उनके साथ फिर साझा कर सकते हैं। {more}',
      /**
       * Label of the button that confirms taking over the key rotation
       */
      takeOver: 'कार्यभार लें',
      /**
       * Tooltip of the button that confirms taking over the key rotation
       */
      takeOverTooltip: 'इस डिवाइस के पास मौजूद डेटा से कुंजी रोटेट करें',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'रोटेशन अपने हाथ में नहीं लिया जा सका',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale: 'आपके पिछले सत्यापन के बाद इस यूज़र की पहचान बदल गई है',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'यूज़र की पहचान जाँचने के लिए सर्वर तक पहुँच ज़रूरी है',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'इस यूज़र के लिए आपका आख़िरी चुना उपनाम। मेल न खाए तो कुछ गड़बड़ है।',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'यह संख्या हर बार इस यूज़र को दोबारा सत्यापित करने पर बढ़ती है। कभी घटे तो कुछ गड़बड़ है।',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'वह तारीख़ जब आपने इस यूज़र का यह वर्शन सत्यापित किया। मेल न खाए तो कुछ गड़बड़ है।',
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'यूज़र को भूलें?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        '"{nickname}" को भूलने पर वे आपके ज्ञात यूज़र से हट जाते हैं। आप उनके साथ वॉलेट साझा नहीं कर सकेंगे, और फिर से करने के लिए नए ग्रीटिंग लिंक से उन्हें सत्यापित करना होगा।',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        '"{nickname}" के साथ साझा किए हर वॉलेट को पहले नई कुंजी मिलती है, ताकि उन्हें भूलने से पहले उनकी पहुँच खत्म हो जाए। उनके डिवाइस पर पहले से मौजूद कॉपी उनके पास रहती है और उन्हें आगे कोई बदलाव नहीं मिलता। वॉलेट में जितना ज़्यादा डेटा हो, इसमें उतना ज़्यादा समय लगता है, इसलिए इसे पूरा होने तक खुला रखें।',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'पहुँच रखने वाले हर व्यक्ति का वर्शन और सत्यापन की तारीख़ जाँचें। अगर किसी का वर्शन वह नहीं है जो आपने सत्यापित किया था, तो इस यूज़र को भूलने से पहले रद्द करें और ग्रीटिंग लिंक से उन्हें फिर सत्यापित करें। {more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        '"{nickname}" के आपके साथ साझा किए वॉलेट इस डिवाइस पर रहते हैं और इस्तेमाल लायक नहीं रहते, जब तक आप नए ग्रीटिंग लिंक से उन्हें फिर सत्यापित न करें। जिन्हें इस डिवाइस से हटाना चाहते हैं उन्हें चेक करें। बिना पहुँच वाला वॉलेट रखें तो उसे बाद में भी डुप्लिकेट या हटा सकते हैं।',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'अपनी पहुँच छोड़ें और इसे इस डिवाइस से हटाएँ',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'आपके वॉलेट अभी डाउनलोड हो रहे हैं। पूरा होने तक रुकें, ताकि इस यूज़र के साथ साझा कोई वॉलेट छूट न जाए।',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'वॉलेट को नई कुंजियाँ देने के लिए भरोसेमंद डिवाइस पर सेशन चाहिए। इस यूज़र को भूलने के लिए फिर से लॉग इन करें और इस डिवाइस पर भरोसा करें।',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'वॉलेट को नई कुंजियाँ देने के लिए सर्वर चाहिए। ऑनलाइन लौटते ही इस यूज़र को भूलना फिर काम करेगा।',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'इस यूज़र के साथ साझा किया आपका एक वॉलेट अभी बदला नहीं जा सकता। होम पेज पर अपने वॉलेट जाँचें, फिर कोशिश करें।',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '"{name}" रोटेट हो रहा है, {total} में से {current}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '"{name}" को इस डिवाइस से हटाया जा रहा है',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '"{nickname}" को भूला जा रहा है',
      /**
       * Shown in the forget modal beside the progress of forgetting a known user, where the number of local changes still to upload is interpolated as {count}
       */
      pending:
        '{count} बदलाव अपलोड होने के इंतज़ार में | {count} बदलाव अपलोड होने के इंतज़ार में',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'इस यूज़र को भूला नहीं जा सका, और वे अब भी ज्ञात यूज़र हैं।',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'इस यूज़र के साथ साझा किए हर वॉलेट को नई कुंजी दें, फिर उन्हें अपने ज्ञात यूज़र से हटाएँ',
    },
    shareRekeyModal: {
      /**
       * Title of the modal asking the user to give a new key to the wallets they shared with a known user whose new keys they just verified, where the name the current user gave the known user is interpolated as {nickname}
       */
      title: '"{nickname}" के साथ फिर साझा करें',
      /**
       * Paragraph of the rekey modal explaining why the wallets need a new key, where the name the current user gave the known user is interpolated as {nickname}
       */
      intro:
        'ये वॉलेट अब भी "{nickname}" की पुरानी कुंजियों से साझा हैं, जिन्हें उनका पुराना पासवर्ड रखने वाला कोई भी खोल सकता है। हर एक को नई कुंजी मिलेगी, उन सबके लिए जिन्हें आप चिह्नित रखेंगे, "{nickname}" समेत। वॉलेट में जितना ज़्यादा डेटा हो, इसमें उतना ज़्यादा समय लगता है, इसलिए इसे पूरा होने तक खुला रखें।',
      /**
       * Paragraph of the rekey modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'पहुँच रखने वाले हर व्यक्ति का वर्शन और सत्यापन की तारीख़ जाँचें। अगर किसी का वर्शन वह नहीं है जो आपने सत्यापित किया था, तो रद्द करें और ग्रीटिंग लिंक से उन्हें फिर सत्यापित करें। {more}',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'वॉलेट को नई कुंजियाँ देने के लिए भरोसेमंद डिवाइस पर सेशन चाहिए। पहले फिर से लॉग इन करें और इस डिवाइस पर भरोसा करें।',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'वॉलेट को नई कुंजियाँ देने के लिए सर्वर चाहिए। ऑनलाइन लौटते ही यह फिर काम करेगा।',
      /**
       * Shown in place of the confirmation when one of the wallets cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'इन वॉलेट में से एक अभी बदला नहीं जा सकता। होम पेज पर अपने वॉलेट जाँचें, फिर कोशिश करें।',
      /**
       * Progress shown while a wallet is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '"{name}" रोटेट हो रहा है, {total} में से {current}',
      /**
       * Shown in the rekey modal beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending:
        '{count} बदलाव अपलोड होने के इंतज़ार में | {count} बदलाव अपलोड होने के इंतज़ार में',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'कुंजी रोटेशन नहीं हो सका',
      /**
       * Tooltip of the button that confirms giving the wallets a new key
       */
      confirmTooltip:
        'इनमें से हर वॉलेट को नई कुंजी दें, उन सबके लिए जिन्हें आपने चिह्नित रखा',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'आपका ग्रीटिंग लिंक',
      description: {
        /**
         * Paragraph of the greeting link modal explaining how to hand the link over
         *
         * A link to the Naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'जिस पर आप भरोसा करते हैं, उनसे यह QR कोड आमने-सामने स्कैन करवाएँ, या नीचे का लिंक उन्हें {channel} से भेजें।',
        /**
         * Name of the link to the Naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
         */
        channel: 'सुरक्षित माध्यम',
      },
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'लिंक कॉपी करें',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'ग्रीटिंग लिंक क्लिपबोर्ड पर कॉपी करें',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'ग्रीटिंग लिंक कॉपी हो गया',
      /**
       * Label of the button that opens the phone's share sheet with the greeting link, and title of that share sheet
       */
      share: 'लिंक साझा करें',
      /**
       * Title of the error notification shown when the phone's share sheet could not open
       */
      shareFailed: 'लिंक साझा नहीं हो सका',
      /**
       * Accessible name of the QR code holding the greeting link
       */
      qr: 'आपके ग्रीटिंग लिंक का QR कोड',
    },
    shareScanModal: {
      /**
       * Title of the modal that scans someone else's greeting link
       */
      title: 'ग्रीटिंग लिंक स्कैन करें',
      /**
       * Paragraph of the scanning modal explaining what to point the camera at
       */
      description:
        'कैमरा उस QR कोड की ओर करें जो आपके भरोसे का व्यक्ति दिखा रहा है, या उसकी फ़ोटो चुनें।',
      /**
       * Message shown when the browser has no camera interface at all, so scanning can only be done from a photo
       */
      unsupported:
        'यह ब्राउज़र कैमरा इस्तेमाल नहीं कर सकता। इसके बजाय QR कोड की फ़ोटो चुनें।',
      /**
       * Message shown when the user refused the camera permission
       */
      denied:
        'कैमरे की अनुमति नहीं मिली। ब्राउज़र की सेटिंग में इसे अनुमति दें, या इसके बजाय QR कोड की फ़ोटो चुनें।',
      /**
       * Message shown when the device has no camera to offer, or another app is holding it
       */
      unavailable: 'कोई कैमरा उपलब्ध नहीं है। इसके बजाय QR कोड की फ़ोटो चुनें।',
      /**
       * Message shown when a QR code was read but carries something other than a greeting link
       */
      wrongCode: 'यह QR कोड ग्रीटिंग लिंक नहीं है।',
      /**
       * Message shown when the chosen photo holds no QR code we could read
       */
      noCode: 'उस फ़ोटो में कोई QR कोड नहीं मिला।',
      /**
       * Status line shown under the camera preview while it watches for a QR code to read
       */
      scanning: 'QR कोड खोजा जा रहा है…',
      /**
       * Label of the button that picks a photo of a QR code to scan
       */
      photo: 'फ़ोटो चुनें',
    },
    navFeedback: {
      /**
       * Tooltip of the header button shown during the open beta, which opens the support page in a new tab so the user can send feedback
       */
      tooltip: 'बीटा के दौरान हमें फ़ीडबैक भेजें!',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'अपने खाते में लॉग इन करें',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'इस डिवाइस पर अपने खाते से लॉग आउट करें',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: 'भाषा और थीम बदलें',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * A link to the Naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: 'सिर्फ़ उन्हीं लोगों की ग्रीटिंग स्वीकार करें जिन्हें आप जानते हैं, और जो सुरक्षित माध्यम से भेजी गई हों। {more}',
    },
    alertSubscription: {
      /**
       * Button of the notices about the account's paid time in the Android and iOS apps, which opens the subscription page to subscribe through Google Play or the App Store
       */
      subscribe: 'सब्सक्राइब करें',
      syncReminder: {
        /**
         * Title of the notice shown on every page 3 months after a device used without an account first stored data, then once a year
         */
        title: 'आपके डेटा की इकलौती कॉपी इसी डिवाइस पर है',
        /**
         * Body of the notice shown on every page 3 months after a device used without an account first stored data, then once a year. Its buttons export every wallet and open the signup page
         */
        description:
          'इसके खो जाने पर आपके वॉलेट भी चले जाएँगे। बैकअप डाउनलोड करें, या खाता बनाएँ ताकि वे एंड-टू-एंड एन्क्रिप्टेड रहकर आपके दूसरे डिवाइस पर सिंक हों।',
        /**
         * Button of the notice that the device holds the only copy of its data, which exports every wallet on the device, one file each
         */
        export: 'बैकअप डाउनलोड करें',
      },
      neverPaid: {
        /**
         * Title of the notice shown at the top of every page when the account never paid, so changes made on this device don't upload
         */
        title: 'आपका खाता सक्रिय नहीं है',
        /**
         * Body of the notice shown at the top of every page when the account never paid. The day we delete the account if it still hasn't paid is interpolated as {date}
         */
        description:
          '{date} से पहले समय जोड़ें, वरना हम आपका खाता हटा देंगे और आप ऑफ़लाइन वर्शन पर लौट जाएँगे।',
      },
      expired: {
        /**
         * Title of the notice shown at the top of every page when the paid time and the grace period after it ended, so changes made on this device don't upload. The day the paid time ended is interpolated as {date}
         */
        title: 'आपका समय {date} को समाप्त हो गया',
        /**
         * Body of the notice shown at the top of every page when the paid time and the grace period after it ended, so nothing syncs. The day we delete the account and the wallets it owns is interpolated as {date}
         */
        description:
          'समय जोड़ने तक कुछ भी सिंक नहीं होगा। हम आपका खाता और उसके वॉलेट {date} को हटा देंगे।',
      },
      readWindow: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but support lets the account download for a while so the user can get their data back
         */
        title: 'आपका डेटा फिर उपलब्ध है',
        /**
         * Body of that notice. The last day the account can download is interpolated as {date}
         */
        description:
          '{date} से पहले अपने वॉलेट एक्सपोर्ट करें, या फिर से सिंक करने के लिए समय जोड़ें।',
      },
      grace: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days
         */
        title: 'आपका समय समाप्त हो गया',
        /**
         * Body of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days. The day it stops syncing is interpolated as {date}
         */
        description: 'आपका खाता {date} तक सिंक होता रहेगा।',
      },
      storageFull: {
        /**
         * Title of the notice shown at the top of every page when the account used all of its storage, so changes made on this device no longer upload
         */
        title: 'आपका स्टोरेज भर गया है',
        /**
         * Body of the notice shown at the top of every page when the account used all of its storage. Deleting data barely frees any, so only support can help
         */
        description:
          'असुविधा के लिए खेद है। सिंक जारी रखने के लिए सपोर्ट से संपर्क करें।',
        /**
         * Button of that notice, which opens the support page
         */
        action: 'सपोर्ट से संपर्क करें',
      },
      ownerStorageFull: {
        /**
         * Title of the notice shown on the pages of a wallet someone else shared with the user, when that person used all of their storage, so changes to the wallet no longer upload
         */
        title: 'वॉलेट के मालिक का स्टोरेज खत्म हो गया है',
        /**
         * Body of that notice
         */
        description:
          'इस वॉलेट में आपके बदलाव इस डिवाइस पर रहेंगे, जब तक इसके मालिक को और स्टोरेज नहीं मिलता।',
      },
    },
    copyButton: {
      /**
       * Tooltip of the button next to a value, such as an IBAN, that copies it to the clipboard
       */
      copy: 'कॉपी करें',
      /**
       * Tooltip of that button for a moment after it copied the value
       */
      copied: 'कॉपी हो गया',
    },
    depositInstructionsModal: {
      /**
       * Label of the code the user has to write in the payment message or on the paper sent with cash, so we can find their payment
       */
      transactionId: 'लेन-देन ID',
      /**
       * Label of the name of the bank account's holder
       */
      holder: 'प्राप्तकर्ता',
      /**
       * Label of the street of the bank account holder's postal address, or of the address to send cash to
       */
      street: 'सड़क',
      /**
       * Label of the building number of that postal address
       */
      number: 'नंबर',
      /**
       * Label of the postcode of that postal address
       */
      postcode: 'पिन कोड',
      /**
       * Label of the city of that postal address
       */
      city: 'शहर',
      /**
       * Label of the country of that postal address
       */
      country: 'देश',
      iban: {
        /**
         *  Tooltip of the button and title of the modal explaining how to pay a deposit by bank transfer
         */
        title: 'IBAN निर्देश',
        steps: {
          '1': 'अपनी ई-बैंकिंग में SEPA क्रेडिट ट्रांसफ़र बनाएँ, या स्विट्ज़रलैंड में घरेलू भुगतान बनाएँ।',
          '2': 'नीचे दिया विवरण कॉपी करें।',
          '3': 'संदेश में लेन-देन ID ज़रूर लिखें। इसके बिना हम नहीं जान सकते कि भुगतान किसने किया।',
          '4': 'हम मिली सटीक राशि के अनुसार आपके खाते में समय जोड़ते हैं, जिसे प्राप्ति के दिन CHF में बदला जाता है।',
        },
      },
      cash: {
        /**
         * Tooltip of the button and title of the modal explaining how to pay a deposit with cash sent by mail
         */
        title: 'डाक से नकद के निर्देश',
        /**
         * Label of the button that prints a page to put in the envelope with the cash, showing our postal address for the envelope's window and the transaction ID
         */
        print: 'पर्ची प्रिंट करें',
        /**
         * Tooltip of the button that prints the slip to put in the envelope with the cash, saying which paper and envelopes it fits
         */
        printTooltip:
          'दो या तीन तह किए A4 काग़ज़ और बाईं या दाईं ओर खिड़की वाले लिफ़ाफ़ों के लिए।',
        steps: {
          '1': 'जितनी राशि नकद देना चाहते हैं, उसे लिफ़ाफ़े में रखें। हम स्विस फ़्रैंक और यूरो स्वीकार करते हैं।',
          '2': 'नीचे की पर्ची प्रिंट करें, या काग़ज़ के टुकड़े पर लेन-देन ID लिखें, और उसे लिफ़ाफ़े में रखें। लेन-देन ID न हो या पढ़ने लायक न हो, तो हम नहीं जान सकते कि भुगतान किसने किया।',
          '3': 'लिफ़ाफ़ा और उसकी सामग्री नष्ट कर दी जाएगी। लिफ़ाफ़े में और कुछ न रखें।',
          '4': 'हमें लिफ़ाफ़ा भेजने के लिए नीचे का डाक पता इस्तेमाल करें। व्यक्तिगत रूप से देना संभव नहीं।',
          '5': 'हम मिली सटीक राशि के अनुसार आपके खाते में समय जोड़ते हैं, जिसे प्राप्ति के दिन CHF में बदला जाता है।',
          '6': 'हम नकद की रसीद नहीं दे सकते।',
        },
      },
      showAgain:
        'ये निर्देश आप सब्सक्रिप्शन पेज पर, अपने लंबित टॉप-अप के ज़रिए, फिर देख सकते हैं।',
    },
    depositPendingModal: {
      /**
       * Title of the modal listing the user's automatic top-ups and the ones waiting for a payment
       */
      title: 'आपके टॉप-अप',
      /**
       * Shown at the top of the modal listing the user's deposits, above the list
       */
      description:
        'भुगतान के निर्देश फिर देखने के लिए, संबंधित नकद या बैंक आइकन पर क्लिक करें।',
      /**
       * Title of the error shown when a top-up could not be cancelled
       */
      cancelFailed: 'टॉप-अप रद्द नहीं हो सका',
    },
    depositEntry: {
      /**
       * Name of a deposit paid once, in the list of the user's deposits
       */
      oneTime: 'एक बार',
      /**
       * Name of a top-up paid again at an interval, in the list of the user's top-ups
       */
      recurring: 'स्वचालित',
      /**
       * Badge on a one-time deposit, where the last day we keep it while no payment arrives is interpolated as {date}
       */
      expires: '{date} को समाप्त',
      /**
       * Badge on a recurring deposit, where the day its next payment is due is interpolated as {date}
       */
      next: 'अगला {date} को',
      /**
       * Badge on a recurring deposit whose payment did not arrive, where the day it was due is interpolated as {date}
       */
      expired: '{date} को समाप्त हुआ',
      /**
       * Tooltip of the button on a Bitcoin deposit that opens its payment page again
       */
      openPaymentPage: 'भुगतान पेज खोलें',
      status: {
        /**
         * Note on a recurring card deposit whose renewal charge failed. We try again a few times
         */
        chargeFailed: 'हम आपकी भुगतान विधि से शुल्क नहीं ले सके।',
        /**
         * Note on a recurring bank transfer deposit whose payment did not arrive by its due day
         */
        missed: 'स्वचालित भुगतान नहीं आया।',
        /**
         * Note on a deposit whose payment the payment provider is processing
         */
        processing: 'भुगतान प्रोसेस हो रहा है।',
        /**
         * Note on a one-time bank transfer, cash or Bitcoin deposit whose payment has not arrived yet, or on a recurring bank transfer deposit whose payment is due today
         */
        waiting: 'भुगतान आने का इंतज़ार है।',
        /**
         * Note on a recurring bank transfer deposit whose first payment has not arrived yet
         */
        waitingFirst: 'पहले भुगतान के आने का इंतज़ार है।',
        /**
         * Note on a one-time deposit through the payment provider whose payment did not complete, such as when the user left the payment page
         */
        notReceived: 'भुगतान नहीं आया।',
        /**
         * Note on a recurring deposit through the payment provider whose first payment did not complete, such as when the user left the payment page
         */
        firstNotReceived: 'पहला भुगतान नहीं आया।',
      },
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the Naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'डेटा खोने से बचाने के लिए, आप पासवर्ड सिर्फ़ भरोसेमंद डिवाइस से बदल सकते हैं। कृपया फिर से साइन इन करें और "{trust}" चुनें। {more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'पासवर्ड बदलना',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'Naito Wallet मुफ़्त है',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining Naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: 'मुफ़्त, {forever}। आप सिर्फ़ रीयलटाइम एन्क्रिप्टेड सिंक और साझा करना गँवाते हैं। चाहिए? खाता बनाएँ और जितने महीनों का चाहें भुगतान करें, {price} पर। हम बैकअप बनाने की याद दिलाएँगे, सुरक्षा घोषणाएँ पढ़वाएँगे, और नया वर्शन आने पर बताएँगे। इसके अलावा, पूरे ऐप में यही अकेला खीझ दिलाने वाला संदेश है। अब आनंद लें!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'हमेशा के लिए',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      foreverTooltip: 'Naito Wallet की प्रतिबद्धताएँ पढ़ें',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'खाता बनाएँ',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'बिना खाते के Naito Wallet आज़माएँ',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        'आप {date} तक बिना खाते के Naito Wallet इस्तेमाल कर सकते हैं। उसके बाद अपने वॉलेट रखने और उन्हें अपने डिवाइसों के बीच सिंक करने के लिए खाता बनाएँ।',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'समय अवधि',
      groups: {
        /**
         * Heading of the spans that end now, such as the last 30 days, in the span selector
         */
        durations: 'अवधियाँ',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'कालखंड',
      },
      /**
       * Name of the span covering every moment, which only the export offers
       */
      allTime: 'पूरा समय',
      /**
       * Name of the span covering the days the user picks, in the span selector
       */
      custom: 'कस्टम',
      /**
       * Accessible name of the field choosing the first day of a custom span
       */
      from: 'शुरुआती तारीख़',
      /**
       * Accessible name of the field choosing the last day of a custom span, which is included
       */
      to: 'अंतिम तारीख़',
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'पिछली अवधि',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'अगली अवधि',
      durations: {
        /**
         * Name of a span of days ending now, where how many days it covers is interpolated as {count}. One form per plural form of the language. Keyed by Luxon's duration units, so the keys are plural
         */
        days: 'पिछला {count} दिन | पिछले {count} दिन',
        /**
         * Name of a span of weeks ending now, where how many weeks it covers is interpolated as {count}. One form per plural form of the language
         */
        weeks: 'पिछला {count} सप्ताह | पिछले {count} सप्ताह',
        /**
         * Name of a span of months ending now, where how many months it covers is interpolated as {count}. One form per plural form of the language
         */
        months: 'पिछला {count} महीना | पिछले {count} महीने',
        /**
         * Name of a span of years ending now, where how many years it covers is interpolated as {count}. One form per plural form of the language
         */
        years: 'पिछला {count} वर्ष | पिछले {count} वर्ष',
      },
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: 'दिन',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: 'सप्ताह',
        /**
         * Name of the calendar month as a span the list of records can cover
         */
        month: 'महीना',
        /**
         * Name of the calendar quarter as a span the list of records can cover
         */
        quarter: 'तिमाही',
        /**
         * Name of the calendar year as a span the list of records can cover
         */
        year: 'वर्ष',
      },
      relative: {
        day: {
          /**
           * Shown when the list of records covers the current day
           */
          current: 'आज',
          /**
           * Shown when the list of records covers the day before the current one
           */
          previous: 'कल',
          /**
           * Shown when the list of records covers an earlier day, where how many days back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} दिन पहले | {count} दिन पहले',
        },
        week: {
          /**
           * Shown when the list of records covers the current week
           */
          current: 'इस सप्ताह',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: 'पिछले सप्ताह',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} सप्ताह पहले | {count} सप्ताह पहले',
        },
        month: {
          /**
           * Shown when the list of records covers the current month
           */
          current: 'इस महीने',
          /**
           * Shown when the list of records covers the month before the current one
           */
          previous: 'पिछले महीने',
          /**
           * Shown when the list of records covers an earlier month, where how many months back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} महीना पहले | {count} महीने पहले',
        },
        quarter: {
          /**
           * Shown when the list of records covers the current quarter
           */
          current: 'इस तिमाही',
          /**
           * Shown when the list of records covers the quarter before the current one
           */
          previous: 'पिछली तिमाही',
          /**
           * Shown when the list of records covers an earlier quarter, where how many quarters back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} तिमाही पहले | {count} तिमाही पहले',
        },
        year: {
          /**
           * Shown when the list of records covers the current year
           */
          current: 'इस वर्ष',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: 'पिछले वर्ष',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} वर्ष पहले | {count} वर्ष पहले',
        },
      },
    },
    statisticsBalance: {
      /**
       * Title of the chart drawing what the wallet held over the period
       */
      trend: 'शेष का रुझान',
      /**
       * Title of the chart drawing what each account held at the end of the period
       */
      perAccount: 'खाते के अनुसार शेष',
      /**
       * Shown in place of the chart drawing what each account held at the end of the period, when the filter leaves no account to draw
       */
      noAccounts: 'दिखाने के लिए कोई खाता नहीं',
    },
    statisticsCashFlow: {
      /**
       * Title of the figures and the chart comparing what came in with what went out over the period
       */
      title: 'नकदी प्रवाह',
      /**
       * Label of the money that came in over the period
       */
      income: 'आय',
      /**
       * Label of the money that went out over the period
       */
      expense: 'खर्च',
      /**
       * Title of the chart drawing what came in and what went out over the period, with the difference as a line
       */
      trend: 'नकदी प्रवाह का रुझान',
      /**
       * Title of the chart comparing the period with the one before it and with the same period a year ago
       */
      comparison: 'तुलना',
      /**
       * Accessible name of the control choosing which figure the three periods are compared on
       */
      comparedOn: 'तुलना का आधार',
      compared: {
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what the periods were left with: what came in less what went out
         */
        net: 'नकदी प्रवाह',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what came in over the periods
         */
        income: 'आय',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what went out over the periods
         */
        expense: 'खर्च',
      },
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen
       */
      thisPeriod: 'यह अवधि',
      /**
       * Name of the line of the cash flow comparison chart drawing the period before the one on screen
       */
      lastPeriod: 'पिछली अवधि',
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen, a year earlier
       */
      lastYear: 'पिछला वर्ष',
    },
    statisticsExpenses: {
      /**
       * Title of the chart splitting the expenses of the period, which the user can open a category of
       */
      perCategory: 'श्रेणी के अनुसार खर्च',
      /**
       * Accessible name of the control choosing whether the expenses are split by category or by label
       */
      groupedBy: 'समूह का आधार',
      grouping: {
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the category each record is filed under
         */
        categories: 'श्रेणियाँ',
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the labels each record carries
         */
        labels: 'लेबल',
      },
      /**
       * Step of the trail back to the whole period, shown before the category the user opened
       */
      everyCategory: 'सभी श्रेणियाँ',
      /**
       * Step of the trail back to the whole period, shown before the label the user picked in the expenses chart split by label
       */
      everyLabel: 'सभी लेबल',
      /**
       * Title of the chart drawing what each category spent over the buckets of the period
       */
      stacks: 'अवधि के दौरान',
      /**
       * Title of the list of the biggest expenses of the period
       */
      highest: 'सबसे बड़े खर्च',
      /**
       * Title of the chart drawing the categories that spent the most, each one on its own
       */
      main: 'मुख्य विशिष्ट श्रेणियाँ',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'इस अवधि में कोई खर्च नहीं',
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments of the period ahead come to, per category
       */
      payments: 'अगली अवधि के भुगतान',
      /**
       * Figure holding what every planned payment of the period ahead comes to
       */
      plannedTotal: 'नियोजित',
      /**
       * Shown in place of the chart drawing what the planned payments of the period ahead come to, when nothing is planned for the period ahead
       */
      noPayments: 'अगली अवधि के लिए कुछ नियोजित नहीं',
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'अगली अवधि के अंत में शेष',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'अभी',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead bring in
       */
      income: 'नियोजित आय',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead take out
       */
      expense: 'नियोजित खर्च',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts would hold once the period ahead is over
       */
      final: 'अवधि का अंत',
    },
    statisticsReports: {
      /**
       * Title of the table holding the figures of what came in and what went out over the period
       */
      cashFlow: 'नकदी प्रवाह',
      /**
       * Column of the cash flow table of the reports, holding the records that brought money in
       */
      income: 'आय',
      /**
       * Column of the cash flow table of the reports, holding the records that took money out
       */
      expense: 'खर्च',
      /**
       * Row of the cash flow table of the reports, holding how many records brought money in and how many took it out
       */
      count: 'रिकॉर्ड',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out per day of the period, which stays a day whatever the period is
       */
      dailyAverage: 'दैनिक औसत',
      /**
       * Row of the cash flow table of the reports, holding what one record bringing money in, and one taking it out, is worth on average
       */
      recordAverage: 'प्रति रिकॉर्ड',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out in total
       */
      total: 'कुल',
      /**
       * Figure holding what the period was left with, which is what came in less what went out
       */
      net: 'नकदी प्रवाह',
      /**
       * Title of the table holding what each category came to over the period
       */
      book: 'रिकॉर्ड बही',
      /**
       * Line of the records book table of the reports, holding what every category comes to
       */
      grandTotal: 'कुल योग',
      /**
       * Tooltip of a category row with subcategories. Tapping the row shows them
       */
      open: 'उप-श्रेणियाँ दिखाएँ या छिपाएँ',
      /**
       * Shown in the records book table of the reports in place of the income or the expenses side when no category holds anything on it
       */
      noCategories: 'इस ओर कुछ नहीं',
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: 'खाता "{name}" हटाएँ?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: 'इसके रिकॉर्ड और नियोजित भुगतान भी हट जाएँगे।',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'खाता हटाया नहीं जा सका',
    },
    labelFormModal: {
      /**
       * Placeholder of the name field of the label form
       */
      namePlaceholder: 'काम',
      /**
       * Title of the error notification shown when storing the label fails
       */
      failed: 'लेबल सहेजा नहीं जा सका',
    },
    labelPicker: {
      /**
       * Shown in the dropdown of the labels field of the record form when no label has the typed name, before a preview of the label it creates and selects
       */
      create: 'बनाएँ',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: 'लेबल "{name}" हटाएँ?',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'यह उन रिकॉर्ड और नियोजित भुगतानों से हट जाएगा जिनसे यह जुड़ा था।',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'लेबल हटाया नहीं जा सका',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'अनीता शर्मा',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'कॉन्सर्ट के टिकट',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: 'उधार सहेजा नहीं जा सका',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'यूज़र "{username}" को अनलॉक करें',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'अनलॉक करें',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'अनलॉक नहीं हो सका',
      /**
       * Tooltip of the button in the unlock modal that exports every wallet this device holds, for a user who forgot their password. The files hold only what the device downloaded, so some may be incomplete
       */
      recoverTooltip:
        'पासवर्ड भूल गए? इस डिवाइस पर मौजूद अपने वॉलेट का डेटा डाउनलोड करें',
    },
    walletExportAll: {
      /**
       * Label of the button that exports every wallet on this device, once the wallets were exported. The button can't be pressed again
       */
      exported: 'वॉलेट एक्सपोर्ट हो गए',
      /**
       * Title of the error notification shown when exporting every wallet on this device fails
       */
      failed: 'वॉलेट एक्सपोर्ट नहीं हो सके',
      /**
       * Title of the notification shown when the user asks to export every wallet, but this device holds none
       */
      nothing: 'इस डिवाइस पर कोई वॉलेट नहीं है',
    },
    settingsDeleteAccountModal: {
      /**
       * Notice at the top of the account deletion modal, proposing to switch to the offline version instead, which keeps the wallets on this device
       */
      offline:
        'खाता हटाना चाहते हैं, पर ऐप ऑफ़लाइन चलाते रहना चाहते हैं? इसके बजाय ऑफ़लाइन वर्शन पर जाएँ!',
      /**
       * Title of the modal that confirms deleting the account
       */
      title: 'खाता हटाएँ?',
      /**
       * Item of the list of warnings in the account deletion modal, saying the deletion can't be undone
       */
      permanent:
        'यह स्थायी है। इसके बाद कोई भी आपका खाता या उसके वॉलेट वापस नहीं ला सकता।',
      /**
       * Paragraph of the account deletion modal, above the button that exports every wallet. A link to the documentation about portability, named "in another app", is interpolated as {portability}
       */
      backup:
        'कॉपी रखने के लिए पहले अपने वॉलेट एक्सपोर्ट करें। आप उन्हें नए खाते में फिर इंपोर्ट कर सकते हैं, ऑफ़लाइन इस्तेमाल कर सकते हैं या {portability}।',
      /**
       * Name of the link to the documentation about portability, interpolated in the paragraph of the account deletion modal, which ends with "use them offline or in another app"
       */
      portability: 'किसी दूसरे ऐप में ले जा सकते हैं',
      /**
       * Tooltip of the link to the Naito Wallet documentation about portability
       */
      portabilityTooltip: 'Naito Wallet की पोर्टेबिलिटी के बारे में पढ़ें',
      /**
       * Label of the button in the account deletion modal that exports every wallet on this device, one file each
       */
      export: 'सभी वॉलेट एक्सपोर्ट करें',
      /**
       * Warning in the account deletion modal after the export, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'हो सकता है इस डिवाइस पर {names} पूरे न हों, और जो कमी हो सकती है उसे डाउनलोड नहीं किया जा सका, इसलिए उनकी फ़ाइलें अधूरी हो सकती हैं।',
      /**
       * Label of the button that deletes the account
       */
      delete: 'मेरा खाता हटाएँ',
    },
    subscriptionOffer: {
      /**
       * Heading of the card presenting the subscription, on the subscription page and on the paywall of the iOS app, saying there is only one plan
       */
      tagline: 'एक ही कीमत',
      /**
       * Shown below the price to indicate that value added tax is included in the price
       */
      note: 'VAT शामिल',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying it includes everything the app does without an account
       */
      freeFeatures: 'सभी मुफ़्त सुविधाएँ',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying the server can't read the user's data and needs no personal details
       */
      zeroTrust: 'ज़ीरो-ट्रस्ट, गुमनाम',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      e2ee: 'एंड-टू-एंड एन्क्रिप्शन',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      sync: 'रीयल-टाइम सिंक',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      share: 'वॉलेट साझा करना',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying how much data the server stores for the account
       */
      storage: '100MB स्टोरेज',
      /**
       * Tooltip of the info icon beside the storage item. The icon links to the documentation explaining why 100 MB is enough storage
       */
      storageDetails: '100 MB क्यों काफ़ी है',
    },
    subscriptionStoreOffer: {
      renewal: {
        /**
         * Paragraph under the price of the subscription in the Android app. Google requires that it says the subscription renews automatically and how to cancel it
         */
        google:
          'सब्सक्रिप्शन अपने आप रिन्यू होता है। आप इसे कभी भी Google Play में रद्द कर सकते हैं।',
        /**
         * Paragraph under the price of the subscription in the iOS app. Apple requires that it says the subscription renews automatically and how to cancel it
         */
        apple:
          'सब्सक्रिप्शन अपने आप रिन्यू होता है। मौजूदा अवधि खत्म होने से कम से कम 24 घंटे पहले इसे अपने डिवाइस की सेटिंग में रद्द करें।',
      },
      /**
       * Label of the button in the Android and iOS apps that buys the subscription
       */
      subscribe: 'सब्सक्राइब करें',
      /**
       * Label of the button in the Android and iOS apps that buys the subscription when it starts with a free trial
       */
      startTrial: 'मुफ़्त आज़माइश शुरू करें',
      /**
       * Label of the button in the Android and iOS apps that looks for a subscription the user's Google or Apple account already holds
       */
      restore: 'खरीदारी रीस्टोर करें',
      /**
       * Title of the error shown when the price of the subscription could not be loaded from Google Play or the App Store
       */
      productFailed: 'कीमत लोड नहीं हो सकी',
      /**
       * Title of the error shown when buying the subscription through Google Play or the App Store failed
       */
      buyFailed: 'खरीदारी पूरी नहीं हो सकी',
      nothingRestored: {
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Google account
         */
        google: 'आपके Google खाते पर कोई सब्सक्रिप्शन नहीं मिला',
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Apple account
         */
        apple: 'आपके Apple खाते पर कोई सब्सक्रिप्शन नहीं मिला',
      },
    },
    subscriptionOfflineModal: {
      /**
       * Title of the modal that deletes the account and keeps its wallets on this device, to use the app without an account
       */
      title: 'ऑफ़लाइन वर्शन पर जाएँ?',
    },
    subscriptionOfflineForm: {
      /**
       * Item of the list in the switch to offline modal, saying every wallet on this device stays, shared ones included, as wallets only the user has
       */
      kept: 'इस डिवाइस का हर वॉलेट यहीं रहता है, आपके साथ साझा किए वॉलेट भी, ऐसे वॉलेट के रूप में जिन्हें सिर्फ़ आप देख सकते हैं।',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'आपका खाता हट जाता है। आपके दूसरे भरोसेमंद डिवाइस अपनी कॉपी रखते हैं।',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'हो सकता है इस डिवाइस पर {names} पूरे न हों, और जो कमी हो सकती है उसे डाउनलोड नहीं किया जा सका। फिर भी ऑफ़लाइन पर जाएँ, ताकि जो इसके पास है वह बचा रहे।',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'ऑफ़लाइन पर जाएँ',
    },
    settingsSupportProof: {
      /**
       * Label of the button opening the window where the user enters a code support gave them in a ticket, to prove the account is theirs
       */
      title: 'सपोर्ट को अपना खाता सिद्ध करें',
      /**
       * Label of the button the user presses after reading the warning about proving the account to support, to show the field for the code
       */
      continue: 'समझ गया, आगे बढ़ें',
      warning: {
        /**
         * Description of the warning above the form proving the account to support. Proving it lets support restore access to the data or refund paid time
         */
        description:
          'Naito One सपोर्ट को सिर्फ़ यह जानना होता है कि कौन-सा खाता आपका है, ताकि वह आपके भुगतान किए समय का रिफ़ंड दे सके, या सब्सक्रिप्शन समाप्त होने के बाद आपको वॉलेट फिर डाउनलोड करने दे सके। ऐसे में वे आपके टिकट में एक कोड देते हैं। उसे दर्ज करने से आपका खाता उस टिकट से जुड़ जाता है, इसलिए आप गुमनाम नहीं रहते, पर सपोर्ट फिर भी आपके वॉलेट नहीं देख सकता। कोई कोड किसी और तरीके से मिला हो तो उसे कभी दर्ज न करें।',
      },
      /**
       * Label of the field where the user types the code support gave them
       */
      code: 'सपोर्ट का कोड',
      /**
       * Label of the checkbox the user has to tick before proving the account to support
       */
      understood:
        'इस सुविधा से खाते की गुमनामी टूटती है, पर डेटा सिर्फ़ मेरे लिए पढ़ने योग्य रहता है, यह मुझे स्पष्ट है।',
      /**
       * Label of the button that sends the code to prove the account to support
       */
      submit: 'सिद्ध करें कि यह खाता मेरा है',
      /**
       * Notification shown once the code was accepted. Support can now see which account the ticket is about
       */
      proven:
        'प्रमाण भेज दिया गया है। अपने सपोर्ट एजेंट से इसे जाँचने को कहें।',
      /**
       * Title of the error notification when the code could not be sent
       */
      failed: 'कोड नहीं भेजा जा सका',
    },
    settingsBackupModal: {
      android: {
        /**
         * Title of the modal that explains Android backups before the user turns them on, in the Android app
         */
        title: 'Google बैकअप',
        /**
         * Paragraph of the Android backup modal saying when Android backs up and how the user gets the data back
         */
        what: 'Android इस ऐप का डेटा लगभग दिन में एक बार, फ़ोन के Wi-Fi पर चार्ज होने के दौरान, आपके Google खाते में कॉपी करता है। उसी Google खाते से साइन इन नया फ़ोन सेटअप के समय इसे बहाल कर देता है।',
        /**
         * Paragraph of the Android backup modal saying that Google alone decides how the backup is encrypted, and pointing the user to Google's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'बैकअप कैसे सहेजा और एन्क्रिप्ट किया जाता है, और उसे कौन पढ़ सकता है, यह Google तय करता है। चालू करने से पहले {help} में पढ़ें कि यह कैसे काम करता है।',
        /**
         * Text of the link to Google's help page about Android backups, in the Android backup modal's encryption paragraph
         */
        help: 'Google के सहायता पेज',
        /**
         * Warning of the Android backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'इस कॉपी के लिए आप Google और अपने स्क्रीन लॉक पर भरोसा करते हैं। यह हमारी सेवा की शर्तों और गोपनीयता नीति के दायरे से बाहर है: Google की शर्तें लागू होती हैं, और हम इसे न देख सकते हैं, न हटा सकते हैं, न बहाल कर सकते हैं।',
        /**
         * Note of the Android backup modal for phones without Google services, such as custom Android versions, which may send backups to another service
         */
        otherServices:
          'Google सेवाओं के बिना फ़ोन इसके बजाय किसी दूसरी सेवा में बैकअप ले सकते हैं, उस सेवा के अपने एन्क्रिप्शन के साथ।',
      },
      ios: {
        /**
         * Title of the modal that explains iCloud backups before the user turns them on, in the iOS app
         */
        title: 'iCloud बैकअप',
        /**
         * Paragraph of the iCloud backup modal saying when iOS backs up and how the user gets the data back. iOS also puts the data in backups made with a computer
         */
        what: 'आपका डिवाइस इस ऐप का डेटा लगभग दिन में एक बार, Wi-Fi पर चार्ज होने और स्क्रीन लॉक रहने के दौरान, iCloud में कॉपी करता है, और कंप्यूटर से बनाए बैकअप में भी। उसी Apple खाते से साइन इन नया डिवाइस सेटअप के समय इसे बहाल कर देता है।',
        /**
         * Paragraph of the iCloud backup modal saying that Apple alone decides how the backup is encrypted, and pointing the user to Apple's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'बैकअप कैसे सहेजा और एन्क्रिप्ट किया जाता है, और उसे कौन पढ़ सकता है, यह Apple तय करता है। चालू करने से पहले {help} में पढ़ें कि यह कैसे काम करता है।',
        /**
         * Text of the link to Apple's help page about iCloud data security, in the iCloud backup modal's encryption paragraph
         */
        help: 'Apple के सहायता पेज',
        /**
         * Warning of the iCloud backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'इस कॉपी के लिए आप Apple और अपने Apple खाते पर भरोसा करते हैं। यह हमारी सेवा की शर्तों और गोपनीयता नीति के दायरे से बाहर है: Apple की शर्तें लागू होती हैं, और हम इसे न देख सकते हैं, न हटा सकते हैं, न बहाल कर सकते हैं।',
      },
      /**
       * Paragraph of the backup modal saying what the backup holds. The app stores wallets on the phone without its own end-to-end encryption, and never stores the password or the keys
       */
      contents:
        'बैकअप में आपके वॉलेट वैसे ही रहते हैं जैसे यह डिवाइस उन्हें रखता है, Naito Wallet के एंड-टू-एंड एन्क्रिप्शन के बिना। इसमें आपका पासवर्ड या कुंजियाँ नहीं होतीं, इसलिए बहाली के बाद खाता अनलॉक करने के लिए आपको पासवर्ड चाहिए ही होगा।',
      /**
       * Button of the backup modal that turns backups on
       */
      confirm: 'बैकअप चालू करें',
    },
    settingsPreferences: {
      /**
       * Title of the menu section that allows setting display preferences for the current device
       */
      preferences: 'प्राथमिकताएँ',
      /**
       * Label of the setting that blurs every amount the app shows, so nobody next to the user can read them
       */
      hideAmounts: 'राशियाँ छिपाएँ',
      backup: {
        /**
         * Label of the setting, in the Android app, that lets Android copy the app's data to the user's Google account, so a new phone can restore it. Turning it on opens a modal explaining it first
         */
        android: 'Google बैकअप',
        /**
         * Label of the setting, in the iOS app, that lets iOS copy the app's data to the user's iCloud, so a new iPhone or iPad can restore it. Turning it on opens a modal explaining it first
         */
        ios: 'iCloud बैकअप',
      },
      /**
       * Label of the setting that sets the locale used specifically to display numbers
       */
      numberLocale: 'संख्या का क्षेत्र',
      /**
       * Option of the number locale preference that formats numbers like the interface language does
       */
      defaultNumberLocale: 'डिफ़ॉल्ट',
    },
    depositModal: {
      /**
       * Label of the field in the top-up modal choosing between a one-time and an automatic top-up
       */
      type: 'प्रकार',
      oneTime: {
        /**
         * Option of the deposit type field for a single payment
         */
        label: 'एक बार का टॉप-अप',
        /**
         * Shown under the option of the deposit type field for a single payment
         */
        description:
          'जितने महीनों का चाहें भुगतान करें। कुछ अपने आप नवीनीकृत नहीं होता।',
      },
      recurring: {
        /**
         * Option of the deposit type field for a payment repeated automatically
         */
        label: 'स्वचालित टॉप-अप',
        /**
         * Shown under the option of the deposit type field for a payment repeated automatically
         */
        description:
          'आपके चुने अंतराल पर फिर भुगतान होता है। कभी भी रद्द करें।',
      },
      /**
       * Label of the field in the deposit modal where the user enters how much to pay for a one-time deposit
       */
      amount: 'राशि',
      /**
       * Label of the select in the deposit modal choosing how many months pass between the payments of a recurring deposit
       */
      interval: 'अंतराल',
      /**
       * Shown under the amount of a one-time deposit, above the day the paid time will end after the deposit. The time the amount pays for, such as "3 months", is interpolated as {added}
       */
      newExpiration: '+{added}, इस तारीख़ तक भुगतान:',
      /**
       * Shown under the interval of a recurring deposit, above the amount each payment charges. The day of the second payment is interpolated as {date}
       */
      amountBilled: 'अभी बिल किया गया, अगला {date} को:',
      method: {
        /**
         * Label of the field in the deposit modal choosing how to pay
         */
        title: 'तरीका',
        iban: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'IBAN',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'SEPA बैंक ट्रांसफ़र से IBAN में भुगतान करें',
        },
        twint: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'TWINT',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'स्विट्ज़रलैंड में TWINT से भुगतान करें',
        },
        'postfinance-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'PostFinance Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'स्विट्ज़रलैंड में अपने PostFinance खाते से भुगतान करें',
        },
        card: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'VISA / Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'VISA या Mastercard से भुगतान करें',
        },
        btcpay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'BTCPay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Bitcoin में क्रिप्टो से भुगतान करें',
        },
        cash: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'डाक से नकद',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'हमें डाक से CHF या EUR का नकद भेजें',
        },
      },
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when it can't make automatic top-ups
       */
      noRecurring: 'स्वचालित टॉप-अप समर्थित नहीं',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when the amount is below the minimum it takes because of its fees. The minimum, such as "CHF 10.00", is interpolated as {min}
       */
      hasMinimum: 'शुल्क के कारण न्यूनतम {min} लागू',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when this server isn't set up to take it
       */
      unavailable: 'उपलब्ध नहीं',
      /**
       * Shown in the top-up modal above the checkbox accepting the payment terms. We want to avoid the user loosing their account after they paid
       */
      saveCredentials:
        'भुगतान से पहले पक्का करें कि आपने अपना यूज़रनेम और पासवर्ड सहेज लिया है।',
      acceptTerms: {
        /**
         * Label of the checkbox in the deposit modal accepting the Payment Policy and giving up the EU right of withdrawal. We credit the payment as soon as it arrives, so the user can't withdraw afterwards
         *
         * A link to the Payment Policy, named "payment terms", is interpolated as {terms}
         */
        base: '{terms} स्वीकार हैं, और भुगतान तुरंत जमा किया जाए, जिससे वापसी का अधिकार समाप्त हो जाता है',
        /**
         * Name of the link to the Payment Policy, interpolated in the label of the deposit modal checkbox that starts with "I accept the payment terms"
         */
        terms: 'भुगतान की शर्तें',
      },
      /**
       * Label of the button that starts the deposit, where the name of the selected payment method is interpolated as {method}
       */
      proceed: '{method} से आगे बढ़ें',
      /**
       * Title of the error notification shown when starting a deposit failed
       */
      payFailed: 'भुगतान शुरू नहीं हो सका',
      /**
       * Shown full screen while the browser loads the payment provider's page
       */
      redirecting: 'आपको भुगतान पेज पर ले जा रहे हैं…',
    },
    depositResult: {
      /**
       * Shown when coming back from the payment provider after the payment failed or the user cancelled it
       */
      failed: 'भुगतान विफल या रद्द हो गया। कुछ भी नहीं कटा।',
      /**
       * Shown while waiting for the payment provider to confirm the payment
       */
      waiting: 'भुगतान की पुष्टि का इंतज़ार है…',
      /**
       * Shown once the payment was added to the account
       */
      credited: 'भुगतान मिल गया। धन्यवाद!',
      /**
       * Shown when the payment provider didn't confirm the payment within two minutes
       */
      timeout:
        'भुगतान की अभी पुष्टि नहीं हुई है। अगर वह हो गया है, तो बाद में आपके खाते में दिखेगा।',
      /**
       * Shown when we couldn't check whether the payment arrived, for example because the server was unreachable. The payment itself may have gone through
       */
      error:
        'हम भुगतान जाँच नहीं सके। अगर वह हो गया है, तो बाद में आपके खाते में दिखेगा।',
      /**
       * Shown when coming back from the Bitcoin payment page. We credit the payment once the Bitcoin network confirms it, which usually takes up to an hour
       */
      btcpay:
        'Bitcoin नेटवर्क से पुष्टि होते ही, आमतौर पर एक घंटे में, आपका भुगतान आपके खाते में दिखेगा।',
      /**
       * Label of the button that opens the print dialog, where the user can save the payment confirmation as a PDF
       */
      save: 'PDF के रूप में सहेजें',
      receipt: {
        /**
         * Shown under the notice when the app couldn't confirm a card, TWINT or PostFinance Pay payment. {support} is a link to the support form, with the text of `support`
         */
        base: 'तकनीकी कारणों से, आप बाद में ऐप में रसीद नहीं पा सकेंगे। ज़रूरत हो तो {support} से माँगें।',
        /**
         * Text of the link to the support form, inside `base`
         */
        support: 'हमारे सपोर्ट',
      },
      /**
       * Title of the printed payment confirmation
       */
      printName: 'Naito Wallet भुगतान की पुष्टि',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'Naito Wallet भुगतान की पुष्टि {date}',
    },
    depositConfirmation: {
      /**
       * Label of the code identifying the payment, shown on the payment confirmation
       */
      transactionId: 'लेन-देन ID',
      /**
       * Label of the date and time the payment was received
       */
      date: 'तारीख़',
      /**
       * Label of the amount paid, in Swiss Francs
       */
      amount: 'राशि',
      /**
       * Label of the price of one month of subscription when the user paid
       */
      monthlyPrice: 'प्रति माह कीमत',
      /**
       * Label of how much subscription time the payment adds, such as "3 months"
       */
      time: 'भुगतान किया गया समय',
      /**
       * Label of how often an automatic top-up charges the user again
       */
      renews: 'नवीनीकरण',
      /**
       * How often an automatic top-up charges the user again. {interval} is a duration, such as "3 months"
       */
      renewsEvery: 'हर {interval}',
      /**
       * Label of the dates the payment pays for
       */
      period: 'भुगतान की अवधि',
      /**
       * The dates the payment pays for. {from} and {to} are dates
       */
      periodRange: '{from} से {to}',
      /**
       * Label of who received the payment: name, postal address and email
       */
      payee: 'प्राप्तकर्ता',
    },
  },
} as const
