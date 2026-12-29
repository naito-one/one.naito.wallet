export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'naito Wallet',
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
    /**
     * Message for a date of a record that comes after the current moment. Only planned payments can be in the future
     */
    notFuture: 'भविष्य की तारीख़ नहीं हो सकती',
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
     * Shown when signing up during the open beta once every seat of it is taken. {date} is the launch date, when the open beta ends and signing up opens again
     */
    openBetaFull:
      'क्षमा करें, ओपन बीटा की सभी सीटें भर चुकी हैं। {date} को लौटें, जब naito Wallet लॉन्च होगा!',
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
     * Shown when creating an API key from a device that hasn't yet received a wallet's new key, after the wallet's key changed on another device. Trying again a moment later works
     */
    apiKeyStaleGrant:
      'किसी वॉलेट की कुंजी बदल गई है और यह डिवाइस अभी अपडेट हो रहा है। थोड़ी देर बाद फिर कोशिश करें।',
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
     * Shown as an error when the server refuses to share a wallet, change the password or replace a wallet's key, because the account has no time paid. Also shown in the modals that unshare or rotate wallets, as the reason their confirmation is disabled. The grace period after the paid time ends doesn't count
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
    /**
     * Shown when the API keys couldn't be loaded, as the title of an error toast and in place of their list
     */
    apiKeysLoadFailed: 'API कुंजियाँ लोड नहीं हो सकीं',
    /**
     * Shown while the device has no network, in place of the list of API keys, and as the tooltip of a disabled control that needs the server, such as the button adding paid time to the account
     */
    unavailableOffline: 'ऑफ़लाइन होने पर उपलब्ध नहीं',
    tabs: {
      /**
       * Tab of the items still running or starting later, such as the planned payments with a payment to come or waiting for approval, or the budgets not over yet
       */
      active: 'सक्रिय',
      /**
       * Tab of the items that are over, such as the planned payments with nothing left to come or approve, or the budgets whose last period is over
       */
      ended: 'समाप्त',
    },
    /**
     * Shown in place of the date of an imported row whose date could not be read
     */
    noDate: 'तारीख़ नहीं',
    /**
     * Label of the username field in the login and signup forms, and of the disabled field showing it in the settings
     */
    username: 'यूज़रनेम',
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
       * What a debt that is settled or was closed says, in the debts list. The payee's name is interpolated as {payee}
       */
      closed: '{payee} के साथ चुकता',
    },
    translationNotice: {
      /**
       * Title of the toast shown when the app opens or switches to a language no native speaker has proofread yet
       */
      title: 'अनुवाद की समीक्षा जारी है',
      /**
       * Body of that toast
       */
      description:
        'एक मूल भाषी इस भाषा की समीक्षा कर रहे हैं और इसे जल्द ही अपडेट किया जाएगा। खराब अनुवादों के लिए हमें खेद है।',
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
        '{date} तक, कोई समस्या हो या सुझाव देना हो तो ऊपर बाईं ओर के फ़ीडबैक बटन से बताएँ। naito Wallet का आनंद लें!',
      /**
       * Title of the toast shown once after signing up during the open beta, to an account that got free months
       */
      seatTitle: 'हमारे पहले टेस्टर में से एक होने के लिए धन्यवाद!',
      /**
       * Body of the toast shown once after signing up during the open beta, to an account that got free months. The feedback button is a square icon button at the top of the screen, which opens the support page. {n} is how many months the account got for free, {date} is when the open beta ends
       */
      seatDescription:
        'धन्यवाद के तौर पर आपका खाता {n} महीना मुफ़्त है। {date} तक, कोई समस्या हो या सुझाव देना हो तो ऊपर बाईं ओर के फ़ीडबैक बटन से बताएँ। | धन्यवाद के तौर पर आपका खाता {n} महीने मुफ़्त है। {date} तक, कोई समस्या हो या सुझाव देना हो तो ऊपर बाईं ओर के फ़ीडबैक बटन से बताएँ।',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'naito Wallet {version} आ गया है',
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
    /**
     * Tooltip of the link to the naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip:
      'वॉलेट सुरक्षित रूप से कैसे साझा करें: सुरक्षित माध्यम',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'naito Wallet आपका डेटा आपके ब्राउज़र में एन्क्रिप्ट करता है, इसलिए इसे JavaScript चाहिए। कृपया इस साइट के लिए इसे चालू करें।',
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
     * Offer shown after the user picks a category for a record, when planned payments of the same {payee}, with money going the same way, would take {category} too. {what} is `plannedPayments`, or `recordsAndPlanned` when other records would too
     */
    samePayeeAlso: 'क्या "{payee}" वाले {what} को भी "{category}" पर सेट करें?',
    /**
     * In `samePayeeAlso`, the other records that would take the category. The number is interpolated as {count}
     */
    otherRecords: 'दूसरे रिकॉर्ड | बाकी {count} रिकॉर्ड',
    /**
     * In `samePayeeAlso`, the planned payments that would take the category. The number is interpolated as {count}
     */
    plannedPayments: 'नियोजित भुगतान | {count} नियोजित भुगतान',
    /**
     * In `samePayeeAlso`, when both other records and planned payments would take the category. {records} is `otherRecords`, {planned} is `plannedPayments`
     */
    recordsAndPlanned: '{records} और {planned}',
    /**
     * Offer shown after the user changed the spelling of a payee in the record form. Accepting renames {from} to {to} on the {count} other records, planned payments and debts spelled {from}, whatever the case, accents and punctuation. When {to} is {from} without its store number, the entries with other store numbers count too
     */
    renameSamePayee:
      'क्या दूसरी प्रविष्टि में भी "{from}" का नाम बदलकर "{to}" करें? | क्या बाकी {count} प्रविष्टियों में भी "{from}" का नाम बदलकर "{to}" करें?',
    /**
     * Button accepting the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    acceptSamePayee: 'हाँ',
    /**
     * Button dismissing the offer to give the picked category, or the new spelling, to the other records of the same payee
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
        'naito Wallet का उपयोग जारी रखने के लिए खाता बनाएँ या लॉग इन करें। आपके वॉलेट आपके खाते में चले जाएँगे, या आप उन्हें रिकवर करके ऐप का उपयोग बंद कर सकते हैं।',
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
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      title: 'यह सब्सक्रिप्शन किसी दूसरे खाते का है',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      description:
        'आपका स्टोर खाता पहले से किसी दूसरे naito Wallet खाते का भुगतान कर रहा है। उस खाते में लॉग इन करें, या किसी दूसरे स्टोर खाते से सब्सक्राइब करें।',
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
      paymentMethodNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        title: 'आपकी भुगतान विधि अब भी सहेजी हो सकती है',
        /**
         * Description of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        description:
          'आपका खाता हट गया है, पर आपके आवर्ती भुगतान के लिए सहेजी भुगतान विधि हम नहीं हटा सके। हम कोशिश करते रहेंगे। पक्का करना हो कि उससे दोबारा शुल्क न लगे, तो हमसे संपर्क करें।',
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
       * Link at the end of the new version toast's description that opens the list of changes on the naito.one website, in a new tab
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
    inAppBrowser: {
      /**
       * Title of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app, which show links in a browser of their own. It stays until the user dismisses it
       */
      title: 'naito Wallet अपने ब्राउज़र में खोलें',
      /**
       * Description of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app. The menu is the one of that app, usually three dots in a corner of the screen
       */
      description:
        'यह पेज किसी दूसरे ऐप के अंदर खुला है, इसलिए आप यहाँ जो दर्ज करेंगे वह खो सकता है और आपके ब्राउज़र में नहीं दिखेगा। इसे अपने ब्राउज़र में खोलने के लिए कोने वाले मेन्यू का इस्तेमाल करें।',
      /**
       * Button of the in-app browser toast that opens this page in the user's browser. Only shown on Android
       */
      open: 'ब्राउज़र में खोलें',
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
    walletRotating: {
      /**
       * Title of the toast shown when the user opens a wallet whose key is being replaced, on this device or another. The user is sent to the wallets overview at the same time
       */
      title: 'इस वॉलेट को नई कुंजियाँ मिल रही हैं',
      /**
       * Description of the toast shown when the user opens a wallet whose key is being replaced. The user is sent to the wallets overview at the same time
       */
      description: 'कुंजियाँ बदल जाने के बाद आप इसे दोबारा खोल सकते हैं।',
    },
    rotationsResumed: {
      /**
       * Title of the toast shown at startup when this device continues replacing the key of wallets, which a previous visit left unfinished, such as after a reload during a password change. It goes away once every replacement is done
       */
      title: 'वॉलेट की कुंजियाँ बदलना जारी है',
      /**
       * Description of the toast shown at startup when this device continues replacing the key of wallets a previous visit left unfinished. It goes away once every replacement is done
       */
      description:
        'वॉलेट को नई कुंजी देते समय यह डिवाइस बीच में रुक गया था। पूरा होने तक ऐप खुला रखें।',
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
    budgetNotFound: {
      /**
       * Title of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      title: 'यह बजट मौजूद नहीं है',
      /**
       * Description of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      description:
        'हो सकता है इसे हटा दिया गया हो, या लिंक गलत हो। इसके बजाय वॉलेट के बजट की सूची से इसे खोलें।',
    },
    /**
     * Placeholder and accessible name of the box the user types text to look for in, on the records and statistics pages
     */
    searchRecords: 'प्राप्तकर्ता या विवरण खोजें',
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'खोजें',
    /**
     * Placeholder of a search field that narrows a list to what matches it, and offers to create an item named after the search when nothing matches
     */
    searchOrCreate: 'खोजें या बनाएँ',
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
     * Label of the button that drops something for good without saving it: the changes of a form, an import, or an Apple Pay payment
     */
    discard: 'छोड़ दें',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      'तभी कार्यभार लें जब दूसरा डिवाइस खो गया हो। अगर वह अभी भी कुंजियाँ बदल रहा है, तो उसका इंतज़ार करें। कार्यभार लेने पर सिर्फ़ वही रहता है जो इस डिवाइस के पास है, साथ में वह जो यह सर्वर से अब भी खोल सकता है। जो बदलाव सिर्फ़ दूसरे डिवाइस के पास हैं, वे हमेशा के लिए खो जाते हैं। {more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      'मुझे पता है कि जो बदलाव सिर्फ़ दूसरे डिवाइस के पास हैं और जिन पंक्तियों को नई कुंजी मिल चुकी है पर यह डिवाइस उन्हें नहीं रखता, वे हमेशा के लिए खो जाएँगी',
    /**
     * Shown in every modal whose confirmation gives wallets a new key, such as revoking access, forgetting a user or changing the password. Re-encrypting a wallet's rows takes longer the more it holds, and closing the app stops it until it is resumed
     */
    rotationDuration:
      'वॉलेट में जितना ज़्यादा डेटा होगा, उसे नई कुंजी देने में उतना ही ज़्यादा समय लगेगा, इसलिए पूरा होने तक इसे खुला रखें।',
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
       * Access level that lets a known user see a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'देख सकते हैं',
      /**
       * Access level that lets a known user see and change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'संपादित कर सकते हैं',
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
     * Name of every link to the naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'और जानें',
    /**
     * Tooltip of every link to the naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'ज्ञात यूज़र जाँचना',
    /**
     * Tooltip of the link to the naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'कुंजी बदलना',
    /**
     * Tooltip of the link to the naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'पासवर्ड रिकवरी नहीं',
    /**
     * Name of the link to the naito.one Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: 'सेवा की शर्तें',
    /**
     * Name of the link to the naito.one Privacy Policy, in the signup form and in the list of links on the settings page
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
     * Button opening the form of a new budget, and title of that form
     */
    createBudget: 'बजट बनाएँ',
    /**
     * Button opening the form of an existing budget, and title of that form
     */
    editBudget: 'बजट संपादित करें',
    /**
     * Name of a budget counting every expense, when the user gave it no name and it has no category or label
     */
    allExpenses: 'सभी खर्च',
    /**
     * Name of a budget counting every income, when the user gave it no name and it has no category or label
     */
    allIncome: 'सभी आय',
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
     * Shown in the record list in place of the category of a transfer sending money to another of the user's wallets, named {wallet}
     */
    transferToWallet: '"{wallet}" में ट्रांसफ़र',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another of the user's wallets, named {wallet}
     */
    transferFromWallet: '"{wallet}" से ट्रांसफ़र',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferToOtherWallet: 'दूसरे वॉलेट में ट्रांसफ़र',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferFromOtherWallet: 'दूसरे वॉलेट से ट्रांसफ़र',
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
     * Label of the field naming who the money goes to: in the record form while the entry takes money out, and on a debt while I owe the person, in the debt form, the record form and the split picker. Also names that field wherever the direction isn't known: the column role of an import, the preview of a cleaned payee, and the search field
     */
    payee: 'प्राप्तकर्ता',
    /**
     * Label of the field naming who the money comes from: in the record form while the entry brings money in, and on a debt while the person owes me, in the debt form, the record form and the split picker
     */
    payer: 'भुगतानकर्ता',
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
    plannedTip: {
      /**
       * Title of the tip shown after the user saved their first planned payment, pointing at the menu entry that lists them
       */
      title: '"नियोजित भुगतान" में सहेजा गया',
      /**
       * Text of the tip on the "Planned payments" menu entry. Validating turns one occurrence of the planned payment into a record
       */
      body: 'जैसे ही आप इसे सत्यापित करेंगे यह रिकॉर्ड बन जाएगा, या "स्वतः सत्यापित करें" से अपने आप बन जाएगा।',
    },
    paymentsRecorded: {
      /**
       * Title of the notification shown when the iPhone app opens and records the Apple Pay transactions the Shortcuts automation queued since. The count is interpolated as {n}, and the name of the wallet they were recorded in as {wallet}
       */
      title:
        'आपकी गैरमौजूदगी में "{wallet}" में {n} Apple Pay लेन-देन दर्ज हुआ | आपकी गैरमौजूदगी में "{wallet}" में {n} Apple Pay लेन-देन दर्ज हुए',
      /**
       * Button of that notification, opening the records page filtered to the recorded transactions
       */
      show: 'दिखाएँ',
    },
    paymentsTip: {
      /**
       * Title of the notification shown once in the iPhone app, after the user typed an expense by hand, suggesting the Apple Pay automation
       */
      title: 'Apple Pay ऑटोमेशन',
      /**
       * Text of the notification suggesting the Apple Pay automation
       */
      description:
        'शॉर्टकट्स से आप Apple Pay लेन-देन naito Wallet में अपने आप दर्ज कर सकते हैं।',
      /**
       * Button of that notification, opening the Apple Pay section of the settings
       */
      setUp: 'सेट अप करें',
    },
    categoriesLabelsTip: {
      /**
       * Title of the tip shown the first time the user opens the categories page or the labels page
       */
      title: 'श्रेणियाँ और लेबल',
      /**
       * Text of the tip on the categories and labels pages. A record has one category and any number of labels
       */
      body: 'श्रेणियाँ रिकॉर्ड को छाँटती हैं। लेबल श्रेणियों के पार रिकॉर्ड के साथ चलते हैं, जैसे किसी यात्रा, प्रोजेक्ट या आदत के।',
    },
    demo: {
      kinds: {
        /**
         * Name of a demo wallet of made-up personal finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        personal: 'निजी',
        /**
         * Name of a demo wallet of a small business's made-up finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        business: 'छोटा कारोबार',
      },
      /**
       * Title of the error toast shown when a demo wallet could not be created
       */
      failed: 'डेमो वॉलेट नहीं बन सका',
    },
  },
  categories: {
    required: {
      /**
       * Name of the category of transfers between accounts
       */
      transfers: 'ट्रांसफ़र',
      /**
       * Name of the category of opening balances and balance corrections
       */
      adjustments: 'समायोजन',
      /**
       * Name of the category of debt records where money leaves the wallet, such as lending or repaying
       */
      loanInterests: 'ऋण, ब्याज',
      /**
       * Name of the category of debt records where money arrives, such as borrowing or being repaid
       */
      lendingRenting: 'उधार देना, किराये पर देना',
      /**
       * Name of the category of records nobody categorised yet, such as imported ones
       */
      missing: 'अवर्गीकृत',
    },
    personal: {
      /**
       * Name of a category, at the root of the tree
       */
      foodDrinks: 'खान-पान',
      /**
       * Name of a category, under "Food, drinks"
       */
      barCafe: 'बार, कैफ़े',
      /**
       * Name of a category, under "Food, drinks"
       */
      groceries: 'किराना',
      /**
       * Name of a category, under "Food, drinks"
       */
      restaurantFastFood: 'रेस्टोरेंट, फ़ास्ट फ़ूड',
      /**
       * Name of a category, at the root of the tree
       */
      shopping: 'खरीदारी',
      /**
       * Name of a category, under "Shopping"
       */
      clothesShoes: 'कपड़े, जूते',
      /**
       * Name of a category, under "Shopping"
       */
      electronicsAccessories: 'इलेक्ट्रॉनिक्स, एक्सेसरी',
      /**
       * Name of a category, under "Shopping"
       */
      homeGarden: 'घर, बगीचा',
      /**
       * Name of a category, under "Shopping"
       */
      petsAnimals: 'पालतू, जानवर',
      /**
       * Name of a category, under "Shopping"
       */
      stationeryTools: 'स्टेशनरी, औज़ार',
      /**
       * Name of a category, at the root of the tree
       */
      housing: 'आवास',
      /**
       * Name of a category, under "Housing"
       */
      energyUtilities: 'ऊर्जा, उपयोगिताएँ',
      /**
       * Name of a category, under "Housing"
       */
      maintenanceRepairs: 'रखरखाव, मरम्मत',
      /**
       * Name of a category, under "Housing"
       */
      mortgage: 'गृह ऋण',
      /**
       * Name of a category, under "Housing"
       */
      propertyInsurance: 'संपत्ति बीमा',
      /**
       * Name of a category, under "Housing"
       */
      rent: 'किराया',
      /**
       * Name of a category, under "Housing"
       */
      services: 'सेवाएँ',
      /**
       * Name of a category, at the root of the tree
       */
      transportation: 'परिवहन',
      /**
       * Name of a category, under "Transportation"
       */
      businessTrips: 'व्यावसायिक यात्राएँ',
      /**
       * Name of a category, under "Transportation"
       */
      longDistance: 'लंबी दूरी',
      /**
       * Name of a category, under "Transportation"
       */
      publicTransport: 'सार्वजनिक परिवहन',
      /**
       * Name of a category, under "Transportation"
       */
      taxi: 'टैक्सी',
      /**
       * Name of a category, at the root of the tree
       */
      vehicle: 'वाहन',
      /**
       * Name of a category, under "Vehicle"
       */
      fuelElectricity: 'ईंधन, बिजली',
      /**
       * Name of a category, under "Vehicle"
       */
      leasing: 'लीज़िंग',
      /**
       * Name of a category, under "Vehicle"
       */
      parking: 'पार्किंग',
      /**
       * Name of a category, under "Vehicle"
       */
      rentals: 'किराये पर वाहन',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleInsurance: 'वाहन बीमा',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleMaintenance: 'वाहन रखरखाव',
      /**
       * Name of a category, at the root of the tree
       */
      lifeEntertainment: 'जीवन, मनोरंजन',
      /**
       * Name of a category, under "Life, entertainement"
       */
      activeSportFitness: 'खेल, फ़िटनेस',
      /**
       * Name of a category, under "Life, entertainement"
       */
      booksAudioSubscriptions: 'किताबें, ऑडियो, सब्सक्रिप्शन',
      /**
       * Name of a category, under "Life, entertainement"
       */
      charityGifts: 'दान, उपहार',
      /**
       * Name of a category, under "Life, entertainement"
       */
      cultureSportEvents: 'संस्कृति, खेल आयोजन',
      /**
       * Name of a category, under "Life, entertainement"
       */
      educationDevelopment: 'शिक्षा, विकास',
      /**
       * Name of a category, under "Life, entertainement"
       */
      healthCareDoctor: 'स्वास्थ्य सेवा, डॉक्टर',
      /**
       * Name of a category, under "Life, entertainement"
       */
      hobbies: 'शौक',
      /**
       * Name of a category, under "Life, entertainement"
       */
      holidayTripsHotels: 'छुट्टी, यात्राएँ, होटल',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lifeEvents: 'जीवन के आयोजन',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lotteryGambling: 'लॉटरी, जुआ',
      /**
       * Name of a category, under "Life, entertainement"
       */
      tvStreaming: 'टीवी, स्ट्रीमिंग',
      /**
       * Name of a category, under "Life, entertainement"
       */
      wellnessBeauty: 'सेहत, सौंदर्य',
      /**
       * Name of a category, at the root of the tree
       */
      communicationPc: 'संचार, पीसी',
      /**
       * Name of a category, under "Communication, PC"
       */
      internet: 'इंटरनेट',
      /**
       * Name of a category, under "Communication, PC"
       */
      phoneCellPhone: 'फ़ोन, मोबाइल',
      /**
       * Name of a category, under "Communication, PC"
       */
      postalServices: 'डाक सेवाएँ',
      /**
       * Name of a category, under "Communication, PC"
       */
      softwareAppsGames: 'सॉफ़्टवेयर, ऐप, गेम',
      /**
       * Name of a category, at the root of the tree
       */
      financialExpenses: 'वित्तीय खर्च',
      /**
       * Name of a category, under "Financial expenses"
       */
      advisory: 'परामर्श',
      /**
       * Name of a category, under "Financial expenses"
       */
      chargesFees: 'शुल्क, फ़ीस',
      /**
       * Name of a category, under "Financial expenses"
       */
      fines: 'जुर्माने',
      /**
       * Name of a category, under "Financial expenses"
       */
      insurances: 'बीमा',
      /**
       * Name of a category, under "Financial expenses"
       */
      taxes: 'कर',
      /**
       * Name of a category, at the root of the tree
       */
      investments: 'निवेश',
      /**
       * Name of a category, under "Investments"
       */
      collections: 'संग्रह',
      /**
       * Name of a category, under "Investments"
       */
      financialInvestments: 'वित्तीय निवेश',
      /**
       * Name of a category, under "Investments"
       */
      realty: 'अचल संपत्ति',
      /**
       * Name of a category, under "Investments"
       */
      savings: 'बचत',
      /**
       * Name of a category, under "Investments"
       */
      vehiclesChattels: 'वाहन, चल संपत्ति',
      /**
       * Name of a category, at the root of the tree
       */
      income: 'आय',
      /**
       * Name of a category, under "Income"
       */
      checksCoupons: 'चेक, कूपन',
      /**
       * Name of a category, under "Income"
       */
      duesGrants: 'बकाया, अनुदान',
      /**
       * Name of a category, under "Income"
       */
      gifts: 'उपहार',
      /**
       * Name of a category, under "Income"
       */
      interestsDividends: 'ब्याज, लाभांश',
      /**
       * Name of a category, under "Income"
       */
      incomeLotteryGambling: 'लॉटरी, जुआ',
      /**
       * Name of a category, under "Income"
       */
      refunds: 'रिफ़ंड (कर, खरीद)',
      /**
       * Name of a category, under "Income"
       */
      rentalIncome: 'किराये की आय',
      /**
       * Name of a category, under "Income"
       */
      sale: 'बिक्री',
      /**
       * Name of a category, under "Income"
       */
      wageInvoices: 'वेतन, इनवॉइस',
      /**
       * Name of a category, at the root of the tree
       */
      others: 'अन्य',
    },
    business: {
      /**
       * Name of a category, at the root of the tree
       */
      salesRevenue: 'बिक्री से आय',
      /**
       * Name of a category, under "Sales revenue"
       */
      products: 'उत्पाद',
      /**
       * Name of a category, under "Sales revenue"
       */
      services: 'सेवाएँ',
      /**
       * Name of a category, at the root of the tree
       */
      otherRevenue: 'अन्य आय',
      /**
       * Name of a category, under "Other revenue"
       */
      interestCapitalGains: 'ब्याज, पूंजीगत लाभ',
      /**
       * Name of a category, under "Other revenue"
       */
      miscellaneousRevenue: 'विविध आय',
      /**
       * Name of a category, under "Other revenue"
       */
      refunds: 'रिफ़ंड (कर)',
      /**
       * Name of a category, at the root of the tree
       */
      newFunding: 'नई फ़ंडिंग',
      /**
       * Name of a category, under "New funding"
       */
      newEquityInvestments: 'नया इक्विटी निवेश',
      /**
       * Name of a category, under "New funding"
       */
      newNotesBonds: 'नए नोट, बॉन्ड',
      /**
       * Name of a category, at the root of the tree
       */
      spaceEquipment: 'जगह, उपकरण',
      /**
       * Name of a category, under "Space, equipment"
       */
      equipmentRent: 'उपकरण किराया, लीज़िंग',
      /**
       * Name of a category, under "Space, equipment"
       */
      repairsMaintenance: 'मरम्मत, रखरखाव',
      /**
       * Name of a category, under "Space, equipment"
       */
      spaceRent: 'जगह का किराया',
      /**
       * Name of a category, under "Space, equipment"
       */
      utilities: 'उपयोगिताएँ',
      /**
       * Name of a category, at the root of the tree
       */
      payrollTravel: 'वेतन, यात्रा',
      /**
       * Name of a category, under "Payroll, travel"
       */
      contractors: 'ठेकेदार',
      /**
       * Name of a category, under "Payroll, travel"
       */
      educationTeamEvents: 'शिक्षा, टीम आयोजन',
      /**
       * Name of a category, under "Payroll, travel"
       */
      employees: 'कर्मचारी',
      /**
       * Name of a category, under "Payroll, travel"
       */
      travelExpenses: 'यात्रा खर्च',
      /**
       * Name of a category, at the root of the tree
       */
      inventoryPurchase: 'माल की खरीद',
      /**
       * Name of a category, under "Inventory purchase"
       */
      goodsForSale: 'बिक्री का सामान',
      /**
       * Name of a category, under "Inventory purchase"
       */
      material: 'सामग्री',
      /**
       * Name of a category, under "Inventory purchase"
       */
      otherSupplies: 'अन्य आपूर्ति',
      /**
       * Name of a category, under "Inventory purchase"
       */
      parts: 'पुर्ज़े',
      /**
       * Name of a category, at the root of the tree
       */
      operationalServices: 'परिचालन सेवाएँ',
      /**
       * Name of a category, under "Operational services"
       */
      customerServices: 'ग्राहक सेवाएँ',
      /**
       * Name of a category, under "Operational services"
       */
      logisticsServices: 'लॉजिस्टिक्स सेवाएँ',
      /**
       * Name of a category, under "Operational services"
       */
      marketingSalesServices: 'मार्केटिंग, बिक्री सेवाएँ',
      /**
       * Name of a category, under "Operational services"
       */
      operationsComputingServices: 'ऑपरेशन, कंप्यूटिंग सेवाएँ',
      /**
       * Name of a category, under "Operational services"
       */
      otherKeyServices: 'अन्य मुख्य सेवाएँ',
      /**
       * Name of a category, at the root of the tree
       */
      otherBillsCharges: 'अन्य बिल, शुल्क',
      /**
       * Name of a category, under "Other bills, charges"
       */
      accountingLegalServices: 'लेखा, कानूनी सेवाएँ',
      /**
       * Name of a category, under "Other bills, charges"
       */
      interestChargesInsurance: 'ब्याज, शुल्क, बीमा',
      /**
       * Name of a category, under "Other bills, charges"
       */
      otherAdminExpenses: 'अन्य प्रशासनिक खर्च',
      /**
       * Name of a category, under "Other bills, charges"
       */
      softwareTelecom: 'सॉफ़्टवेयर, दूरसंचार',
      /**
       * Name of a category, under "Other bills, charges"
       */
      taxes: 'कर',
      /**
       * Name of a category, at the root of the tree
       */
      loansRepayment: 'ऋण चुकौती',
      /**
       * Name of a category, under "Loans repayment"
       */
      notesBonds: 'नोट, बॉन्ड',
      /**
       * Name of a category, at the root of the tree
       */
      assetsPurchase: 'संपत्ति की खरीद',
      /**
       * Name of a category, under "Assets purchase"
       */
      equipmentTools: 'उपकरण, औज़ार',
      /**
       * Name of a category, under "Assets purchase"
       */
      informationTechnology: 'सूचना प्रौद्योगिकी',
      /**
       * Name of a category, under "Assets purchase"
       */
      licences: 'लाइसेंस',
      /**
       * Name of a category, under "Assets purchase"
       */
      machinesVehicles: 'मशीनें, वाहन',
      /**
       * Name of a category, under "Assets purchase"
       */
      propertyFurniture: 'संपत्ति, फ़र्नीचर',
    },
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'लॉग इन',
      /**
       * Description search engines and link previews show for the login page. About 155 characters at most, since longer ones are cut
       */
      description:
        'अपने वॉलेट को अपने डिवाइस और साझा करने वालों के साथ सिंक करने के लिए लॉग इन करें। एंड-टू-एंड एन्क्रिप्टेड, इसलिए हमारे सहित कोई और इन्हें नहीं पढ़ सकता।',
      form: {
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'पासवर्ड',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'इस डिवाइस पर भरोसा करें',
        /**
         * Tooltip of the link to the naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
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
      /**
       * Description search engines and link previews show for the signup page. About 155 characters at most, since longer ones are cut
       */
      description:
        'बिना नाम, ईमेल या फ़ोन नंबर के खाता बनाएँ। अपने वॉलेट सिंक और साझा करें, एंड-टू-एंड एन्क्रिप्टेड और स्विट्ज़रलैंड में सुरक्षित।',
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
         * A link to the naito Wallet documentation about it, named "Learn more", is interpolated as {more}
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
       * Title of the home page in search results, link previews and the browser tab. About 60 characters at most, since longer ones are cut
       */
      searchTitle: 'naito Wallet: निजी बजट ऐप, बैंक लॉगिन नहीं',
      /**
       * Description search engines and link previews show for the home page. About 155 characters at most, since longer ones are cut
       */
      description:
        'निजी बजट ऐप और खर्च ट्रैकर, बिना बैंक लॉगिन, AI या विज्ञापन के। अपने बैंक की फ़ाइल इम्पोर्ट करें, दोस्तों के साथ उधार संभालें। ब्राउज़र में मुफ़्त।',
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
      tip: {
        /**
         * Title of the tip on the only wallet of the home page, shown once the user has their first wallet
         */
        title: 'आपका पहला वॉलेट',
        /**
         * Text of the tip on the only wallet of the home page, inviting the user to open it
         */
        body: 'आपके पहले वॉलेट के लिए बधाई! खाते जोड़ने के लिए इसे खोलें।',
      },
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
      apiAccess: {
        /**
         * Heading of the share page's section about API keys, which let the user's own programs read or write some of their wallets
         */
        title: 'API एक्सेस',
        /**
         * Shown under the heading of the API access section
         */
        description: 'बाहरी प्रोग्राम को naito Wallet से जुड़ने दें',
        /**
         * Label of the button that opens the page managing API keys
         */
        manage: 'API कुंजियाँ प्रबंधित करें',
        /**
         * Tooltip and accessible name of the switch left of the button managing API keys. The switch turns API access on for this device. Turning it on opens a modal explaining API access first. Turning it off revokes every key
         */
        enable: 'API एक्सेस चालू करें',
      },
    },
    'share-api': {
      /**
       * Title of the page that manages API keys, which let a program of the user read or write some of their wallets
       */
      'share-api': 'API कुंजियाँ',
      /**
       * Shown under the title of the API keys page
       */
      description:
        'सिर्फ़ उन्नत यूज़र के लिए। जिस भी बाहरी प्रोग्राम को आपके कुछ वॉलेट तक पहुँचना है, उसके लिए एक कुंजी बनाएँ। अपना डेटा सुरक्षित रखने के लिए अनइस्तेमाल कुंजी हटा दें',
      /**
       * Shown instead of the list of API keys when the user has none
       */
      empty: 'अभी कोई API कुंजी नहीं',
      /**
       * Label of the button that opens the modal creating an API key
       */
      create: 'API कुंजी बनाएँ',
      /**
       * Shown under an API key's name, with when a program last used it. {date} is a date and time
       */
      lastUsed: 'आख़िरी इस्तेमाल {date}',
      /**
       * Shown under an API key's name when no program used it yet
       */
      neverUsed: 'कभी इस्तेमाल नहीं हुई',
      /**
       * Warning on an API key that can no longer reach some of its wallets, because their key was replaced. Shown in place of when the key was last used
       */
      lost: 'कुछ वॉलेट अब उपलब्ध नहीं हैं। नई कुंजी बनाएँ',
      /**
       * Name shown for an API key whose details can't be decrypted, which only happens if the server tampered with them
       */
      unreadable: 'न पढ़ी जा सकने वाली कुंजी',
      /**
       * Label of the icon button that revokes an API key
       */
      revoke: 'निरस्त करें',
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
       * Notice under the card presenting the subscription, saying what naito Wallet is not. Its name can be mistaken for a payment or cryptocurrency wallet
       */
      disclaimer:
        'naito Wallet आपके पैसों का हिसाब रखने का एक टूल है। यह कोई बैंक, पेमेंट सर्विस या क्रिप्टोकरेंसी वॉलेट नहीं है, और यह कभी पैसे न रखता है, न भेजता है। इसमें दिखने वाली कोई भी जानकारी वित्तीय सलाह नहीं है।',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'भुगतान बंद करें और अपना खाता हटाएँ। आपके वॉलेट इस डिवाइस पर रहेंगे',
      status: {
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
       * Button under the account's state on the subscription page, shown while the user has automatic top-ups or pending payments. It opens their list
       */
      pending: 'स्वचालित और लंबित टॉप-अप',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'आपके टॉप-अप लोड नहीं हो सके',
      cancelledInStore: {
        /**
         * Alert on the subscription page, when the user cancelled their Google Play subscription. It still pays until its end
         */
        google:
          'आपका Google Play सब्सक्रिप्शन रद्द हो चुका है और रिन्यू नहीं होगा।',
        /**
         * Alert on the subscription page, when the user cancelled their App Store subscription. It still pays until its end
         */
        apple:
          'आपका App Store सब्सक्रिप्शन रद्द हो चुका है और रिन्यू नहीं होगा।',
      },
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
       * Name of the link to the naito.one Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: 'सेवा की शर्तें',
      /**
       * Name of the link to the naito.one Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'गोपनीयता नीति',
      /**
       * Name of the link to the naito.one Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'स्टोर सब्सक्रिप्शन नीति',
      /**
       * Name of the link to the naito.one support page, at the bottom of the paywall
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
         * Heading of the section of the settings page that lists the pages of the naito.one website: documentation, support and legal documents
         */
        title: 'मदद और कानूनी जानकारी',
        /**
         * Name of the link to the naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'दस्तावेज़ीकरण',
        /**
         * Name of the link to the naito.one support page, in the list of links on the settings page
         */
        support: 'सपोर्ट',
        /**
         * Name of the link to the naito.one Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'भुगतान नीति',
        /**
         * Name of the link to the naito.one Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'स्टोर सब्सक्रिप्शन नीति',
        /**
         * Name of the link to the naito.one legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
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
           * Shown under the disabled username field of the change password form
           */
          usernameHelp: 'आपका यूज़रनेम बदला नहीं जा सकता',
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
            'मुझे पता है कि कुंजियाँ बदलते समय यह डिवाइस खो गया, तो पासवर्ड याद होने पर भी मेरी पहुँच मेरे सारे डेटा से चली जाएगी, जब तक कोई दूसरा भरोसेमंद डिवाइस डेटा ऑफ़लाइन न रखता हो। रुका हुआ कुंजी बदलाव हमेशा दोबारा शुरू किया जा सकता है।',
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
          'किसी वॉलेट की कुंजी बदली जा रही है। पासवर्ड बदलने से पहले उसके पूरा होने तक रुकें।',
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
        takingOver: '"{name}" का कुंजी बदलाव अपने हाथ में लिया जा रहा है...',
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
           * Paragraph of the password change confirmation, shown when API access is on. The password change deletes every API key, because someone who knew the old password could have created one
           */
          apiKeys:
            'आपकी API कुंजियाँ हटा दी जाती हैं, क्योंकि आपका पुराना पासवर्ड जानने वाला कोई भी उन्हें बना सकता था। बाद में साझा करें पेज से नई कुंजियाँ बनाएँ।',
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
            'किसी दूसरे डिवाइस ने {names} की कुंजियाँ बदलना शुरू किया था और पूरा नहीं किया। पासवर्ड बदलने पर पहले वह कुंजी बदलाव आपके हाथ में आ जाता है।',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            'कोई दूसरा डिवाइस वॉलेट {ids} की कुंजियाँ बदल रहा है, और यह डिवाइस उन्हें स्टोर नहीं करता। वह डिवाइस पूरा करे, तब तक वे लॉक रहेंगे।',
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
      /**
       * Shown under the title of the records page in place of its dates when the page shows records of all time
       */
      allTime: 'पूरा समय',
      /**
       * Button at the bottom of the filter sheet of the records page, which opens the export modal for the records the page shows
       */
      export: 'दिख रहे रिकॉर्ड एक्सपोर्ट करें',
      /**
       * Title of the alert shown on the records page after an import, until the user closes it. The number of rows imported is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported: '{count} पंक्ति इम्पोर्ट हुई | {count} पंक्तियाँ इम्पोर्ट हुईं',
      /**
       * In the alert shown after an import, when some imported rows got no category, so they went under the "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedMissing:
        'उनमें से {count} के लिए श्रेणी नहीं चुन सके। | उनमें से {count} के लिए श्रेणी नहीं चुन सके।',
      /**
       * In the alert shown after an import, when some imported rows are transfers whose other account the file doesn't name, so they went to "Outside", meaning out of the wallet. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedOutside:
        '{count} ट्रांसफ़र वॉलेट से बाहर गया। अगर वह आपके किसी खाते में गया, तो रिकॉर्ड संपादित करके उसे चुनें। | {count} ट्रांसफ़र वॉलेट से बाहर गए। अगर वे आपके दूसरे खातों में गए, तो रिकॉर्ड संपादित करके उन्हें चुनें।',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported transfers going outside the wallet
       */
      showOutside: 'ट्रांसफ़र दिखाएँ',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported rows under the "Missing" category
       */
      showMissing: '"अनुपस्थित" दिखाएँ',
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
       * Shown under the title of the planned payments page, saying the list has no span to choose: it holds every planned payment, whenever it falls due
       */
      showsAll: 'सभी अवधियों का नियोजित भुगतान',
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
      openTip: {
        /**
         * Title of the tip on the first planned payment of the list
         */
        title: 'नियोजित भुगतान खोलें',
        /**
         * Text of the tip on the first planned payment of the list
         */
        body: 'किसी नियोजित भुगतान पर क्लिक करके उसका विवरण, आने वाली तारीख़ें और उससे बने रिकॉर्ड देखें।',
      },
      formTip: {
        /**
         * Title of the tip on the date and repeat fields of the form, shown the first time the user creates a planned payment from this page
         */
        title: 'एक बार या बार-बार',
        /**
         * Text of the tip on the date and repeat fields of the form. The form is the one used for records everywhere in the app
         */
        body: 'यह वही फ़ॉर्म है जो रिकॉर्ड के लिए है। नियोजित भुगतान भविष्य की किसी तारीख़ पर एक बार हो सकता है, या बार-बार।',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Link under the planned payment to a debt it repays or adds to, with the person's name interpolated as {payee}
       */
      debt: '{payee} के साथ उधार',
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
       * Shown under the date of the next payment of a planned payment that validates itself. That payment becomes a record on its own when its date passes
       */
      upcomingAuto: 'अपने आप दर्ज हो जाएगा',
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
    'wallets-walletId-budgets': {
      /**
       * Title of the budgets page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-budgets': 'बजट',
      /**
       * Shown in place of the list when the wallet has no budget
       */
      empty: 'इस वॉलेट में कोई बजट नहीं है।',
      /**
       * Shown in place of the list when the wallet has budgets but none matches the filter and the search
       */
      noMatch: 'कोई बजट मेल नहीं खाता।',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has budgets but all of them ended
         */
        active: 'कोई बजट चालू नहीं है।',
        /**
         * Shown in place of the list when the wallet has budgets but none of them ended
         */
        ended: 'कोई बजट समाप्त नहीं हुआ।',
      },
      /**
       * Tooltip of the button at the end of the budgets page that opens the form of a new budget
       */
      createTooltip:
        'तय करें कि किसी श्रेणी में या कुछ लेबल के साथ आप कितना खर्च या प्राप्त करने की उम्मीद रखते हैं, बार-बार या किसी ख़ास अवधि के लिए',
      /**
       * Sort of the budgets by how much of the current period's amount they already spent or received
       */
      sortSpent: 'खर्च',
    },
    'wallets-walletId-budgets-budgetId': {
      /**
       * Title of the page of one budget
       */
      'wallets-walletId-budgets-budgetId': 'बजट',
      /**
       * Heading of the chart of what the budget's past periods spent or received, against the amount each one expected
       */
      periods: 'पिछली अवधियाँ',
      /**
       * Bars of the chart of the past periods: what the matching records came to in each period
       */
      spent: 'दर्ज',
      /**
       * Line of the chart of the past periods: the amount each period expected
       */
      expected: 'बजट में तय',
      /**
       * Line of the chart of the past periods of a budget that rolls over: the amount each period had, with what earlier periods left or overspent
       */
      available: 'आगे बढ़ी राशि सहित',
      /**
       * Button before the dates of the shown period, which shows the period before it
       */
      older: 'पिछली अवधि',
      /**
       * Button after the dates of the shown period, which shows the period after it
       */
      newer: 'अगली अवधि',
      /**
       * Heading of the planned payments the budget counts
       */
      planned: 'नियोजित भुगतान',
      /**
       * Heading of the records the budget counts in the shown period
       */
      records: 'इस अवधि के रिकॉर्ड',
      /**
       * Shown in place of the records when the shown period has none the budget counts
       */
      noRecords: 'इस अवधि में कुछ दर्ज नहीं हुआ।',
      /**
       * Floating button opening the form of a new planned payment counted in the budget
       */
      planPayment: 'भुगतान की योजना बनाएँ',
      /**
       * Floating button deleting the budget, and title of the modal confirming it
       */
      delete: 'बजट हटाएँ',
      /**
       * Body of the modal confirming the deletion of a budget
       */
      deleteWarning: 'बजट और उसका इतिहास हट जाता है। उसके रिकॉर्ड रहते हैं।',
      /**
       * Second paragraph of the modal confirming the deletion of a budget. {link} is the endInsteadLink text, which opens the budget form
       */
      endInstead: 'इतिहास बनाए रखने के लिए इसके बजाय {link}।',
      /**
       * Link of the endInstead paragraph, which closes the modal and opens the budget form
       */
      endInsteadLink: 'अंतिम तारीख़ तय करें',
      /**
       * Error toast shown when the budget could not be deleted
       */
      deleteFailed: 'बजट हटाया नहीं जा सका',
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
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt, the money lent, borrowed or paid back
       */
      lend: 'पैसा दें या लें',
      /**
       * Tooltip of the "Lend or borrow money" button of the modal opened by "Create debt"
       */
      lendTooltip: 'हाथ बदल चुका पैसा दर्ज करें और उसके लिए उधार खोलें',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share someone owes the user
       */
      split: 'भुगतान बाँटें',
      /**
       * Tooltip of the "Split a payment" button of the modal opened by "Create debt"
       */
      splitTooltip: 'दूसरों के साथ साझा किया भुगतान दर्ज करें',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share the user owes for the whole amount
       */
      paidForMe: 'किसी ने मेरे लिए भुगतान किया',
      /**
       * Tooltip of the "Someone paid for me" button of the modal opened by "Create debt"
       */
      paidForMeTooltip:
        'किसी के आपके लिए किए भुगतान को दर्ज करें, जो अब आपको उन्हें चुकाना है',
      /**
       * First row of the picker opened by "Split a payment" or "Someone paid for me", opening the form of a new payment instead of a recorded one
       */
      newPayment: 'नया भुगतान',
      /**
       * Title of the picker of the records that can be split, opened by "Split an existing payment"
       */
      pickRecord: 'भुगतान चुनें',
      openTip: {
        /**
         * Title of the tip on the first debt of the list
         */
        title: 'उधार खोलें',
        /**
         * Text of the tip on the first debt of the list
         */
        body: 'किसी उधार पर क्लिक करके उसके रिकॉर्ड देखें, उसे संपादित करें या उसकी चुकौती की योजना बनाएँ।',
      },
      formTip: {
        /**
         * Title of the tip on the record form, shown the first time the user adds a debt from this page
         */
        title: 'रिकॉर्ड जैसा ही फ़ॉर्म',
        /**
         * Text of the tip on the record form opened from the debts page. The wallet overview is the wallet's home page, whose add button offers the same choices
         */
        body: 'उधार रिकॉर्ड से बनता है, इसलिए जान-बूझकर वही फ़ॉर्म है। आप वॉलेट के अवलोकन से भी उधार जोड़ सकते हैं।',
      },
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
        'उधार के सभी रिकॉर्ड रहेंगे, लेकिन चुकता न होने पर भी वह "बंद" भाग में चला जाएगा। इसकी नियोजित चुकौतियाँ हट जाएँगी, और इस उधार के साथ बाँटे गए नियोजित भुगतान अब इसमें योगदान नहीं देंगे। आप इसे बाद में दोबारा खोल सकते हैं।',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'उधार वापस "खुले" भाग में चला जाएगा।',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'उधार बदला नहीं जा सका',
      /**
       * Label of the button opening the form of a planned payment that pays the debt back, by default in full a month from now
       */
      planRepayment: 'चुकौती की योजना बनाएँ',
      /**
       * Heading of the planned payments that repay the debt or add to it, above the list of its records
       */
      planned: 'नियोजित',
      /**
       * Heading of the records of the debt, under its planned payments
       */
      records: 'रिकॉर्ड',
      /**
       * Title of the modal shown when the debt's balance just reached zero while repayments are still planned
       */
      settledTitle: 'उधार चुकता',
      /**
       * Body of the modal shown when the debt's balance just reached zero while repayments are still planned. {n} is how many are planned
       */
      settledQuestion:
        'यह उधार चुकता है, पर एक चुकौती अभी नियोजित है। उसे हटाएँ? | यह उधार चुकता है, पर {n} चुकौतियाँ अभी नियोजित हैं। उन्हें हटाएँ?',
      /**
       * Button of the modal shown when the debt is settled, keeping the planned repayments
       */
      keepRepayments: 'रखें',
      /**
       * Button of the modal shown when the debt is settled, deleting the planned repayments
       */
      deleteRepayments: 'हटाएँ',
      /**
       * Title of the error notification shown when deleting the planned repayments of a settled debt fails
       */
      deleteRepaymentsFailed: 'नियोजित चुकौतियाँ हटाई नहीं जा सकीं',
      tip: {
        /**
         * Title of the first step of the tip on a debt's page, pointing at the button editing the debt
         */
        editTitle: 'उधार संपादित करें',
        /**
         * Text of the first step of the tip on a debt's page. A debt is a list of records, each with a description of its own
         */
        editBody:
          'उधार संपादित करने से उसका नाम और विवरण बदलता है, जबकि हर रिकॉर्ड का अपना विवरण बना रहता है।',
        /**
         * Title of the second step of the tip on a debt's page, pointing at the "Plan a repayment" button
         */
        planTitle: 'चुकौती की योजना बनाएँ',
        /**
         * Text of the second step of the tip on a debt's page, on the button that opens the form of a planned payment settling the debt
         */
        planBody:
          'इस उधार में जो बचा है उसकी चुकौती तय करें, एक बार में या कई भुगतानों में।',
      },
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
      /**
       * Heading of the section at the end of the categories page listing the categories the wallet needs, such as transfers and adjustments, which can't be deleted
       */
      needed: 'वॉलेट को ज़रूरी',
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
       * Title of the page of a wallet that imports files into it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'इम्पोर्ट',
      /**
       * Heading of the import section
       */
      importTitle: 'इम्पोर्ट',
      /**
       * Shown under the disabled file drop zone of a demo wallet, a wallet of made-up data
       */
      demo: 'डेमो वॉलेट का डेटा काल्पनिक होता है, इसलिए इसमें कुछ इम्पोर्ट नहीं किया जा सकता।',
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
       * Heading of the section about what the app remembers from past imports
       */
      historyTitle: 'इम्पोर्ट इतिहास',
      /**
       * Under the import history heading
       */
      historyDescription:
        'ऐप याद रखता है कि आपने हर तरह की फ़ाइल कैसे सेट की, आपके सभी वॉलेट में, ताकि अगली ऐसी फ़ाइल और भी समझदारी से इम्पोर्ट हो।',
      /**
       * Label of the button that opens the modal forgetting the import history
       */
      forgetHistory: 'इम्पोर्ट इतिहास भुला दें',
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
      rateTip: {
        /**
         * Title of the tip on the exchange rate field, shown the first time the user picks a currency other than the wallet's main one
         */
        title: 'विनिमय दर',
        /**
         * Text of the tip on the exchange rate field and the button beside it, which looks the rate up online
         */
        body: 'यह दर खाते का कुल योग मुख्य मुद्रा में बदलती है, और इसके बगल का बटन इसे आपके लिए गुमनाम रूप से खोज लाता है। आप इसे कभी भी बदल सकते हैं। हर ट्रांसफ़र जिस दिन हुआ उसी दिन की अपनी दर अपने साथ रखता है।',
      },
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server, which the user knows as the cloud
       */
      busy: 'क्लाउड के साथ सिंक हो रहा है',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'ऑफ़लाइन',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server, which the user knows as the cloud
       */
      online: 'आपका डिवाइस और क्लाउड सिंक में हैं',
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
       * Button beside the colour field of the category form, shown when the category's colour differs from the one of the category it sits under. Sets the colour to that one
       */
      parentColor: 'ऊपरी श्रेणी का रंग इस्तेमाल करें',
      /**
       * Button inside the name field of the category form, shown when the user renamed one of the categories the wallet started with. Gives it back its default name, which then follows the app's language
       */
      defaultName: 'डिफ़ॉल्ट नाम इस्तेमाल करें',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'श्रेणी सहेजी नहीं जा सकी',
    },
    categoryTreeNode: {
      /**
       * Tooltip of the button on a row of the categories page that creates a category inside that one
       */
      create: 'उप-श्रेणी जोड़ें',
      /**
       * Tooltip of the lock shown in place of the delete button on a category the wallet needs, such as transfers or adjustments
       */
      needed: 'वॉलेट को इस श्रेणी की ज़रूरत है, इसलिए इसे हटाया नहीं जा सकता',
      /**
       * Tooltip of the lock shown in place of the delete button on a category holding, somewhere under it, a category the wallet needs
       */
      holdsNeeded:
        'इसके अंदर की एक श्रेणी वॉलेट को ज़रूरी है, इसलिए इसे हटाया नहीं जा सकता',
    },
    categoryChipIcon: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: 'नियोजित भुगतान से',
      /**
       * Screen reader text on a record that is someone's share of a record split with them. Sighted users only see an icon
       */
      share: 'बाँटे गए रिकॉर्ड का हिस्सा',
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
      /**
       * Hint below the icons found by a search, also shown alone when none matched. It suggests searching generic and alternative words. In the translations, keep the examples in English, as the icons can only be searched for in English
       */
      broader:
        'जो चाहिए वह नहीं मिला? सामान्य और दूसरे शब्द आज़माएँ (photo instead of picture, bowl instead of food)',
    },
    budgetItem: {
      /**
       * What a budget spent or received in its current period, against what it expects. {spent} and {amount} are amounts
       */
      spent: '{amount} में से {spent}',
      /**
       * Days left in the budget's current period. {n} is the number of days
       */
      daysLeft: 'आख़िरी दिन | {n} दिन बाकी',
      /**
       * Shown in place of the days left by a budget whose first period is yet to come. {date} is its start
       */
      startsOn: '{date} से शुरू',
      /**
       * Shown in place of the days left by a budget whose last period is over. {date} is its end
       */
      endedOn: '{date} को समाप्त',
      /**
       * Badge on a budget whose periods carry what they leave or overspend into the next ones
       */
      rollsOver: 'आगे बढ़ता है',
      /**
       * Shown in place of the days left when the user looks at a past period of a budget that goes on
       */
      past: 'पिछली अवधि',
      /**
       * Shown under the progress of an expense budget that spent more than it expects. {amount} is how much more
       */
      over: '{amount} ज़्यादा',
      /**
       * Shown under the progress of a budget that hasn't reached what it expects. {amount} is how much is missing
       */
      left: '{amount} बाकी',
      /**
       * Shown under the progress of an income budget that received more than it expects. {amount} is how much more
       */
      extra: '{amount} अधिक',
    },
    budgetFormModal: {
      kinds: {
        /**
         * Tab of the budget form for a budget counting expenses, and option of the budgets page's filter that leaves only those budgets
         */
        expense: 'खर्च',
        /**
         * Tab of the budget form for a budget counting income, and option of the budgets page's filter that leaves only those budgets
         */
        income: 'आय',
      },
      /**
       * Label of the field naming the budget
       */
      name: 'नाम',
      /**
       * Help of the name field, which may stay empty
       */
      nameHelp: 'वैकल्पिक, न हो तो श्रेणी का नाम या लेबल',
      /**
       * Label of the field holding what the budget expects in each period
       */
      amount: 'हर अवधि की राशि',
      /**
       * Help of the amounts of the budget, listed with the period each one starts from
       */
      amountHelp: 'हर राशि अपनी अवधि से अगली तक लागू रहती है',
      /**
       * Switch making what a budget's period leaves or overspends add to, or take from, the periods after it
       */
      rollover: 'आगे बढ़ाएँ',
      /**
       * Help of the switch making what a budget's period leaves or overspends carry into the periods after it, until the next amount starts
       */
      rolloverHelp:
        'किसी अवधि में बची या ज़्यादा खर्च हुई राशि अगली राशि तय होने तक आगे की अवधियों में जुड़ती या घटती है',
      /**
       * Period an amount applies from. {date} is the start of that period
       */
      from: '{date} से',
      /**
       * Accessible name of the field choosing the period a new amount applies from
       */
      period: 'पहली अवधि',
      /**
       * Button inside an amount that fills it with what the matching records came to per period while that amount applies, over the last 12 months at most
       */
      average: 'मेल खाते रिकॉर्ड के औसत से भरें',
      /**
       * Button removing one amount. The amount before it then applies until the next one
       */
      deleteAmount: 'राशि हटाएँ',
      /**
       * Button adding an amount that applies from a period the user picks
       */
      addAmount: 'राशि जोड़ें',
      /**
       * Label of the field choosing the category the budget counts
       */
      category: 'श्रेणी',
      /**
       * Choice of the category field that counts records of every category
       */
      anyCategory: 'कोई भी श्रेणी',
      /**
       * Help of the labels field
       */
      labelsHelp: 'उनमें से कम से कम एक वाले रिकॉर्ड गिनता है',
      /**
       * Label of the field holding the start of the budget's first period
       */
      start: 'शुरू',
      /**
       * Label of the field choosing how long each period of the budget lasts
       */
      repeats: 'अवधि',
      /**
       * Choice of the period field for a budget with a single period, from its start to its end, such as a trip
       */
      once: 'एक बार, अंतिम तारीख़ तक',
      periods: {
        /**
         * Choice of the period field. {n} is the number of days each period lasts
         */
        daily: 'हर दिन | हर {n} दिन',
        /**
         * Choice of the period field. {n} is the number of weeks each period lasts
         */
        weekly: 'हर हफ़्ते | हर {n} हफ़्ते',
        /**
         * Choice of the period field. {n} is the number of months each period lasts
         */
        monthly: 'हर महीने | हर {n} महीने',
        /**
         * Choice of the period field. {n} is the number of years each period lasts
         */
        yearly: 'हर साल | हर {n} साल',
      },
      /**
       * Accessible name of the field beside the period, holding how many days, weeks, months or years each period lasts
       */
      interval: 'अवधि की लंबाई',
      /**
       * Label of the field holding the day the budget stops, excluded
       */
      end: 'अंत',
      /**
       * Error of the end field when it is not after the start
       */
      endBeforeStart: 'शुरू के बाद की तारीख़ होनी चाहिए',
      /**
       * Label of the field holding the amount prefilled on the records added from the budget
       */
      recordValue: 'हर रिकॉर्ड की राशि',
      /**
       * Help of the amount per record field
       */
      recordValueHelp: 'बजट से जोड़े रिकॉर्ड में पहले से भरी रहती है',
      /**
       * Error toast shown when the budget could not be saved
       */
      failed: 'बजट सहेजा नहीं जा सका',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'श्रेणी "{name}" हटाएँ?',
      /**
       * Shown in the delete modal above the list of the category's sub-categories, which are deleted with it
       */
      branch: 'इसकी उप-श्रेणियाँ भी हट जाएँगी:',
      /**
       * Label of the field choosing where the records of the deleted category and its sub-categories go, when they hold records but no planned payment. {n} is the number of records
       */
      movingRecords:
        'इसका रिकॉर्ड यहाँ ले जाएँ | इसके {n} रिकॉर्ड यहाँ ले जाएँ',
      /**
       * Label of the field choosing where the planned payments of the deleted category and its sub-categories go, when they hold planned payments but no record. {n} is the number of planned payments
       */
      movingPlanned:
        'इसका नियोजित भुगतान यहाँ ले जाएँ | इसके {n} नियोजित भुगतान यहाँ ले जाएँ',
      /**
       * Label of the field choosing where the budgets of the deleted category and its sub-categories go, when they hold budgets but no record or planned payment. {n} is the number of budgets
       */
      movingBudgets: 'इसका बजट यहाँ ले जाएँ | इसके {n} बजट यहाँ ले जाएँ',
      /**
       * Label of the field choosing where the contents of the deleted category and its sub-categories go, when they hold several kinds of things. {contents} is a list of `records`, `planned` and `budgets`, such as "3 records and 1 budget"
       */
      movingSeveral: 'इसके {contents} यहाँ ले जाएँ',
      /**
       * Number of records, inserted into `movingSeveral`. {n} is the number
       */
      records: '{n} रिकॉर्ड | {n} रिकॉर्ड',
      /**
       * Number of planned payments, inserted into `movingSeveral`. {n} is the number
       */
      planned: '{n} नियोजित भुगतान | {n} नियोजित भुगतान',
      /**
       * Number of budgets, inserted into `movingSeveral`. {n} is the number
       */
      budgets: '{n} बजट | {n} बजट',
      /**
       * Title of the list choosing which category the records, planned payments and budgets move to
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
      tip: {
        /**
         * Title of the tip on the button creating an account, shown while the wallet has none
         */
        title: 'अपना पहला खाता बनाएँ',
        /**
         * Text of the tip on the button creating an account, saying what an account is
         */
        body: 'खाता वह जगह है जहाँ आपका पैसा रहता है, जैसे बैंक खाता, कार्ड या नकद। रिकॉर्ड के लिए यह ज़रूरी है।',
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
      /**
       * Title of the question shown when the user closes, without saving, the record form the iPhone app filled from an Apple Pay payment
       */
      paymentClosedTitle: 'यह लेन-देन बाद में दर्ज करें?',
      /**
       * Body of the question shown when the user closes, without saving, the record form filled from an Apple Pay payment
       */
      paymentClosedDescription:
        '"बाद में" चुनने पर यह Apple Pay लेन-देन ऐप खोलने पर फिर दिखेगा। "छोड़ दें" इसे हमेशा के लिए हटा देता है।',
      /**
       * Button keeping the Apple Pay payment, to offer it again the next time the app opens
       */
      later: 'बाद में',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'खाते',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's categories
       */
      categories: 'श्रेणियाँ',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's labels
       */
      labels: 'लेबल',
      /**
       * Accessible name of the tabs narrowing the records to income, expenses or transfers
       */
      kind: 'रिकॉर्ड का प्रकार',
      kinds: {
        /**
         * Tab showing every kind of record
         */
        all: 'सभी',
        /**
         * Tab showing only the records bringing money in, transfers left out
         */
        income: 'आय',
        /**
         * Tab showing only the records taking money out, transfers left out
         */
        expense: 'खर्च',
        /**
         * Tab showing only the transfers, between the wallet's accounts or with the outside
         */
        transfer: 'ट्रांसफ़र',
      },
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
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: '{currency} इस्तेमाल करें',
      /**
       * Tooltip and accessible name of the button next to the currency picker, shown when the chosen currency is a custom one. It opens a modal to rename it or change its decimals
       */
      edit: 'मुद्रा संपादित करें',
    },
    currencyModal: {
      /**
       * Option of the decimals field in the custom currency modal, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals: '{count} दशमलव | {count} दशमलव',
      /**
       * Label of the field in the custom currency modal setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'दशमलव',
      /**
       * Message under the fields of the custom currency modal, when the wallet already uses that currency. The currency's name before the edit is interpolated as {currency}
       */
      shared: 'इस वॉलेट की {currency} वाली हर चीज़ पर लागू होता है',
      /**
       * Error under the name field of the custom currency modal, when the name is a currency the wallet already uses or a standard one. The typed name is interpolated as {currency}
       */
      exists: '{currency} पहले से मौजूद है। इसे सूची से चुनें',
      /**
       * Title of the modal adding a currency that isn't in the list, such as a cryptocurrency or loyalty points, or renaming one
       */
      title: 'कस्टम मुद्रा',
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
       * Offer shown after the user edited a transfer whose other side is in their wallet {wallet}, when that side now has another date or amount. Accepting gives it the date, and the amount when both accounts have the same currency
       */
      matchPeer: '"{wallet}" में दूसरा हिस्सा भी इसके मुताबिक बदलें?',
      /**
       * Button accepting the offer to update the other side of a transfer in another wallet
       */
      acceptMatchPeer: 'बदलें',
      /**
       * Offer shown after the user deleted a transfer whose other side is in their wallet {wallet}, or sent it somewhere else. Accepting deletes that other side
       */
      deletePeer: '"{wallet}" में दूसरा हिस्सा भी हटाएँ?',
      /**
       * Button accepting the offer to delete the other side of a transfer in another wallet
       */
      acceptDeletePeer: 'हटाएँ',
      /**
       * Button dismissing the offer to update or delete the other side of a transfer in another wallet
       */
      declinePeer: 'रहने दें',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'किराना लिमिटेड',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'महीने का किराना',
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
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'यह शुरुआती तारीख़ इस्तेमाल नहीं हो सकती',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        'शुरुआती तारीख़ बदलने पर उसके बाद के हर भुगतान की दोबारा योजना बनती है, इसलिए वह दर्ज हो चुके आख़िरी भुगतान के बाद की होनी चाहिए। जो दर्ज हो चुका है, उसमें कुछ नहीं बदलता।',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'नियोजित भुगतान संपादित करें',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'यह भुगतान रिकॉर्ड करें',
      /**
       * Title of the form, and label of the button opening it, when the next payment of a planned payment that validates itself is turned into a record before its date
       */
      validateEarly: 'यह भुगतान पहले दर्ज करें',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'यह तारीख़ बीत चुकी है',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        'आपकी चुनी तारीख़ बीत चुकी है, इसलिए यह नियोजित न होकर सामान्य प्रविष्टि के रूप में दर्ज होगा। तारीख़ बदलने के लिए रद्द करें।',
      /**
       * Title of the modal shown when an entry added from a budget is dated outside that budget, so the budget doesn't count it
       */
      outsideBudgetTitle: 'बजट से बाहर',
      /**
       * Paragraph of the modal shown when an entry added from a budget is dated outside that budget
       */
      outsideBudgetWarning:
        'आपकी चुनी तारीख़ बजट शुरू होने से पहले या उसके ख़त्म होने के बाद है, इसलिए बजट इस प्रविष्टि को नहीं गिनेगा। तारीख़ बदलने के लिए रद्द करें।',
      /**
       * Title of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureTitle: 'यह तारीख़ भविष्य में है',
      /**
       * Paragraph of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureWarning:
        'आपकी चुनी तारीख़ भविष्य में है, इसलिए यह रिकॉर्ड न होकर नियोजित भुगतान होगा। तारीख़ बदलने के लिए रद्द करें।',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'यह नियोजित भुगतान इस वॉलेट वाले हर डिवाइस पर हटा दिया जाएगा। इससे दर्ज हो चुकी प्रविष्टियाँ रखी जाएँगी।',
      /**
       * Label of the button deleting a planned payment, and title of the modal confirming it
       */
      deletePlanned: 'नियोजित भुगतान हटाएँ',
      /**
       * Title of the error notification shown when the planned payment could not be deleted
       */
      deletePlannedFailed: 'नियोजित भुगतान हटाया नहीं जा सका',
      /**
       * Tooltip of the disabled button moving part of a record to another category, when the record is a transfer or on a debt, or when it has no amount left to move
       */
      movePartBlocked: 'कुछ भी नहीं ले जाया जा सकता',
      /**
       * Title of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardTitle: 'बिना सहेजे बंद करें?',
      /**
       * Body of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardWarning:
        'आपने इस रिकॉर्ड का एक हिस्सा दूसरी श्रेणी में डाला है, जिससे इसकी राशि घट गई है। बिना सहेजे बंद करने पर यह बदलाव खो जाएगा और रिकॉर्ड की मूल राशि बनी रहेगी।',
      /**
       * Button of the confirmation that closes it and returns to the record form
       */
      keepEditing: 'संपादन जारी रखें',
    },
    recordMovePartModal: {
      /**
       * Hint of the amount to move: the field also takes a calculation with + - * and /, and shows its result. Keep the example as it is
       */
      calculate: 'आप हिसाब भी कर सकते हैं, जैसे 4.5+12',
      /**
       * Title of the modal moving part of the amount of a record to another category, and label of the button opening it
       */
      title: 'हिस्सा दूसरी श्रेणी में ले जाएँ',
      /**
       * Description of the modal moving part of the amount of a record to another category
       */
      description:
        'सहेजने पर यह हिस्सा उसी तारीख़, खाते और प्राप्तकर्ता के साथ एक अलग रिकॉर्ड बन जाता है।',
      /**
       * Under the amount field, while it holds no amount that can move. {amount} is the amount the moved part has to stay below
       */
      limit: '{amount} से कम',
      /**
       * Under the amount field. {amount} is what stays on the record once the part has moved
       */
      rest: 'इस रिकॉर्ड में {amount} रहेंगे',
      /**
       * Button moving the part to the category
       */
      move: 'ले जाएँ',
      tip: {
        /**
         * Title of the tip shown the first time the user opens the modal
         */
        title: 'ले जाएँ या बाँटें?',
        /**
         * Text of the tip, telling moving a part apart from sharing a payment with other people. {split} is the label of the record form's button for the latter, `recordShares.add`
         */
        body: 'जब इस रिकॉर्ड का कुछ हिस्सा किसी और श्रेणी में होना चाहिए, जैसे साथ खरीदे गए मोज़े और किराना, तो उसे ले जाएँ। अगर खर्च किसी के साथ साझा है, तो इसे बंद करें और रिकॉर्ड में "{split}" इस्तेमाल करें।',
      },
    },
    recordFormKinds: {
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
        /**
         * Option of the record form field choosing the kind of record, for an entry on a debt whose amount is fixed to bring the debt back to zero
         */
        settle: 'चुकता करें',
      },
    },
    recordFormAmounts: {
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'प्राप्त राशि',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'विनिमय दर',
      /**
       * Tooltip of the amount of the other side of a transfer to another of the user's wallets, named {wallet}, when the user clicks it. That amount can only be changed in that wallet
       */
      peerAmount: '"{wallet}" में यह राशि बदलें',
    },
    recordFormSides: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'इस खाते से',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'इस खाते में',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: 'ट्रांसफ़र का दूसरा पक्ष होना चाहिए',
      /**
       * Message shown under the second side of a transfer when neither side is an account of the wallet the form is open in, such as Outside and an account of another wallet
       */
      noWalletSide: 'एक पक्ष इस वॉलेट का खाता होना चाहिए',
      /**
       * Message shown under a side of a transfer when the user picks an account of the wallet that holds the transfer's other side, while that side hasn't downloaded to this device
       */
      peerNotLoaded:
        'इस वॉलेट में दूसरा हिस्सा अभी डाउनलोड नहीं हुआ है, ऑनलाइन होने पर फिर कोशिश करें',
      /**
       * Message shown under the second side of a transfer that would become a planned payment, when one side is an account of another wallet
       */
      plannedOtherWallet:
        'नियोजित ट्रांसफ़र अभी दूसरे वॉलेट के साथ नहीं हो सकता',
      /**
       * Label above the account a transfer takes money from, when that account is in another of the user's wallets, named {wallet}
       */
      fromWallet: '{wallet} से',
      /**
       * Label above the account a transfer puts money into, when that account is in another of the user's wallets, named {wallet}
       */
      toWallet: '"{wallet}" में',
    },
    recordFormSchedule: {
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'तारीख़ और समय',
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
      autoValidateTip: {
        /**
         * Title of the tip on the auto validate checkbox, shown the first time the user makes a record recurring
         */
        title: 'स्वतः सत्यापित करें',
        /**
         * Text of the tip on the auto validate checkbox. Validating a payment turns it into a record
         */
        body: 'चुने बिना, हर भुगतान को आप खुद रिकॉर्ड करते हैं। चुनने पर, तारीख़ बीतते ही हर भुगतान अपने आप रिकॉर्ड बन जाता है। दोनों में, आप किसी भुगतान को पहले भी रिकॉर्ड कर सकते हैं, या स्वतः रिकॉर्ड हुए भुगतान को संपादित कर सकते हैं।',
      },
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'शुरू होने की तारीख़ और समय',
      /**
       * Label of the field holding when a one-time planned payment is due, as long as no recurrence is chosen
       */
      futureDate: 'भविष्य की तारीख़ और समय',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp:
        'नई शुरुआती तारीख़ दर्ज हो चुके हर भुगतान के बाद की होनी चाहिए',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'अमान्य तारीख़ और समय',
    },
    recordFormDebt: {
      /**
       * Label of the button that books the entry on a debt, as money lent to or borrowed from someone, and title of the modal listing the debts to pick from
       */
      linkDebt: 'उधार दें/लें',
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
    },
    recordShares: {
      /**
       * Label of the list of people a record is split with, each owing part of it or having paid part of it
       */
      title: 'किसके साथ बाँटें',
      /**
       * Button in the person picker creating a new debt with the name typed in the search, interpolated as {payee}
       */
      createDebt: '{payee} के साथ नया उधार',
      /**
       * Accessible name of the amount of a share. Its placeholder is the currency code
       */
      amount: 'राशि',
      /**
       * Option of a share where the person owes the user that amount, as they paid it for them
       */
      owesMe: 'मुझे लेना है',
      /**
       * Option of a share where the user owes the person that amount, as they paid it for the user
       */
      iOwe: 'मुझे देना है',
      /**
       * Button at the bottom of the person picker of a split share, which removes the share
       */
      remove: 'हिस्सा हटाएँ',
      /**
       * Line under the shares giving the part of the total that is the user's own, interpolated as {amount}
       */
      part: 'आपका हिस्सा: {amount}',
      /**
       * Button beside the user's part giving every share and the user's part the same amount
       */
      splitEvenly: 'बराबर बाँटें',
      /**
       * Tooltip of the button splitting the total evenly. Warns that it replaces the amount of every share
       */
      splitEvenlyTooltip: 'आप सहित सबको कुल का बराबर हिस्सा दें',
      /**
       * Button adding a person to share the record with
       */
      add: 'बाँटें',
      /**
       * Short error beside the title of the shares when one has no person or no amount above zero
       */
      incomplete: 'व्यक्ति या राशि बाकी',
      /**
       * Short error beside the title of the shares when two of them are with the same person
       */
      twice: 'एक ही व्यक्ति दो बार',
      /**
       * Short error beside the title of the shares when what others owe the user is the whole amount or more, leaving the user no part
       */
      owedTooMuch: 'बाकी लोगों का हिस्सा ज़्यादा',
      /**
       * Short error beside the title of the shares when what others paid for the user is more than the amount
       */
      paidTooMuch: 'चुकाए गए हिस्से ज़्यादा',
      tip: {
        /**
         * Title of the tip shown once the user split a record with someone for the first time
         */
        title: 'रिकॉर्ड बाँटना',
        /**
         * Text of the tip on the shares of a record. "Owes me" and "I owe" are the two options of the select on each share
         */
        body: 'आपने दो दोस्तों के साथ डिनर के 90 दिए, और हर दोस्त पर आपका एक-तिहाई बाकी है: 90 का एक खर्च दर्ज करें और हर दोस्त को "मुझे लेना है" के तहत 30 जोड़ें। श्रेणी में सिर्फ़ आपका हिस्सा गिना जाता है, और हर दोस्त का उधार बढ़ जाता है। "मुझे देना है" उलटी स्थिति के लिए है, जैसे कोई दोस्त आपके पिज़्ज़ा का भुगतान करे या कोई ख़रीद जिसका भुगतान आप बाद में पूरा करेंगे।',
      },
    },
    recordItem: {
      /**
       * Screen reader text before the full amount shown under a split record's own part, the amount a bank statement shows
       */
      total: 'पूरी राशि, बाँटने से पहले',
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
      /**
       * Badge on a planned payment whose payments become records on their own when their date passes. The user doesn't have to approve them
       */
      autoValidates: 'स्वतः सत्यापित',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'क्रमबद्ध करें',
      /**
       * Accessible name of the handle above the filter bar, which opens and closes the drawer holding the other filters
       */
      filters: 'फ़िल्टर',
      /**
       * Button at the end of the filter bar putting every filter but the span back to showing everything, the search included
       */
      clear: 'फ़िल्टर हटाएँ',
      /**
       * Tooltip of the button at the end of a search box that empties it
       */
      clearSearch: 'खोज हटाएँ',
      /**
       * Tooltip and accessible name of the button standing for the search and the clear button on a phone, while the span selector takes their room. Pressing it shows them again
       */
      more: 'खोज दिखाएँ और फ़िल्टर हटाएँ',
    },
    persistenceModal: {
      /**
       * Title of the modal shown after login or signup in the web app, before the app asks the browser to keep its data. Some browsers then ask the user whether to allow it
       */
      title: 'डेटा को बनाए रखना',
      /**
       * Text of the modal shown before the app asks the browser to keep its data
       */
      description:
        'डिस्क स्पेस कम होने पर आपका ब्राउज़र आपके वॉलेट हटा सकता है। इसे रोकने के लिए हम अब ब्राउज़र से आपका डेटा बनाए रखने का अनुरोध करेंगे। जारी रखें पर क्लिक करने पर कुछ ब्राउज़र आपसे अनुमति माँगेंगे।',
      /**
       * Button of the modal that closes it, after which the browser may ask its question
       */
      continue: 'जारी रखें',
    },
    databaseRescueModal: {
      /**
       * Title of the modal shown when this device couldn't update its local database to the app's new version. The app can't be used until the user resets it
       */
      title: 'लोकल डेटा अपडेट नहीं हो सका',
      /**
       * Text of the modal shown when this device couldn't update its local database to the app's new version
       */
      description:
        'यह डिवाइस अपना लोकल डेटा ऐप के इस वर्शन तक अपडेट नहीं कर सका। आपका डेटा सुरक्षित है, पर ऐप उसे तभी इस्तेमाल कर पाएगा जब आप उसे रीसेट करेंगे।',
      /**
       * Text of the modal shown when this device couldn't update its local database, saying what to do. The reset button stays disabled until the user downloaded the backup
       */
      steps:
        'पहले बैकअप डाउनलोड करें, फिर रीसेट करें। सर्वर पर रखे वॉलेट दोबारा डाउनलोड होंगे, और जो वहाँ नहीं हैं, उन्हें बैकअप से रिस्टोर करने का विकल्प ऐप देगा। जो बदलाव अभी अपलोड नहीं हुए थे, वे सिर्फ़ बैकअप में हैं।',
      /**
       * Text of the modal shown when this device couldn't update its local database and holds no wallets, so the user can reset without a backup. Replaces the two other texts
       */
      nothingToBackUp:
        'यह डिवाइस अपना लोकल डेटा ऐप के इस वर्शन तक अपडेट नहीं कर सका। इस पर बैकअप लेने के लिए कोई वॉलेट नहीं है, इसलिए आप इसका डेटा तुरंत रीसेट कर सकते हैं।',
      /**
       * Button opening the list of wallets to download one export file each from, before the user resets the local data. Shows a check once every wallet was downloaded
       */
      backUp: 'बैकअप डाउनलोड करें',
      /**
       * Button deleting the local data that couldn't be updated, then reloading the app
       */
      reset: 'लोकल डेटा रीसेट करें',
      /**
       * Title of the error shown when the backup couldn't be made. The user can still reset
       */
      backupFailed: 'बैकअप नहीं बन सका',
      /**
       * Title of the error shown when the local data couldn't be deleted, usually because the app is open in another tab
       */
      resetFailed:
        'रीसेट नहीं हो सका। ऐप के दूसरे टैब बंद करें और फिर कोशिश करें',
    },
    databaseRestoreModal: {
      /**
       * Title of the modal, or of the notification, shown after the local data was reset
       */
      title: 'लोकल डेटा रीसेट हो गया',
      /**
       * Text of the modal shown after the local data was reset, asking for the backup files to restore the wallets no account holds
       */
      description:
        'रीसेट हो गया। सिर्फ़ इसी डिवाइस पर रहे वॉलेट रिस्टोर करने के लिए अपनी डाउनलोड की हुई बैकअप फ़ाइलें चुनें। सर्वर पर रखे वॉलेट अपने आप दोबारा डाउनलोड होंगे।',
      /**
       * Text of the notification shown after the local data was reset, when the user is logged in and no wallet needs the backup
       */
      downloading: 'आपके वॉलेट सर्वर से दोबारा डाउनलोड हो रहे हैं।',
      /**
       * Button opening the file picker to choose the backup files
       */
      restore: 'बैकअप से रिस्टोर करें',
      /**
       * Button closing the modal without restoring anything. It doesn't show again
       */
      skip: 'छोड़ें',
      /**
       * Notification shown once the wallets were restored from the backup
       */
      restored: '{n} वॉलेट रिस्टोर हुआ | {n} वॉलेट रिस्टोर हुए',
      /**
       * Title of the error shown when restoring from the backup failed
       */
      failed: 'वॉलेट रिस्टोर नहीं हो सके',
    },
    unsupportedDeviceModal: {
      /**
       * Title of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      title: 'ऐप अचानक बंद हो गया',
      /**
       * Text of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      description:
        'हो सकता है कि आपने इसे बहुत जल्दी बंद कर दिया हो, या आपके डिवाइस में पर्याप्त मेमोरी न हो।',
      /**
       * Recommendation shown in the modal, below the text suggesting why the app closed. Firefox Mobile is the Android browser, which runs the web app on such phones
       */
      firefox:
        'अगर यह बार-बार होता है, तो हम Firefox Mobile में वेब ऐप इस्तेमाल करने की सलाह देते हैं।',
      /**
       * Button of the modal, in the Android app only, opening the web app in the phone's browser
       */
      openWebApp: 'वेब ऐप खोलें',
      /**
       * Button of the modal, loading the local database again
       */
      tryAgain: 'दोबारा आज़माएँ',
    },
    tipHost: {
      /**
       * Accessible name of the button closing a tip, which then never shows again
       */
      close: 'टिप बंद करें',
      /**
       * Button of every tip that stops showing tips until the user turns them back on in the settings
       */
      turnOff: 'टूर बंद करें',
      /**
       * Button of a tip with several steps, going back to the previous step
       */
      back: 'पीछे',
      /**
       * Button of a tip with several steps, going to the next step
       */
      next: 'आगे',
      /**
       * Button of the last step of a tip, closing it for good
       */
      gotIt: 'समझ गए',
      /**
       * Title of the toast shown after the user turned tips off
       */
      turnedOff: 'टूर बंद',
      /**
       * Text of the toast shown after the user turned tips off
       */
      turnedOffDescription:
        'आप इसे सेटिंग्स में दोबारा चालू या फिर से शुरू कर सकते हैं।',
    },
    paymentUnfiledModal: {
      /**
       * Title of the modal listing the Apple Pay payments the iPhone app could not record by itself, because the user did not pick an account for them in Shortcuts or the account is gone
       */
      title: 'Apple Pay लेन-देन',
      /**
       * Below the title of the modal listing the Apple Pay payments waiting for a wallet
       */
      description: 'दर्ज करने के लिए हर लेन-देन का वॉलेट चुनें।',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the list of wallets to record it in. Also the hidden name of that list
       */
      choose: 'वॉलेट चुनें',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the record form filled from it, when the user has a single wallet
       */
      record: 'रिकॉर्ड करें',
      /**
       * Title of the confirmation before dropping one Apple Pay payment of the list
       */
      discardTitle: 'यह लेन-देन छोड़ दें?',
      /**
       * Body of the confirmation before dropping one Apple Pay payment of the list
       */
      discardDescription: 'यह न दर्ज होगा, न दोबारा दिखेगा।',
      /**
       * Title of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeTitle: 'ये लेन-देन बाद में दर्ज करें?',
      /**
       * Body of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeDescription:
        '"बाद में" चुनने पर ये ऐप खोलने पर फिर दिखेंगे। "सभी छोड़ दें" इन्हें हमेशा के लिए हटा देता है।',
      /**
       * Button keeping every Apple Pay payment of the list, to list them again the next time the app opens
       */
      later: 'बाद में',
      /**
       * Button dropping every Apple Pay payment of the list for good
       */
      discardAll: 'सभी छोड़ दें',
      /**
       * In place of the merchant of an Apple Pay payment, when the bank did not give one
       */
      noMerchant: 'अज्ञात विक्रेता',
      /**
       * In place of the amount of an Apple Pay payment, when the bank did not give one
       */
      noAmount: 'राशि नहीं',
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
        'शॉर्टकट्स से Apple Pay लेन-देन naito Wallet में अपने आप दर्ज करें।',
      /**
       * Button opening the ready-made automation in the Shortcuts app, or the steps to create it by hand. Also the title of those steps
       */
      add: 'ऑटोमेशन जोड़ें',
      /**
       * Below the button adding the automation. Shortcuts adds every automation switched off
       */
      turnOn:
        'शॉर्टकट्स में देखें कि कौन से कार्ड इसे चलाएँ, फिर ऑटोमेशन चालू करें।',
      steps: {
        /**
         * First step of setting up the automation. Automation, Wallet and the + are named as in the Shortcuts app
         */
        trigger: 'शॉर्टकट्स में ऑटोमेशन खोलें, + पर टैप करें और वॉलेट चुनें।',
        /**
         * Second step. "Run Immediately" is named as in the Shortcuts app
         */
        cards: 'अपने कार्ड चुनें, तुरंत चलाएँ चुनें, फिर आगे पर टैप करें।',
        /**
         * Third step. "Add payment" and "Review payment" are the names of the app's actions in Shortcuts
         */
        action:
          'naito Wallet की कार्रवाई "Add payment" चुनें ताकि भुगतान चुपचाप दर्ज हो, या "Review payment" ताकि ऐप खुले और आप उसे सत्यापित करें।',
        /**
         * Fourth step. "Shortcut Input", Amount, Merchant and "Card or Pass" are named as in the Shortcuts app
         */
        fields:
          'राशि, विक्रेता और कार्ड को शॉर्टकट इनपुट की राशि, विक्रेता और कार्ड या पास पर सेट करें, और naito Wallet का खाता चुनें।',
      },
      /**
       * Button opening the Shortcuts app
       */
      open: 'शॉर्टकट्स खोलें',
    },
    settingsDemoWallets: {
      /**
       * Title of the settings section creating a demo wallet, a wallet of made-up data that stays on this device
       */
      title: 'डेमो वॉलेट',
      /**
       * Text of the settings section creating a demo wallet, a wallet of made-up data, above one button per kind of demo wallet
       */
      description:
        'काल्पनिक डेटा वाले वॉलेट से ऐप को आज़माएँ। यह इसी डिवाइस पर रहता है, और आप इसे कभी भी हटा सकते हैं।',
      /**
       * Tooltip of the button of a kind of demo wallet this device already has, since there can only be one of each
       */
      exists: 'यह डेमो वॉलेट आपके पास पहले से है',
    },
    settingsTips: {
      /**
       * Title of the settings section about the tips that explain the app the first time the user meets a feature
       */
      title: 'टूर',
      /**
       * Label of the switch turning every tip on or off
       */
      show: 'टूर दिखाएँ',
      /**
       * Button that shows again every tip the user already closed, and turns tips back on
       */
      showAgain: 'टूर फिर से शुरू करें',
      /**
       * Toast shown after the user asked to see every tip again. Each tip shows when the user next reaches what it explains
       */
      shownAgain: 'ऐप इस्तेमाल करते ही टूर फिर से शुरू होगा',
      /**
       * Title of the error toast shown when the tip settings could not be saved
       */
      failed: 'टिप की सेटिंग्स सहेजी नहीं जा सकीं',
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
        'यह डिवाइस एक वॉलेट की कुंजी बदल रहा है। अभी लॉग आउट करने से वह खराब हो जाएगी। वह तभी रिकवर हो सकती है जब आपके पास उस वॉलेट की पूरी कॉपी वाला कोई दूसरा भरोसेमंद डिवाइस हो।',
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
      /**
       * Badge next to the name of a demo wallet, a wallet of made-up data
       */
      demo: 'डेमो',
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'कुंजियाँ बदली जा रही हैं...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'कुंजी बदलना बीच में रुक गया',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'इस वॉलेट तक अब आपकी पहुँच नहीं है',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'कोई दूसरा डिवाइस कुंजियाँ बदल रहा है...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'ऐसे व्यक्ति ने साझा किया है जिसे आपने सत्यापित नहीं किया। इस्तेमाल के लिए उनका ग्रीटिंग लिंक खोलें',
        /**
         * Shown under the name of a wallet whose sharer replaced their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'साझा करने वाले ने अपनी कुंजियाँ बदल ली हैं। इस वॉलेट के लिए नए ग्रीटिंग लिंक से उनकी पहचान फिर सत्यापित करें',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because they replaced their own keys since it was shared with them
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
         * Tooltip of the link of a wallet whose key is being replaced, on this device or another. It can be opened again once the replacement is done
         */
        openRotating: 'कुंजियाँ बदल जाने पर यह वॉलेट खोला जा सकेगा',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'कुंजी बदलना अपने हाथ में लें',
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
    walletLeaveDemoModal: {
      /**
       * Title of the modal shown when the user leaves a demo wallet, a wallet of made-up data, for any other page
       */
      title: 'डेमो वॉलेट हटाएँ?',
      /**
       * Text of the modal shown when the user leaves a demo wallet, a wallet of made-up data, asking whether to delete it
       */
      body: 'आप डेमो वॉलेट छोड़ रहे हैं। आप इसे अभी हटा सकते हैं, और दोबारा ज़रूरत हो तो सेटिंग से नया बना सकते हैं।',
      /**
       * Button of the modal shown when the user leaves a demo wallet, keeping the demo wallet and going on to the page the user asked for
       */
      keep: 'रहने दें',
      /**
       * Title of the error toast shown when the demo wallet could not be deleted
       */
      failed: 'डेमो वॉलेट नहीं हट सका',
    },
    walletDemoModal: {
      /**
       * Title of the modal offering a demo wallet when the user creates their first wallet
       */
      title: 'पहले डेमो वॉलेट आज़माएँ?',
      /**
       * Text of the modal offering a demo wallet when the user creates their first wallet. A demo wallet is a wallet of made-up data, which stays on this device
       */
      body: 'कुछ लोगों को उदाहरणों से ऐप समझना आसान लगता है। डेमो वॉलेट में काल्पनिक खाते, रिकॉर्ड और बजट भरे होते हैं जो इसी डिवाइस पर रहते हैं, और आप इसे कभी भी हटा सकते हैं।',
      /**
       * Button of the modal offering a demo wallet, declining the demo and going on to create an empty wallet
       */
      decline: 'नहीं, खाली वॉलेट बनाएँ',
      /**
       * Toast shown after the user declined the demo wallet
       */
      declined: 'आप डेमो वॉलेट कभी भी सेटिंग से बना सकते हैं।',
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
      /**
       * Label of the field of the wallet creation form choosing which set of categories the new wallet starts with
       */
      template: 'श्रेणियाँ',
      /**
       * Under the categories field of the wallet creation form. The set can't be swapped for another once the wallet exists, only edited
       */
      templateDescription:
        'वॉलेट जिन श्रेणियों के साथ शुरू होता है। इन्हें बाद में बदला जा सकता है',
      /**
       * Shown in the categories field of the wallet creation form once a backup of a wallet is chosen, which brings its own categories
       */
      templateFromFile: 'फ़ाइल से',
      templates: {
        /**
         * Option of the categories field of the wallet creation form: categories for personal finances, such as groceries or rent
         */
        personal: 'निजी',
        /**
         * Option of the categories field of the wallet creation form: categories for a business, such as sales revenue or payroll
         */
        business: 'व्यवसाय',
        /**
         * Option of the categories field of the wallet creation form: only the few categories every wallet needs, such as transfers
         */
        empty: 'खाली',
      },
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'वॉलेट एक्सपोर्ट करें',
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'वॉलेट फ़ाइल',
          /**
           * Under the wallet file choice of the export modal
           */
          description: 'ऐसी फ़ाइल जिसे ऐप दोबारा इम्पोर्ट कर सकता है',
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
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows as CSV, saying what the file holds
         */
        filtered:
          'फ़ाइल में वे रिकॉर्ड होते हैं जो पेज दिखाता है, हर एक पंक्ति में, खाते, श्रेणी और लेबल के नाम के साथ।',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'फ़ाइल में वॉलेट की हर चीज़ होती है: हर रिकॉर्ड, नियोजित भुगतान, खाता, श्रेणी, लेबल और उधार।',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows, saying what the file holds
         */
        filtered:
          'फ़ाइल में वे रिकॉर्ड होते हैं जो पेज दिखाता है, और वह सब जिससे वे जुड़े हैं।',
      },
      elsewhere: {
        all: {
          /**
           * Line at the bottom of the export modal opened from the records page, which exports only the records the page shows. A link to the wallet list, which opens the export of the whole wallet, is interpolated as {page}
           */
          base: 'पूरा वॉलेट एक्सपोर्ट करने के लिए {page} पर जाएँ।',
          /**
           * Name of the link to the wallet list, interpolated at the bottom of the export modal
           */
          page: 'वॉलेट की सूची',
        },
        filtered: {
          /**
           * Line at the bottom of the export modal that exports the whole wallet. A link to the records page is interpolated as {page}
           */
          base: 'सिर्फ़ कुछ रिकॉर्ड एक्सपोर्ट करने के लिए उन्हें {page} पर फ़िल्टर करें और वहीं से एक्सपोर्ट करें।',
          /**
           * Name of the link to the records page, interpolated at the bottom of the export modal
           */
          page: 'रिकॉर्ड पेज',
        },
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
    importHistoryModal: {
      /**
       * Title of the modal confirming that the app forgets how the user set up past imports
       */
      title: 'इम्पोर्ट इतिहास भुला दें?',
      /**
       * Paragraph of the modal saying what forgetting the import history changes
       */
      description:
        'अगली बार जो फ़ाइलें इम्पोर्ट करेंगे, उन्हें फिर से सेट करना होगा। पहले इम्पोर्ट हो चुके रिकॉर्ड जैसे हैं वैसे रहेंगे।',
      /**
       * Label of the button confirming
       */
      forget: 'भुला दें',
      /**
       * Title of the error notification shown when the import history could not be forgotten
       */
      failed: 'इम्पोर्ट इतिहास भुलाया नहीं जा सका',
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
         * Title of the import modal while the user checks how we read the file, and answers what we couldn't detect
         */
        columns: 'आपकी फ़ाइल',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'मैपिंग',
        /**
         * Title of the import modal while the user turns on or off what the import does on its own, such as finding recurring payments
         */
        smart: 'स्मार्ट विकल्प',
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
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'शीट',
      /**
       * Shown on a step of the import modal when the app filled in the earlier steps from how the user set up a similar file before
       */
      skipped:
        'आप पहले भी ऐसी ही फ़ाइल इम्पोर्ट कर चुके हैं, इसलिए हमने पिछले चरण अपने आप भर दिए।',
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'श्रेणियाँ अपने आप चुनें',
      /**
       * Label of the switch that replaces the payee of each row by the name the wallet already uses for it, such as "Migros" for "MIGROS 4471"
       */
      walletPayees: 'अपने वॉलेट के प्राप्तकर्ता नाम इस्तेमाल करें',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: 'तारीख़ वाला एक कॉलम और राशि वाला एक कॉलम चुनें।',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'इम्पोर्ट किया खाता',
      /**
       * Shown when an account the import creates has a currency other than the wallet's, and the user hasn't given its exchange rate yet
       */
      needsRates: 'हर नई मुद्रा की विनिमय दर दें।',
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
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Warnings and Skipped are the names of tabs
       */
      rowsDescription:
        'चुनी गई हर पंक्ति इम्पोर्ट होगी। जिन पंक्तियों की श्रेणी हम नहीं चुन सके वे "अनुपस्थित" में जाएँगी, और आप उन्हें इम्पोर्ट के बाद ठीक कर सकते हैं। अजीब दिखने वाली पंक्तियों के लिए "चेतावनियाँ" और गलती से छूटी पंक्तियों के लिए "छोड़ी गई" देखें।',
    },
    importCheck: {
      /**
       * Heading above the questions about the file that we could not answer by reading it
       */
      questionsTitle: 'कुछ सवाल',
      which: {
        date: 'किस कॉलम में तारीख़ है?',
        amount: 'किस कॉलम में राशि है?',
      },
      /**
       * Placeholder of the field picking a column of the file
       */
      pickColumn: 'कॉलम चुनें',
      /**
       * Label of the field picking how the file writes dates. Each option shows a date of the file read that way
       */
      dateOrder: 'कौन सी तारीख़ सही है?',
      /**
       * Label of the field picking which mark separates the cents in the file's amounts. Each option shows an amount of the file read that way
       */
      decimal: 'कौन सी राशि सही है?',
      /**
       * Heading above the first rows of the file, shown as the file writes them
       */
      previewTitle: 'पूर्वावलोकन',
      /**
       * Under the heading of the preview, saying it shows only the first rows of the file, so the user can tell the file holds what they expect. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewDescription:
        'आपकी फ़ाइल की पहली {count} पंक्ति, यह जाँचने के लिए कि उसमें वही है जिसकी आपको उम्मीद है। | आपकी फ़ाइल की पहली {count} पंक्तियाँ, यह जाँचने के लिए कि उनमें वही है जिसकी आपको उम्मीद है।',
      /**
       * Under the heading of the preview when the file has no more rows than the preview shows, so it lists all of them. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewAll:
        'आपकी फ़ाइल की {count} पंक्ति, यह जाँचने के लिए कि उसमें वही है जिसकी आपको उम्मीद है। | आपकी फ़ाइल की सभी {count} पंक्तियाँ, यह जाँचने के लिए कि उनमें वही है जिसकी आपको उम्मीद है।',
      /**
       * Button showing every setting of how we read the file: the sheet, the header row, the formats and what each column holds
       */
      advanced: 'विस्तृत',
    },
    importColumns: {
      /**
       * Label of the switch that offers every kind of content for each column, not only those its values look like
       */
      allRoles: 'हर कॉलम प्रकार दिखाएँ',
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
        transfer: 'ट्रांसफ़र',
        pending: 'लंबित',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'पार्सिंग',
      /**
       * Label of the number field saying how many rows at the top of the file come before the records, such as a title and the row naming the columns
       */
      header: 'छोड़ने वाली पंक्तियाँ',
      /**
       * Under the input of the number field saying how many rows at the top of the file come before the records
       */
      headerDescription:
        'आपकी फ़ाइल के ऊपर कितनी पंक्तियाँ रिकॉर्ड नहीं हैं। उनमें से आख़िरी कॉलम के नाम बताती है। अगर आपकी फ़ाइल रिकॉर्ड से शुरू होती है तो 0 रखें।',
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
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'हमने आपकी फ़ाइल के तत्वों को आपके वॉलेट से मिलाया है। जो मेल गलत लगे उसे बदल दें।',
      /**
       * Heading of the column listing the accounts, categories and labels as the file names them
       */
      inFile: 'आपकी फ़ाइल में',
      /**
       * Heading of the column listing what each value of the file becomes in the wallet
       */
      inWallet: 'आपके वॉलेट में',
      /**
       * Heading of the exchange rates of the currencies new to the wallet, which the accounts the import creates hold
       */
      ratesTitle: 'विनिमय दरें',
      /**
       * Under the heading of the exchange rates
       */
      ratesDescription:
        'इन खातों में एक ऐसी मुद्रा है जो आपके वॉलेट के लिए नई है। उसका मूल्य अपनी मुख्य मुद्रा में दें, ताकि कुल योग मिलें।',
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
    importRecurring: {
      /**
       * Label of the switch that turns the recurring payments found in the file into planned payments
       */
      label: 'आवर्ती भुगतान पहचानें',
      /**
       * Button opening the list of recurring payments found, when all are kept. The number found is interpolated as {n}
       */
      detected: '{n} मिला | {n} मिले',
      /**
       * Button opening the list of recurring payments found, when the user left some out. The number kept is interpolated as {selected}, the number found as {n}
       */
      selected: '{selected}/{n} चुना गया | {selected}/{n} चुने गए',
      /**
       * Title of the picker listing every recurring payment found, where the user picks those to keep
       */
      title: 'आवर्ती भुगतान',
    },
    importRecurringRow: {
      /**
       * Under a recurring payment found, in place of how often it repeats, when the user turned off the option: its payments are imported as records, without a planned payment
       */
      individual: 'अलग-अलग रिकॉर्ड',
      /**
       * Under a recurring payment found, how many payments it holds, interpolated as {n}, and the date of the first one as {date}
       */
      payments: '{date} से {n} भुगतान | {date} से {n} भुगतान',
    },
    importRows: {
      tabs: {
        toImport: 'इम्पोर्ट होने वाली',
        warnings: 'चेतावनियाँ',
        skipped: 'छोड़ी गई',
      },
      hints: {
        toImport:
          'हमने आपके पुराने रिकॉर्ड और कीवर्ड से श्रेणियाँ चुनी हैं। जो गलत लगे उसे बदल दें।',
        warnings:
          'हर पंक्ति का कारण देखें, और जिन्हें इम्पोर्ट नहीं करना उन्हें हटा दें।',
        skipped: 'जो चाहिए उन्हें जोड़ें, अपठनीय पंक्तियों को छोड़कर।',
      },
      empty: {
        toImport: 'कोई पंक्ति इम्पोर्ट नहीं होगी।',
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
       * Badge on a row paying an existing planned payment, whose name is interpolated as {planned}. Importing it confirms that payment
       */
      validates: '{planned} का भुगतान',
      /**
       * Under a row paying a one-time planned payment, such as a pending card payment, at another amount, followed by the amount the planned payment or its record had. The row stays unchecked so the user picks which amount to keep
       */
      changedFrom: 'राशि पहले यह थी:',
      /**
       * Badge on a row the bank has yet to book, such as a card payment it only reserved. It is imported as a planned payment that waits until the bank books it
       */
      pending: 'लंबित',
      /**
       * Badge on a row that is one payment of a recurring payment the import found. It is imported as a record linked to a new planned payment
       */
      recurring: 'आवर्ती',
      /**
       * Under a row that may duplicate an existing record, followed by that record's amount. The record's date is interpolated as {date}, its payee or description as {text}
       */
      duplicateOf: '{date} जैसा: {text}',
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
       * Title of the modal that shares a wallet with known users, where the name of the wallet is interpolated as {name}
       */
      title: '"{name}" साझा करें',
      /**
       * Shown in place of the list of people a wallet is shared with, when the owner shared it with nobody
       */
      empty: 'किसी के साथ साझा नहीं',
      /**
       * Button under the list of people a wallet is shared with, shown when every known user of the current user already has access or they have none. Opens the page where they add one
       */
      addPeer: 'नया यूज़र सत्यापित करें',
      /**
       * Button of the share modal that gives the wallet a new key, opening a modal where the owner confirms who keeps access. Used when an API key reaching the wallet leaked
       */
      rotate: 'कुंजी बदलें',
      /**
       * Tooltip of the button that gives the wallet a new key
       */
      rotateTooltip:
        'वॉलेट को नई कुंजी दें, जैसे किसी API कुंजी के लीक होने पर',
      /**
       * Button under the list of people the wallet is shared with, opening a form to share it with one more known user
       */
      add: 'ज्ञात यूज़र के साथ साझा करें',
      /**
       * Tooltip of the icon button that takes the access of a known user to the wallet away
       */
      revoke: 'पहुँच हटाएँ',
      /**
       * Notification shown once the owner changed the access level of a known user in the list, where the nickname of the known user is interpolated as {nickname} and the new access level, worded as general.accessLevel, as {level}
       */
      levelChanged: '{nickname}: पहुँच "{level}" पर सेट',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'साझा नहीं हो सका',
    },
    walletShareFormModal: {
      /**
       * Title of the modal sharing a wallet with one more known user
       */
      title: 'ज्ञात यूज़र के साथ साझा करें',
      /**
       * Placeholder of the selector naming the known user to share the wallet with, and title of its list. It only lists known users who don't have access yet
       */
      peer: 'ज्ञात यूज़र चुनें',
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
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user who replaced their keys, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: '{nickname} के साथ फिर साझा करें',
      /**
       * Paragraph of the access modal opened by replacing a wallet's key, where the name of the wallet is interpolated as {name}
       */
      rotating:
        '"{name}" को नई कुंजी मिलेगी, ताकि लीक हुई API कुंजी अब से आपके जोड़े डेटा को न पढ़ सके। इस तक पहुँचने वाली आपकी API कुंजियाँ इसकी पहुँच खो देंगी। जिन्हें आप अनचेक करेंगे उनकी पहुँच चली जाएगी।',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when they give the wallet a new key, and label of its button that confirms it
       */
      rotate: 'कुंजी बदलें',
      /**
       * Tooltip of the button that confirms giving the wallet a new key
       */
      rotateTooltip: 'चेक किए हर व्यक्ति के लिए वॉलेट को नई कुंजी दें',
      /**
       * Title of the error notification shown when the wallet's key could not be replaced
       */
      failedRotate: 'कुंजी बदली नहीं जा सकी',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'जिन्हें आप अनचेक करेंगे उनकी "{name}" तक पहुँच चली जाएगी, और उसे नई कुंजी मिलेगी। उनके डिवाइस पर पहले से मौजूद कॉपी उनके पास रहेगी और उन्हें आगे कोई बदलाव नहीं मिलेगा।',
      /**
       * Paragraph of the access modal opened by revoking the only person a wallet is shared with, where the name of the wallet is interpolated as {name} and the name the user gave that person as {nickname}
       */
      revokingOne:
        '"{nickname}" की "{name}" तक पहुँच चली जाएगी, और उसे नई कुंजी मिलेगी। उनके डिवाइस पर पहले से मौजूद कॉपी उनके पास रहेगी और उन्हें आगे कोई बदलाव नहीं मिलेगा।',
      /**
       * Paragraph of the access modal opened by sharing again with a known user who replaced their keys since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        '{nickname} ने पिछली पहुँच के बाद अपनी कुंजियाँ बदल ली हैं, इसलिए "{name}" को नई कुंजी मिलेगी। जिन्हें आप अनचेक करेंगे उनकी इस तक पहुँच चली जाएगी।',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'पहुँच रखने वाले हर व्यक्ति का वर्शन और सत्यापन की तारीख़ जाँचें। अगर किसी का वर्शन वह नहीं है जो आपने सत्यापित किया था, तो रद्द करें और ग्रीटिंग लिंक से उन्हें फिर सत्यापित करें। {more}',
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
      title: 'कुंजी बदलना अपने हाथ में लें?',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro:
        'किसी दूसरे डिवाइस ने "{name}" को नई कुंजी देना शुरू किया था और पूरा नहीं किया।',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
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
      takeOverTooltip: 'इस डिवाइस के पास मौजूद डेटा से कुंजी बदलें',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'कुंजी बदलना अपने हाथ में नहीं लिया जा सका',
    },
    shareAccessLevel: {
      /**
       * Accessible name of the field choosing whether a known user can view or edit a wallet. Also read by screen readers as the title of its list of options on a touch screen
       */
      label: 'पहुँच स्तर',
    },
    pendingUploads: {
      /**
       * Shown while a long change, such as a password change or a key replacement, waits for this device's changes to upload. The number of changes still waiting is interpolated as {count}
       */
      count:
        '{count} बदलाव अपलोड होने के इंतज़ार में | {count} बदलाव अपलोड होने के इंतज़ार में',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user who replaced their keys since the current user verified them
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
       * Badge showing the version of a known user, a number that counts up each time the current user verifies them again
       */
      version: 'वर्शन {version}',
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
      versionTip: {
        /**
         * Title of the tip on the version badge of a known user, shown the first time the user sees someone they verified
         */
        title: 'सत्यापन वर्शन',
        /**
         * Text of the tip on the version badge of a known user. Reverifying is checking again the identity of someone who replaced their keys. A link to the documentation follows
         */
        body: 'यह संख्या हर बार इस यूज़र को दोबारा सत्यापित करने पर बढ़ती है। कभी घटे तो उनके साथ साझा न करें, क्योंकि इसका मतलब कुछ गड़बड़ है।',
      },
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
        '"{nickname}" के साथ साझा किए हर वॉलेट को पहले नई कुंजी मिलती है, ताकि उन्हें भूलने से पहले उनकी पहुँच खत्म हो जाए। उनके डिवाइस पर पहले से मौजूद कॉपी उनके पास रहती है और उन्हें आगे कोई बदलाव नहीं मिलता।',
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
      rotating: '"{name}" की कुंजी बदली जा रही है, {total} में से {current}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '"{name}" को इस डिवाइस से हटाया जा रहा है',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '"{nickname}" को भूला जा रहा है',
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
        'ये वॉलेट अब भी "{nickname}" की पुरानी कुंजियों से साझा हैं, जिन्हें उनका पुराना पासवर्ड रखने वाला कोई भी खोल सकता है। हर एक को नई कुंजी मिलेगी, उन सबके लिए जिन्हें आप चिह्नित रखेंगे, "{nickname}" समेत।',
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
      rotating: '"{name}" की कुंजी बदली जा रही है, {total} में से {current}',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'कुंजी बदली नहीं जा सकी',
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
         * A link to the naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'जिस पर आप भरोसा करते हैं, उनसे यह QR कोड आमने-सामने स्कैन करवाएँ, या नीचे का लिंक उन्हें {channel} से भेजें।',
        /**
         * Name of the link to the naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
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
       * Tooltip of the header button shown during the open beta, which opens a modal explaining how to report a problem or send feedback
       */
      tooltip: 'बीटा के दौरान हमें फ़ीडबैक भेजें!',
      /**
       * Title of the modal the feedback button opens during the open beta
       */
      title: 'बीटा फ़ीडबैक',
      /**
       * First paragraph of the feedback modal, above its three steps
       */
      description:
        'बीटा के दौरान हमारी मदद करने के लिए धन्यवाद! कुछ गड़बड़ होते ही:',
      /**
       * First step of the feedback modal
       */
      screenshot: 'समस्या का स्क्रीनशॉट लें।',
      /**
       * Second step of the feedback modal, above the button that downloads the debug report. The report is a file listing what the app did lately and the state of the device's data, without its content
       */
      report:
        'अगर आप यह बताने पर सहमत हैं कि कौन सा खाता आपका है, तो डीबग रिपोर्ट डाउनलोड करें। इसमें कोई निजी डेटा नहीं होता, पर हम पहचान सकते हैं कि कौन सा खाता आपका है। भेजने से पहले इसमें क्या है, यह आप ख़ुद जाँच सकते हैं।',
      /**
       * Label of the button in the feedback modal that downloads the debug report
       */
      download: 'डीबग रिपोर्ट डाउनलोड करें',
      /**
       * Third step of the feedback modal, above the button opening the support page
       */
      send: 'दोनों हमारे सपोर्ट को भेजें और बताएँ कि क्या गड़बड़ हुई और आपने क्या किया।',
      wentWell:
        'कुछ गड़बड़ नहीं हुई? सुनकर अच्छा लगा! अपने सवाल, फ़ीडबैक और सुझाव भी हमें भेज सकते हैं!',
      /**
       * Label of the button in the feedback modal that opens the support page in a new tab
       */
      contact: 'सपोर्ट से संपर्क करें',
      /**
       * Title of the error notification shown when the debug report could not be built or saved. Its description says why
       */
      downloadFailed: 'डीबग रिपोर्ट डाउनलोड नहीं हो सकी',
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
       * A link to the naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: 'सिर्फ़ उन्हीं लोगों की ग्रीटिंग स्वीकार करें जिन्हें आप जानते हैं, और जो सुरक्षित माध्यम से भेजी गई हों। {more}',
    },
    alertSubscription: {
      demo: {
        /**
         * Title of the banner shown on every page of a demo wallet, a wallet of made-up data, in place of any other banner
         */
        title: 'डेमो वॉलेट',
        /**
         * Text of the banner shown on every page of a demo wallet, a wallet of made-up data
         */
        description: 'इसका डेटा ऐप आज़माने के लिए काल्पनिक है।',
      },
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
         * Note on a recurring card or TWINT deposit whose renewal charge failed. We try again a few times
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
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'डेटा खोने से बचाने के लिए, आप पासवर्ड सिर्फ़ भरोसेमंद डिवाइस से बदल सकते हैं। कृपया फिर से साइन इन करें और "{trust}" चुनें। {more}',
      /**
       * Tooltip of the link to the naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'पासवर्ड बदलना',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'naito Wallet मुफ़्त है',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: 'मुफ़्त, {forever}। आप सिर्फ़ रीयलटाइम एन्क्रिप्टेड सिंक और साझा करना गँवाते हैं। चाहिए? खाता बनाएँ और जितने महीनों का चाहें भुगतान करें, {price} पर। हम बैकअप बनाने की याद दिलाएँगे और नया वर्शन आने पर बताएँगे। इसके अलावा, पूरे ऐप में यही अकेला खीझ दिलाने वाला संदेश है। अब आनंद लें!',
      /**
       * Name of the link to the page explaining naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'हमेशा के लिए',
      /**
       * Tooltip of the link to the naito Wallet documentation about commitments
       */
      foreverTooltip: 'naito Wallet की प्रतिबद्धताएँ पढ़ें',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'खाता बनाएँ',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'बिना खाते के naito Wallet आज़माएँ',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        'आप {date} तक बिना खाते के naito Wallet इस्तेमाल कर सकते हैं। उसके बाद अपने वॉलेट रखने और उन्हें अपने डिवाइसों के बीच सिंक करने के लिए खाता बनाएँ।',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'समय अवधि',
      groups: {
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'कैलेंडर अवधियाँ',
        /**
         * Heading of the spans as long as a calendar period but starting on a day the user picks, such as a month from the 25th, in the span selector
         */
        cycles: 'अपनी शुरुआत',
      },
      /**
       * Name of the span covering every moment, which only the records page offers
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
       * Accessible name of the select next to the span selector choosing the day a span from the group "Periods from a chosen day" starts on: a weekday, a day of the month or a month
       */
      start: 'शुरू होने का दिन',
      /**
       * Option of the select choosing the day of the month a span starts on, where the day is interpolated as {day}. A day past the end of a shorter month starts on its last day
       */
      startDay: 'दिन {day}',
      cycles: {
        /**
         * Name of a span of one week starting on a weekday the user picks in a select next to it, in the span selector
         */
        week: 'सप्ताह, शुरू',
        /**
         * Name of a span of one month starting on a day of the month the user picks in a select next to it, in the span selector
         */
        month: 'महीना, शुरू',
        /**
         * Name of a span of three months starting on a month the user picks in a select next to it, in the span selector
         */
        quarter: 'तिमाही, शुरू',
        /**
         * Name of a span of six months starting on a month the user picks in a select next to it, in the span selector
         */
        halfyear: 'छमाही, शुरू',
        /**
         * Name of a span of twelve months starting on a month the user picks in a select next to it, in the span selector
         */
        year: 'साल, शुरू',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'पिछली अवधि',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'अगली अवधि',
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
        halfyear: {
          /**
           * Shown when the list of records covers the current six months of a span from the group "Periods from a chosen day"
           */
          current: 'यह छमाही',
          /**
           * Shown when the list of records covers the six months before the current ones
           */
          previous: 'पिछली छमाही',
          /**
           * Shown when the list of records covers earlier six months, where how many half-years back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} छमाही पहले | {count} छमाही पहले',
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
       * Title of the chart comparing what each expense budget spent over the shown period with what it expected
       */
      budgets: 'बजट',
      /**
       * Bar of the budgets chart holding what the budget's records spent over the shown period
       */
      budgetSpent: 'खर्च',
      /**
       * Bar of the budgets chart holding what the budget expected over the shown period
       */
      budgetExpected: 'बजट में तय',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'इस अवधि में कोई खर्च नहीं',
      tip: {
        /**
         * Title of the first step of the tip on the statistics page, pointing at the pie of expenses
         */
        pieTitle: 'कोई हिस्सा खोलें',
        /**
         * Text of the first step of the tip on the statistics page, on the pie of expenses per category
         */
        pieBody: 'किसी हिस्से पर क्लिक करके उसकी उप-श्रेणियाँ देखें।',
        /**
         * Title of the second step of the tip on the statistics page, pointing at the select switching the pie between categories and labels
         */
        groupingTitle: 'हर लेबल का कुल',
        /**
         * Text of the second step of the tip on the statistics page. A record has one category and any number of labels
         */
        groupingBody:
          'पाई को लेबल पर बदलकर देखें कि हर लेबल का कुल कितना है, चाहे उसके रिकॉर्ड किसी भी श्रेणी के हों।',
        /**
         * Title of the third step of the tip on the statistics page, pointing at the pie again
         */
        adjustmentsTitle: 'समायोजन शामिल नहीं हैं',
        /**
         * Text of the third step of the tip on the statistics page. "Adjustments" is the category of the records the app creates when the user corrects an account's balance
         */
        adjustmentsBody:
          'समायोजन वाले रिकॉर्ड, जैसे जब आप अपने खातों का मौजूदा शेष ठीक करते हैं, आँकड़ों में नहीं गिने जाते।',
      },
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments and budgets come to until the end of the period ahead, per category
       */
      payments: 'अगली अवधि के भुगतान',
      /**
       * Figure holding what every planned payment and budget comes to until the end of the period ahead
       */
      plannedTotal: 'अपेक्षित',
      /**
       * Dataset of the payments chart holding what a budget still expects, after its records and planned payments. {name} is the name of the budget
       */
      remaining: '{name}, बजट का बाकी',
      /**
       * Dataset of the payments chart holding records outside any running budget. {name} is the name of the category
       */
      recorded: '{name}, दर्ज',
      /**
       * Shown in place of the chart drawing what the planned payments and budgets come to, when nothing is planned or budgeted for the period ahead
       */
      noPayments: 'अगली अवधि के लिए कुछ नियोजित या बजट में तय नहीं',
      /**
       * Step of the trail back to every period of the payments chart, shown before the period the user opened
       */
      everyPeriod: 'सभी अवधियाँ',
      tip: {
        /**
         * Title of the tip on the statistics page, pointing at the chart of the payments expected per period
         */
        paymentsTitle: 'कोई अवधि खोलें',
        /**
         * Text of the tip on the statistics page, on the chart of the payments expected per period
         */
        paymentsBody:
          'किसी कॉलम पर क्लिक करके उसकी आय और खर्च का ब्योरा देखें।',
      },
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'अगली अवधि के अंत में शेष',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'अभी',
      /**
       * Bar of the chart drawing what the accounts held at the end of the period ahead, once that period is over, holding what they held when it started
       */
      periodStart: 'अवधि का शुरू',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets bring in until then
       */
      income: 'अपेक्षित आय',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets take out until then
       */
      expense: 'अपेक्षित खर्च',
      /**
       * Accessible name of the line of the payments chart holding the income minus the expenses of each bar
       */
      net: 'शुद्ध',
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
        'यह उन रिकॉर्ड, नियोजित भुगतानों और बजट से हट जाएगा जिनसे यह जुड़ा था।',
      /**
       * Paragraph of the modal warning that deleting the label also deletes the budgets that only counted records with this label. {n} is the number of budgets
       */
      budgets:
        'सिर्फ़ यह लेबल गिनने वाला बजट भी हट जाएगा। | सिर्फ़ यह लेबल गिनने वाले {n} बजट भी हट जाएँगे।',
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
    debtItem: {
      /**
       * Line under a debt's amount giving what is left once every planned payment on the debt is recorded, interpolated as {amount}
       */
      projected: 'नियोजित के बाद: {amount}',
      /**
       * Line under a debt's amount giving what is left once the planned payments of the next year are recorded, when some planned payments on the debt go on longer. The amount is interpolated as {amount}
       */
      projectedYear: '1 साल बाद: {amount}',
    },
    unlockModal: {
      /**
       * Title of the modal and label of the button that submits the unlock form
       */
      unlock: 'अनलॉक करें',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'अनलॉक नहीं हो सका',
      /**
       * Label of the password field. The username of the locked account is interpolated as {username}
       */
      password: '"{username}" का पासवर्ड',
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
    walletExportListModal: {
      /**
       * Text of the modal listing every wallet, each with a button saving its export file. The modal closes once every wallet was saved
       */
      description: 'हर वॉलेट को उसकी अपनी फ़ाइल में एक्सपोर्ट करें।',
      /**
       * Button of a row of the wallet list, saving that wallet's export file. Shows a check once saved
       */
      export: 'एक्सपोर्ट करें',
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
       * Tooltip of the link to the naito Wallet documentation about portability
       */
      portabilityTooltip: 'naito Wallet की पोर्टेबिलिटी के बारे में पढ़ें',
      /**
       * Label of the button in the account deletion modal that opens the list of every wallet on this device, to export each to its own file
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
      kept: 'इस डिवाइस का हर वॉलेट यहीं रहता है, आपके साथ साझा किए वॉलेट भी, ऐसे वॉलेट के रूप में जो सिर्फ़ आपके पास होंगे।',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account:
        'आपका खाता हट जाएगा। आपके दूसरे भरोसेमंद डिवाइस अपनी कॉपी रखेंगे।',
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
          'naito.one सपोर्ट को सिर्फ़ यह जानना होता है कि कौन-सा खाता आपका है, ताकि वह आपके भुगतान किए समय का रिफ़ंड दे सके, या सब्सक्रिप्शन समाप्त होने के बाद आपको वॉलेट फिर डाउनलोड करने दे सके। ऐसे में वे आपके टिकट में एक कोड देते हैं। उसे दर्ज करने से आपका खाता उस टिकट से जुड़ जाता है, इसलिए आप गुमनाम नहीं रहते, पर सपोर्ट फिर भी आपके वॉलेट नहीं देख सकता। कोई कोड किसी और तरीके से मिला हो तो उसे कभी दर्ज न करें।',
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
    shareApiAccessModal: {
      /**
       * Title of the modal that explains API keys before the user turns API access on
       */
      title: 'API एक्सेस',
      /**
       * Paragraph of the API access modal saying what an API key does
       */
      what: 'API एक्सेस से आप ऐसी API कुंजियाँ बना सकते हैं, जिनसे बाहरी प्रोग्राम naito Wallet से जुड़ सकते हैं।',
      /**
       * Paragraph of the API access modal saying that the key is shown once and is as sensitive as the wallets it reaches
       */
      secret:
        'आपकी किसी भी API कुंजी को रखने वाला व्यक्ति आपके चुने वॉलेट पढ़ और बदल सकता है। इसलिए यह आपके पासवर्ड जितनी ही संवेदनशील है!',
      /**
       * Paragraph of the API access modal saying what revoking a key does, and that a wallet's key changing cuts the API key off it
       */
      revoke:
        'API कुंजी निरस्त करने पर, आपका डेटा सुरक्षित रखने के लिए, उसकी पहुँच वाले आपके वॉलेट की कुंजियाँ बदल दी जाती हैं। किसी और कारण से वॉलेट की कुंजी बदलने पर आपकी API कुंजियाँ उसकी पहुँच खो देती हैं और आपको नई बनानी पड़ती हैं।',
      /**
       * Warning of the API access modal about wallets other users shared with the current user, whose keys only their owner can change
       */
      trust:
        'अगर आपके साथ साझा किए वॉलेट तक पहुँचने वाली कोई API कुंजी लीक हो जाए, तो उसे निरस्त करें और मालिक से वॉलेट की साझा विंडो में "कुंजी बदलें" इस्तेमाल करने को कहें। वरना पुराना और आगे का डेटा जोखिम में है।',
      /**
       * Label of the button that closes the API access modal without turning API access on
       */
      leaveOff: 'बंद रखें',
      /**
       * Label of the button that turns API access on, in the API access modal
       */
      confirm: 'चालू करें',
    },
    apiKeyCreateModal: {
      /**
       * Warning in the modal creating an API key, against scammers asking for a key
       */
      warning:
        'naito Wallet सपोर्ट आपसे कभी API कुंजी बनाने को नहीं कहेगा। कुंजी तभी बनाएँ जब आपको पता हो कि आप क्या कर रहे हैं। इसे किसी ऐसे व्यक्ति या प्रोग्राम को न दें जिस पर आपको भरोसा नहीं, क्योंकि इससे आपके चुने हर वॉलेट को देखा और शायद बदला भी जा सकता है।',
      /**
       * Title of the modal creating an API key
       */
      title: 'API कुंजी बनाएँ',
      /**
       * Label of the field naming an API key
       */
      name: 'नाम',
      /**
       * Hint under the field naming an API key
       */
      nameHint: 'सिर्फ़ आपको दिखता है, कुंजियाँ अलग पहचानने के लिए',
      /**
       * Heading of the list of wallets an API key can reach, in the modal creating one
       */
      wallets: 'वॉलेट',
      /**
       * Hint under the heading of the wallets an API key can reach. The access level of a wallet can't be higher than the user's own
       */
      walletsHint: 'चुनें कि कुंजी कौन से वॉलेट देख या संपादित कर सकती है',
      /**
       * Label of the button that creates the API key
       */
      create: 'बनाएँ',
      /**
       * Title of the error toast when creating an API key failed
       */
      failed: 'API कुंजी नहीं बन सकी',
    },
    apiKeyShownModal: {
      /**
       * Title of the modal showing a newly created API key
       */
      title: 'आपकी नई API कुंजी',
      /**
       * Paragraph of the modal showing a new API key, saying it is never shown again
       */
      once: 'इसे अभी कॉपी करें। बंद करने के बाद इसे दोबारा नहीं देखा जा सकता।',
    },
    apiKeyWalletBadge: {
      /**
       * Tooltip of the badge of a wallet an API key can read but not change, on the API keys page
       */
      read: 'यह कुंजी वॉलेट देख सकती है, बदल नहीं सकती',
      /**
       * Tooltip of the badge of a wallet an API key can read and change, on the API keys page
       */
      write: 'यह कुंजी वॉलेट देख और बदल सकती है',
      /**
       * Tooltip of the badge of a wallet an API key can no longer reach, because the wallet's key was replaced, on the API keys page
       */
      lostTooltip:
        'वॉलेट की कुंजी बदलने पर इस कुंजी की उस तक पहुँच चली गई। दोबारा पहुँचने के लिए नई कुंजी बनाएँ',
    },
    apiKeyRevokeModal: {
      /**
       * Title of the modal revoking an API key
       */
      title: 'API कुंजी निरस्त करें',
      /**
       * Paragraph of the revoke modal saying what revoking does
       */
      warning: 'कुंजी तुरंत काम करना बंद कर देती है।',
      /**
       * Title of the revoke modal when the user turns API access off, which revokes every API key
       */
      allTitle: 'API एक्सेस बंद करें',
      /**
       * Paragraph of the revoke modal when the user turns API access off, saying that every API key is revoked
       */
      allWarning:
        'आपकी सभी API कुंजियाँ निरस्त हो जाती हैं और तुरंत काम करना बंद कर देती हैं।',
      /**
       * Paragraph of the revoke modal introducing the list of wallets the user owns whose keys are replaced, so a copy of the API key can't open their new rows
       */
      rotates:
        'हम इन वॉलेट की कुंजियाँ भी बदलते हैं, ताकि API कुंजी जानने वाला अब से आपके जोड़े डेटा को न पढ़ सके:',
      /**
       * Paragraph of the revoke modal for an account without paid time, which can't replace wallet keys. The key is only deleted
       */
      unpaid:
        'बिना भुगतान वाले समय के हम उसकी पहुँच वाले वॉलेट की कुंजियाँ नहीं बदल सकते, इसलिए जिसने उसे कॉपी किया है वह नई पंक्तियाँ किसी और तरीक़े से पाकर पढ़ सकता है। हम सिर्फ़ कुंजी हटाते हैं।',
      /**
       * Paragraph of the revoke modal introducing the list of wallets others shared with the user, which the API key reached
       */
      shared:
        'इन वॉलेट की कुंजियाँ सिर्फ़ इनके मालिक बदल सकते हैं। अगर API कुंजी लीक हुई हो, तो उनसे इनकी साझा विंडो में "कुंजी बदलें" इस्तेमाल करने को कहें:',
      /**
       * Shown in the revoke modal while the wallets are still loading
       */
      blockedSyncing: 'आपके वॉलेट लोड होने का इंतज़ार है…',
      /**
       * Shown in the revoke modal on a device that isn't trusted, which can't change wallet keys
       */
      blockedUntrusted:
        'वॉलेट की कुंजियाँ बदलने के लिए भरोसेमंद डिवाइस चाहिए। कुंजी वहीं से निरस्त करें।',
      /**
       * Shown in the revoke modal while offline
       */
      blockedOffline: 'कुंजी निरस्त करने के लिए आपका ऑनलाइन होना ज़रूरी है।',
      /**
       * Shown in the revoke modal when one of the wallets is being rotated or can't be changed right now
       */
      blockedUnavailable:
        'इनमें से एक वॉलेट अभी बदला नहीं जा सकता। उपलब्ध होने पर फिर कोशिश करें।',
      /**
       * Progress of the revoke modal while it changes a wallet's key. {name} is the wallet's name, {current} and {total} count the wallets
       */
      rotating: '{name} की कुंजी बदली जा रही है ({current}/{total})…',
      /**
       * Progress of the revoke modal while it deletes the API keys
       */
      deleting: 'कुंजियाँ हटाई जा रही हैं…',
      /**
       * Label of the button that revokes the API key
       */
      revoke: 'निरस्त करें',
      /**
       * Label of the button that revokes every API key and turns API access off
       */
      allRevoke: 'बंद करें',
      /**
       * Title of the error toast when revoking failed. Confirming again continues where it stopped
       */
      failed: 'API कुंजी निरस्त नहीं हो सकी',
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
        'बैकअप में आपके वॉलेट वैसे ही रहते हैं जैसे यह डिवाइस उन्हें रखता है, naito Wallet के एंड-टू-एंड एन्क्रिप्शन के बिना। इसमें आपका पासवर्ड या कुंजियाँ नहीं होतीं, इसलिए बहाली के बाद खाता अनलॉक करने के लिए आपको पासवर्ड चाहिए ही होगा।',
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
        visa: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Visa',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Visa से भुगतान करें',
        },
        mastercard: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Mastercard से भुगतान करें',
        },
        'american-express': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'American Express',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'American Express से भुगतान करें',
        },
        alipay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Alipay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'Alipay से भुगतान करें',
        },
        'wechat-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'WeChat Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'WeChat Pay से भुगतान करें',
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
         * Shown under the notice when the app couldn't confirm a payment made on a payment provider's page, such as by card or TWINT. {support} is a link to the support form, with the text of `support`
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
      printName: 'naito Wallet भुगतान की पुष्टि',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'naito Wallet भुगतान की पुष्टि {date}',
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
  iosShortcuts: {
    addPayment: {
      /**
       * Name of the Shortcuts action that records a payment without opening the app, typically run by an automation when the user pays with a card in Apple Wallet
       */
      title: 'भुगतान जोड़ें',
      /**
       * Description of the Shortcuts action that records a payment without opening the app
       */
      description: 'ऐप खोले बिना naito Wallet में भुगतान दर्ज करता है।',
    },
    reviewPayment: {
      /**
       * Name of the Shortcuts action that opens the app with a new record filled in from a payment, for the user to check and save
       */
      title: 'भुगतान की समीक्षा करें',
      /**
       * Description of the Shortcuts action that opens the app with a new record filled in from a payment
       */
      description:
        'naito Wallet को आपके भुगतान के साथ भरकर खोलता है, ताकि आप उसे संपादित या सत्यापित कर सकें।',
    },
    parameters: {
      /**
       * Label of the Shortcuts actions' field for the amount paid
       */
      amount: 'राशि',
      /**
       * Label of the Shortcuts actions' field for the currency of the amount paid
       */
      currency: 'मुद्रा',
      /**
       * Label of the Shortcuts actions' field for the shop or person paid
       */
      merchant: 'विक्रेता',
      /**
       * Label of the Shortcuts actions' field for the name of the card paid with, as Apple Wallet gives it
       */
      card: 'कार्ड',
      /**
       * Label of the Shortcuts actions' field for the app account the payment is recorded in. Also the name Shortcuts gives to this kind of value
       */
      account: 'खाता',
    },
    accounts: {
      /**
       * Choice of the account field that lets the user pick the account in the app instead
       */
      other: 'अन्य',
      /**
       * Name shown for an account an automation was set up with, which the app no longer lists, for example because it was deleted
       */
      unknown: 'अज्ञात खाता',
    },
  },
} as const
