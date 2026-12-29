export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'تتبّع مشفّر للأموال، يعمل محليًا أولًا',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'لا يمكن أن يكون فارغًا',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: 'يجب أن يطابق «{field}»',
    /**
     * Message for a string that is too short. The minimum number of characters is interpolated as {min}
     */
    minLength: 'الحد الأدنى {min} حرفًا',
    /**
     * Message for a string that is too long. The maximum number of characters is interpolated as {max}
     */
    maxLength: 'الحد الأقصى {max} حرفًا',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'يجب أن يكون رقمًا',
    /**
     * Generic message for validating a field that counts something, so it has to be a whole number of at least 1
     */
    count: 'يجب أن يكون عددًا صحيحًا لا يقل عن 1',
    /**
     * Generic message for validating a field that has to be a number above zero, such as an exchange rate
     */
    positive: 'يجب أن يكون رقمًا أكبر من 0',
    /**
     * Message for a date of a record that comes after the current moment. Only planned payments can be in the future
     */
    notFuture: 'لا يمكن أن يكون في المستقبل',
  },
  errors: {
    /**
     * Shown when signing up with a username another account already has
     */
    usernameTaken: 'اسم المستخدم هذا مستخدم بالفعل. أنشئ اسمًا آخر.',
    /**
     * Shown when a client makes too many signup, login or username requests in a short time, so the server refuses more for a while
     */
    tooManyRequests: 'محاولات كثيرة جدًا. حاول مجددًا بعد بضع دقائق.',
    /**
     * Shown when signing up without an invite link on a server that only takes accounts with one
     */
    registrationClosed:
      'يقبل هذا الخادم الحسابات الجديدة عبر رابط دعوة فقط. اطلب رابطًا من مسؤوله.',
    /**
     * Shown when signing up with an invite link that was already used, has expired, or was made for another username
     */
    inviteInvalid:
      'رابط الدعوة هذا استُخدم من قبل، أو انتهت صلاحيته، أو أُعدّ لاسم مستخدم آخر. اطلب رابطًا جديدًا.',
    /**
     * Shown when signing up during the open beta once every seat of it is taken. {date} is the launch date, when the open beta ends and signing up opens again
     */
    openBetaFull:
      'نعتذر، فقد امتلأت كل مقاعد النسخة التجريبية المفتوحة. عُد في {date}، حين يُطلق naito Wallet!',
    /**
     * Shown when cancelling a Bitcoin top-up whose payment was already sent
     */
    depositPaying: 'هذه الدفعة في الطريق. ستُضاف إلى حسابك فور تأكيدها.',
    /**
     * Shown when logging in with a username that has no account, or with the wrong password
     */
    wrongCredentials: 'اسم المستخدم أو كلمة المرور غير صحيحة',
    /**
     * Shown when the server has no account for a user, such as the one a greeting link introduces
     */
    userNotFound: 'حساب هذا المستخدم غير موجود',
    /**
     * Shown when another session of the same user is changing the keys of a wallet. Only one session can change them at a time
     */
    rotationHeldElsewhere: 'جلسة أخرى تغيّر مفاتيح هذه المحفظة',
    /**
     * Shown when creating an API key from a device that hasn't yet received a wallet's new key, after the wallet's key changed on another device. Trying again a moment later works
     */
    apiKeyStaleGrant:
      'تغيّر مفتاح إحدى المحافظ وما زال هذا الجهاز يلحق بالتحديث. حاول مجددًا بعد قليل.',
    /**
     * Shown when the password typed to unlock the session or to change the password is not the user's current password
     */
    wrongPassword: 'كلمة المرور غير صحيحة',
    /**
     * Shown when the user opens a greeting link they created themselves. A greeting link introduces a user to someone else
     */
    greetingIntroducesYou: 'رابط التحية هذا يعرّف بك أنت',
    /**
     * Shown when the keys the server holds for the user a greeting link introduces are not the keys in the link. The server may be lying, so the user can't be trusted
     */
    greetingKeysMismatch:
      'المفاتيح التي يحتفظ بها الخادم لهذا المستخدم لا تطابق رابط التحية، لذا لا يمكن الوثوق بها',
    /**
     * Shown when the keys the server holds for a user were not signed by that user. The server may be lying, so the user can't be trusted
     */
    publishedKeysInvalid:
      'المفاتيح التي يحتفظ بها الخادم لهذا المستخدم لم يوقّعها، لذا لا يمكن الوثوق بها',
    /**
     * Shown when a known user's keys are no longer the ones the current user verified, because they changed their password or the server is lying. {nickname} is the name the current user gave them
     */
    peerKeysChanged:
      'تغيّرت مفاتيح {nickname} منذ تحققت منها. تحقق منها مجددًا برابط تحية جديد.',
    /**
     * Shown as an error when the server refuses to share a wallet, change the password or replace a wallet's key, because the account has no time paid. Also shown in the modals that unshare or rotate wallets, as the reason their confirmation is disabled. The grace period after the paid time ends doesn't count
     */
    paymentRequired:
      'مشاركة المحافظ وتحديث كلمة المرور يتطلبان رصيدًا من الوقت في حسابك.',
    /**
     * Shown when the code the user typed to prove the account to support doesn't have the shape of one
     */
    proofCodeMalformed: 'هذا ليس رمزًا من الدعم. انسخه مجددًا من تذكرتك.',
    /**
     * Shown when the code the user typed to prove the account to support was already used by another account
     */
    proofCodeTaken: 'هذا الرمز استُخدم بالفعل. اطلب رمزًا جديدًا من الدعم.',
    /**
     * Shown when a request could not reach the server
     */
    network: 'تعذّر الوصول إلى الخادم. تحقق من اتصالك وحاول مجددًا.',
    /**
     * Shown for any error without a more precise message, such as a bug
     */
    unknown: 'حدث خطأ ما',
  },
  general: {
    /**
     * Shown when the API keys couldn't be loaded, as the title of an error toast and in place of their list
     */
    apiKeysLoadFailed: 'تعذّر تحميل مفاتيح API',
    /**
     * Shown while the device has no network, in place of the list of API keys, and as the tooltip of a disabled control that needs the server, such as the button adding paid time to the account
     */
    unavailableOffline: 'غير متاح دون اتصال',
    tabs: {
      /**
       * Tab of the items still running or starting later, such as the planned payments with a payment to come or waiting for approval, or the budgets not over yet
       */
      active: 'النشطة',
      /**
       * Tab of the items that are over, such as the planned payments with nothing left to come or approve, or the budgets whose last period is over
       */
      ended: 'المنتهية',
    },
    /**
     * Shown in place of the date of an imported row whose date could not be read
     */
    noDate: 'بلا تاريخ',
    /**
     * Label of the username field in the login and signup forms, and of the disabled field showing it in the settings
     */
    username: 'اسم المستخدم',
    debts: {
      /**
       * What a debt where the user lent money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      lent: '{payee} مدين لي',
      /**
       * What a debt where the user borrowed money says, in the debts list and the debt picker. The payee's name is interpolated as {payee}
       */
      borrowed: 'أنا مدين لـ {payee}',
      /**
       * What a debt that is settled or was closed says, in the debts list. The payee's name is interpolated as {payee}
       */
      closed: 'مسدَّد مع {payee}',
    },
    translationNotice: {
      /**
       * Title of the toast shown when the app opens or switches to a language no native speaker has proofread yet
       */
      title: 'الترجمة قيد المراجعة',
      /**
       * Body of that toast
       */
      description:
        'يراجع متحدث أصلي هذه اللغة وسيتم تحديثها قريبًا. نعتذر عن أي ترجمات ركيكة.',
    },
    openBetaToast: {
      /**
       * Title of the toast shown after signing up or logging in during the open beta
       */
      title: 'أنت جزء من النسخة التجريبية المفتوحة!',
      /**
       * Body of the toast shown after signing up or logging in during the open beta. The feedback button is a square icon button at the top of the screen, which opens the support page. {date} is when the open beta ends
       */
      description:
        'حتى {date}، يرجى الإبلاغ عن أي مشكلة أو مشاركة ملاحظاتك عبر زر الملاحظات في أعلى اليسار. استمتع بـ naito Wallet!',
      /**
       * Title of the toast shown once after signing up during the open beta, to an account that got free months
       */
      seatTitle: 'شكرًا لكونك من أوائل مختبِرينا!',
      /**
       * Body of the toast shown once after signing up during the open beta, to an account that got free months. The feedback button is a square icon button at the top of the screen, which opens the support page. {n} is how many months the account got for free, {date} is when the open beta ends
       */
      seatDescription:
        'عرفانًا منا، حسابك مجاني لمدة {n} شهر. حتى {date}، يرجى الإبلاغ عن أي مشكلة أو مشاركة ملاحظاتك عبر زر الملاحظات في أعلى اليسار. | عرفانًا منا، حسابك مجاني لمدة شهر واحد. حتى {date}، يرجى الإبلاغ عن أي مشكلة أو مشاركة ملاحظاتك عبر زر الملاحظات في أعلى اليسار. | عرفانًا منا، حسابك مجاني لمدة شهرين. حتى {date}، يرجى الإبلاغ عن أي مشكلة أو مشاركة ملاحظاتك عبر زر الملاحظات في أعلى اليسار. | عرفانًا منا، حسابك مجاني لمدة {n} أشهر. حتى {date}، يرجى الإبلاغ عن أي مشكلة أو مشاركة ملاحظاتك عبر زر الملاحظات في أعلى اليسار. | عرفانًا منا، حسابك مجاني لمدة {n} شهرًا. حتى {date}، يرجى الإبلاغ عن أي مشكلة أو مشاركة ملاحظاتك عبر زر الملاحظات في أعلى اليسار. | عرفانًا منا، حسابك مجاني لمدة {n} شهر. حتى {date}، يرجى الإبلاغ عن أي مشكلة أو مشاركة ملاحظاتك عبر زر الملاحظات في أعلى اليسار.',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'صدر naito Wallet {version}',
      description: {
        /**
         * Body of the update toast in the Android app downloaded from GitHub
         */
        github: 'نزّل ملف APK الجديد من GitHub لتحديث التطبيق.',
        /**
         * Body of the update toast in the Android app installed from Google Play
         */
        google: 'حدّث التطبيق من Google Play.',
        /**
         * Body of the update toast in the iOS app
         */
        apple: 'حدّث التطبيق من App Store.',
      },
      /**
       * Button of the update toast in the Android app downloaded from GitHub, which opens the release's page on GitHub
       */
      download: 'تنزيل',
      /**
       * Button of the update toast in the store apps, which opens the app's page in the store
       */
      update: 'تحديث',
    },
    /**
     * Tooltip of the link to the naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip: 'كيف تشارك محفظة بأمان: القنوات الآمنة',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'يشفّر naito Wallet بياناتك في متصفحك، لذا يحتاج إلى JavaScript. يرجى تفعيله لهذا الموقع.',
    /**
     * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
     */
    more: 'مزيد من الإجراءات',
    /**
     * Offer shown after the user picks a category for a record, in the record form and on the import page. Accepting gives {category} to the {count} other records of the same {payee}, with money going the same way
     */
    samePayee:
      'هل تريد أيضًا تعيين السجل الآخر من «{payee}» إلى «{category}»؟ | هل تريد أيضًا تعيين السجل الآخر من «{payee}» إلى «{category}»؟ | هل تريد أيضًا تعيين السجلين الآخرين من «{payee}» إلى «{category}»؟ | هل تريد أيضًا تعيين السجلات الـ{count} الأخرى من «{payee}» إلى «{category}»؟ | هل تريد أيضًا تعيين السجلات الـ{count} الأخرى من «{payee}» إلى «{category}»؟ | هل تريد أيضًا تعيين السجلات الـ{count} الأخرى من «{payee}» إلى «{category}»؟',
    /**
     * Offer shown after the user picks a category for a record, when planned payments of the same {payee}, with money going the same way, would take {category} too. {what} is `plannedPayments`, or `recordsAndPlanned` when other records would too
     */
    samePayeeAlso: 'هل تريد أيضًا تعيين {what} من «{payee}» إلى «{category}»؟',
    /**
     * In `samePayeeAlso`, the other records that would take the category. The number is interpolated as {count}
     */
    otherRecords:
      'السجلات الأخرى | السجل الآخر | السجلين الآخرين | السجلات الـ{count} الأخرى | السجلات الـ{count} الأخرى | السجلات الـ{count} الأخرى',
    /**
     * In `samePayeeAlso`, the planned payments that would take the category. The number is interpolated as {count}
     */
    plannedPayments:
      'الدفعات المخطّطة | الدفعة المخطّطة | الدفعتين المخطّطتين | الدفعات الـ{count} المخطّطة | الدفعات الـ{count} المخطّطة | الدفعات الـ{count} المخطّطة',
    /**
     * In `samePayeeAlso`, when both other records and planned payments would take the category. {records} is `otherRecords`, {planned} is `plannedPayments`
     */
    recordsAndPlanned: '{records} و{planned}',
    /**
     * Offer shown after the user changed the spelling of a payee in the record form. Accepting renames {from} to {to} on the {count} other records, planned payments and debts spelled {from}, whatever the case, accents and punctuation. When {to} is {from} without its store number, the entries with other store numbers count too
     */
    renameSamePayee:
      'هل تريد أيضًا تغيير «{from}» إلى «{to}» في الإدخالات الأخرى؟ | هل تريد أيضًا تغيير «{from}» إلى «{to}» في الإدخال الآخر؟ | هل تريد أيضًا تغيير «{from}» إلى «{to}» في الإدخالين الآخرين؟ | هل تريد أيضًا تغيير «{from}» إلى «{to}» في الإدخالات الـ{count} الأخرى؟ | هل تريد أيضًا تغيير «{from}» إلى «{to}» في الإدخالات الـ{count} الأخرى؟ | هل تريد أيضًا تغيير «{from}» إلى «{to}» في الإدخالات الـ{count} الأخرى؟',
    /**
     * Button accepting the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    acceptSamePayee: 'نعم',
    /**
     * Button dismissing the offer to give the picked category, or the new spelling, to the other records of the same payee
     */
    declineSamePayee: 'لا',
    offlineTrialEnded: {
      /**
       * Title of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      title: 'انتهت تجربتك بدون حساب',
      /**
       * Body of the notification on the login and signup pages of the Android and iOS apps, once their 3 days of use without an account ended
       */
      description:
        'أنشئ حسابًا أو سجّل الدخول لمواصلة استخدام naito Wallet. ستنتقل محافظك إلى حسابك، أو يمكنك استرجاعها وإيقاف استخدام التطبيق.',
    },
    /**
     * Label of the button that exports every wallet this device holds, one file each. Shown in the unlock modal, where it needs no password, on the paywall of the Android and iOS apps, and on their login and signup pages once their trial without an account ended
     */
    recoverData: 'استرجاع بياناتي',
    /**
     * How long the free trial of the subscription lasts, on the paywall of the store apps. {n} is a number of days
     */
    freeTrial:
      '{n} يوم مجانًا | يوم واحد مجانًا | يومان مجانًا | {n} أيام مجانًا | {n} يومًا مجانًا | {n} يوم مجانًا',
    recurrences: {
      /**
       * How often a planned payment repeats, in the recurrence field of the record form and in the list of planned payments. {n} is the number of days between two payments
       */
      daily:
        'كل يوم | كل يوم | كل يومين | كل {n} أيام | كل {n} يومًا | كل {n} يوم',
      /**
       * How often a planned payment repeats. {n} is the number of weeks between two payments
       */
      weekly:
        'كل أسبوع | كل أسبوع | كل أسبوعين | كل {n} أسابيع | كل {n} أسبوعًا | كل {n} أسبوع',
      /**
       * How often a planned payment repeats. {n} is the number of months between two payments
       */
      monthly:
        'كل شهر | كل شهر | كل شهرين | كل {n} أشهر | كل {n} شهرًا | كل {n} شهر',
      /**
       * How often a planned payment repeats. {n} is the number of years between two payments
       */
      yearly:
        'كل سنة | كل سنة | كل سنتين | كل {n} سنوات | كل {n} سنة | كل {n} سنة',
      /**
       * A weekly recurrence and its days. {every} is a text like "Every 2 weeks", {days} a list of weekday names like "Monday and Wednesday"
       */
      onWeekdays: '{every}، أيام {days}',
      /**
       * A monthly recurrence and the day of the month it pays on. {every} is a text like "Every 2 months"
       */
      onDay: '{every}، في اليوم {day}',
      /**
       * A monthly recurrence starting on the 29th or 30th. It pays on the last day of the months too short to have that day. {every} is a text like "Every 2 months"
       */
      onDayOrLast: '{every}، في اليوم {day} أو آخر يوم في الأشهر الأقصر',
      /**
       * A monthly recurrence starting on the 31st. It pays on the last day of every month. {every} is a text like "Every 2 months"
       */
      onLastDay: '{every}، في اليوم الأخير',
      onWeekOfMonth: {
        /**
         * A monthly recurrence paying on the first given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        first: '{every}، في أول {weekday}',
        /**
         * A monthly recurrence paying on the second given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        second: '{every}، في ثاني {weekday}',
        /**
         * A monthly recurrence paying on the third given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        third: '{every}، في ثالث {weekday}',
        /**
         * A monthly recurrence paying on the fourth given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        fourth: '{every}، في رابع {weekday}',
        /**
         * A monthly recurrence paying on the last given weekday of the month. {every} is a text like "Every 2 months", {weekday} a weekday name like "Monday"
         */
        last: '{every}، في آخر {weekday}',
      },
      /**
       * A recurrence that ends on a date. {schedule} is a text like "Every month on day 15", {date} the last date that can have a payment
       */
      until: '{schedule}، حتى {date}',
      /**
       * A recurrence that ends after a number of payments. {schedule} is a text like "Every month on day 15", {n} the number of payments
       */
      count:
        '{schedule}، مرة واحدة | {schedule}، مرة واحدة | {schedule}، مرتان | {schedule}، {n} مرات | {schedule}، {n} مرة | {schedule}، {n} مرة',
      /**
       * Shown in place of the recurrence of a planned payment that happens only once
       */
      once: 'مرة واحدة',
    },
    /**
     * Shown in place of the category of a record or a planned payment whose category this device does not hold
     */
    unknownCategory: 'فئة غير معروفة',
    /**
     * Shown in place of various dates and numbers that we don't know or can't parse
     */
    unknown: '؟',
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'إمكانية الوصول',
    /**
     * Label of the language selector
     */
    language: 'اللغة',
    /**
     * Label of the theme selector
     */
    theme: 'المظهر',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'تسجيل الخروج',
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: 'ما زالت تغييراتك قيد الحفظ',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        'آخر تغييراتك لم تُخزَّن على هذا الجهاز بعد. انتظر لحظة ثم غادر مجددًا.',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet and writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'يتكرر فشل حفظ تغييراتك على هذا الجهاز. أحدث تغييراتك موجودة في هذه العلامة فقط، وإغلاقها سيفقدها.',
    },
    /**
     * Label of the buttons that open the window to delete the account and keep its wallets on this device
     */
    switchOffline: 'التحويل إلى النسخة بلا اتصال',
    storeOtherAccount: {
      /**
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      title: 'هذا الاشتراك يخص حسابًا آخر',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another naito Wallet account
       */
      description:
        'حسابك في المتجر يدفع بالفعل لحساب naito Wallet آخر. سجّل الدخول إلى ذلك الحساب، أو اشترك بحساب متجر آخر.',
    },
    accountDeletion: {
      /**
       * Item of the list of warnings in the modals that delete the account, saying everyone the user shared their wallets with is asked whether to delete them or keep a copy
       */
      shared: 'سيُطلب من كل من شاركتَ معهم محافظك حذفها أو الاحتفاظ بنسخة.',
      /**
       * Item of the list of warnings in the modals that delete the account, saying the paid time left on the account is not refunded
       */
      paidTime: 'أي وقت متبقٍ في حسابك سيضيع.',
      /**
       * Label of the text field in the modals that delete the account, where the user types their username, interpolated as {username}, to enable the button
       */
      confirmUsername: 'للتأكيد، اكتب «{username}» في الحقل أدناه',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'فشل حذف حسابك',
      paymentMethodNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        title: 'قد تكون وسيلة الدفع ما زالت محفوظة',
        /**
         * Description of the notification shown after the account was deleted, when the card or TWINT account saved for its recurring payment could not be deleted at the payment provider
         */
        description:
          'حُذف حسابك، لكن تعذّر حذف وسيلة الدفع المحفوظة لدفعتك المتكررة. سنواصل المحاولة. تواصل معنا إن أردت التأكد من عدم الخصم منها مجددًا.',
      },
      subscriptionNotCancelled: {
        /**
         * Title of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        title: 'قد يتجدد اشتراكك',
        /**
         * Description of the notification shown after the account was deleted, when Google Play failed to cancel its subscription
         */
        description:
          'حُذف حسابك، لكن Google Play لم يلغِ اشتراكك. سنواصل المحاولة. ألغه في Google Play لتتأكد من عدم تجدده.',
      },
      /**
       * Item of the list of warnings in the modals that delete the account, shown when the account has an App Store subscription, which we can't cancel for the user
       */
      appleSubscription:
        'حذف حسابك لا يلغي اشتراكك في App Store. ألغه أولًا من إعدادات جهازك.',
    },
    accountDeleted: {
      /**
       * Title of the toast shown when this device found its account deleted, such as after a year without payment, and kept the wallets as wallets without an account
       */
      title: 'حسابك لم يعد موجودًا',
      /**
       * Description of the toast shown when this device found its account deleted and kept the wallets as wallets without an account
       */
      description:
        'أنت تستخدم الآن النسخة بلا اتصال. بقيت محافظك على هذا الجهاز.',
    },
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'تم تسجيل خروجك',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'أنهى جهاز آخر هذه الجلسة، أو انتهت صلاحيتها. سجّل الدخول مجددًا للمتابعة.',
    },
    changesRefused: {
      /**
       * Title of the toast shown when the server refused some of the user's changes for good, such as an edit to a wallet they may only read. The changes were discarded and will not be retried
       */
      title: 'لم تُحفظ بعض التغييرات',
      /**
       * Description of the toast shown when the server refused some of the user's changes for good. {n} is how many changes were discarded
       */
      description:
        'رفض الخادم {n} من تغييراتك، فتم تجاهلها. | رفض الخادم أحد تغييراتك، فتم تجاهله. | رفض الخادم اثنين من تغييراتك، فتم تجاهلهما. | رفض الخادم {n} من تغييراتك، فتم تجاهلها. | رفض الخادم {n} من تغييراتك، فتم تجاهلها. | رفض الخادم {n} من تغييراتك، فتم تجاهلها.',
    },
    appUpdate: {
      /**
       * Title of the toast shown once a new version of the app has been downloaded in the background. It stays until the user reloads or dismisses it
       */
      title: 'إصدار جديد جاهز!',
      /**
       * Description of the toast offering the new version. Reloading switches every open tab of the app to it at once
       */
      description: 'أعد التحميل لاستخدامه.',
      /**
       * Button of the new version toast that reloads the app into the new version
       */
      reload: 'إعادة التحميل',
      /**
       * Link at the end of the new version toast's description that opens the list of changes on the naito.one website, in a new tab
       */
      changelog: 'اطّلع على الجديد',
    },
    clockAhead: {
      /**
       * Title of the toast shown while the server refuses the user's changes because the date and time of their device are ahead of the server's. It stays until the clock is correct
       */
      title: 'ساعة جهازك متقدمة',
      /**
       * Description of the toast shown while the device's clock is ahead of the server's. The changes stay on the device and are saved once the clock is correct
       */
      description:
        'لا يمكن حفظ التغييرات التي أُجريت على هذا الجهاز حتى يصبح تاريخه ووقته صحيحين.',
    },
    inAppBrowser: {
      /**
       * Title of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app, which show links in a browser of their own. It stays until the user dismisses it
       */
      title: 'افتح naito Wallet في متصفحك',
      /**
       * Description of the toast shown when the web app is opened inside the Instagram, Facebook or Messenger app. The menu is the one of that app, usually three dots in a corner of the screen
       */
      description:
        'هذه الصفحة مفتوحة داخل تطبيق آخر، لذا قد يضيع ما تُدخله هنا ولن يظهر في متصفحك. استخدم القائمة في زاوية الشاشة لفتحها في متصفحك.',
      /**
       * Button of the in-app browser toast that opens this page in the user's browser. Only shown on Android
       */
      open: 'فتح في المتصفح',
    },
    walletNotFound: {
      /**
       * Title of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      title: 'هذه المحفظة غير موجودة',
      /**
       * Description of the toast shown when the wallet a link names doesn't exist on this device. The user is sent to the wallets overview at the same time
       */
      description:
        'ربما حُذفت، أو الرابط خاطئ. افتحها من قائمة محافظك بدلًا من ذلك.',
    },
    walletRotating: {
      /**
       * Title of the toast shown when the user opens a wallet whose key is being replaced, on this device or another. The user is sent to the wallets overview at the same time
       */
      title: 'تحصل هذه المحفظة على مفاتيح جديدة',
      /**
       * Description of the toast shown when the user opens a wallet whose key is being replaced. The user is sent to the wallets overview at the same time
       */
      description: 'يمكنك فتحها مجددًا بعد انتهاء الاستبدال.',
    },
    rotationsResumed: {
      /**
       * Title of the toast shown at startup when this device continues replacing the key of wallets, which a previous visit left unfinished, such as after a reload during a password change. It goes away once every replacement is done
       */
      title: 'متابعة استبدال مفاتيح المحافظ',
      /**
       * Description of the toast shown at startup when this device continues replacing the key of wallets a previous visit left unfinished. It goes away once every replacement is done
       */
      description:
        'توقّف هذا الجهاز أثناء إعطاء المحافظ مفاتيح جديدة. أبقِ التطبيق مفتوحًا حتى ينتهي.',
    },
    debtNotFound: {
      /**
       * Title of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      title: 'هذا الدين غير موجود',
      /**
       * Description of the toast shown when the debt a link names doesn't exist on this device. The user is sent to the wallet's debts at the same time
       */
      description:
        'ربما حُذف، أو الرابط خاطئ. افتحه من قائمة ديون المحفظة بدلًا من ذلك.',
    },
    plannedNotFound: {
      /**
       * Title of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      title: 'هذه الدفعة المخطّطة غير موجودة',
      /**
       * Description of the toast shown when the planned payment a link names doesn't exist on this device. The user is sent to the wallet's planned payments at the same time
       */
      description:
        'ربما حُذفت، أو الرابط خاطئ. افتحها من قائمة الدفعات المخطّطة في المحفظة بدلًا من ذلك.',
    },
    budgetNotFound: {
      /**
       * Title of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      title: 'هذه الميزانية غير موجودة',
      /**
       * Description of the toast shown when the budget a link names doesn't exist on this device. The user is sent to the wallet's budgets at the same time
       */
      description:
        'ربما حُذفت، أو ربما كان الرابط خاطئًا. افتحها من قائمة ميزانيات المحفظة بدلًا من ذلك.',
    },
    /**
     * Placeholder and accessible name of the box the user types text to look for in, on the records and statistics pages
     */
    searchRecords: 'ابحث في المستفيد أو الوصف',
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'بحث',
    /**
     * Placeholder of a search field that narrows a list to what matches it, and offers to create an item named after the search when nothing matches
     */
    searchOrCreate: 'ابحث أو أنشئ',
    /**
     * Option of a filter that leaves every item in the list
     */
    all: 'الكل',
    sorts: {
      /**
       * Option ordering a list by name, from A to Z
       */
      name: 'حسب الاسم',
      /**
       * Option ordering a list newest first
       */
      recent: 'الأحدث',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'إلغاء',
    /**
     * Label of the button that drops something for good without saving it: the changes of a form, an import, or an Apple Pay payment
     */
    discard: 'تجاهل',
    /**
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      'لا تستلم إلا إذا فُقد الجهاز الآخر. وإن كان ما زال يستبدل المفاتيح فانتظره. الاستلام يُبقي فقط ما يحتفظ به هذا الجهاز، إضافةً إلى ما يمكنه فتحه من الخادم. التغييرات التي يحتفظ بها الجهاز الآخر وحده تضيع نهائيًا. {more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      'أدرك أن التغييرات التي يحتفظ بها الجهاز الآخر وحده، والصفوف التي حصلت على المفتاح الجديد ولا يحتفظ بها هذا الجهاز، ستضيع نهائيًا',
    /**
     * Shown in every modal whose confirmation gives wallets a new key, such as revoking access, forgetting a user or changing the password. Re-encrypting a wallet's rows takes longer the more it holds, and closing the app stops it until it is resumed
     */
    rotationDuration:
      'يستغرق إعطاء المحافظ مفتاحًا جديدًا وقتًا أطول كلما احتوت على بيانات أكثر، لذا أبقِ هذا مفتوحًا حتى ينتهي.',
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: 'إغلاق',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: 'مشاركة',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: 'إلغاء الوصول',
    /**
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
     */
    delete: 'حذف',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: 'مغادرة',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: 'نسيان',
    accessLevel: {
      /**
       * Access level that lets a known user see a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'يمكنه العرض',
      /**
       * Access level that lets a known user see and change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'يمكنه التعديل',
    },
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: 'تأكيد',
    /**
     * Label of every button that goes back one step: the button of the greeting page and the tooltip of the back button in a wallet's header
     */
    back: 'رجوع',
    /**
     * Tooltip and accessible name of the button that opens and closes the sidebar of a wallet
     */
    toggleSidebar: 'إظهار الشريط الجانبي أو إخفاؤه',
    /**
     * Name of every link to the naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'اعرف المزيد',
    /**
     * Tooltip of every link to the naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'التحقق من المستخدمين المعروفين',
    /**
     * Tooltip of the link to the naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'استبدال المفاتيح',
    /**
     * Tooltip of the link to the naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'لا استرجاع لكلمة المرور',
    /**
     * Name of the link to the naito.one Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: 'شروط الخدمة',
    /**
     * Name of the link to the naito.one Privacy Policy, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    privacyPolicy: 'سياسة الخصوصية',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'المحفظة «{name}»',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'لا توجد سجلات لعرضها.',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'إنشاء محفظة',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'إنشاء حساب',
    /**
     * Tooltip of the buttons that open the modal creating an account: the one at the end of the accounts page and the one on a wallet's overview
     */
    createAccountTooltip: 'أضف مكانًا تحفظ فيه أموالك، مثل حساب مصرفي أو نقد',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: 'تعديل الحساب',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: 'إنشاء وسم',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: 'تعديل الوسم',
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: 'إنشاء فئة',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'تعديل الفئة',
    /**
     * Button opening the form of a new budget, and title of that form
     */
    createBudget: 'إنشاء ميزانية',
    /**
     * Button opening the form of an existing budget, and title of that form
     */
    editBudget: 'تعديل الميزانية',
    /**
     * Name of a budget counting every expense, when the user gave it no name and it has no category or label
     */
    allExpenses: 'كل المصروفات',
    /**
     * Name of a budget counting every income, when the user gave it no name and it has no category or label
     */
    allIncome: 'كل الدخل',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: 'إنشاء دين',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: 'تعديل الدين',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: 'إنشاء سجل',
    /**
     * Label of every button that creates a planned payment: the floating button of the planned payments page, and the title and submit button of the modal it opens
     */
    createPlanned: 'إنشاء دفعة مخطّطة',
    /**
     * Tooltip of the buttons that create a record, a debt or a planned payment. Shown while they are disabled because the wallet has no account yet
     */
    requiresAccount: 'يجب إنشاء حسابك الأول قبل إضافة السجلات',
    /**
     * Shown in the record list in place of the category of a transfer between two of the wallet's accounts, and used as the name of the wallet's transfers category when a wallet is created
     */
    transfer: 'تحويل',
    /**
     * Shown in the record list in place of the category of a transfer to or from somewhere the wallet does not track
     */
    transferOutside: 'تحويل خارجي',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another of the user's wallets, named {wallet}
     */
    transferToWallet: 'تحويل إلى «{wallet}»',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another of the user's wallets, named {wallet}
     */
    transferFromWallet: 'تحويل من «{wallet}»',
    /**
     * Shown in the record list in place of the category of a transfer sending money to another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferToOtherWallet: 'تحويل إلى محفظة أخرى',
    /**
     * Shown in the record list in place of the category of a transfer receiving money from another wallet this device doesn't hold, such as a personal wallet of the person who shared this one
     */
    transferFromOtherWallet: 'تحويل من محفظة أخرى',
    /**
     * Option offered on both sides of a transfer, standing for somewhere the wallet does not track, so that money can be moved in from or out to it
     */
    outside: 'خارجي',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title of the modal it opens
     */
    editRecord: 'تعديل السجل',
    /**
     * Label of the button that saves changes to an existing record
     */
    saveRecord: 'حفظ السجل',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'إضافة سجل',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'الاسم',
    /**
     * Label of the currency field of every form that has one: the wallet and account forms
     */
    currency: 'العملة',
    /**
     * Label of the currency field of the wallet forms. The wallet's totals are shown in this currency, converting the accounts in other currencies
     */
    mainCurrency: 'العملة الرئيسية',
    /**
     * Description under the main currency field of the wallet forms
     */
    mainCurrencyDescription:
      'العملة التي تُعرض بها الإجماليات والديون والإحصاءات. يمكن تغييرها في أي وقت. يمكن أن تكون الحسابات بأي عملة',
    /**
     * Warning in the forms importing a file whose accounts are in several currencies, listed as {currencies}. An account in a currency new to the wallet is converted one to one until the user sets its exchange rate
     */
    checkRates:
      'يحتوي هذا الملف على حسابات بعملات {currencies}. تحقق من سعر صرف كل حساب بعد الاستيراد.',
    /**
     * Label of the colour field of every form that has one: the account and label forms
     */
    color: 'اللون',
    /**
     * Label of the field naming who the money goes to: in the record form while the entry takes money out, and on a debt while I owe the person, in the debt form, the record form and the split picker. Also names that field wherever the direction isn't known: the column role of an import, the preview of a cleaned payee, and the search field
     */
    payee: 'المستفيد',
    /**
     * Label of the field naming who the money comes from: in the record form while the entry brings money in, and on a debt while the person owes me, in the debt form, the record form and the split picker
     */
    payer: 'الدافع',
    /**
     * Label of the free text field describing a record or a debt
     */
    description: 'الوصف',
    /**
     * Label of the amount field of the record and debt forms. A negative amount is money spent and a positive one is money received
     */
    amount: 'المبلغ',
    /**
     * Label of the account field of the record and debt forms
     */
    account: 'الحساب',
    /**
     * Label of the date field of the debt forms
     */
    date: 'التاريخ',
    /**
     * Label of the category field of a record, and title of the category picker
     */
    category: 'الفئة',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'الوسوم',
    /**
     * Shown in the dropdown of a labels field when it has no label to list. The wallet may have no labels, or the search may match no label
     */
    noLabels: 'لا توجد وسوم',
    /**
     * Shown in place of the value of a field the user has not picked anything for yet
     */
    choose: 'اختر…',
    /**
     * Title of the error notification shown when the payments that have come due could not be recorded
     */
    materialiseFailed: 'تعذّر تسجيل الدفعات المستحقة',
    plannedTip: {
      /**
       * Title of the tip shown after the user saved their first planned payment, pointing at the menu entry that lists them
       */
      title: 'حُفظت ضمن «الدفعات المخطّطة»',
      /**
       * Text of the tip on the "Planned payments" menu entry. Validating turns one occurrence of the planned payment into a record
       */
      body: 'تصبح سجلًا بعد أن تسجّلها، أو من تلقاء نفسها مع «التسجيل التلقائي».',
    },
    paymentsRecorded: {
      /**
       * Title of the notification shown when the iPhone app opens and records the Apple Pay transactions the Shortcuts automation queued since. The count is interpolated as {n}, and the name of the wallet they were recorded in as {wallet}
       */
      title:
        'لا معاملات Apple Pay سُجّلت في «{wallet}» أثناء غيابك | معاملة Apple Pay واحدة سُجّلت في «{wallet}» أثناء غيابك | معاملتا Apple Pay سُجّلتا في «{wallet}» أثناء غيابك | {n} معاملات Apple Pay سُجّلت في «{wallet}» أثناء غيابك | {n} معاملة Apple Pay سُجّلت في «{wallet}» أثناء غيابك | {n} معاملة Apple Pay سُجّلت في «{wallet}» أثناء غيابك',
      /**
       * Button of that notification, opening the records page filtered to the recorded transactions
       */
      show: 'عرض',
    },
    paymentsTip: {
      /**
       * Title of the notification shown once in the iPhone app, after the user typed an expense by hand, suggesting the Apple Pay automation
       */
      title: 'أتمتة Apple Pay',
      /**
       * Text of the notification suggesting the Apple Pay automation
       */
      description:
        'باستخدام الاختصارات، يمكنك إدخال معاملات Apple Pay في naito Wallet تلقائيًا.',
      /**
       * Button of that notification, opening the Apple Pay section of the settings
       */
      setUp: 'إعداد',
    },
    categoriesLabelsTip: {
      /**
       * Title of the tip shown the first time the user opens the categories page or the labels page
       */
      title: 'الفئات والوسوم',
      /**
       * Text of the tip on the categories and labels pages. A record has one category and any number of labels
       */
      body: 'تُصنّف الفئات السجلات. أما الوسوم فتتبع السجلات عبر الفئات، مثل رحلة أو مشروع أو عادة.',
    },
    demo: {
      kinds: {
        /**
         * Name of a demo wallet of made-up personal finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        personal: 'شخصية',
        /**
         * Name of a demo wallet of a small business's made-up finances, which stays on this device so the user can explore the app with examples. Also the button creating one, in the settings and in the modal offering a demo before the first wallet
         */
        business: 'عمل صغير',
      },
      /**
       * Title of the error toast shown when a demo wallet could not be created
       */
      failed: 'تعذّر إنشاء المحفظة التجريبية',
    },
  },
  categories: {
    required: {
      /**
       * Name of the category of transfers between accounts
       */
      transfers: 'التحويلات',
      /**
       * Name of the category of opening balances and balance corrections
       */
      adjustments: 'التسويات',
      /**
       * Name of the category of debt records where money leaves the wallet, such as lending or repaying
       */
      loanInterests: 'قروض، فوائد',
      /**
       * Name of the category of debt records where money arrives, such as borrowing or being repaid
       */
      lendingRenting: 'إقراض، تأجير',
      /**
       * Name of the category of records nobody categorised yet, such as imported ones
       */
      missing: 'غير مصنّفة',
    },
    personal: {
      /**
       * Name of a category, at the root of the tree
       */
      foodDrinks: 'طعام، مشروبات',
      /**
       * Name of a category, under "Food, drinks"
       */
      barCafe: 'بار، مقهى',
      /**
       * Name of a category, under "Food, drinks"
       */
      groceries: 'بقالة',
      /**
       * Name of a category, under "Food, drinks"
       */
      restaurantFastFood: 'مطعم، وجبات سريعة',
      /**
       * Name of a category, at the root of the tree
       */
      shopping: 'تسوّق',
      /**
       * Name of a category, under "Shopping"
       */
      clothesShoes: 'ملابس، أحذية',
      /**
       * Name of a category, under "Shopping"
       */
      electronicsAccessories: 'إلكترونيات، إكسسوارات',
      /**
       * Name of a category, under "Shopping"
       */
      homeGarden: 'منزل، حديقة',
      /**
       * Name of a category, under "Shopping"
       */
      petsAnimals: 'حيوانات أليفة',
      /**
       * Name of a category, under "Shopping"
       */
      stationeryTools: 'قرطاسية، أدوات',
      /**
       * Name of a category, at the root of the tree
       */
      housing: 'سكن',
      /**
       * Name of a category, under "Housing"
       */
      energyUtilities: 'طاقة، مرافق',
      /**
       * Name of a category, under "Housing"
       */
      maintenanceRepairs: 'صيانة، إصلاحات',
      /**
       * Name of a category, under "Housing"
       */
      mortgage: 'رهن عقاري',
      /**
       * Name of a category, under "Housing"
       */
      propertyInsurance: 'تأمين العقار',
      /**
       * Name of a category, under "Housing"
       */
      rent: 'إيجار',
      /**
       * Name of a category, under "Housing"
       */
      services: 'خدمات',
      /**
       * Name of a category, at the root of the tree
       */
      transportation: 'نقل',
      /**
       * Name of a category, under "Transportation"
       */
      businessTrips: 'رحلات عمل',
      /**
       * Name of a category, under "Transportation"
       */
      longDistance: 'مسافات طويلة',
      /**
       * Name of a category, under "Transportation"
       */
      publicTransport: 'نقل عام',
      /**
       * Name of a category, under "Transportation"
       */
      taxi: 'سيارة أجرة',
      /**
       * Name of a category, at the root of the tree
       */
      vehicle: 'مركبة',
      /**
       * Name of a category, under "Vehicle"
       */
      fuelElectricity: 'وقود، كهرباء',
      /**
       * Name of a category, under "Vehicle"
       */
      leasing: 'تأجير تمويلي',
      /**
       * Name of a category, under "Vehicle"
       */
      parking: 'مواقف',
      /**
       * Name of a category, under "Vehicle"
       */
      rentals: 'استئجار',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleInsurance: 'تأمين المركبة',
      /**
       * Name of a category, under "Vehicle"
       */
      vehicleMaintenance: 'صيانة المركبة',
      /**
       * Name of a category, at the root of the tree
       */
      lifeEntertainment: 'حياة، ترفيه',
      /**
       * Name of a category, under "Life, entertainement"
       */
      activeSportFitness: 'رياضة، لياقة',
      /**
       * Name of a category, under "Life, entertainement"
       */
      booksAudioSubscriptions: 'كتب، صوتيات، اشتراكات',
      /**
       * Name of a category, under "Life, entertainement"
       */
      charityGifts: 'تبرعات، هدايا',
      /**
       * Name of a category, under "Life, entertainement"
       */
      cultureSportEvents: 'فعاليات ثقافية ورياضية',
      /**
       * Name of a category, under "Life, entertainement"
       */
      educationDevelopment: 'تعليم، تطوير',
      /**
       * Name of a category, under "Life, entertainement"
       */
      healthCareDoctor: 'رعاية صحية، طبيب',
      /**
       * Name of a category, under "Life, entertainement"
       */
      hobbies: 'هوايات',
      /**
       * Name of a category, under "Life, entertainement"
       */
      holidayTripsHotels: 'عطلات، رحلات، فنادق',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lifeEvents: 'مناسبات',
      /**
       * Name of a category, under "Life, entertainement"
       */
      lotteryGambling: 'يانصيب، مقامرة',
      /**
       * Name of a category, under "Life, entertainement"
       */
      tvStreaming: 'تلفاز، بث',
      /**
       * Name of a category, under "Life, entertainement"
       */
      wellnessBeauty: 'عافية، جمال',
      /**
       * Name of a category, at the root of the tree
       */
      communicationPc: 'اتصالات، حاسوب',
      /**
       * Name of a category, under "Communication, PC"
       */
      internet: 'إنترنت',
      /**
       * Name of a category, under "Communication, PC"
       */
      phoneCellPhone: 'هاتف، جوال',
      /**
       * Name of a category, under "Communication, PC"
       */
      postalServices: 'خدمات البريد',
      /**
       * Name of a category, under "Communication, PC"
       */
      softwareAppsGames: 'برمجيات، تطبيقات، ألعاب',
      /**
       * Name of a category, at the root of the tree
       */
      financialExpenses: 'مصروفات مالية',
      /**
       * Name of a category, under "Financial expenses"
       */
      advisory: 'استشارات',
      /**
       * Name of a category, under "Financial expenses"
       */
      chargesFees: 'رسوم، عمولات',
      /**
       * Name of a category, under "Financial expenses"
       */
      fines: 'غرامات',
      /**
       * Name of a category, under "Financial expenses"
       */
      insurances: 'تأمينات',
      /**
       * Name of a category, under "Financial expenses"
       */
      taxes: 'ضرائب',
      /**
       * Name of a category, at the root of the tree
       */
      investments: 'استثمارات',
      /**
       * Name of a category, under "Investments"
       */
      collections: 'مقتنيات',
      /**
       * Name of a category, under "Investments"
       */
      financialInvestments: 'استثمارات مالية',
      /**
       * Name of a category, under "Investments"
       */
      realty: 'عقارات',
      /**
       * Name of a category, under "Investments"
       */
      savings: 'مدخرات',
      /**
       * Name of a category, under "Investments"
       */
      vehiclesChattels: 'مركبات، ممتلكات منقولة',
      /**
       * Name of a category, at the root of the tree
       */
      income: 'الدخل',
      /**
       * Name of a category, under "Income"
       */
      checksCoupons: 'شيكات، قسائم',
      /**
       * Name of a category, under "Income"
       */
      duesGrants: 'مستحقات، منح',
      /**
       * Name of a category, under "Income"
       */
      gifts: 'هدايا',
      /**
       * Name of a category, under "Income"
       */
      interestsDividends: 'فوائد، أرباح موزعة',
      /**
       * Name of a category, under "Income"
       */
      incomeLotteryGambling: 'يانصيب، مقامرة',
      /**
       * Name of a category, under "Income"
       */
      refunds: 'استردادات (ضرائب، مشتريات)',
      /**
       * Name of a category, under "Income"
       */
      rentalIncome: 'دخل الإيجار',
      /**
       * Name of a category, under "Income"
       */
      sale: 'بيع',
      /**
       * Name of a category, under "Income"
       */
      wageInvoices: 'أجور، فواتير',
      /**
       * Name of a category, at the root of the tree
       */
      others: 'أخرى',
    },
    business: {
      /**
       * Name of a category, at the root of the tree
       */
      salesRevenue: 'إيرادات المبيعات',
      /**
       * Name of a category, under "Sales revenue"
       */
      products: 'منتجات',
      /**
       * Name of a category, under "Sales revenue"
       */
      services: 'خدمات',
      /**
       * Name of a category, at the root of the tree
       */
      otherRevenue: 'إيرادات أخرى',
      /**
       * Name of a category, under "Other revenue"
       */
      interestCapitalGains: 'فوائد، أرباح رأسمالية',
      /**
       * Name of a category, under "Other revenue"
       */
      miscellaneousRevenue: 'إيرادات متنوعة',
      /**
       * Name of a category, under "Other revenue"
       */
      refunds: 'استردادات (ضرائب)',
      /**
       * Name of a category, at the root of the tree
       */
      newFunding: 'تمويل جديد',
      /**
       * Name of a category, under "New funding"
       */
      newEquityInvestments: 'استثمارات جديدة في رأس المال',
      /**
       * Name of a category, under "New funding"
       */
      newNotesBonds: 'سندات وأوراق جديدة',
      /**
       * Name of a category, at the root of the tree
       */
      spaceEquipment: 'مساحة، معدات',
      /**
       * Name of a category, under "Space, equipment"
       */
      equipmentRent: 'إيجار المعدات، تأجير تمويلي',
      /**
       * Name of a category, under "Space, equipment"
       */
      repairsMaintenance: 'إصلاحات، صيانة',
      /**
       * Name of a category, under "Space, equipment"
       */
      spaceRent: 'إيجار المكان',
      /**
       * Name of a category, under "Space, equipment"
       */
      utilities: 'مرافق',
      /**
       * Name of a category, at the root of the tree
       */
      payrollTravel: 'رواتب، سفر',
      /**
       * Name of a category, under "Payroll, travel"
       */
      contractors: 'مقاولون',
      /**
       * Name of a category, under "Payroll, travel"
       */
      educationTeamEvents: 'تدريب، فعاليات الفريق',
      /**
       * Name of a category, under "Payroll, travel"
       */
      employees: 'موظفون',
      /**
       * Name of a category, under "Payroll, travel"
       */
      travelExpenses: 'مصروفات السفر',
      /**
       * Name of a category, at the root of the tree
       */
      inventoryPurchase: 'شراء المخزون',
      /**
       * Name of a category, under "Inventory purchase"
       */
      goodsForSale: 'بضائع للبيع',
      /**
       * Name of a category, under "Inventory purchase"
       */
      material: 'مواد',
      /**
       * Name of a category, under "Inventory purchase"
       */
      otherSupplies: 'مستلزمات أخرى',
      /**
       * Name of a category, under "Inventory purchase"
       */
      parts: 'قطع',
      /**
       * Name of a category, at the root of the tree
       */
      operationalServices: 'خدمات تشغيلية',
      /**
       * Name of a category, under "Operational services"
       */
      customerServices: 'خدمة العملاء',
      /**
       * Name of a category, under "Operational services"
       */
      logisticsServices: 'خدمات لوجستية',
      /**
       * Name of a category, under "Operational services"
       */
      marketingSalesServices: 'خدمات التسويق والمبيعات',
      /**
       * Name of a category, under "Operational services"
       */
      operationsComputingServices: 'العمليات، خدمات الحوسبة',
      /**
       * Name of a category, under "Operational services"
       */
      otherKeyServices: 'خدمات رئيسية أخرى',
      /**
       * Name of a category, at the root of the tree
       */
      otherBillsCharges: 'فواتير ورسوم أخرى',
      /**
       * Name of a category, under "Other bills, charges"
       */
      accountingLegalServices: 'خدمات المحاسبة والقانون',
      /**
       * Name of a category, under "Other bills, charges"
       */
      interestChargesInsurance: 'فوائد، رسوم، تأمين',
      /**
       * Name of a category, under "Other bills, charges"
       */
      otherAdminExpenses: 'مصروفات إدارية أخرى',
      /**
       * Name of a category, under "Other bills, charges"
       */
      softwareTelecom: 'برمجيات، اتصالات',
      /**
       * Name of a category, under "Other bills, charges"
       */
      taxes: 'ضرائب',
      /**
       * Name of a category, at the root of the tree
       */
      loansRepayment: 'سداد القروض',
      /**
       * Name of a category, under "Loans repayment"
       */
      notesBonds: 'سندات، أوراق مالية',
      /**
       * Name of a category, at the root of the tree
       */
      assetsPurchase: 'شراء الأصول',
      /**
       * Name of a category, under "Assets purchase"
       */
      equipmentTools: 'معدات، أدوات',
      /**
       * Name of a category, under "Assets purchase"
       */
      informationTechnology: 'تقنية المعلومات',
      /**
       * Name of a category, under "Assets purchase"
       */
      licences: 'تراخيص',
      /**
       * Name of a category, under "Assets purchase"
       */
      machinesVehicles: 'آلات، مركبات',
      /**
       * Name of a category, under "Assets purchase"
       */
      propertyFurniture: 'عقارات، أثاث',
    },
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'تسجيل الدخول',
      /**
       * Description search engines and link previews show for the login page. About 155 characters at most, since longer ones are cut
       */
      description:
        'سجّل الدخول لمزامنة محافظك بين أجهزتك ومع من تشاركها معهم. تشفير من طرف إلى طرف، فلا يقرؤها أحد غيرك، ونحن منهم.',
      form: {
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'كلمة المرور',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'الوثوق بهذا الجهاز',
        /**
         * Tooltip of the link to the naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
         *
         * Check official documentation name in the corresponding language
         */
        trustTooltip: 'الأجهزة الموثوقة وغير الموثوقة',
        /**
         * Shown under the trust checkbox in the login and signup forms when it is checked and locked, because the wallets created on this device without an account move to the account
         */
        trustForced:
          'مطلوب للاحتفاظ بالمحافظ الموجودة على هذا الجهاز، والتي ستنتقل إلى حسابك.',
      },
      /**
       * Label of the button on the login page that opens the documentation about what the user can still do without their password. No one can reset the password, so it must not read like a password reset
       */
      recoveryOptions: 'خيارات الاسترداد',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'إنشاء حساب',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'الاستخدام بلا اتصال ودون حساب',
      /**
       * Title of the error notification shown when logging in or unlocking fails. Its description says why
       */
      failed: 'فشل تسجيل الدخول',
    },
    signup: {
      /**
       * Title of the signup page, shown above the signup form. Also the label of the form's submit button, and of the button opening the signup page under the offer on the subscription page
       */
      signup: 'إنشاء حساب',
      /**
       * Description search engines and link previews show for the signup page. About 155 characters at most, since longer ones are cut
       */
      description:
        'أنشئ حسابًا بلا اسم ولا بريد إلكتروني ولا رقم هاتف. زامن محافظك وشاركها بتشفير من طرف إلى طرف، وتُخزَّن في سويسرا.',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'تأكيد كلمة المرور',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'إنشاء اسم آخر',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'جارٍ الإنشاء...',
        /**
         * Shown under the username field in the signup form
         */
        saveUsername: 'احفظه مع كلمة مرورك. ستحتاج إلى الاثنين لتسجيل الدخول.',
        /**
         * Label of the checkbox in the signup form and in the password change form confirming the user understands that nobody can recover their data if they forget their password
         *
         * A link to the naito Wallet documentation about it, named "Learn more", is interpolated as {more}
         */
        noRecovery:
          'أدرك أنه لا يمكن لأحد استرجاع بياناتي إذا نسيت كلمة المرور. {more}',
        /**
         * Label of the checkbox in the signup form accepting the Terms of Service and the Privacy Policy
         *
         * A link to the Terms of Service, named "Terms of Service", is interpolated as {terms}, and a link to the Privacy Policy, named "Privacy Policy", as {privacy}
         */
        acceptTerms: 'قرأت {terms} و{privacy} وأوافق عليهما',
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'استخدام حساب موجود',
      /**
       * Title of the error notification shown when creating the account fails. Its description says why
       */
      failed: 'فشل إنشاء الحساب',
      /**
       * Title of the error notification shown when the server could not generate a username for the signup form. Its description says why
       */
      generateFailed: 'تعذّر إنشاء اسم مستخدم',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'الرئيسية',
      /**
       * Title of the home page in search results, link previews and the browser tab. About 60 characters at most, since longer ones are cut
       */
      searchTitle: 'naito Wallet: ميزانية خاصة بلا تسجيل دخول بنكي',
      /**
       * Description search engines and link previews show for the home page. About 155 characters at most, since longer ones are cut
       */
      description:
        'تطبيق ميزانية وتتبّع مصروفات خاص، بلا تسجيل دخول بنكي ولا ذكاء اصطناعي ولا إعلانات. استورد ملف مصرفك وتابع ديونك مع الأصدقاء. مجاني في متصفحك.',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'أنشئ محفظة جديدة فارغة لا يقرؤها غيرك',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'لا توجد محفظة بعد. أنشئ أولى محافظك!',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'محفظة مشتركة',
      /**
       * Name given to the copy made when duplicating a wallet, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (نسخة)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'فشل النسخ',
      tip: {
        /**
         * Title of the tip on the only wallet of the home page, shown once the user has their first wallet
         */
        title: 'محفظتك الأولى',
        /**
         * Text of the tip on the only wallet of the home page, inviting the user to open it
         */
        body: 'تهانينا على محفظتك الأولى! افتحها لإضافة حساباتك.',
      },
    },
    share: {
      /**
       * Title of the page that manages all share features, also shown as tooltip in the nav
       */
      share: 'مشاركة',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'رابط التحية الخاص بك',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'أنشئ رابطًا قابلًا للمشاركة ليتحقق الآخرون من هويتك ويشاركوا المحافظ معك',
        /**
         * Shown above the nickname field to explain where it will be seen and what it defaults to
         */
        hint: 'الاسم الذي يراه الآخرون عند فتح رابطك. الافتراضي هو اسم المستخدم',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'الاسم المستعار',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'احصل على الرابط',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip: 'أنشئ رابطًا ورمز QR يعرّفان بك بهذا الاسم المستعار',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'المستخدمون المعروفون',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'مستخدمون تحققت من هوياتهم سابقًا',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'لا أحد بعد. افتح رابط تحية أحدهم لإضافته، أو امسح رمز QR الخاص به أدناه.',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'إضافة مستخدم من رمز QR',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip: 'افتح الكاميرا لمسح رمز QR للتحية من شخص معك',
      },
      apiAccess: {
        /**
         * Heading of the share page's section about API keys, which let the user's own programs read or write some of their wallets
         */
        title: 'الوصول عبر API',
        /**
         * Shown under the heading of the API access section
         */
        description: 'اسمح لبرامج خارجية بالتعامل مع naito Wallet',
        /**
         * Label of the button that opens the page managing API keys
         */
        manage: 'إدارة مفاتيح API',
        /**
         * Tooltip and accessible name of the switch left of the button managing API keys. The switch turns API access on for this device. Turning it on opens a modal explaining API access first. Turning it off revokes every key
         */
        enable: 'تفعيل الوصول عبر API',
      },
    },
    'share-api': {
      /**
       * Title of the page that manages API keys, which let a program of the user read or write some of their wallets
       */
      'share-api': 'مفاتيح API',
      /**
       * Shown under the title of the API keys page
       */
      description:
        'للمستخدمين المتقدمين فقط. أنشئ مفتاحًا لكل برنامج خارجي يحتاج إلى الوصول إلى بعض محافظك. احذف أي مفتاح غير مستخدم لتحمي بياناتك',
      /**
       * Shown instead of the list of API keys when the user has none
       */
      empty: 'لا توجد مفاتيح API بعد',
      /**
       * Label of the button that opens the modal creating an API key
       */
      create: 'إنشاء مفتاح API',
      /**
       * Shown under an API key's name, with when a program last used it. {date} is a date and time
       */
      lastUsed: 'آخر استخدام {date}',
      /**
       * Shown under an API key's name when no program used it yet
       */
      neverUsed: 'لم يُستخدم بعد',
      /**
       * Warning on an API key that can no longer reach some of its wallets, because their key was replaced. Shown in place of when the key was last used
       */
      lost: 'بعض المحافظ لم تعد متاحة. أنشئ مفتاحًا جديدًا',
      /**
       * Name shown for an API key whose details can't be decrypted, which only happens if the server tampered with them
       */
      unreadable: 'مفتاح غير مقروء',
      /**
       * Label of the icon button that revokes an API key
       */
      revoke: 'إلغاء الوصول',
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'التحية',
      /**
       * Shown under the title of the greeting page when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'سبق أن تحققت من هذا المستخدم',
      /**
       * Shown under the title of the greeting page when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'مستخدم يعرّف بنفسه باسم: «{nickname}»',
      /**
       * Shown under the title of the greeting page when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'مستخدم تحققت منه سابقًا يعرّف بنفسه باسم: «{nickname}»',
      /**
       * Shown under the title of the greeting page when the greeting link cannot be read
       */
      damaged: 'رابط التحية هذا ناقص أو تالف',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'الإدخال السابق لنفس المستخدم',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'اسمك المستعار له',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'اسمك المستعار الجديد له',
      /**
       * Label of the button that stores a new known user
       */
      add: 'إضافة إلى المستخدمين المعروفين',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: 'تحقق من هذا المستخدم وأضفه إلى مستخدميك المعروفين',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'تحديث المستخدم المعروف',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip: 'تحقق من المفاتيح الجديدة لهذا المستخدم واستبدل إدخاله',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'تم التحقق من المستخدم',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription:
        'الاسم المستعار: «{nickname}» (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'فشل التحقق',
    },
    subscription: {
      /**
       * Title of the page where the user pays for their account, also shown as label in the nav
       */
      subscription: 'الاشتراك',
      paymentsOff: {
        /**
         * Title of the alert on the subscription page when the server the app syncs with takes no payments, such as a self-hosted one
         */
        title: 'الدفع متوقف',
        /**
         * Text of the alert on the subscription page when the server takes no payments. Its accounts never expire, so the offer below is greyed out
         */
        description: 'هذا الخادم لا يقبل مدفوعات. حساباته لا تنتهي صلاحيتها.',
      },
      /**
       * Subtitle of the subscription page
       */
      description: 'أضف وقتًا إلى حسابك',
      /**
       * Notice under the card presenting the subscription, saying what naito Wallet is not. Its name can be mistaken for a payment or cryptocurrency wallet
       */
      disclaimer:
        'naito Wallet أداة لتسجيل أموالك. وهي ليست بنكًا ولا خدمة دفع ولا محفظة عملات رقمية، ولا تحتفظ بالأموال ولا تنقلها أبدًا. لا شيء مما تعرضه يُعدّ نصيحة مالية.',
      /**
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'أوقف الدفع واحذف حسابك. تبقى محافظك على هذا الجهاز',
      status: {
        /**
         * State of an account with paid time left, where the last paid day is interpolated as {date}
         */
        paidUntil: 'مدفوع حتى {date}',
        /**
         * State of an account whose paid time ended, where the day it ended is interpolated as {date}. Also shown during the grace period, while the account still syncs
         */
        expiredOn: 'انتهى الوقت في {date}',
      },
      /**
       * Button under the account's state on the subscription page, shown while the user has automatic top-ups or pending payments. It opens their list
       */
      pending: 'عمليات الشحن التلقائية والمعلّقة',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'تعذّر تحميل عمليات الشحن',
      cancelledInStore: {
        /**
         * Alert on the subscription page, when the user cancelled their Google Play subscription. It still pays until its end
         */
        google: 'تم إلغاء اشتراكك في Google Play ولن يتجدد.',
        /**
         * Alert on the subscription page, when the user cancelled their App Store subscription. It still pays until its end
         */
        apple: 'تم إلغاء اشتراكك في App Store ولن يتجدد.',
      },
      managedInStore: {
        /**
         * Alert on the subscription page of the website, when the account pays through a Google Play subscription
         */
        google:
          'يتجدد اشتراكك عبر Google Play. أدره أو ألغه من تطبيق Google Play.',
        /**
         * Alert on the subscription page of the website, when the account pays through an App Store subscription
         */
        apple: 'يتجدد اشتراكك عبر App Store. أدره أو ألغه من إعدادات جهازك.',
      },
      offer: {
        /**
         * Shown right after the monthly price of the subscription, such as "CHF 3"
         */
        perMonth: '/شهر',
        /**
         * Label of the button that opens the top-up modal. Also the title of that modal, and the action of the notice shown at the top of every page
         */
        addTime: 'إضافة وقت',
        manage: {
          /**
           * Label of the button that opens the Google Play page where the user manages or cancels their subscription
           */
          google: 'الإدارة في Google Play',
          /**
           * Label of the button that opens the App Store page where the user manages or cancels their subscription
           */
          apple: 'الإدارة في App Store',
        },
      },
    },
    paywall: {
      /**
       * Title of the page of the Android and iOS apps that sells the subscription, shown after signup and whenever the account has no paid time
       */
      paywall: 'اشتراك',
      /**
       * Label of the button on the paywall that opens the modal deleting the user's account
       */
      deleteAccount: 'حذف الحساب',
      /**
       * Name of the link to the naito.one Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: 'شروط الخدمة',
      /**
       * Name of the link to the naito.one Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'سياسة الخصوصية',
      /**
       * Name of the link to the naito.one Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'سياسة اشتراكات المتاجر',
      /**
       * Name of the link to the naito.one support page, at the bottom of the paywall
       */
      support: 'الدعم',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'الإعدادات',
      links: {
        /**
         * Heading of the section of the settings page that lists the pages of the naito.one website: documentation, support and legal documents
         */
        title: 'المساعدة والقانون',
        /**
         * Name of the link to the naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'التوثيق',
        /**
         * Name of the link to the naito.one support page, in the list of links on the settings page
         */
        support: 'الدعم',
        /**
         * Name of the link to the naito.one Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'سياسة الدفع',
        /**
         * Name of the link to the naito.one Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'سياسة اشتراكات المتاجر',
        /**
         * Name of the link to the naito.one legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
         *
         * Check official document name in the corresponding language
         */
        legalNotice: 'الإشعار القانوني',
      },
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'تغيير كلمة المرور',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'تغيير كلمة المرور سيعيد تشفير جميع محافظك. ستضطر إلى إرسال روابط تحية جديدة إلى كل من يشاركون محفظة معك لاستعادة الوصول',
        form: {
          /**
           * Shown under the disabled username field of the change password form
           */
          usernameHelp: 'لا يمكن تغيير اسم المستخدم',
          /**
           * Label of the current password field in the change password form
           */
          password: 'كلمة المرور الحالية',
          /**
           * Label of the new password field in the change password form
           */
          newPassword: 'كلمة المرور الجديدة',
          /**
           * Label of the new password confirmation field in the change password form
           */
          confirmNewPassword: 'تأكيد كلمة المرور الجديدة',
          /**
           * Label of the checkbox to confirm the user understands that losing this device during the key rotation loses their data, in the change password form
           */
          understandRotation:
            'أدرك أنه إذا فُقد هذا الجهاز أثناء استبدال مفاتيحي، فسأفقد الوصول إلى كل بياناتي حتى لو تذكرت كلمات مروري، ما لم يحتفظ جهاز موثوق آخر بالبيانات دون اتصال. يمكن دائمًا استئناف استبدال المفاتيح المتوقف.',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'تغيير كلمة المرور يتطلب جلسة على جهاز موثوق. سجّل الدخول مجددًا وثق بهذا الجهاز.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'يجري استبدال مفتاح إحدى المحافظ. انتظر حتى ينتهي قبل تغيير كلمة المرور.',
        /**
         * Progress prefix shown before the current step, where the current step number is interpolated as {current} and the total number of steps as {total}
         */
        progress: '{current}/{total}:',
        /**
         * Progress shown while the account keys are replaced
         */
        replacing: 'جارٍ استبدال مفاتيح حسابك...',
        /**
         * Progress shown while a wallet the user owns is given a new key, where the name of the wallet is interpolated as {name}
         */
        rotating: 'جارٍ إعطاء «{name}» مفتاحًا جديدًا...',
        /**
         * Progress shown while the rotation of a wallet another device started is taken over, before the password changes, where the name of the wallet is interpolated as {name}
         */
        takingOver: 'جارٍ استلام استبدال مفتاح «{name}»...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'تم تغيير كلمة المرور',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'فشل تغيير كلمة المرور',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed: 'فشل إعطاء محافظك مفاتيح جديدة، وستتم إعادة المحاولة',
        confirm: {
          /**
           * Title of the modal shown before the password changes, asking the user to confirm everything the key rotations need, such as who keeps access to the wallets they own
           */
          title: 'تأكيد تغيير كلمة المرور',
          /**
           * Paragraph of the password change confirmation, shown when API access is on. The password change deletes every API key, because someone who knew the old password could have created one
           */
          apiKeys:
            'تُحذف مفاتيح API الخاصة بك، فكل من عرف كلمة مرورك القديمة كان يمكنه إنشاء مفتاح. أنشئ مفاتيح جديدة بعد ذلك من صفحة المشاركة.',
          /**
           * Title of the same modal while the password changes and the wallets get new keys, which needs nothing from the user
           */
          changing: 'جارٍ تغيير كلمة المرور',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'كل من تُبقيهم محدَّدين سيحصلون على الوصول إلى محافظك مجددًا بمفاتيحك الجديدة. تحقق من إصدار كل منهم وتاريخ التحقق منه. إذا لم يكن أحدهم بالإصدار الذي تحققت منه، فألغِ تحديده: سيفقد الوصول، ويمكنك التحقق منه مجددًا برابط تحية ثم مشاركة المحفظة معه مرة أخرى. {more}',
          /**
           * Paragraph of the confirmation modal naming the wallets another device started giving a new key and never finished, whose rotation the password change takes over. The quoted names of the wallets are interpolated as {names}
           */
          takeOver:
            'بدأ جهاز آخر استبدال مفاتيح {names} ولم ينتهِ. تغيير كلمة المرور يستلم ذلك الاستبدال أولًا.',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            'جهاز آخر يستبدل مفاتيح المحافظ {ids}، وهذا الجهاز لا يخزّنها. تبقى مقفلة حتى ينتهي ذلك الجهاز.',
        },
      },
      deleteAccount: {
        /**
         * Label of the button on the settings page that opens the modal confirming the deletion of the account
         */
        title: 'حذف الحساب',
        /**
         * Tooltip of the button that opens the modal confirming the deletion of the account
         */
        description:
          'افتح نافذة لتأكيد حذف حسابك وكل محفظة تملكها، مع خيار تصديرها أولًا.',
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': 'نظرة عامة',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': 'الحسابات',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: 'لا توجد حسابات بعد. أنشئ أولها!',
      /**
       * Shown in place of the list when the wallet has accounts but none matches the search
       */
      noMatch: 'لا يوجد حساب مطابق.',
      /**
       * Option ordering the accounts by their current balance, highest first
       */
      sortBalance: 'حسب الرصيد',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'السجلات',
      /**
       * Shown under the title of the records page in place of its dates when the page shows records of all time
       */
      allTime: 'كل الأوقات',
      /**
       * Button at the bottom of the filter sheet of the records page, which opens the export modal for the records the page shows
       */
      export: 'تصدير السجلات الظاهرة',
      /**
       * Title of the alert shown on the records page after an import, until the user closes it. The number of rows imported is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported:
        'لم يُستورد أي صف | استُورد صف واحد | استُورد صفان | استُوردت {count} صفوف | استُورد {count} صفًا | استُورد {count} صف',
      /**
       * In the alert shown after an import, when some imported rows got no category, so they went under the "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedMissing:
        'لم نتمكن من اختيار فئة لأي منها. | لم نتمكن من اختيار فئة لواحد منها. | لم نتمكن من اختيار فئة لاثنين منها. | لم نتمكن من اختيار فئة لـ{count} منها. | لم نتمكن من اختيار فئة لـ{count} منها. | لم نتمكن من اختيار فئة لـ{count} منها.',
      /**
       * In the alert shown after an import, when some imported rows are transfers whose other account the file doesn't name, so they went to "Outside", meaning out of the wallet. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      importedOutside:
        'لم يخرج أي تحويل من المحفظة. إن كان قد ذهب إلى أحد حساباتك، فعدّل السجل لاختياره. | خرج تحويل واحد من المحفظة. إن كان قد ذهب إلى أحد حساباتك، فعدّل السجل لاختياره. | خرج تحويلان من المحفظة. إن كانا قد ذهبا إلى حسابين من حساباتك، فعدّل السجلين لاختيارهما. | خرجت {count} تحويلات من المحفظة. إن كانت قد ذهبت إلى بعض حساباتك، فعدّل السجلات لاختيارها. | خرج {count} تحويلًا من المحفظة. إن كانت قد ذهبت إلى بعض حساباتك، فعدّل السجلات لاختيارها. | خرج {count} تحويل من المحفظة. إن كانت قد ذهبت إلى بعض حساباتك، فعدّل السجلات لاختيارها.',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported transfers going outside the wallet
       */
      showOutside: 'عرض التحويلات',
      /**
       * Button of the alert shown after an import, filtering the records page to the imported rows under the "Missing" category
       */
      showMissing: 'عرض المفقودة',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'الإحصاءات',
      tabs: {
        /**
         * Label of the tab of the statistics page showing what the wallet holds and how that moved over the period
         */
        balance: 'الرصيد',
        /**
         * Label of the tab of the statistics page showing what the planned payments of the period ahead come to
         */
        projections: 'التوقعات',
        /**
         * Label of the tab of the statistics page showing what came in and what went out over the period
         */
        cashFlow: 'التدفق النقدي',
        /**
         * Label of the tab of the statistics page showing where the money of the period went
         */
        expenses: 'المصروفات',
        /**
         * Label of the tab of the statistics page showing the figures of the period as tables
         */
        reports: 'التقارير',
      },
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'الدفعات المخطّطة',
      /**
       * Shown under the title of the planned payments page, saying the list has no span to choose: it holds every planned payment, whenever it falls due
       */
      showsAll: 'الدفعات المخطّطة في كل الفترات',
      /**
       * Shown in place of the list when the wallet has no planned payment
       */
      empty: 'لا توجد دفعات مخطّطة في هذه المحفظة.',
      /**
       * Shown in place of the list when the wallet has planned payments but none matches the filter and the search
       */
      noMatch: 'لا توجد دفعة مخطّطة مطابقة.',
      kinds: {
        /**
         * Option of the filter that leaves only the planned payments bringing money in
         */
        income: 'الدخل',
        /**
         * Option of the filter that leaves only the planned payments taking money out
         */
        expense: 'المصروفات',
        /**
         * Option of the filter that leaves only the planned transfers
         */
        transfer: 'التحويلات',
      },
      /**
       * Option ordering the planned payments by when they next come round, soonest first
       */
      sortNext: 'حسب التاريخ التالي',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has planned payments but none of them is active
         */
        active: 'لا توجد دفعة مخطّطة نشطة.',
        /**
         * Shown in place of the list when the wallet has planned payments but none of them has ended
         */
        ended: 'لا توجد دفعة مخطّطة منتهية.',
      },
      openTip: {
        /**
         * Title of the tip on the first planned payment of the list
         */
        title: 'فتح دفعة مخطّطة',
        /**
         * Text of the tip on the first planned payment of the list
         */
        body: 'انقر على دفعة مخطّطة لترى تفاصيلها وتواريخها القادمة والسجلات التي أنشأتها بالفعل.',
      },
      formTip: {
        /**
         * Title of the tip on the date and repeat fields of the form, shown the first time the user creates a planned payment from this page
         */
        title: 'مرة واحدة أو متكررة',
        /**
         * Text of the tip on the date and repeat fields of the form. The form is the one used for records everywhere in the app
         */
        body: 'إنه النموذج نفسه المستخدم للسجلات. يمكن أن تحدث الدفعة المخطّطة مرة واحدة في تاريخ قادم، أو أن تتكرر.',
      },
    },
    'wallets-walletId-planned-plannedId': {
      /**
       * Link under the planned payment to a debt it repays or adds to, with the person's name interpolated as {payee}
       */
      debt: 'دين مع {payee}',
      /**
       * Title of the page of one planned payment of a wallet
       */
      'wallets-walletId-planned-plannedId': 'دفعة مخطّطة',
      /**
       * Label of the button turning one payment that has come due into a record
       */
      validate: 'سجّلها',
      /**
       * Label of the button saying the user does not want one payment of a planned payment
       */
      dismiss: 'تخطّي هذه الدفعة',
      /**
       * Label of the button that wants a skipped payment after all
       */
      restore: 'إلغاء تخطّي هذه الدفعة',
      /**
       * Shown under the date of a payment the user said they do not want
       */
      dismissed: 'متخطّاة',
      /**
       * Shown under the date of the next payment, which has not come due yet
       */
      upcoming: 'قادمة',
      /**
       * Shown under the date of the next payment of a planned payment that validates itself. That payment becomes a record on its own when its date passes
       */
      upcomingAuto: 'ستُسجَّل تلقائيًا',
      /**
       * Shown under the date of a payment that has come due and is waiting for the user to confirm it
       */
      waiting: 'بانتظار موافقتك',
      /**
       * Title of the error notification shown when skipping a payment, or wanting it again, could not be stored
       */
      dismissFailed: 'تعذّر تغيير هذه الدفعة',
      /**
       * Tooltip of the button that ends the recurrence of a planned payment today, so it plans nothing more
       */
      archive: 'أرشفة',
      /**
       * Tooltip of the button on an archived planned payment that makes its recurrence never end again
       */
      unarchive: 'إلغاء الأرشفة',
      /**
       * Title of the error notification shown when archiving or unarchiving a planned payment could not be stored
       */
      archiveFailed: 'تعذّرت أرشفة هذه الدفعة المخطّطة',
      /**
       * Body of the modal confirming that a planned payment is archived
       */
      archiveWarning:
        'سينتهي التكرار اليوم. لن تُخطَّط أي دفعة بعد اليوم، وتبقى الدفعات المسجّلة بالفعل، ويمكن الموافقة على أي دفعات معلّقة.',
      /**
       * Body of the modal confirming that an archived planned payment is unarchived
       */
      unarchiveWarning:
        'لن يكون للتكرار تاريخ انتهاء، فتُخطَّط الدفعات مجددًا. قد تنشأ دفعات كثيرة جديدة بانتظار الموافقة.',
    },
    'wallets-walletId-budgets': {
      /**
       * Title of the budgets page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-budgets': 'الميزانيات',
      /**
       * Shown in place of the list when the wallet has no budget
       */
      empty: 'لا توجد ميزانية في هذه المحفظة.',
      /**
       * Shown in place of the list when the wallet has budgets but none matches the filter and the search
       */
      noMatch: 'لا توجد ميزانية مطابقة.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has budgets but all of them ended
         */
        active: 'لا توجد ميزانية نشطة.',
        /**
         * Shown in place of the list when the wallet has budgets but none of them ended
         */
        ended: 'لا توجد ميزانية منتهية.',
      },
      /**
       * Tooltip of the button at the end of the budgets page that opens the form of a new budget
       */
      createTooltip:
        'حدّد المبلغ الذي تتوقع إنفاقه أو استلامه في فئة أو بوسوم معينة، متكررًا أو لفترة محددة',
      /**
       * Sort of the budgets by how much of the current period's amount they already spent or received
       */
      sortSpent: 'المنفَق',
    },
    'wallets-walletId-budgets-budgetId': {
      /**
       * Title of the page of one budget
       */
      'wallets-walletId-budgets-budgetId': 'ميزانية',
      /**
       * Heading of the chart of what the budget's past periods spent or received, against the amount each one expected
       */
      periods: 'الفترات السابقة',
      /**
       * Bars of the chart of the past periods: what the matching records came to in each period
       */
      spent: 'المسجّل',
      /**
       * Line of the chart of the past periods: the amount each period expected
       */
      expected: 'المتوقّع',
      /**
       * Line of the chart of the past periods of a budget that rolls over: the amount each period had, with what earlier periods left or overspent
       */
      available: 'مع الترحيل',
      /**
       * Button before the dates of the shown period, which shows the period before it
       */
      older: 'الفترة الأقدم',
      /**
       * Button after the dates of the shown period, which shows the period after it
       */
      newer: 'الفترة الأحدث',
      /**
       * Heading of the planned payments the budget counts
       */
      planned: 'الدفعات المخطّطة',
      /**
       * Heading of the records the budget counts in the shown period
       */
      records: 'سجلات هذه الفترة',
      /**
       * Shown in place of the records when the shown period has none the budget counts
       */
      noRecords: 'لم يُسجَّل شيء في هذه الفترة.',
      /**
       * Floating button opening the form of a new planned payment counted in the budget
       */
      planPayment: 'تخطيط دفعة',
      /**
       * Floating button deleting the budget, and title of the modal confirming it
       */
      delete: 'حذف الميزانية',
      /**
       * Body of the modal confirming the deletion of a budget
       */
      deleteWarning: 'تُحذف الميزانية وتاريخها. أما سجلاتها فتبقى.',
      /**
       * Second paragraph of the modal confirming the deletion of a budget. {link} is the endInsteadLink text, which opens the budget form
       */
      endInstead: 'للاحتفاظ بتاريخها، {link} بدلًا من ذلك.',
      /**
       * Link of the endInstead paragraph, which closes the modal and opens the budget form
       */
      endInsteadLink: 'حدّد تاريخ انتهاء',
      /**
       * Error toast shown when the budget could not be deleted
       */
      deleteFailed: 'تعذّر حذف الميزانية',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': 'الديون',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: 'مُقرَضة',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: 'مُقترَضة',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: 'مغلقة',
      tabs: {
        /**
         * Tab of the debts that are still running, lent or borrowed
         */
        open: 'المفتوحة',
        /**
         * Tab of the debts that are settled or were closed
         */
        closed: 'المغلقة',
      },
      /**
       * Shown in place of the list when the wallet has no debt
       */
      empty: 'لا توجد ديون في هذه المحفظة.',
      /**
       * Shown in place of the list when the wallet has debts but none matches the filter and the search
       */
      noMatch: 'لا يوجد دين مطابق.',
      emptyTab: {
        /**
         * Shown in place of the list when the wallet has debts but none of them is still running
         */
        open: 'لا يوجد دين مفتوح.',
        /**
         * Shown in place of the list when the wallet has debts but none of them is settled or closed
         */
        closed: 'لا يوجد دين مغلق.',
      },
      /**
       * Tooltip of the button at the end of the debts page that opens the modal creating a debt, while the wallet has an account
       */
      createTooltip: 'تتبّع الأموال التي أقرضتها أو اقترضتها حتى تُسدَّد',
      /**
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt, the money lent, borrowed or paid back
       */
      lend: 'إقراض أو اقتراض مال',
      /**
       * Tooltip of the "Lend or borrow money" button of the modal opened by "Create debt"
       */
      lendTooltip: 'سجّل مالًا انتقل من يد إلى أخرى، وافتح له دينًا',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share someone owes the user
       */
      split: 'تقسيم دفعة',
      /**
       * Tooltip of the "Split a payment" button of the modal opened by "Create debt"
       */
      splitTooltip: 'سجّل دفعة تشاركها مع آخرين',
      /**
       * Button of the modal opened by "Create debt". Opens a picker of the records, then the chosen record's form, or a new one, with a share the user owes for the whole amount
       */
      paidForMe: 'دفع شخص ما عني',
      /**
       * Tooltip of the "Someone paid for me" button of the modal opened by "Create debt"
       */
      paidForMeTooltip: 'سجّل دفعة دفعها شخص ما عنك، وتدين له بها الآن',
      /**
       * First row of the picker opened by "Split a payment" or "Someone paid for me", opening the form of a new payment instead of a recorded one
       */
      newPayment: 'دفعة جديدة',
      /**
       * Title of the picker of the records that can be split, opened by "Split an existing payment"
       */
      pickRecord: 'اختر الدفعة',
      openTip: {
        /**
         * Title of the tip on the first debt of the list
         */
        title: 'فتح دين',
        /**
         * Text of the tip on the first debt of the list
         */
        body: 'انقر على دين لترى سجلاته أو تعدّله أو تخطّط سداده.',
      },
      formTip: {
        /**
         * Title of the tip on the record form, shown the first time the user adds a debt from this page
         */
        title: 'النموذج نفسه المستخدم للسجلات',
        /**
         * Text of the tip on the record form opened from the debts page. The wallet overview is the wallet's home page, whose add button offers the same choices
         */
        body: 'يتكوّن الدين من سجلات، لذا فالنموذج نفسه عن قصد. يمكنك أيضًا إضافة الديون من نظرة عامة على المحفظة.',
      },
    },
    'wallets-walletId-debts-debtId': {
      /**
       * Title of the page of one debt, shown beside the wallet's name
       */
      'wallets-walletId-debts-debtId': 'دين',
      /**
       * Shown beside the title of the page of one debt, naming whether it is lent, borrowed or closed, where that state is interpolated as {state}
       */
      state: '({state})',
      /**
       * Label of the button that closes a debt where the user lent money, letting go of what is still owed to them
       */
      forgive: 'التنازل عن الدين',
      /**
       * Label of the button that closes a debt where the user borrowed money, letting go of what they still owe
       */
      ignore: 'تجاهل الدين',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: 'إعادة فتح الدين',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        'تبقى كل سجلات الدين، لكنه ينتقل إلى قسم «المغلقة» رغم أنه لم يُسدَّد. تُحذف دفعات سداده المخطّطة، وتتوقف الدفعات المخطّطة المقسمة مع هذا الدين عن المساهمة فيه. يمكنك إعادة فتحه لاحقًا.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'سينتقل الدين إلى قسم «المفتوحة» مجددًا.',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'تعذّر تغيير الدين',
      /**
       * Label of the button opening the form of a planned payment that pays the debt back, by default in full a month from now
       */
      planRepayment: 'تخطيط سداد',
      /**
       * Heading of the planned payments that repay the debt or add to it, above the list of its records
       */
      planned: 'المخطّطة',
      /**
       * Heading of the records of the debt, under its planned payments
       */
      records: 'السجلات',
      /**
       * Title of the modal shown when the debt's balance just reached zero while repayments are still planned
       */
      settledTitle: 'تم سداد الدين',
      /**
       * Body of the modal shown when the debt's balance just reached zero while repayments are still planned. {n} is how many are planned
       */
      settledQuestion:
        'تم سداد هذا الدين، ولم يبقَ أي سداد مخطّط. أتحذفه؟ | تم سداد هذا الدين، لكن سدادًا واحدًا ما زال مخطّطًا. أتحذفه؟ | تم سداد هذا الدين، لكن سدادين ما زالا مخطّطين. أتحذفهما؟ | تم سداد هذا الدين، لكن {n} سدادات ما زالت مخطّطة. أتحذفها؟ | تم سداد هذا الدين، لكن {n} سدادًا ما زال مخطّطًا. أتحذفها؟ | تم سداد هذا الدين، لكن {n} سداد ما زال مخطّطًا. أتحذفها؟',
      /**
       * Button of the modal shown when the debt is settled, keeping the planned repayments
       */
      keepRepayments: 'الإبقاء',
      /**
       * Button of the modal shown when the debt is settled, deleting the planned repayments
       */
      deleteRepayments: 'حذف',
      /**
       * Title of the error notification shown when deleting the planned repayments of a settled debt fails
       */
      deleteRepaymentsFailed: 'تعذّر حذف دفعات السداد المخطّطة',
      tip: {
        /**
         * Title of the first step of the tip on a debt's page, pointing at the button editing the debt
         */
        editTitle: 'تعديل الدين',
        /**
         * Text of the first step of the tip on a debt's page. A debt is a list of records, each with a description of its own
         */
        editBody:
          'تعديل الدين يغيّر اسمه وتفاصيله، بينما يحتفظ كل سجل بوصفه الخاص.',
        /**
         * Title of the second step of the tip on a debt's page, pointing at the "Plan a repayment" button
         */
        planTitle: 'تخطيط سداد',
        /**
         * Text of the second step of the tip on a debt's page, on the button that opens the form of a planned payment settling the debt
         */
        planBody:
          'جدوِل سداد ما تبقّى من هذا الدين، دفعة واحدة أو على عدة دفعات.',
      },
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'الفئات',
      /**
       * Tooltip of the button at the end of the categories page that opens the modal creating a category
       */
      createTooltip: 'أضف فئة لتصنيف سجلاتك',
      /**
       * Shown in place of the tree when no category matches the search
       */
      noMatch: 'لا توجد فئة مطابقة.',
      /**
       * Heading of the section at the end of the categories page listing the categories the wallet needs, such as transfers and adjustments, which can't be deleted
       */
      needed: 'تحتاجها المحفظة',
    },
    'wallets-walletId-labels': {
      /**
       * Title of the labels page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-labels': 'الوسوم',
      /**
       * Shown in place of the list when the wallet has no label yet
       */
      empty: 'لا توجد وسوم بعد. أنشئ أولها!',
      /**
       * Shown in place of the list when the wallet has labels but none matches the search
       */
      noMatch: 'لا يوجد وسم مطابق.',
      /**
       * Tooltip of the button at the end of the labels page that opens the modal creating a label
       */
      createTooltip: 'أضف وسمًا لتمييز السجلات عبر الفئات',
    },
    'wallets-walletId-import': {
      /**
       * Title of the page of a wallet that imports files into it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'الاستيراد',
      /**
       * Heading of the import section
       */
      importTitle: 'الاستيراد',
      /**
       * Shown under the disabled file drop zone of a demo wallet, a wallet of made-up data
       */
      demo: 'بيانات المحفظة التجريبية وهمية، لذا لا يمكن الاستيراد إليها.',
      /**
       * Under the import heading, saying which files the dropzone takes
       */
      importDescription:
        'أضف سجلات من جداول البيانات وتطبيقات تتبّع الأموال الأخرى إلى هذه المحفظة',
      /**
       * Info box at the top of the import page, pointing to the home page, where a wallet can be created from a file
       *
       * A link to the home page, named "home page", is interpolated as {home}
       */
      newWallet:
        'للاستيراد كمحفظة جديدة بدلًا من ذلك، استخدم نافذة «إنشاء محفظة» من {home}.',
      /**
       * Name of the link to the home page, interpolated in the info box at the top of the import page
       */
      homePage: 'الصفحة الرئيسية',
      /**
       * Heading of the section about what the app remembers from past imports
       */
      historyTitle: 'سجل الاستيراد',
      /**
       * Under the import history heading
       */
      historyDescription:
        'يتذكر التطبيق كيف أعددت كل نوع من الملفات، في كل محافظك، ليُستورد الملف التالي المشابه بذكاء أكبر.',
      /**
       * Label of the button that opens the modal forgetting the import history
       */
      forgetHistory: 'نسيان سجل الاستيراد',
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'نقد',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'الرصيد الافتتاحي',
      /**
       * Label of the exchange rate field of an account in another currency than the wallet's main currency: what one unit of the account's currency, interpolated as {currency}, is worth in the main currency, interpolated as {main}
       */
      rate: 'قيمة 1 {currency} بـ {main}',
      /**
       * Description under the exchange rate field of the account form. Every account of the currency, interpolated as {currency}, shares one rate
       */
      rateDescription:
        'كل حساب بعملة {currency} يشترك في هذا السعر، فتغييره هنا يغيّره لها جميعًا',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription: 'يُحفظ كسجل ضمن فئة «التسويات»',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'تاريخ الرصيد الافتتاحي',
      /**
       * Label of the field holding what the account holds at a moment the user picks, shown while editing an account
       */
      currentBalance: 'الرصيد الحالي',
      /**
       * Description under the current balance field, explaining that stating one books a record under the "Adjustments" category and that leaving the field empty changes nothing
       */
      currentBalanceDescription:
        'اضبط الرصيد على الرصيد الفعلي الحالي بسجلات «التسويات». اتركه فارغًا للإبقاء على الرصيد كما هو',
      /**
       * Label of the field holding the moment the stated current balance is counted at, shown while editing an account
       */
      currentBalanceDate: 'الرصيد في تاريخ',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: 'تعذّر حفظ الحساب',
      rateTip: {
        /**
         * Title of the tip on the exchange rate field, shown the first time the user picks a currency other than the wallet's main one
         */
        title: 'سعر الصرف',
        /**
         * Text of the tip on the exchange rate field and the button beside it, which looks the rate up online
         */
        body: 'يحوّل هذا السعر إجمالي الحساب إلى العملة الرئيسية، ويبحث عنه الزر المجاور له لك بلا الكشف عن هويتك. يمكنك تغييره في أي وقت. ويحتفظ كل تحويل بسعره المخصص من يوم إجرائه.',
      },
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server, which the user knows as the cloud
       */
      busy: 'جارٍ المزامنة مع السحابة',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'غير متصل',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server, which the user knows as the cloud
       */
      online: 'جهازك والسحابة متزامنان',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, but support lets it download for a while so the user can export their data. The changes made on this device don't upload
       */
      expired: 'للقراءة فقط: لا وقت متبقٍ',
      /**
       * Tooltip of the sync indicator in the header when the account has no paid time left, so nothing downloads or uploads
       */
      suspended: 'بلا مزامنة: لا وقت متبقٍ',
      /**
       * Tooltip of the sync indicator in the header when the server refuses uploads because the storage of the user, or of the owner of a wallet shared with them, is full. Changes from the server still download
       */
      storageFull: 'للقراءة فقط: التخزين ممتلئ',
      /**
       * Tooltip of the sync indicator in the header after sync hit an error that only a bug in the app explains. It stays until the app reloads
       */
      failed: 'خطأ غير متوقع: تواصل مع الدعم',
    },
    categoryPicker: {
      /**
       * Label of the category button when several categories are picked, where {n} is how many
       */
      count: 'لا فئات | فئة واحدة | فئتان | {n} فئات | {n} فئة | {n} فئة',
    },
    itemPicker: {
      /**
       * Label of a picker's button when several items are picked, where {n} is how many
       */
      count:
        'لم يتم اختيار أي عنصر | تم اختيار عنصر واحد | تم اختيار عنصرين | تم اختيار {n} عناصر | تم اختيار {n} عنصرًا | تم اختيار {n} عنصر',
      /**
       * Shown in a picker when no item matches the search
       */
      empty: 'لا نتائج مطابقة',
      /**
       * Button of a picker of several items that unpicks every picked item
       */
      clear: 'مسح',
      /**
       * Button of a picker of several items that closes it once the user picked the items they want
       */
      done: 'تم',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'الأيقونة',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'داخل',
      /**
       * Option of the category form field choosing the parent category, which puts the category at the top level, under no other
       */
      noParent: 'بلا فئة',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'تحتاج المحفظة إلى هذه الفئة، لذا يمكن تغيير اسمها لكن لا يمكن حذفها.',
      /**
       * Shown in the category form for the transfers category, whose name the record list does not show, so the user can change neither its name nor the fact it exists
       */
      named:
        'تحتاج المحفظة إلى هذه الفئة ويحدد التطبيق اسمها، لذا يمكن تغيير لونها وأيقونتها فقط.',
      /**
       * Button beside the colour field of the category form, shown when the category's colour differs from the one of the category it sits under. Sets the colour to that one
       */
      parentColor: 'استخدام لون الفئة الأصل',
      /**
       * Button inside the name field of the category form, shown when the user renamed one of the categories the wallet started with. Gives it back its default name, which then follows the app's language
       */
      defaultName: 'استخدام الاسم الافتراضي',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'تعذّر حفظ الفئة',
    },
    categoryTreeNode: {
      /**
       * Tooltip of the button on a row of the categories page that creates a category inside that one
       */
      create: 'إضافة فئة فرعية',
      /**
       * Tooltip of the lock shown in place of the delete button on a category the wallet needs, such as transfers or adjustments
       */
      needed: 'تحتاج المحفظة هذه الفئة، لذا لا يمكن حذفها',
      /**
       * Tooltip of the lock shown in place of the delete button on a category holding, somewhere under it, a category the wallet needs
       */
      holdsNeeded: 'تحتوي على فئة تحتاجها المحفظة، لذا لا يمكن حذفها',
    },
    categoryChipIcon: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: 'من دفعة مخطّطة',
      /**
       * Screen reader text on a record that is someone's share of a record split with them. Sighted users only see an icon
       */
      share: 'حصة من سجل مقسّم',
    },
    categoryIconPicker: {
      /**
       * Button of the category form that opens the list of icons to choose the category's icon from. The chosen icon is shown beside it
       */
      choose: 'اختر',
      /**
       * Placeholder of the field searching the list of icons by their English name
       */
      search: 'ابحث عن الأيقونات بالإنجليزية',
      /**
       * Hint below the icons found by a search, also shown alone when none matched. It suggests searching generic and alternative words. In the translations, keep the examples in English, as the icons can only be searched for in English
       */
      broader:
        'لم تجد ما تريد؟ جرّب كلمات أعم أو بديلة (photo بدلًا من picture، وbowl بدلًا من food)',
    },
    budgetItem: {
      /**
       * What a budget spent or received in its current period, against what it expects. {spent} and {amount} are amounts
       */
      spent: '{spent} من {amount}',
      /**
       * Days left in the budget's current period. {n} is the number of days
       */
      daysLeft:
        'لا أيام متبقية | آخر يوم | يومان متبقيان | بقي {n} أيام | بقي {n} يومًا | بقي {n} يوم',
      /**
       * Shown in place of the days left by a budget whose first period is yet to come. {date} is its start
       */
      startsOn: 'تبدأ في {date}',
      /**
       * Shown in place of the days left by a budget whose last period is over. {date} is its end
       */
      endedOn: 'انتهت في {date}',
      /**
       * Badge on a budget whose periods carry what they leave or overspend into the next ones
       */
      rollsOver: 'يُرحَّل',
      /**
       * Shown in place of the days left when the user looks at a past period of a budget that goes on
       */
      past: 'فترة سابقة',
      /**
       * Shown under the progress of an expense budget that spent more than it expects. {amount} is how much more
       */
      over: '{amount} زيادة',
      /**
       * Shown under the progress of a budget that hasn't reached what it expects. {amount} is how much is missing
       */
      left: 'بقي {amount}',
      /**
       * Shown under the progress of an income budget that received more than it expects. {amount} is how much more
       */
      extra: '{amount} إضافية',
    },
    budgetFormModal: {
      kinds: {
        /**
         * Tab of the budget form for a budget counting expenses, and option of the budgets page's filter that leaves only those budgets
         */
        expense: 'المصروفات',
        /**
         * Tab of the budget form for a budget counting income, and option of the budgets page's filter that leaves only those budgets
         */
        income: 'الدخل',
      },
      /**
       * Label of the field naming the budget
       */
      name: 'الاسم',
      /**
       * Help of the name field, which may stay empty
       */
      nameHelp: 'اختياري، يكون افتراضيًا اسم الفئة أو الوسوم',
      /**
       * Label of the field holding what the budget expects in each period
       */
      amount: 'المبلغ لكل فترة',
      /**
       * Help of the amounts of the budget, listed with the period each one starts from
       */
      amountHelp: 'يسري كل مبلغ من فترته حتى المبلغ التالي',
      /**
       * Switch making what a budget's period leaves or overspends add to, or take from, the periods after it
       */
      rollover: 'ترحيل الرصيد',
      /**
       * Help of the switch making what a budget's period leaves or overspends carry into the periods after it, until the next amount starts
       */
      rolloverHelp:
        'ما تتركه الفترة أو تتجاوزه ينتقل إلى الفترات التالية، حتى المبلغ التالي',
      /**
       * Period an amount applies from. {date} is the start of that period
       */
      from: 'من {date}',
      /**
       * Accessible name of the field choosing the period a new amount applies from
       */
      period: 'الفترة الأولى',
      /**
       * Button inside an amount that fills it with what the matching records came to per period while that amount applies, over the last 12 months at most
       */
      average: 'التعبئة بمتوسط السجلات المطابقة',
      /**
       * Button removing one amount. The amount before it then applies until the next one
       */
      deleteAmount: 'حذف المبلغ',
      /**
       * Button adding an amount that applies from a period the user picks
       */
      addAmount: 'إضافة مبلغ',
      /**
       * Label of the field choosing the category the budget counts
       */
      category: 'الفئة',
      /**
       * Choice of the category field that counts records of every category
       */
      anyCategory: 'أي فئة',
      /**
       * Help of the labels field
       */
      labelsHelp: 'يحتسب السجلات التي تحمل وسمًا واحدًا منها على الأقل',
      /**
       * Label of the field holding the start of the budget's first period
       */
      start: 'البداية',
      /**
       * Label of the field choosing how long each period of the budget lasts
       */
      repeats: 'تكرار الفترة',
      /**
       * Choice of the period field for a budget with a single period, from its start to its end, such as a trip
       */
      once: 'مرة واحدة، حتى تاريخ الانتهاء',
      periods: {
        /**
         * Choice of the period field. {n} is the number of days each period lasts
         */
        daily:
          'كل {n} يوم | كل يوم | كل يومين | كل {n} أيام | كل {n} يومًا | كل {n} يوم',
        /**
         * Choice of the period field. {n} is the number of weeks each period lasts
         */
        weekly:
          'كل {n} أسبوع | كل أسبوع | كل أسبوعين | كل {n} أسابيع | كل {n} أسبوعًا | كل {n} أسبوع',
        /**
         * Choice of the period field. {n} is the number of months each period lasts
         */
        monthly:
          'كل {n} شهر | كل شهر | كل شهرين | كل {n} أشهر | كل {n} شهرًا | كل {n} شهر',
        /**
         * Choice of the period field. {n} is the number of years each period lasts
         */
        yearly:
          'كل {n} سنة | كل سنة | كل سنتين | كل {n} سنوات | كل {n} سنة | كل {n} سنة',
      },
      /**
       * Accessible name of the field beside the period, holding how many days, weeks, months or years each period lasts
       */
      interval: 'المدة',
      /**
       * Label of the field holding the day the budget stops, excluded
       */
      end: 'النهاية',
      /**
       * Error of the end field when it is not after the start
       */
      endBeforeStart: 'يجب أن يكون بعد البداية',
      /**
       * Label of the field holding the amount prefilled on the records added from the budget
       */
      recordValue: 'المبلغ لكل سجل',
      /**
       * Help of the amount per record field
       */
      recordValueHelp: 'يُملأ مسبقًا في السجلات التي تضيفها من الميزانية',
      /**
       * Error toast shown when the budget could not be saved
       */
      failed: 'تعذّر حفظ الميزانية',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'حذف الفئة «{name}»؟',
      /**
       * Shown in the delete modal above the list of the category's sub-categories, which are deleted with it
       */
      branch: 'تُحذف فئاتها الفرعية أيضًا:',
      /**
       * Label of the field choosing where the records of the deleted category and its sub-categories go, when they hold records but no planned payment. {n} is the number of records
       */
      movingRecords:
        'تنتقل سجلاتها إلى | ينتقل سجلها إلى | ينتقل سجلاها إلى | تنتقل {n} سجلات لها إلى | تنتقل {n} سجلًا لها إلى | تنتقل {n} سجل لها إلى',
      /**
       * Label of the field choosing where the planned payments of the deleted category and its sub-categories go, when they hold planned payments but no record. {n} is the number of planned payments
       */
      movingPlanned:
        'تنتقل دفعاتها المخطّطة إلى | تنتقل دفعتها المخطّطة إلى | تنتقل دفعتاها المخطّطتان إلى | تنتقل {n} دفعات مخطّطة لها إلى | تنتقل {n} دفعة مخطّطة لها إلى | تنتقل {n} دفعة مخطّطة لها إلى',
      /**
       * Label of the field choosing where the budgets of the deleted category and its sub-categories go, when they hold budgets but no record or planned payment. {n} is the number of budgets
       */
      movingBudgets:
        'تنتقل ميزانياتها إلى | تنتقل ميزانيتها إلى | تنتقل ميزانيتاها إلى | تنتقل {n} ميزانيات لها إلى | تنتقل {n} ميزانية لها إلى | تنتقل {n} ميزانية لها إلى',
      /**
       * Label of the field choosing where the contents of the deleted category and its sub-categories go, when they hold several kinds of things. {contents} is a list of `records`, `planned` and `budgets`, such as "3 records and 1 budget"
       */
      movingSeveral: 'تنتقل {contents} الخاصة بها إلى',
      /**
       * Number of records, inserted into `movingSeveral`. {n} is the number
       */
      records: 'لا سجلات | سجل واحد | سجلان | {n} سجلات | {n} سجلًا | {n} سجل',
      /**
       * Number of planned payments, inserted into `movingSeveral`. {n} is the number
       */
      planned:
        'لا دفعات مخطّطة | دفعة مخطّطة واحدة | دفعتان مخطّطتان | {n} دفعات مخطّطة | {n} دفعة مخطّطة | {n} دفعة مخطّطة',
      /**
       * Number of budgets, inserted into `movingSeveral`. {n} is the number
       */
      budgets:
        'لا ميزانيات | ميزانية واحدة | ميزانيتان | {n} ميزانيات | {n} ميزانية | {n} ميزانية',
      /**
       * Title of the list choosing which category the records, planned payments and budgets move to
       */
      destination: 'نقلها إلى',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'تعذّر حذف الفئة',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: 'قائمة الحسابات',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: 'إدارة الحسابات',
      filter: {
        /**
         * Tooltip of an account tile. Clicking narrows the page to that one account. Holding or Shift+clicking adds it to the accounts shown
         */
        only: 'عرض هذا الحساب فقط، أو اضغط مطولًا أو Shift+نقر لعرض عدة حسابات',
        /**
         * Tooltip of the only account tile the page is narrowed to, and button replacing the new account button while the page is narrowed. Both widen the page back to every account
         */
        all: 'عرض كل الحسابات',
      },
      tip: {
        /**
         * Title of the tip on the button creating an account, shown while the wallet has none
         */
        title: 'إنشاء حسابك الأول',
        /**
         * Text of the tip on the button creating an account, saying what an account is
         */
        body: 'الحساب هو المكان الذي تحفظ فيه أموالك، مثل حساب مصرفي أو بطاقة أو نقد. تحتاج السجلات إليه.',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'أحدث السجلات',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'عرض سجلات آخر',
    },
    overviewTotal: {
      /**
       * Heading above the sum of every account's balance, on a wallet's overview page
       */
      title: 'كل الحسابات',
    },
    recordCreateButton: {
      /**
       * Tooltip and accessible name of the button that opens the menu offering to create a record or a transfer
       */
      open: 'سجل جديد',
      /**
       * Title of the question shown when the user closes, without saving, the record form the iPhone app filled from an Apple Pay payment
       */
      paymentClosedTitle: 'تسجيل هذه المعاملة لاحقًا؟',
      /**
       * Body of the question shown when the user closes, without saving, the record form filled from an Apple Pay payment
       */
      paymentClosedDescription:
        '«لاحقًا» يعرض معاملة Apple Pay هذه مجددًا عند فتح التطبيق في المرة القادمة. «تجاهل» يحذفها نهائيًا.',
      /**
       * Button keeping the Apple Pay payment, to offer it again the next time the app opens
       */
      later: 'لاحقًا',
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'الحسابات',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's categories
       */
      categories: 'الفئات',
      /**
       * Placeholder and accessible name of the control narrowing a list, such as the records or the budgets, to some of the wallet's labels
       */
      labels: 'الوسوم',
      /**
       * Accessible name of the tabs narrowing the records to income, expenses or transfers
       */
      kind: 'نوع السجلات',
      kinds: {
        /**
         * Tab showing every kind of record
         */
        all: 'الكل',
        /**
         * Tab showing only the records bringing money in, transfers left out
         */
        income: 'الدخل',
        /**
         * Tab showing only the records taking money out, transfers left out
         */
        expense: 'المصروفات',
        /**
         * Tab showing only the transfers, between the wallet's accounts or with the outside
         */
        transfer: 'التحويلات',
      },
    },
    colorInput: {
      /**
       * Accessible name of the colour swatch of a colour field, which opens the colour picker
       */
      choose: 'اختيار لون',
      /**
       * Tooltip of the button at the end of a colour field that empties it, so the default colour is used
       */
      clear: 'استخدام اللون الافتراضي',
    },
    currencyInput: {
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: 'استخدام {currency}',
      /**
       * Tooltip and accessible name of the button next to the currency picker, shown when the chosen currency is a custom one. It opens a modal to rename it or change its decimals
       */
      edit: 'تعديل العملة',
    },
    currencyModal: {
      /**
       * Option of the decimals field in the custom currency modal, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals:
        'بلا منازل عشرية | منزلة عشرية واحدة | منزلتان عشريتان | {count} منازل عشرية | {count} منزلة عشرية | {count} منزلة عشرية',
      /**
       * Label of the field in the custom currency modal setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'المنازل العشرية',
      /**
       * Message under the fields of the custom currency modal, when the wallet already uses that currency. The currency's name before the edit is interpolated as {currency}
       */
      shared: 'يسري على كل ما في هذه المحفظة بعملة {currency}',
      /**
       * Error under the name field of the custom currency modal, when the name is a currency the wallet already uses or a standard one. The typed name is interpolated as {currency}
       */
      exists: '{currency} موجودة بالفعل. اخترها من القائمة',
      /**
       * Title of the modal adding a currency that isn't in the list, such as a cryptocurrency or loyalty points, or renaming one
       */
      title: 'عملة مخصّصة',
    },
    rateSearchButton: {
      /**
       * Tooltip and accessible name of the button next to an exchange rate field. It opens a web search for what one unit of {from} is worth in {to}
       */
      label: 'ابحث عن سعر {from} مقابل {to} دون كشف هويتك',
    },
    recordFormModal: {
      /**
       * Title and submit button of the form when the new entry creates a debt and is a planned payment at the same time
       */
      createDebtAndPlanned: 'إنشاء دين ودفعة مخطّطة',
      /**
       * Offer shown after the user edited a transfer whose other side is in their wallet {wallet}, when that side now has another date or amount. Accepting gives it the date, and the amount when both accounts have the same currency
       */
      matchPeer: 'هل تريد تحديث الطرف الآخر في «{wallet}» ليتطابق؟',
      /**
       * Button accepting the offer to update the other side of a transfer in another wallet
       */
      acceptMatchPeer: 'تحديث',
      /**
       * Offer shown after the user deleted a transfer whose other side is in their wallet {wallet}, or sent it somewhere else. Accepting deletes that other side
       */
      deletePeer: 'هل تريد أيضًا حذف الطرف الآخر في «{wallet}»؟',
      /**
       * Button accepting the offer to delete the other side of a transfer in another wallet
       */
      acceptDeletePeer: 'حذف',
      /**
       * Button dismissing the offer to update or delete the other side of a transfer in another wallet
       */
      declinePeer: 'إبقاء',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'بقالة الحي',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'مشتريات البقالة الشهرية',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: 'حذف السجل',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning: 'سيُحذف هذا السجل من كل جهاز يحتفظ بهذه المحفظة.',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'سيُحذف نصفا هذا التحويل معًا، من كل جهاز يحتفظ بهذه المحفظة.',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: 'تعذّر حفظ السجل',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: 'تعذّر حذف السجل',
      /**
       * Title of the toast explaining why a new start date was refused
       */
      badStartDateTitle: 'لا يمكن استخدام تاريخ البدء هذا',
      /**
       * Description of the toast explaining why a new start date was refused
       */
      badStartDateHelp:
        'تغيير تاريخ البدء يعيد تخطيط كل دفعة بعده، لذا يجب أن يأتي بعد آخر دفعة سُجّلت. لا يتغير شيء مما سُجّل بالفعل.',
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'تعديل الدفعة المخطّطة',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'سجّل هذه الدفعة',
      /**
       * Title of the form, and label of the button opening it, when the next payment of a planned payment that validates itself is turned into a record before its date
       */
      validateEarly: 'تسجيل هذه الدفعة مبكرًا',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'هذا التاريخ مضى',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        'التاريخ الذي اخترته مضى، لذا سيُسجَّل كإدخال عادي بدل أن يكون مخطّطًا. ألغِ لتغيير التاريخ.',
      /**
       * Title of the modal shown when an entry added from a budget is dated outside that budget, so the budget doesn't count it
       */
      outsideBudgetTitle: 'خارج الميزانية',
      /**
       * Paragraph of the modal shown when an entry added from a budget is dated outside that budget
       */
      outsideBudgetWarning:
        'التاريخ الذي اخترته قبل بداية الميزانية أو بعد نهايتها، لذا لن تحتسب الميزانية هذا الإدخال. ألغِ لتغيير التاريخ.',
      /**
       * Title of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureTitle: 'هذا التاريخ في المستقبل',
      /**
       * Paragraph of the modal shown when a new record is dated in the future, so it is planned instead of recorded
       */
      futureWarning:
        'التاريخ الذي اخترته في المستقبل، لذا ستكون هذه دفعة مخطّطة بدل أن تكون سجلًا. ألغِ لتغيير التاريخ.',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'ستُحذف هذه الدفعة المخطّطة من كل جهاز يحتفظ بهذه المحفظة. أما الإدخالات التي سجّلتها فتبقى.',
      /**
       * Label of the button deleting a planned payment, and title of the modal confirming it
       */
      deletePlanned: 'حذف الدفعة المخطّطة',
      /**
       * Title of the error notification shown when the planned payment could not be deleted
       */
      deletePlannedFailed: 'تعذّر حذف الدفعة المخطّطة',
      /**
       * Tooltip of the disabled button moving part of a record to another category, when the record is a transfer or on a debt, or when it has no amount left to move
       */
      movePartBlocked: 'لا يوجد ما يمكن نقله',
      /**
       * Title of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardTitle: 'إغلاق دون حفظ؟',
      /**
       * Body of the confirmation shown when the user closes the record form without saving, after moving part of the record to another category
       */
      discardWarning:
        'نقلت جزءًا من هذا السجل إلى فئة أخرى، فانخفض مبلغه. إن أغلقت دون حفظ، يضيع النقل ويحتفظ السجل بمبلغه الأصلي.',
      /**
       * Button of the confirmation that closes it and returns to the record form
       */
      keepEditing: 'متابعة التعديل',
    },
    recordMovePartModal: {
      /**
       * Hint of the amount to move: the field also takes a calculation with + - * and /, and shows its result. Keep the example as it is
       */
      calculate: 'يمكنك إجراء الحساب، مثل 4.5+12',
      /**
       * Title of the modal moving part of the amount of a record to another category, and label of the button opening it
       */
      title: 'نقل جزء إلى فئة أخرى',
      /**
       * Description of the modal moving part of the amount of a record to another category
       */
      description:
        'يصبح الجزء سجلًا مستقلًا عند الحفظ، بنفس التاريخ والحساب والمستفيد.',
      /**
       * Under the amount field, while it holds no amount that can move. {amount} is the amount the moved part has to stay below
       */
      limit: 'أقل من {amount}',
      /**
       * Under the amount field. {amount} is what stays on the record once the part has moved
       */
      rest: 'يبقى {amount} في هذا السجل',
      /**
       * Button moving the part to the category
       */
      move: 'نقل',
      tip: {
        /**
         * Title of the tip shown the first time the user opens the modal
         */
        title: 'نقل أم تقسيم؟',
        /**
         * Text of the tip, telling moving a part apart from sharing a payment with other people. {split} is the label of the record form's button for the latter, `recordShares.add`
         */
        body: 'انقل عندما ينتمي جزء من هذا السجل إلى فئة أخرى، مثل جوارب ومشتريات بقالة اشتريتها معًا. أما إن كان المصروف مشتركًا مع شخص آخر، فأغلق هذا واستخدم «{split}» في السجل.',
      },
    },
    recordFormKinds: {
      /**
       * Label of the field choosing whether the entry is money coming in, money going out, or money moving between two accounts
       */
      kind: 'تغيير نوع السجل',
      kinds: {
        /**
         * Option of the record form field choosing the kind of record, for money coming into the wallet
         */
        income: 'دخل',
        /**
         * Option of the record form field choosing the kind of record, for money going out of the wallet
         */
        expense: 'مصروف',
        /**
         * Option of the record form field choosing the kind of record, for money moving between two accounts, or in or out of the wallet without being earned or spent
         */
        transfer: 'تحويل',
        /**
         * Option of the record form field choosing the kind of record, for an entry on a debt whose amount is fixed to bring the debt back to zero
         */
        settle: 'سداد',
      },
    },
    recordFormAmounts: {
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'المبلغ المستلَم',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'سعر الصرف',
      /**
       * Tooltip of the amount of the other side of a transfer to another of the user's wallets, named {wallet}, when the user clicks it. That amount can only be changed in that wallet
       */
      peerAmount: 'غيّر هذا المبلغ في «{wallet}»',
    },
    recordFormSides: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'من الحساب',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'إلى الحساب',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: 'يجب أن يكون الطرف الآخر من التحويل',
      /**
       * Message shown under the second side of a transfer when neither side is an account of the wallet the form is open in, such as Outside and an account of another wallet
       */
      noWalletSide: 'يجب أن يكون أحد الطرفين حسابًا في هذه المحفظة',
      /**
       * Message shown under a side of a transfer when the user picks an account of the wallet that holds the transfer's other side, while that side hasn't downloaded to this device
       */
      peerNotLoaded:
        'لم يُنزَّل الطرف الآخر في هذه المحفظة بعد، حاول مجددًا عند الاتصال بالإنترنت',
      /**
       * Message shown under the second side of a transfer that would become a planned payment, when one side is an account of another wallet
       */
      plannedOtherWallet: 'لا يمكن لتحويل مخطّط استخدام محفظة أخرى بعد',
      /**
       * Label above the account a transfer takes money from, when that account is in another of the user's wallets, named {wallet}
       */
      fromWallet: 'من {wallet}',
      /**
       * Label above the account a transfer puts money into, when that account is in another of the user's wallets, named {wallet}
       */
      toWallet: 'إلى «{wallet}»',
    },
    recordFormSchedule: {
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'التاريخ والوقت',
      /**
       * Option of the recurrence dropdown making an entry a normal one-time entry
       */
      oneTime: 'مرة واحدة',
      /**
       * Label of the field choosing the interval of a recurring entry
       */
      recurrence: 'التكرار',
      /**
       * Option of the recurrence dropdown opening the recurrence picker, to choose how often the entry repeats
       */
      chooseRecurrence: 'اختر التكرار',
      /**
       * Option of the recurrence dropdown of a recurring entry, opening the recurrence picker to change how often the entry repeats
       */
      editRecurrence: 'تعديل التكرار',
      recurrenceFromPlanned: {
        /**
         * Description under the recurrence field when editing a record created from a planned payment, whose recurrence and auto-validation can't be changed from the record
         *
         * A link to the planned payment's page is interpolated as {page}
         */
        base: 'هذا السجل ناتج عن دفعة مخطّطة. غيّر تكراره وتسجيله التلقائي في {page}',
        /**
         * Name of the link to the page of the planned payment a record was created from, interpolated in the description under the recurrence field
         */
        page: 'صفحة الدفعة المخطّطة',
      },
      /**
       * Label of the switch that lets each occurrence of a recurring payment become a record on its own once its date has passed
       */
      autoValidate: 'تسجيل تلقائي',
      autoValidateTip: {
        /**
         * Title of the tip on the auto validate checkbox, shown the first time the user makes a record recurring
         */
        title: 'تسجيل تلقائي',
        /**
         * Text of the tip on the auto validate checkbox. Validating a payment turns it into a record
         */
        body: 'إن لم تحدّد الخيار، فأنت تسجّل كل دفعة بنفسك. وإن حدّدته، تتحول كل دفعة إلى سجل تلقائيًا بعد مرور تاريخها. وفي الحالتين يمكنك تسجيل دفعة مبكرًا، أو تعديل دفعة سُجّلت تلقائيًا.',
      },
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'تاريخ ووقت البدء',
      /**
       * Label of the field holding when a one-time planned payment is due, as long as no recurrence is chosen
       */
      futureDate: 'تاريخ ووقت في المستقبل',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp: 'يجب أن يأتي تاريخ البدء الجديد بعد كل دفعة سُجّلت بالفعل',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'تاريخ ووقت غير صالحين',
    },
    recordFormDebt: {
      /**
       * Label of the button that books the entry on a debt, as money lent to or borrowed from someone, and title of the modal listing the debts to pick from
       */
      linkDebt: 'إقراض/اقتراض',
      /**
       * Tooltip of the disabled button that books the entry on a debt, shown when the entry is a transfer, which can't be booked on a debt
       */
      linkDebtTransfer: 'لا يمكن ربط تحويل بدين',
      /**
       * Label of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebt: 'دين جديد',
      /**
       * Tooltip of the option opening a debt the wallet does not have yet, in the list of debts to pick from
       */
      newDebtTooltip: 'افتح دينًا جديدًا واربط هذا الإدخال به',
      /**
       * Label of the button that links the record to a debt when it is already linked to a debt. The name of the debt's payee is interpolated as {name}
       */
      linkedTo: 'دين مع: {name}',
      /**
       * Label of the button that takes the entry off the debt it is booked on, leaving the entry as it is
       */
      unlinkDebt: 'فك الربط عن الدين',
    },
    recordShares: {
      /**
       * Label of the list of people a record is split with, each owing part of it or having paid part of it
       */
      title: 'التقسيم مع',
      /**
       * Button in the person picker creating a new debt with the name typed in the search, interpolated as {payee}
       */
      createDebt: 'دين جديد مع {payee}',
      /**
       * Accessible name of the amount of a share. Its placeholder is the currency code
       */
      amount: 'المبلغ',
      /**
       * Option of a share where the person owes the user that amount, as they paid it for them
       */
      owesMe: 'يدين لي',
      /**
       * Option of a share where the user owes the person that amount, as they paid it for the user
       */
      iOwe: 'أدين له',
      /**
       * Button at the bottom of the person picker of a split share, which removes the share
       */
      remove: 'إزالة الحصة',
      /**
       * Line under the shares giving the part of the total that is the user's own, interpolated as {amount}
       */
      part: 'حصتك: {amount}',
      /**
       * Button beside the user's part giving every share and the user's part the same amount
       */
      splitEvenly: 'تقسيم بالتساوي',
      /**
       * Tooltip of the button splitting the total evenly. Warns that it replaces the amount of every share
       */
      splitEvenlyTooltip: 'امنح الجميع، وأنت منهم، الحصة نفسها من الإجمالي',
      /**
       * Button adding a person to share the record with
       */
      add: 'تقسيم',
      /**
       * Short error beside the title of the shares when one has no person or no amount above zero
       */
      incomplete: 'شخص أو مبلغ ناقص',
      /**
       * Short error beside the title of the shares when two of them are with the same person
       */
      twice: 'الشخص نفسه مرتين',
      /**
       * Short error beside the title of the shares when what others owe the user is the whole amount or more, leaving the user no part
       */
      owedTooMuch: 'المستحق لك مرتفع جدًا',
      /**
       * Short error beside the title of the shares when what others paid for the user is more than the amount
       */
      paidTooMuch: 'المدفوع عنك مرتفع جدًا',
      tip: {
        /**
         * Title of the tip shown once the user split a record with someone for the first time
         */
        title: 'تقسيم سجل',
        /**
         * Text of the tip on the shares of a record. "Owes me" and "I owe" are the two options of the select on each share
         */
        body: 'دفعت 90 على عشاء مع صديقين يدين كل منهما لك بالثلث: سجّل مصروفًا واحدًا بمبلغ 90 وأضف كل صديق بمبلغ 30 تحت «يدين لي». لا تُحتسب في الفئة إلا حصتك، ويزيد دين كل صديق. أما «أدين له» فيغطي الحالة المعاكسة، كأن يدفع صديق ثمن البيتزا الخاصة بك أو مشترى ستُكمل دفع ثمنه لاحقًا.',
      },
    },
    recordItem: {
      /**
       * Screen reader text before the full amount shown under a split record's own part, the amount a bank statement shows
       */
      total: 'المبلغ الكامل قبل التقسيم',
    },
    recordRecurrenceModal: {
      /**
       * Title of the modal where the user chooses how often a planned payment repeats
       */
      title: 'التكرار',
      /**
       * Label of the row choosing how many days, weeks, months or years separate two payments, as in "Every 2 months"
       */
      every: 'كل',
      periods: {
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few days, as in "Every 2 days"
         */
        daily: 'يوم | يوم | يومين | أيام | يومًا | يوم',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few weeks, as in "Every 2 weeks"
         */
        weekly: 'أسبوع | أسبوع | أسبوعين | أسابيع | أسبوعًا | أسبوع',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few months, as in "Every 2 months"
         */
        monthly: 'شهر | شهر | شهرين | أشهر | شهرًا | شهر',
        /**
         * Option of the recurrence modal, after the number of periods between two payments, making a recurrence that repeats every few years, as in "Every 2 years"
         */
        yearly: 'سنة | سنة | سنتين | سنوات | سنة | سنة',
      },
      /**
       * Label of the select choosing the weekdays of a weekly recurrence
       */
      weekdays: 'في',
      /**
       * Option of a monthly recurrence paying on the day of the month of the start date. {day} is that day, like 15
       */
      sameDay: 'اليوم نفسه كل شهر، {day}',
      sameWeekday: {
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the first given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        first: 'كل أول {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the second given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        second: 'كل ثاني {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the third given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        third: 'كل ثالث {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the fourth given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        fourth: 'كل رابع {weekday}',
        /**
         * Option of the recurrence modal for a monthly recurrence paying on the last given weekday of the month, which is the weekday of the start date. {weekday} is a weekday name like "Monday"
         */
        last: 'كل آخر {weekday}',
      },
      /**
       * Label of the select choosing when the recurrence stops
       */
      ending: 'ينتهي',
      endings: {
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which never stops
         */
        never: 'أبدًا',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops on a date the user picks
         */
        until: 'في تاريخ',
        /**
         * Option of the recurrence modal select choosing when a planned payment stops repeating, which stops after a number of payments the user picks
         */
        count: 'بعد عدد من الدفعات',
      },
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the date of the last payment of a planned payment, included
       */
      until: 'آخر دفعة في أو قبل',
      /**
       * Accessible name of the input beside the recurrence modal's ending select, choosing the number of payments of a planned payment, the first one included
       */
      count: 'عدد الدفعات',
      /**
       * Error shown in the recurrence modal when the date of the last payment of a planned payment comes before its start date
       */
      untilBeforeStart: 'اختر تاريخًا بعد تاريخ البدء',
      /**
       * Button closing the recurrence modal and putting the chosen recurrence in the record form
       */
      done: 'تم',
    },
    plannedItem: {
      /**
       * Shown in place of the name of a planned payment that has none, which a one-off payment needs no description for
       */
      unnamed: 'دفعة مخطّطة',
      /**
       * Shown in place of the recurrence of a planned payment that has no payment left to come
       */
      ended: 'منتهية',
      /**
       * Badge counting the payments of one planned payment that have come due and are waiting for the user to confirm them
       */
      waiting:
        '{n} بالانتظار | {n} بالانتظار | {n} بالانتظار | {n} بالانتظار | {n} بالانتظار | {n} بالانتظار',
      /**
       * Badge on a planned payment whose payments become records on their own when their date passes. The user doesn't have to approve them
       */
      autoValidates: 'تسجيل تلقائي',
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'الترتيب',
      /**
       * Accessible name of the handle above the filter bar, which opens and closes the drawer holding the other filters
       */
      filters: 'المرشّحات',
      /**
       * Button at the end of the filter bar putting every filter but the span back to showing everything, the search included
       */
      clear: 'مسح المرشّحات',
      /**
       * Tooltip of the button at the end of a search box that empties it
       */
      clearSearch: 'مسح البحث',
      /**
       * Tooltip and accessible name of the button standing for the search and the clear button on a phone, while the span selector takes their room. Pressing it shows them again
       */
      more: 'البحث ومسح المرشّحات',
    },
    persistenceModal: {
      /**
       * Title of the modal shown after login or signup in the web app, before the app asks the browser to keep its data. Some browsers then ask the user whether to allow it
       */
      title: 'استمرارية البيانات',
      /**
       * Text of the modal shown before the app asks the browser to keep its data
       */
      description:
        'قد يقرر متصفحك حذف محافظك إذا شحّت مساحة القرص. لمنع ذلك، سنطلب منه الآن الاحتفاظ ببياناتك. وسيسألك بعض المتصفحات الإذن عند النقر على «متابعة».',
      /**
       * Button of the modal that closes it, after which the browser may ask its question
       */
      continue: 'متابعة',
    },
    databaseRescueModal: {
      /**
       * Title of the modal shown when this device couldn't update its local database to the app's new version. The app can't be used until the user resets it
       */
      title: 'تعذّر تحديث البيانات المحلية',
      /**
       * Text of the modal shown when this device couldn't update its local database to the app's new version
       */
      description:
        'تعذّر على هذا الجهاز تحديث بياناته المحلية إلى هذا الإصدار من التطبيق. بياناتك ما زالت موجودة، لكن التطبيق لا يستطيع استخدامها حتى تعيد ضبطها.',
      /**
       * Text of the modal shown when this device couldn't update its local database, saying what to do. The reset button stays disabled until the user downloaded the backup
       */
      steps:
        'نزّل نسخة احتياطية أولًا، ثم أعد الضبط. تُنزَّل المحافظ المخزّنة على الخادم مجددًا، ويعرض التطبيق استعادة غيرها من النسخة الاحتياطية. التغييرات التي لم تُرفع بعد موجودة في النسخة الاحتياطية فقط.',
      /**
       * Text of the modal shown when this device couldn't update its local database and holds no wallets, so the user can reset without a backup. Replaces the two other texts
       */
      nothingToBackUp:
        'تعذّر على هذا الجهاز تحديث بياناته المحلية إلى هذا الإصدار من التطبيق. لا توجد عليه محافظ لنسخها احتياطيًا، لذا يمكنك إعادة ضبط بياناته مباشرةً.',
      /**
       * Button opening the list of wallets to download one export file each from, before the user resets the local data. Shows a check once every wallet was downloaded
       */
      backUp: 'تنزيل نسخة احتياطية',
      /**
       * Button deleting the local data that couldn't be updated, then reloading the app
       */
      reset: 'إعادة ضبط البيانات المحلية',
      /**
       * Title of the error shown when the backup couldn't be made. The user can still reset
       */
      backupFailed: 'تعذّر إنشاء النسخة الاحتياطية',
      /**
       * Title of the error shown when the local data couldn't be deleted, usually because the app is open in another tab
       */
      resetFailed:
        'تعذّرت إعادة الضبط. أغلق علامات تبويب التطبيق الأخرى وحاول مجددًا',
    },
    databaseRestoreModal: {
      /**
       * Title of the modal, or of the notification, shown after the local data was reset
       */
      title: 'أُعيد ضبط البيانات المحلية',
      /**
       * Text of the modal shown after the local data was reset, asking for the backup files to restore the wallets no account holds
       */
      description:
        'نجحت إعادة الضبط. اختر ملفات النسخة الاحتياطية التي نزّلتها لاستعادة المحافظ التي كانت على هذا الجهاز فقط. أما المحافظ المخزّنة على الخادم فتُنزَّل مجددًا من تلقاء نفسها.',
      /**
       * Text of the notification shown after the local data was reset, when the user is logged in and no wallet needs the backup
       */
      downloading: 'تُنزَّل محافظك مجددًا من الخادم.',
      /**
       * Button opening the file picker to choose the backup files
       */
      restore: 'الاستعادة من نسخة احتياطية',
      /**
       * Button closing the modal without restoring anything. It doesn't show again
       */
      skip: 'تخطّي',
      /**
       * Notification shown once the wallets were restored from the backup
       */
      restored:
        'لم تُستعَد أي محفظة | استُعيدت محفظة واحدة | استُعيدت محفظتان | استُعيدت {n} محافظ | استُعيدت {n} محفظة | استُعيدت {n} محفظة',
      /**
       * Title of the error shown when restoring from the backup failed
       */
      failed: 'تعذّرت استعادة المحافظ',
    },
    unsupportedDeviceModal: {
      /**
       * Title of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      title: 'أُغلق التطبيق بشكل غير متوقع',
      /**
       * Text of the modal shown at the next start after the app closed while loading, because the user closed it or the phone ran out of memory
       */
      description: 'ربما أغلقته بسرعة كبيرة، أو أن ذاكرة جهازك غير كافية.',
      /**
       * Recommendation shown in the modal, below the text suggesting why the app closed. Firefox Mobile is the Android browser, which runs the web app on such phones
       */
      firefox:
        'إذا استمرت المشكلة، ننصح باستخدام تطبيق الويب في Firefox للجوال.',
      /**
       * Button of the modal, in the Android app only, opening the web app in the phone's browser
       */
      openWebApp: 'فتح تطبيق الويب',
      /**
       * Button of the modal, loading the local database again
       */
      tryAgain: 'إعادة المحاولة',
    },
    tipHost: {
      /**
       * Accessible name of the button closing a tip, which then never shows again
       */
      close: 'إغلاق التلميح',
      /**
       * Button of every tip that stops showing tips until the user turns them back on in the settings
       */
      turnOff: 'إيقاف الجولة',
      /**
       * Button of a tip with several steps, going back to the previous step
       */
      back: 'رجوع',
      /**
       * Button of a tip with several steps, going to the next step
       */
      next: 'التالي',
      /**
       * Button of the last step of a tip, closing it for good
       */
      gotIt: 'فهمت',
      /**
       * Title of the toast shown after the user turned tips off
       */
      turnedOff: 'عُطّلت الجولة',
      /**
       * Text of the toast shown after the user turned tips off
       */
      turnedOffDescription:
        'يمكنك تفعيلها مجددًا أو إعادة تشغيلها من الإعدادات.',
    },
    paymentUnfiledModal: {
      /**
       * Title of the modal listing the Apple Pay payments the iPhone app could not record by itself, because the user did not pick an account for them in Shortcuts or the account is gone
       */
      title: 'معاملات Apple Pay',
      /**
       * Below the title of the modal listing the Apple Pay payments waiting for a wallet
       */
      description: 'اختر محفظة كل معاملة لتسجيلها.',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the list of wallets to record it in. Also the hidden name of that list
       */
      choose: 'اختيار محفظة',
      /**
       * Tooltip of the button on each Apple Pay payment of the list, opening the record form filled from it, when the user has a single wallet
       */
      record: 'تسجيل',
      /**
       * Title of the confirmation before dropping one Apple Pay payment of the list
       */
      discardTitle: 'تجاهل هذه المعاملة؟',
      /**
       * Body of the confirmation before dropping one Apple Pay payment of the list
       */
      discardDescription: 'لن تُسجَّل ولن تُعرض مجددًا.',
      /**
       * Title of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeTitle: 'تسجيل هذه المعاملات لاحقًا؟',
      /**
       * Body of the question shown when the user closes the list of Apple Pay payments waiting for a wallet
       */
      closeDescription:
        '«لاحقًا» يعرضها مجددًا عند فتح التطبيق في المرة القادمة. «تجاهل الكل» يحذفها نهائيًا.',
      /**
       * Button keeping every Apple Pay payment of the list, to list them again the next time the app opens
       */
      later: 'لاحقًا',
      /**
       * Button dropping every Apple Pay payment of the list for good
       */
      discardAll: 'تجاهل الكل',
      /**
       * In place of the merchant of an Apple Pay payment, when the bank did not give one
       */
      noMerchant: 'تاجر غير معروف',
      /**
       * In place of the amount of an Apple Pay payment, when the bank did not give one
       */
      noAmount: 'بلا مبلغ',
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
        'أدخل معاملات Apple Pay في naito Wallet تلقائيًا باستخدام الاختصارات.',
      /**
       * Button opening the ready-made automation in the Shortcuts app, or the steps to create it by hand. Also the title of those steps
       */
      add: 'إضافة الأتمتة',
      /**
       * Below the button adding the automation. Shortcuts adds every automation switched off
       */
      turnOn: 'في الاختصارات، تحقق من البطاقات التي تشغّلها، ثم فعّل الأتمتة.',
      steps: {
        /**
         * First step of setting up the automation. Automation, Wallet and the + are named as in the Shortcuts app
         */
        trigger: 'في الاختصارات، افتح Automation، واضغط + ثم اختر Wallet.',
        /**
         * Second step. "Run Immediately" is named as in the Shortcuts app
         */
        cards: 'اختر بطاقاتك، ثم اختر Run Immediately، واضغط Next.',
        /**
         * Third step. "Add payment" and "Review payment" are the names of the app's actions in Shortcuts
         */
        action:
          'اختر إجراء naito Wallet «Add payment» للتسجيل بصمت، أو «Review payment» لفتح التطبيق والتسجيل.',
        /**
         * Fourth step. "Shortcut Input", Amount, Merchant and "Card or Pass" are named as in the Shortcuts app
         */
        fields:
          'اضبط Amount وMerchant وCard على Amount وMerchant وCard or Pass من Shortcut Input، واختر حساب naito Wallet.',
      },
      /**
       * Button opening the Shortcuts app
       */
      open: 'فتح الاختصارات',
    },
    settingsDemoWallets: {
      /**
       * Title of the settings section creating a demo wallet, a wallet of made-up data that stays on this device
       */
      title: 'محافظ تجريبية',
      /**
       * Text of the settings section creating a demo wallet, a wallet of made-up data, above one button per kind of demo wallet
       */
      description:
        'استكشف التطبيق بمحفظة ببيانات وهمية. تبقى على هذا الجهاز ويمكنك حذفها في أي وقت.',
      /**
       * Tooltip of the button of a kind of demo wallet this device already has, since there can only be one of each
       */
      exists: 'لديك هذه المحفظة التجريبية بالفعل',
    },
    settingsTips: {
      /**
       * Title of the settings section about the tips that explain the app the first time the user meets a feature
       */
      title: 'الجولة',
      /**
       * Label of the switch turning every tip on or off
       */
      show: 'إظهار الجولة',
      /**
       * Button that shows again every tip the user already closed, and turns tips back on
       */
      showAgain: 'إعادة تشغيل الجولة',
      /**
       * Toast shown after the user asked to see every tip again. Each tip shows when the user next reaches what it explains
       */
      shownAgain: 'ستبدأ الجولة من جديد كلما استخدمت التطبيق',
      /**
       * Title of the error toast shown when the tip settings could not be saved
       */
      failed: 'تعذّر حفظ إعدادات التلميحات',
    },
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'تسجيل الخروج؟',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'تسجيل الخروج يحذف من هذا الجهاز كل محفظة وسجل وتغيير في الانتظار. لن يتوفر في المرة القادمة إلا ما زُوِّد به الخادم.',
      /**
       * Warning in the logout modal for an account with no paid time, which the server deletes on a date interpolated as {date}. A button below it opens the window that switches to the offline version
       */
      deletion:
        'حسابك غير مدفوع، لذا سيُحذف في {date} مع كل محفظة مخزّنة على الخادم. للاحتفاظ بمحافظك على هذا الجهاز، انتقل إلى النسخة بلا اتصال بدلًا من ذلك.',
      rotating:
        'يستبدل هذا الجهاز مفتاح إحدى المحافظ. تسجيل الخروج الآن سيفسدها، ولا يمكن استرجاعها إلا إن كان لديك جهاز موثوق آخر يحتفظ بنسخة كاملة منها.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        'لا تغييرات لم تُرفع بعد وستضيع. | لم يُرفع تغيير واحد بعد وسيضيع. | لم يُرفع تغييران بعد وسيضيعان. | لم تُرفع {count} تغييرات بعد وستضيع. | لم يُرفع {count} تغييرًا بعد وستضيع. | لم يُرفع {count} تغيير بعد وستضيع.',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'لم تعد تملك وصولًا إلى أي محفظة ما زالت مخزّنة على هذا الجهاز، وستضيع. احتفظ بنسخة منها أولًا. | لم تعد تملك وصولًا إلى محفظة ما زالت مخزّنة على هذا الجهاز، وستضيع. احتفظ بنسخة منها أولًا. | لم تعد تملك وصولًا إلى محفظتين ما زالتا مخزّنتين على هذا الجهاز، وستضيعان. احتفظ بنسخة منهما أولًا. | لم تعد تملك وصولًا إلى {count} محافظ ما زالت مخزّنة على هذا الجهاز، وستضيع. احتفظ بنسخة منها أولًا. | لم تعد تملك وصولًا إلى {count} محفظة ما زالت مخزّنة على هذا الجهاز، وستضيع. احتفظ بنسخة منها أولًا. | لم تعد تملك وصولًا إلى {count} محفظة ما زالت مخزّنة على هذا الجهاز، وستضيع. احتفظ بنسخة منها أولًا.',
    },
    walletEntry: {
      /**
       * Badge next to the name of a demo wallet, a wallet of made-up data
       */
      demo: 'تجريبية',
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'جارٍ استبدال المفاتيح...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'توقّف استبدال المفتاح',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'لم يعد لديك وصول إلى هذه المحفظة',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'جهاز آخر يستبدل المفاتيح...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'شاركها معك شخص لم تتحقق منه. افتح رابط تحية منه لاستخدامها',
        /**
         * Shown under the name of a wallet whose sharer replaced their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'استبدل من شاركها مفاتيحه. تحقق من هويته مجددًا برابط تحية جديد لاستخدام هذه المحفظة',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because they replaced their own keys since it was shared with them
         */
        unreadable: 'أرسل رابط تحية آخر إلى من شاركها ليتحقق من هويتك الجديدة',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: 'فتح هذه المحفظة',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: 'لا يمكن فتح هذه المحفظة',
        /**
         * Tooltip of the link of a wallet whose key is being replaced, on this device or another. It can be opened again once the replacement is done
         */
        openRotating: 'يمكن فتح هذه المحفظة بعد استبدال مفاتيحها',
        /**
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'استلام استبدال المفتاح',
        /**
         * Tooltip of the button that opens the modal to rename a wallet and change it's currency
         */
        edit: 'تعديل',
        /**
         * Tooltip of the button that writes a wallet to a file the user downloads, and the label of that action in the overflow menu
         */
        export: 'تصدير',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'نسخ',
        /**
         * Tooltip of the button that copies a wallet the user lost access to into a new one of their own, and the label of that action in the overflow menu
         */
        keepCopy: 'الاحتفاظ بنسخة',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'شاركها معك «{nickname}»',
    },
    walletLeaveDemoModal: {
      /**
       * Title of the modal shown when the user leaves a demo wallet, a wallet of made-up data, for any other page
       */
      title: 'حذف المحفظة التجريبية؟',
      /**
       * Text of the modal shown when the user leaves a demo wallet, a wallet of made-up data, asking whether to delete it
       */
      body: 'أنت تغادر المحفظة التجريبية. يمكنك حذفها الآن، وإنشاء أخرى من الإعدادات إن احتجت إليها مجددًا.',
      /**
       * Button of the modal shown when the user leaves a demo wallet, keeping the demo wallet and going on to the page the user asked for
       */
      keep: 'أبقِها',
      /**
       * Title of the error toast shown when the demo wallet could not be deleted
       */
      failed: 'تعذّر حذف المحفظة التجريبية',
    },
    walletDemoModal: {
      /**
       * Title of the modal offering a demo wallet when the user creates their first wallet
       */
      title: 'تجربة محفظة تجريبية أولًا؟',
      /**
       * Text of the modal offering a demo wallet when the user creates their first wallet. A demo wallet is a wallet of made-up data, which stays on this device
       */
      body: 'يجد البعض أن الاستكشاف بالأمثلة أسهل. تُملأ المحفظة التجريبية بحسابات وسجلات وميزانيات وهمية تبقى على هذا الجهاز، ويمكنك حذفها في أي وقت.',
      /**
       * Button of the modal offering a demo wallet, declining the demo and going on to create an empty wallet
       */
      decline: 'لا، أنشئ محفظة فارغة',
      /**
       * Toast shown after the user declined the demo wallet
       */
      declined: 'يمكنك إنشاء محفظة تجريبية في أي وقت من الإعدادات.',
    },
    walletCreateModal: {
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'إنشاء',
      /**
       * Label of the button that submits the wallet creation form once a file was chosen, which fills the new wallet with what that file holds
       */
      import: 'استيراد',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'فشل إنشاء المحفظة',
      /**
       * Title of the error notification shown when the wallet could not be filled with what the chosen file holds
       */
      importFailed: 'فشل استيراد الملف',
      /**
       * Heading of the section of the wallet creation form where a file fills the new wallet
       */
      importTitle: 'استيراد',
      /**
       * Description under the heading of the import section of the wallet creation form, saying what choosing a file is for
       */
      importDescription:
        'انتقل من تطبيق آخر لتتبّع الأموال أو استرجع نسخة احتياطية',
      /**
       * Name of the detected format of the chosen file, where the format is interpolated as {format} and the version of it the file was written in as {version}
       */
      formatVersion: '{format} (الإصدار {version})',
      /**
       * Shown in the import box of the wallet creation form once a file is chosen, saying how many records it would add to the wallet. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records:
        'لا سجلات | سجل واحد | سجلان | {count} سجلات | {count} سجلًا | {count} سجل',
      /**
       * Shown in the import box of the wallet creation form once a spreadsheet is chosen, saying the user picks its rows on the next page
       */
      rowsLater: 'اختر الصفوف المراد استيرادها بعد إنشاء المحفظة',
      /**
       * Tooltip of the button that forgets the chosen file, so another one can be chosen
       */
      clear: 'اختيار ملف آخر',
      /**
       * Label of the field of the wallet creation form choosing which set of categories the new wallet starts with
       */
      template: 'الفئات',
      /**
       * Under the categories field of the wallet creation form. The set can't be swapped for another once the wallet exists, only edited
       */
      templateDescription: 'الفئات التي تبدأ بها المحفظة. يمكنك تعديلها لاحقًا',
      /**
       * Shown in the categories field of the wallet creation form once a backup of a wallet is chosen, which brings its own categories
       */
      templateFromFile: 'من الملف',
      templates: {
        /**
         * Option of the categories field of the wallet creation form: categories for personal finances, such as groceries or rent
         */
        personal: 'شخصية',
        /**
         * Option of the categories field of the wallet creation form: categories for a business, such as sales revenue or payroll
         */
        business: 'تجارية',
        /**
         * Option of the categories field of the wallet creation form: only the few categories every wallet needs, such as transfers
         */
        empty: 'فارغة',
      },
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'تصدير المحفظة',
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'ملف المحفظة',
          /**
           * Under the wallet file choice of the export modal
           */
          description: 'ملف يمكن للتطبيق استيراده مجددًا',
        },
        csv: {
          /**
           * Label of the export modal's choice writing a CSV file, holding the records only
           */
          label: 'CSV',
          /**
           * Under the CSV choice of the export modal
           */
          description: 'السجلات، لفتحها في جدول بيانات',
        },
      },
      csvDescriptions: {
        /**
         * Paragraph of the export modal, shown when exporting every record of the wallet as CSV, saying what the file holds
         */
        all: 'يحتوي الملف على كل سجل في صف، مع كتابة حسابه وفئته ووسومه نصًا. تضيع الروابط بالدفعات المخطّطة والديون.',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows as CSV, saying what the file holds
         */
        filtered:
          'يحتوي الملف على السجلات التي تعرضها الصفحة، كل سجل في صف، مع كتابة حسابه وفئته ووسومه نصًا.',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'يحتوي الملف على كل ما في المحفظة: كل سجل ودفعة مخطّطة وحساب وفئة ووسم ودين.',
        /**
         * Paragraph of the export modal opened from the records page, shown when exporting the records the page shows, saying what the file holds
         */
        filtered:
          'يحتوي الملف على السجلات التي تعرضها الصفحة، وعلى كل ما ترتبط به.',
      },
      elsewhere: {
        all: {
          /**
           * Line at the bottom of the export modal opened from the records page, which exports only the records the page shows. A link to the wallet list, which opens the export of the whole wallet, is interpolated as {page}
           */
          base: 'لتصدير المحفظة كاملة، انتقل إلى {page}.',
          /**
           * Name of the link to the wallet list, interpolated at the bottom of the export modal
           */
          page: 'قائمة المحافظ',
        },
        filtered: {
          /**
           * Line at the bottom of the export modal that exports the whole wallet. A link to the records page is interpolated as {page}
           */
          base: 'لتصدير بعض السجلات فقط، رشّحها في {page} وصدّرها من هناك.',
          /**
           * Name of the link to the records page, interpolated at the bottom of the export modal
           */
          page: 'صفحة السجلات',
        },
      },
      /**
       * Warning at the top of the export modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the file may be incomplete
       */
      incomplete:
        'قد لا يحتفظ هذا الجهاز بكل «{name}»، وتعذّر عليه تنزيل ما قد ينقص، لذا قد يكون الملف ناقصًا.',
      /**
       * Shown in the export modal in place of the number of records to export while the wallet is still being read
       */
      counting: 'جارٍ عدّ السجلات...',
      /**
       * Shown in the export modal, saying how many records the file would hold. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      records:
        'لن يُصدَّر أي سجل | سيُصدَّر سجل واحد | سيُصدَّر سجلان | ستُصدَّر {count} سجلات | سيُصدَّر {count} سجلًا | سيُصدَّر {count} سجل',
      /**
       * Label of the button that saves the wallet to a file
       */
      export: 'تصدير',
      /**
       * Title of the error notification shown when the wallet could not be written to a file
       */
      failed: 'فشل تصدير المحفظة',
    },
    importChooserModal: {
      /**
       * Title of the modal shown in the Android app when another app opens a file with it, through "Open with" or "Share"
       */
      title: 'استيراد ملف',
      /**
       * Below the title of the modal asking which wallet to import a file into. The file's name is interpolated as {name}
       */
      description: 'اختر المحفظة التي سيُستورد إليها «{name}».',
      /**
       * Button below the list of wallets that creates a new wallet from the file
       */
      newWallet: 'محفظة جديدة من هذا الملف',
    },
    importDropzone: {
      /**
       * Label of the box where the user drops or chooses a file to import, in the wallet creation form and on the import page
       */
      label: 'أفلت الملف أو تصفّح',
      /**
       * Shown in the file import box in place of its label while the chosen file is being read. Reading a file of years of records takes a moment
       */
      reading: 'جارٍ قراءة الملف...',
    },
    importDropzoneNote: {
      /**
       * Shown under the file import box, listing every kind of file and app we read. The list is interpolated as {formats}. Each app is spelled the way the app spells its own name
       */
      formats: 'الصيغ المدعومة: {formats}',
      /**
       * Label of the link to the support page, shown under the file import box after the message saying the chosen file is of no format the app can read
       */
      support: 'اطلب منا دعمها',
      failures: {
        /**
         * Shown under the file import box when no format recognises the chosen file, followed by a link to the support page
         */
        unsupported: 'لا نعرف صيغة هذا الملف بعد.',
        /**
         * Shown under the file import box when the chosen file was exported from a newer version of the app than this one
         */
        newerVersion:
          'صُدِّر هذا الملف من إصدار أحدث من التطبيق. حدّث التطبيق لاستيراده',
        /**
         * Shown under the file import box when the chosen file is of a format we read, but damaged, so there is nothing we can take out of it
         */
        malformed: 'هذا الملف تالف ولا يمكن قراءته',
        /**
         * Shown under the file import box when the chosen file is too large for the app to read at all
         */
        tooLarge: 'هذا الملف أكبر من أن يُقرأ',
      },
    },
    importHistoryModal: {
      /**
       * Title of the modal confirming that the app forgets how the user set up past imports
       */
      title: 'نسيان سجل الاستيراد؟',
      /**
       * Paragraph of the modal saying what forgetting the import history changes
       */
      description:
        'ستُعدّ الملفات التالية التي تستوردها من جديد. أما السجلات المستوردة بالفعل فتبقى كما هي.',
      /**
       * Label of the button confirming
       */
      forget: 'نسيان',
      /**
       * Title of the error notification shown when the import history could not be forgotten
       */
      failed: 'تعذّر نسيان سجل الاستيراد',
    },
    importRowsModal: {
      /**
       * Title of the import modal, followed by the name of the current step once the chosen file is ready
       */
      title: 'المستورِد',
      /**
       * Shown above the columns of a spreadsheet exported by the Money Manager app, pointing to its backup file, which imports with more details. ".mmbak" is the extension of that file
       */
      moneyManagerBackup:
        'جدول Money Manager هذا لا يتضمن المعاملات المتكررة ولا ما يضيفه التحويل إلى حساب بعملة أخرى. استورد ملف نسخته الاحتياطية (.mmbak) بدلًا منه للاحتفاظ بكل شيء.',
      steps: {
        /**
         * Title of the import modal while the user checks how we read the file, and answers what we couldn't detect
         */
        columns: 'ملفك',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'المطابقة',
        /**
         * Title of the import modal while the user turns on or off what the import does on its own, such as finding recurring payments
         */
        smart: 'خيارات ذكية',
        /**
         * Title of the import modal while the user picks the rows to import
         */
        rows: 'الصفوف',
      },
      /**
       * Shown with a spinner when the import modal opens, while it gets the chosen file ready. Reading a template and the wallet's accounts, categories and labels can take a moment
       */
      preparing: 'جارٍ تجهيز الاستيراد...',
      /**
       * Name of the current step in the title of the import modal, followed by its position. The step name is interpolated as {step}, its number as {current} and the number of steps as {total}
       */
      stepNumber: '{step} ({current}/{total})',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'الورقة',
      /**
       * Shown on a step of the import modal when the app filled in the earlier steps from how the user set up a similar file before
       */
      skipped:
        'استوردت ملفًا مشابهًا من قبل، لذا ملأنا الخطوات السابقة تلقائيًا.',
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'اختيار الفئات تلقائيًا',
      /**
       * Label of the switch that replaces the payee of each row by the name the wallet already uses for it, such as "Migros" for "MIGROS 4471"
       */
      walletPayees: 'استخدام أسماء المستفيدين في محفظتك',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: 'اختر عمودًا للتاريخ وآخر للمبلغ.',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'حساب مستورد',
      /**
       * Shown when an account the import creates has a currency other than the wallet's, and the user hasn't given its exchange rate yet
       */
      needsRates: 'أدخل سعر صرف كل عملة جديدة.',
      /**
       * Label of the button going back one step
       */
      back: 'رجوع',
      /**
       * Label of the button going to the next step
       */
      next: 'التالي',
      /**
       * Label of the button importing the picked rows. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      import:
        'لا صفوف للاستيراد | استيراد صف واحد | استيراد صفين | استيراد {count} صفوف | استيراد {count} صفًا | استيراد {count} صف',
      /**
       * Title of the error notification shown when the file could not be read or imported
       */
      failed: 'فشل استيراد الملف',
      /**
       * Title of the error notification shown when the rows were imported, but remembering how the file was read for next time failed
       */
      templateFailed: 'تعذّر تذكّر طريقة قراءة هذا الملف',
      /**
       * Title of the confirmation shown when the user closes the import modal before importing
       */
      discardTitle: 'تجاهل الاستيراد؟',
      /**
       * Body of the confirmation shown when the user closes the import modal before importing
       */
      discardDescription:
        'ستضيع الأعمدة والمطابقة والصفوف التي اخترتها لهذا الملف.',
      /**
       * Button of the confirmation that closes it and returns to the import modal
       */
      keepImporting: 'متابعة الاستيراد',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Warnings and Skipped are the names of tabs
       */
      rowsDescription:
        'سيُستورد كل صف مختار. الصفوف التي لم نتمكن من تصنيفها تذهب إلى «المفقودة»، ويمكنك تصحيحها بعد الاستيراد. راجع «التحذيرات» لصفوف تبدو غريبة، و«المتخطّاة» لصفوف تركناها عن طريق الخطأ.',
    },
    importCheck: {
      /**
       * Heading above the questions about the file that we could not answer by reading it
       */
      questionsTitle: 'بضعة أسئلة',
      which: {
        date: 'أي عمود يحتوي التاريخ؟',
        amount: 'أي عمود يحتوي المبلغ؟',
      },
      /**
       * Placeholder of the field picking a column of the file
       */
      pickColumn: 'اختر عمودًا',
      /**
       * Label of the field picking how the file writes dates. Each option shows a date of the file read that way
       */
      dateOrder: 'أي تاريخ هو الصحيح؟',
      /**
       * Label of the field picking which mark separates the cents in the file's amounts. Each option shows an amount of the file read that way
       */
      decimal: 'أي مبلغ هو الصحيح؟',
      /**
       * Heading above the first rows of the file, shown as the file writes them
       */
      previewTitle: 'معاينة',
      /**
       * Under the heading of the preview, saying it shows only the first rows of the file, so the user can tell the file holds what they expect. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewDescription:
        'أول {count} صف من ملفك، للتحقق من أنه يحتوي ما تتوقعه. | أول صف من ملفك، للتحقق من أنه يحتوي ما تتوقعه. | أول صفين من ملفك، للتحقق من أنهما يحتويان ما تتوقعه. | أول {count} صفوف من ملفك، للتحقق من أنها تحتوي ما تتوقعه. | أول {count} صفًا من ملفك، للتحقق من أنها تحتوي ما تتوقعه. | أول {count} صف من ملفك، للتحقق من أنها تحتوي ما تتوقعه.',
      /**
       * Under the heading of the preview when the file has no more rows than the preview shows, so it lists all of them. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      previewAll:
        'صفوف ملفك كلها، للتحقق من أنها تحتوي ما تتوقعه. | صف ملفك الوحيد، للتحقق من أنه يحتوي ما تتوقعه. | صفا ملفك، للتحقق من أنهما يحتويان ما تتوقعه. | صفوف ملفك الـ{count}، للتحقق من أنها تحتوي ما تتوقعه. | صفوف ملفك الـ{count}، للتحقق من أنها تحتوي ما تتوقعه. | صفوف ملفك الـ{count}، للتحقق من أنها تحتوي ما تتوقعه.',
      /**
       * Button showing every setting of how we read the file: the sheet, the header row, the formats and what each column holds
       */
      advanced: 'متقدم',
    },
    importColumns: {
      /**
       * Label of the switch that offers every kind of content for each column, not only those its values look like
       */
      allRoles: 'إظهار كل أنواع الأعمدة',
      /**
       * Shown above a column whose file has no header, with the column's position as {position}
       */
      column: 'العمود {position}',
      roles: {
        ignore: 'تجاهل',
        date: 'التاريخ',
        amount: 'المبلغ',
        credit: 'وارد',
        debit: 'صادر',
        payee: 'المستفيد',
        description: 'الوصف',
        account: 'الحساب',
        category: 'الفئة',
        subcategory: 'الفئة الفرعية',
        labels: 'الوسوم',
        currency: 'العملة',
        kind: 'دخل أو مصروف',
        transfer: 'تحويل',
        pending: 'معلّق',
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'التحليل',
      /**
       * Label of the number field saying how many rows at the top of the file come before the records, such as a title and the row naming the columns
       */
      header: 'صفوف تُتخطّى',
      /**
       * Under the input of the number field saying how many rows at the top of the file come before the records
       */
      headerDescription:
        'كم صفًا في أعلى ملفك ليس سجلًا. وآخرها هو الذي يسمّي الأعمدة. اضبطه على 0 إن كان ملفك يبدأ بالسجلات.',
      /**
       * Label of the field picking in which order the file writes dates
       */
      dateOrder: 'صيغة التاريخ',
      dateOrders: {
        dmy: 'اليوم أولًا (03.11.2026)',
        mdy: 'الشهر أولًا (11/03/2026)',
        ymd: 'السنة أولًا (2026-11-03)',
      },
      /**
       * Label of the field picking which mark separates the cents in the file's amounts
       */
      decimal: 'صيغة الأرقام',
      decimals: {
        dot: 'نقطة (1,234.50)',
        comma: 'فاصلة (1.234,50)',
      },
      /**
       * Label of the switch that reads the payee out of the description and removes card numbers and references from it
       */
      cleanText: 'فصل المستفيد عن الوصف',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description: 'طابقنا عناصر ملفك مع محفظتك. غيّر أي مطابقة تبدو خاطئة.',
      /**
       * Heading of the column listing the accounts, categories and labels as the file names them
       */
      inFile: 'في ملفك',
      /**
       * Heading of the column listing what each value of the file becomes in the wallet
       */
      inWallet: 'في محفظتك',
      /**
       * Heading of the exchange rates of the currencies new to the wallet, which the accounts the import creates hold
       */
      ratesTitle: 'أسعار الصرف',
      /**
       * Under the heading of the exchange rates
       */
      ratesDescription:
        'تحتوي هذه الحسابات على عملة جديدة على محفظتك. أدخل قيمتها بالعملة الرئيسية، لتستقيم الإجماليات.',
      /**
       * Heading of the accounts the file names
       */
      accounts: 'الحسابات',
      /**
       * Heading of the categories the file names
       */
      categories: 'الفئات',
      /**
       * Heading of the labels the file names
       */
      labels: 'الوسوم',
      /**
       * Shown in place of an account name, for the rows of a file that names no account
       */
      unnamedAccount: 'صفوف بلا حساب',
      /**
       * Choice that creates the value in the wallet
       */
      create: 'إنشاؤه',
      /**
       * Choice that leaves the value out. An ignored category leaves the row to the automatic categories
       */
      ignore: 'تجاهل',
    },
    importRecurring: {
      /**
       * Label of the switch that turns the recurring payments found in the file into planned payments
       */
      label: 'اكتشاف الدفعات المتكررة',
      /**
       * Button opening the list of recurring payments found, when all are kept. The number found is interpolated as {n}
       */
      detected:
        'لا شيء مكتشف | دفعة واحدة مكتشفة | دفعتان مكتشفتان | {n} مكتشفة | {n} مكتشفة | {n} مكتشفة',
      /**
       * Button opening the list of recurring payments found, when the user left some out. The number kept is interpolated as {selected}, the number found as {n}
       */
      selected:
        '{selected}/{n} محدّدة | {selected}/{n} محدّدة | {selected}/{n} محدّدة | {selected}/{n} محدّدة | {selected}/{n} محدّدة | {selected}/{n} محدّدة',
      /**
       * Title of the picker listing every recurring payment found, where the user picks those to keep
       */
      title: 'الدفعات المتكررة',
    },
    importRecurringRow: {
      /**
       * Under a recurring payment found, in place of how often it repeats, when the user turned off the option: its payments are imported as records, without a planned payment
       */
      individual: 'سجلات منفردة',
      /**
       * Under a recurring payment found, how many payments it holds, interpolated as {n}, and the date of the first one as {date}
       */
      payments:
        'لا دفعات منذ {date} | دفعة واحدة منذ {date} | دفعتان منذ {date} | {n} دفعات منذ {date} | {n} دفعة منذ {date} | {n} دفعة منذ {date}',
    },
    importRows: {
      tabs: {
        toImport: 'للاستيراد',
        warnings: 'التحذيرات',
        skipped: 'المتخطّاة',
      },
      hints: {
        toImport:
          'اخترنا الفئات من سجلاتك السابقة ومن كلمات مفتاحية. غيّر أي فئة تبدو خاطئة.',
        warnings: 'راجع السبب في كل صف، وأزل ما لا تريد استيراده.',
        skipped: 'أضف ما تريده، عدا الصفوف غير المقروءة.',
      },
      empty: {
        toImport: 'لن يُستورد أي صف.',
        warnings: 'لا صف للاستيراد يحتاج إلى نظرة ثانية!',
        skipped: 'سيُستورد كل صف!',
      },
      /**
       * Shown with a celebration icon under the last row of a long list
       */
      end: 'كان هذا آخرها!',
      /**
       * Label of the button adding every row of the skipped tab to the import
       */
      addAll: 'إضافة الكل إلى الاستيراد',
      /**
       * Label of the button removing every row of the selected tab from the import
       */
      removeAll: 'إزالة الكل من الاستيراد',
      /**
       * Accessible name of the checkbox picking a row
       */
      check: 'استيراد هذا الصف',
      statuses: {
        duplicate: 'مكرّر محتمل',
        imported: 'موجود بالفعل',
        deleted: 'حُذف سابقًا',
        unreadable: 'غير مقروء',
      },
      /**
       * Badge on a row dated in the future, imported as a planned payment that becomes a record on its date
       */
      planned: 'مخطط',
      /**
       * Badge on a row paying an existing planned payment, whose name is interpolated as {planned}. Importing it confirms that payment
       */
      validates: 'يسدّد {planned}',
      /**
       * Under a row paying a one-time planned payment, such as a pending card payment, at another amount, followed by the amount the planned payment or its record had. The row stays unchecked so the user picks which amount to keep
       */
      changedFrom: 'تغيّر المبلغ من',
      /**
       * Badge on a row the bank has yet to book, such as a card payment it only reserved. It is imported as a planned payment that waits until the bank books it
       */
      pending: 'معلّق',
      /**
       * Badge on a row that is one payment of a recurring payment the import found. It is imported as a record linked to a new planned payment
       */
      recurring: 'متكرر',
      /**
       * Under a row that may duplicate an existing record, followed by that record's amount. The record's date is interpolated as {date}, its payee or description as {text}
       */
      duplicateOf: 'مثل {date}: {text}',
      /**
       * Badge on a row whose currency is not its account's
       */
      otherCurrency: 'عملة أخرى',
      /**
       * Tooltip of the badge on a row whose currency is not its account's
       */
      currencyMismatch:
        'عملة الملف لا تطابق عملة الحساب. ستُستورد القيمة كما هي، وقد تكون خاطئة.',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'تعديل المحفظة',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'حفظ',
      /**
       * Label of the field shown when the user changes the main currency of a wallet: what one unit of the new main currency, interpolated as {currency}, is worth in the previous one, interpolated as {previous}
       */
      rate: 'قيمة 1 {currency} بـ {previous}',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'فشلت إعادة تسمية المحفظة',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy made by duplicating a wallet would be incomplete
       */
      title: 'نسخ محفظة ناقصة؟',
      /**
       * Paragraph of the duplicate modal, shown when we can't confirm this device holds the whole wallet, whose name is interpolated as {name}, and couldn't download what may be missing, so the copy may be incomplete
       */
      incomplete:
        'قد لا يحتفظ هذا الجهاز بكل «{name}»، وتعذّر عليه تنزيل ما قد ينقص، لذا قد تكون النسخة ناقصة.',
      /**
       * Label of the button that duplicates the wallet despite the copy being incomplete
       */
      fork: 'نسخ على أي حال',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with known users, where the name of the wallet is interpolated as {name}
       */
      title: 'مشاركة «{name}»',
      /**
       * Shown in place of the list of people a wallet is shared with, when the owner shared it with nobody
       */
      empty: 'غير مشاركة مع أحد',
      /**
       * Button under the list of people a wallet is shared with, shown when every known user of the current user already has access or they have none. Opens the page where they add one
       */
      addPeer: 'التحقق من مستخدم جديد',
      /**
       * Button of the share modal that gives the wallet a new key, opening a modal where the owner confirms who keeps access. Used when an API key reaching the wallet leaked
       */
      rotate: 'استبدال المفتاح',
      /**
       * Tooltip of the button that gives the wallet a new key
       */
      rotateTooltip:
        'امنح المحفظة مفتاحًا جديدًا، مثلًا بعد تسرّب مفتاح API وصل إليها',
      /**
       * Button under the list of people the wallet is shared with, opening a form to share it with one more known user
       */
      add: 'المشاركة مع مستخدم معروف',
      /**
       * Tooltip of the icon button that takes the access of a known user to the wallet away
       */
      revoke: 'إلغاء الوصول',
      /**
       * Notification shown once the owner changed the access level of a known user in the list, where the nickname of the known user is interpolated as {nickname} and the new access level, worded as general.accessLevel, as {level}
       */
      levelChanged: '{nickname}: ضُبط الوصول على «{level}»',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'فشلت المشاركة',
    },
    walletShareFormModal: {
      /**
       * Title of the modal sharing a wallet with one more known user
       */
      title: 'المشاركة مع مستخدم معروف',
      /**
       * Placeholder of the selector naming the known user to share the wallet with, and title of its list. It only lists known users who don't have access yet
       */
      peer: 'اختر مستخدمًا معروفًا',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'حذف المحفظة',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'مغادرة المحفظة',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting: 'حذف «{name}» يزيلها مع كل ما فيها من هذا الجهاز.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'كل من شاركتها معهم يفقدونها أيضًا ويتوقفون عن تلقي تغييراتك. ومن لديه نسخة على جهازه يمكنه أن يقرر الاحتفاظ بها، ولا يمكن فعل شيء حيال ذلك.',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'أنت تزيل وصولك أنت فقط إلى «{name}». يحتفظ بها مالكها، ويمكنه مشاركتها معك مجددًا.',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'فشل الحذف',
    },
    walletAccessModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      titleRevoke: 'إلغاء الوصول',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user who replaced their keys, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: 'المشاركة مع {nickname} مجددًا',
      /**
       * Paragraph of the access modal opened by replacing a wallet's key, where the name of the wallet is interpolated as {name}
       */
      rotating:
        'تحصل «{name}» على مفتاح جديد، فلا يستطيع مفتاح API المتسرّب قراءة ما تضيفه من الآن. تفقد مفاتيح API الخاصة بك التي وصلت إليها الوصول إليها. كل من تلغي تحديده يفقد الوصول.',
      /**
       * Title of the modal asking the owner of a wallet to confirm who keeps access when they give the wallet a new key, and label of its button that confirms it
       */
      rotate: 'استبدال المفتاح',
      /**
       * Tooltip of the button that confirms giving the wallet a new key
       */
      rotateTooltip: 'امنح المحفظة مفتاحًا جديدًا، لكل من حدّدتهم',
      /**
       * Title of the error notification shown when the wallet's key could not be replaced
       */
      failedRotate: 'فشل استبدال المفتاح',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'كل من تلغي تحديده يفقد الوصول إلى «{name}»، التي تحصل على مفتاح جديد. يحتفظون بالنسخة الموجودة على أجهزتهم ولا يتلقون أي تغيير بعد ذلك.',
      /**
       * Paragraph of the access modal opened by revoking the only person a wallet is shared with, where the name of the wallet is interpolated as {name} and the name the user gave that person as {nickname}
       */
      revokingOne:
        'يفقد «{nickname}» الوصول إلى «{name}»، التي تحصل على مفتاح جديد. ويحتفظ بالنسخة الموجودة على جهازه ولا يتلقى أي تغيير بعد ذلك.',
      /**
       * Paragraph of the access modal opened by sharing again with a known user who replaced their keys since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        'استبدل {nickname} مفاتيحه منذ آخر مرة كان له وصول، لذا تحصل «{name}» على مفتاح جديد. كل من تلغي تحديده يفقد الوصول إليها.',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'تحقق من إصدار كل من يبقى له وصول وتاريخ التحقق منه. إذا لم يكن أحدهم بالإصدار الذي تحققت منه، فألغِ وتحقق منه مجددًا برابط تحية. {more}',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'اسحب وصول كل من ألغيت تحديدهم',
      /**
       * Tooltip of the button that confirms sharing the wallet again under a new key
       */
      shareTooltip: 'امنح المحفظة مفتاحًا جديدًا لكل من حدّدتهم',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failedRevoke: 'فشل إلغاء الوصول',
      /**
       * Title of the error notification shown when the wallet could not be shared again under a new key
       */
      failedShare: 'فشلت المشاركة',
    },
    walletTakeOverRotationModal: {
      /**
       * Title of the modal asking the owner to confirm taking over a key rotation another device started and never finished
       */
      title: 'استلام استبدال المفتاح؟',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro: 'بدأ جهاز آخر إعطاء «{name}» مفتاحًا جديدًا ولم ينتهِ.',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'كل من تُبقيه محدّدًا يحصل على المفتاح الجديد. تحقق من إصدار كل منهم وتاريخ التحقق منه. إذا لم يكن أحدهم بالإصدار الذي تحققت منه، فألغِ تحديده: يفقد الوصول، ويمكنك مشاركة المحفظة معه مجددًا بعد ذلك. {more}',
      /**
       * Label of the button that confirms taking over the key rotation
       */
      takeOver: 'استلام',
      /**
       * Tooltip of the button that confirms taking over the key rotation
       */
      takeOverTooltip: 'استبدال المفتاح بالبيانات التي يحتفظ بها هذا الجهاز',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'فشل استلام استبدال المفتاح',
    },
    shareAccessLevel: {
      /**
       * Accessible name of the field choosing whether a known user can view or edit a wallet. Also read by screen readers as the title of its list of options on a touch screen
       */
      label: 'مستوى الوصول',
    },
    pendingUploads: {
      /**
       * Shown while a long change, such as a password change or a key replacement, waits for this device's changes to upload. The number of changes still waiting is interpolated as {count}
       */
      count:
        'لا تغييرات بانتظار الرفع | تغيير واحد بانتظار الرفع | تغييران بانتظار الرفع | {count} تغييرات بانتظار الرفع | {count} تغييرًا بانتظار الرفع | {count} تغيير بانتظار الرفع',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user who replaced their keys since the current user verified them
       */
      stale: 'تغيّرت هوية هذا المستخدم منذ آخر مرة تحققت منه',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'الوصول إلى الخادم مطلوب للتحقق من هويات المستخدمين',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'الاسم المستعار الذي اخترته آخر مرة لهذا المستخدم. إذا لم يطابقه، فثمة خطب ما.',
      /**
       * Badge showing the version of a known user, a number that counts up each time the current user verifies them again
       */
      version: 'الإصدار {version}',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'يزداد هذا الرقم كلما أعدت التحقق من هذا المستخدم. إذا نقص يومًا، فثمة خطب ما.',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'تاريخ تحققك من هذا الإصدار من هذا المستخدم. إذا لم يطابقه، فثمة خطب ما.',
      versionTip: {
        /**
         * Title of the tip on the version badge of a known user, shown the first time the user sees someone they verified
         */
        title: 'إصدار التحقق',
        /**
         * Text of the tip on the version badge of a known user. Reverifying is checking again the identity of someone who replaced their keys. A link to the documentation follows
         */
        body: 'يزداد هذا الرقم كلما تحققت من هذا المستخدم مجددًا. لا تشارك معه إن نقص يومًا، فذلك يعني أن ثمة خطبًا ما.',
      },
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'نسيان المستخدم؟',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        'نسيان «{nickname}» يزيله من مستخدميك المعروفين. لن تستطيع مشاركة المحافظ معه بعد ذلك، وعليك التحقق منه برابط تحية جديد قبل أن تستطيع مجددًا.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'كل محفظة شاركتها مع «{nickname}» تحصل أولًا على مفتاح جديد، فينتهي وصوله قبل أن تنساه. يحتفظ بالنسخة الموجودة على جهازه ولا يتلقى أي تغيير بعد ذلك.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'تحقق من إصدار كل من يبقى له وصول وتاريخ التحقق منه. إذا لم يكن أحدهم بالإصدار الذي تحققت منه، فألغِ وتحقق منه مجددًا برابط تحية قبل نسيان هذا المستخدم. {more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'المحافظ التي شاركها «{nickname}» معك تبقى على هذا الجهاز وتتوقف عن كونها قابلة للاستخدام، حتى تتحقق منه مجددًا برابط تحية جديد. حدّد ما تريد إزالته من هذا الجهاز. إذا أبقيت محفظة بلا وصول، يمكنك نسخها أو حذفها لاحقًا.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'التخلي عن وصولك وإزالتها من هذا الجهاز',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'ما زالت محافظك قيد التنزيل. انتظر حتى ينتهي، لئلا تفوتك محفظة مشاركة مع هذا المستخدم.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'إعطاء محافظك مفاتيح جديدة يتطلب جلسة على جهاز موثوق. سجّل الدخول مجددًا وثق بهذا الجهاز لنسيان هذا المستخدم.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'إعطاء محافظك مفاتيح جديدة يتطلب الخادم. يعمل نسيان هذا المستخدم مجددًا حين تعود متصلًا.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'تعذّر الآن تغيير إحدى المحافظ التي شاركتها مع هذا المستخدم. راجع محافظك في الصفحة الرئيسية ثم حاول مجددًا.',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'جارٍ استبدال مفتاح «{name}»، {current} من {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: 'جارٍ إزالة «{name}» من هذا الجهاز',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: 'جارٍ نسيان «{nickname}»',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'فشل نسيان هذا المستخدم، وما زال مستخدمًا معروفًا.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'أعطِ كل محفظة شاركتها مع هذا المستخدم مفتاحًا جديدًا، ثم أزله من مستخدميك المعروفين',
    },
    shareRekeyModal: {
      /**
       * Title of the modal asking the user to give a new key to the wallets they shared with a known user whose new keys they just verified, where the name the current user gave the known user is interpolated as {nickname}
       */
      title: 'المشاركة مجددًا مع «{nickname}»',
      /**
       * Paragraph of the rekey modal explaining why the wallets need a new key, where the name the current user gave the known user is interpolated as {nickname}
       */
      intro:
        'ما زالت هذه المحافظ مشاركة بمفاتيح «{nickname}» القديمة، التي يستطيع فتحها كل من يملك كلمة مروره القديمة. تحصل كل منها على مفتاح جديد، لكل من تُبقيه محدّدًا، ومنهم «{nickname}».',
      /**
       * Paragraph of the rekey modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'تحقق من إصدار كل من يبقى له وصول وتاريخ التحقق منه. إذا لم يكن أحدهم بالإصدار الذي تحققت منه، فألغِ وتحقق منه مجددًا برابط تحية. {more}',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'إعطاء محافظك مفاتيح جديدة يتطلب جلسة على جهاز موثوق. سجّل الدخول مجددًا وثق بهذا الجهاز أولًا.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'إعطاء محافظك مفاتيح جديدة يتطلب الخادم. يعمل هذا مجددًا حين تعود متصلًا.',
      /**
       * Shown in place of the confirmation when one of the wallets cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'تعذّر الآن تغيير إحدى هذه المحافظ. راجع محافظك في الصفحة الرئيسية ثم حاول مجددًا.',
      /**
       * Progress shown while a wallet is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'جارٍ استبدال مفتاح «{name}»، {current} من {total}',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'فشل استبدال المفتاح',
      /**
       * Tooltip of the button that confirms giving the wallets a new key
       */
      confirmTooltip:
        'أعطِ كلًا من هذه المحافظ مفتاحًا جديدًا، لكل من أبقيتهم محدّدين',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'رابط التحية الخاص بك',
      description: {
        /**
         * Paragraph of the greeting link modal explaining how to hand the link over
         *
         * A link to the naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'دع من تثق به يمسح رمز QR هذا شخصيًا، أو أرسل إليه الرابط أدناه عبر {channel}.',
        /**
         * Name of the link to the naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
         */
        channel: 'قناة آمنة',
      },
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'نسخ الرابط',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'انسخ رابط التحية إلى الحافظة',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'تم نسخ رابط التحية',
      /**
       * Label of the button that opens the phone's share sheet with the greeting link, and title of that share sheet
       */
      share: 'مشاركة الرابط',
      /**
       * Title of the error notification shown when the phone's share sheet could not open
       */
      shareFailed: 'تعذّرت مشاركة الرابط',
      /**
       * Accessible name of the QR code holding the greeting link
       */
      qr: 'رمز QR لرابط التحية الخاص بك',
    },
    shareScanModal: {
      /**
       * Title of the modal that scans someone else's greeting link
       */
      title: 'مسح رابط تحية',
      /**
       * Paragraph of the scanning modal explaining what to point the camera at
       */
      description:
        'وجّه الكاميرا إلى رمز QR الذي يعرضه عليك من تثق به، أو اختر صورة له.',
      /**
       * Message shown when the browser has no camera interface at all, so scanning can only be done from a photo
       */
      unsupported:
        'لا يستطيع هذا المتصفح استخدام الكاميرا. اختر صورة لرمز QR بدلًا من ذلك.',
      /**
       * Message shown when the user refused the camera permission
       */
      denied:
        'رُفض الوصول إلى الكاميرا. اسمح به في إعدادات المتصفح، أو اختر صورة لرمز QR بدلًا من ذلك.',
      /**
       * Message shown when the device has no camera to offer, or another app is holding it
       */
      unavailable: 'لا توجد كاميرا متاحة. اختر صورة لرمز QR بدلًا من ذلك.',
      /**
       * Message shown when a QR code was read but carries something other than a greeting link
       */
      wrongCode: 'رمز QR هذا ليس رابط تحية.',
      /**
       * Message shown when the chosen photo holds no QR code we could read
       */
      noCode: 'لم يُعثر على رمز QR في تلك الصورة.',
      /**
       * Status line shown under the camera preview while it watches for a QR code to read
       */
      scanning: 'جارٍ البحث عن رمز QR…',
      /**
       * Label of the button that picks a photo of a QR code to scan
       */
      photo: 'اختيار صورة',
    },
    navFeedback: {
      /**
       * Tooltip of the header button shown during the open beta, which opens a modal explaining how to report a problem or send feedback
       */
      tooltip: 'أرسل إلينا ملاحظاتك خلال النسخة التجريبية!',
      /**
       * Title of the modal the feedback button opens during the open beta
       */
      title: 'ملاحظات النسخة التجريبية',
      /**
       * First paragraph of the feedback modal, above its three steps
       */
      description:
        'شكرًا لمساعدتك لنا خلال النسخة التجريبية! بعد حدوث أي مشكلة مباشرةً:',
      /**
       * First step of the feedback modal
       */
      screenshot: 'التقط لقطة شاشة للمشكلة.',
      /**
       * Second step of the feedback modal, above the button that downloads the debug report. The report is a file listing what the app did lately and the state of the device's data, without its content
       */
      report:
        'إن كنت توافق على كشف أي حساب هو حسابك، نزّل تقرير التصحيح. لا يحتوي على أي بيانات شخصية، لكننا نستطيع تحديد أي حساب هو حسابك. لا تتردد في التحقق بنفسك مما يحتويه قبل الإرسال.',
      /**
       * Label of the button in the feedback modal that downloads the debug report
       */
      download: 'تنزيل تقرير التصحيح',
      /**
       * Third step of the feedback modal, above the button opening the support page
       */
      send: 'أرسل كليهما إلى الدعم واشرح ما حدث وما فعلت.',
      wentWell:
        'لم يحدث أي خطب؟ يسعدنا سماع ذلك! لا تتردد في إرسال أسئلتك وملاحظاتك وطلبات الميزات إلينا!',
      /**
       * Label of the button in the feedback modal that opens the support page in a new tab
       */
      contact: 'التواصل مع الدعم',
      /**
       * Title of the error notification shown when the debug report could not be built or saved. Its description says why
       */
      downloadFailed: 'تعذّر تنزيل تقرير التصحيح',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'سجّل الدخول إلى حسابك',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'سجّل الخروج من حسابك على هذا الجهاز',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: 'تغيير اللغة والمظهر',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * A link to the naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: 'اقبل التحيات من أشخاص تعرفهم فقط، وعبر قنوات آمنة. {more}',
    },
    alertSubscription: {
      demo: {
        /**
         * Title of the banner shown on every page of a demo wallet, a wallet of made-up data, in place of any other banner
         */
        title: 'محفظة تجريبية',
        /**
         * Text of the banner shown on every page of a demo wallet, a wallet of made-up data
         */
        description: 'بياناتها وهمية لاستكشاف التطبيق.',
      },
      /**
       * Button of the notices about the account's paid time in the Android and iOS apps, which opens the subscription page to subscribe through Google Play or the App Store
       */
      subscribe: 'اشترك',
      syncReminder: {
        /**
         * Title of the notice shown on every page 3 months after a device used without an account first stored data, then once a year
         */
        title: 'هذا الجهاز يحمل النسخة الوحيدة من بياناتك',
        /**
         * Body of the notice shown on every page 3 months after a device used without an account first stored data, then once a year. Its buttons export every wallet and open the signup page
         */
        description:
          'إن فقدته ضاعت محافظك. نزّل نسخة احتياطية، أو أنشئ حسابًا لمزامنتها مع أجهزتك الأخرى بتشفير تام من طرف إلى طرف.',
        /**
         * Button of the notice that the device holds the only copy of its data, which exports every wallet on the device, one file each
         */
        export: 'تنزيل نسخة احتياطية',
      },
      neverPaid: {
        /**
         * Title of the notice shown at the top of every page when the account never paid, so changes made on this device don't upload
         */
        title: 'حسابك غير مفعّل',
        /**
         * Body of the notice shown at the top of every page when the account never paid. The day we delete the account if it still hasn't paid is interpolated as {date}
         */
        description:
          'أضف وقتًا قبل {date}، وإلا نحذف حسابك وتعود إلى النسخة بلا اتصال.',
      },
      expired: {
        /**
         * Title of the notice shown at the top of every page when the paid time and the grace period after it ended, so changes made on this device don't upload. The day the paid time ended is interpolated as {date}
         */
        title: 'انتهى وقتك في {date}',
        /**
         * Body of the notice shown at the top of every page when the paid time and the grace period after it ended, so nothing syncs. The day we delete the account and the wallets it owns is interpolated as {date}
         */
        description:
          'لا شيء يُزامَن حتى تضيف وقتًا. نحذف حسابك ومحافظه في {date}.',
      },
      readWindow: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but support lets the account download for a while so the user can get their data back
         */
        title: 'بياناتك متاحة مجددًا',
        /**
         * Body of that notice. The last day the account can download is interpolated as {date}
         */
        description: 'صدّر محافظك قبل {date}، أو أضف وقتًا لتعود المزامنة.',
      },
      grace: {
        /**
         * Title of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days
         */
        title: 'انتهى وقتك',
        /**
         * Body of the notice shown at the top of every page when the paid time ended, but the account still syncs for a few days. The day it stops syncing is interpolated as {date}
         */
        description: 'يواصل حسابك المزامنة حتى {date}.',
      },
      storageFull: {
        /**
         * Title of the notice shown at the top of every page when the account used all of its storage, so changes made on this device no longer upload
         */
        title: 'تخزينك ممتلئ',
        /**
         * Body of the notice shown at the top of every page when the account used all of its storage. Deleting data barely frees any, so only support can help
         */
        description: 'نعتذر عن الإزعاج. تواصل مع الدعم لمواصلة المزامنة.',
        /**
         * Button of that notice, which opens the support page
         */
        action: 'تواصل مع الدعم',
      },
      ownerStorageFull: {
        /**
         * Title of the notice shown on the pages of a wallet someone else shared with the user, when that person used all of their storage, so changes to the wallet no longer upload
         */
        title: 'لم يبقَ تخزين لدى مالك المحفظة',
        /**
         * Body of that notice
         */
        description:
          'تبقى تغييراتك على هذه المحفظة على هذا الجهاز حتى يحصل مالكها على مساحة أكبر.',
      },
    },
    copyButton: {
      /**
       * Tooltip of the button next to a value, such as an IBAN, that copies it to the clipboard
       */
      copy: 'نسخ',
      /**
       * Tooltip of that button for a moment after it copied the value
       */
      copied: 'تم النسخ',
    },
    depositInstructionsModal: {
      /**
       * Label of the code the user has to write in the payment message or on the paper sent with cash, so we can find their payment
       */
      transactionId: 'معرّف المعاملة',
      /**
       * Label of the name of the bank account's holder
       */
      holder: 'المستفيد',
      /**
       * Label of the street of the bank account holder's postal address, or of the address to send cash to
       */
      street: 'الشارع',
      /**
       * Label of the building number of that postal address
       */
      number: 'الرقم',
      /**
       * Label of the postcode of that postal address
       */
      postcode: 'الرمز البريدي',
      /**
       * Label of the city of that postal address
       */
      city: 'المدينة',
      /**
       * Label of the country of that postal address
       */
      country: 'البلد',
      iban: {
        /**
         *  Tooltip of the button and title of the modal explaining how to pay a deposit by bank transfer
         */
        title: 'تعليمات IBAN',
        steps: {
          '1': 'في الخدمة المصرفية الإلكترونية، أنشئ تحويل SEPA الائتماني، أو حوالة محلية إن كنت في سويسرا.',
          '2': 'انسخ التفاصيل أدناه.',
          '3': 'احرص على إدخال معرّف المعاملة في خانة الرسالة. بدونه لا نعرف من دفع.',
          '4': 'نضيف وقتًا إلى حسابك بحسب المبلغ المستلَم بالضبط، محوّلًا إلى CHF بسعر يوم الاستلام.',
        },
      },
      cash: {
        /**
         * Tooltip of the button and title of the modal explaining how to pay a deposit with cash sent by mail
         */
        title: 'تعليمات النقد بالبريد',
        /**
         * Label of the button that prints a page to put in the envelope with the cash, showing our postal address for the envelope's window and the transaction ID
         */
        print: 'طباعة القسيمة',
        /**
         * Tooltip of the button that prints the slip to put in the envelope with the cash, saying which paper and envelopes it fits
         */
        printTooltip:
          'لورق A4 مطوي مرتين أو ثلاثًا، وللمظاريف ذات النافذة على اليسار أو اليمين.',
        steps: {
          '1': 'ضع المبلغ الذي تريد دفعه نقدًا في مظروف. نقبل الفرنك السويسري واليورو.',
          '2': 'اطبع القسيمة أدناه، أو اكتب معرّف المعاملة على ورقة، وضعها في المظروف. إذا غاب معرّف المعاملة أو تعذّرت قراءته، لا نعرف من دفع.',
          '3': 'سيُتلف المظروف ومحتواه. لا تضع أي شيء آخر فيه.',
          '4': 'استخدم العنوان البريدي أدناه لإرسال المظروف إلينا. التسليم الشخصي غير ممكن.',
          '5': 'نضيف وقتًا إلى حسابك بحسب المبلغ المستلَم بالضبط، محوّلًا إلى CHF بسعر يوم الاستلام.',
          '6': 'لا يمكننا إعطاؤك إيصالًا عن النقد.',
        },
      },
      showAgain:
        'يمكنك الوصول إلى هذه التعليمات مجددًا في صفحة الاشتراك، عبر عمليات الشحن المعلّقة.',
    },
    depositPendingModal: {
      /**
       * Title of the modal listing the user's automatic top-ups and the ones waiting for a payment
       */
      title: 'عمليات الشحن',
      /**
       * Shown at the top of the modal listing the user's deposits, above the list
       */
      description:
        'لإظهار تعليمات الدفع مجددًا، انقر أيقونة النقد أو البنك المقابلة.',
      /**
       * Title of the error shown when a top-up could not be cancelled
       */
      cancelFailed: 'تعذّر إلغاء عملية الشحن',
    },
    depositEntry: {
      /**
       * Name of a deposit paid once, in the list of the user's deposits
       */
      oneTime: 'مرة واحدة',
      /**
       * Name of a top-up paid again at an interval, in the list of the user's top-ups
       */
      recurring: 'تلقائي',
      /**
       * Badge on a one-time deposit, where the last day we keep it while no payment arrives is interpolated as {date}
       */
      expires: 'ينتهي في {date}',
      /**
       * Badge on a recurring deposit, where the day its next payment is due is interpolated as {date}
       */
      next: 'التالي في {date}',
      /**
       * Badge on a recurring deposit whose payment did not arrive, where the day it was due is interpolated as {date}
       */
      expired: 'انتهى في {date}',
      /**
       * Tooltip of the button on a Bitcoin deposit that opens its payment page again
       */
      openPaymentPage: 'فتح صفحة الدفع',
      status: {
        /**
         * Note on a recurring card or TWINT deposit whose renewal charge failed. We try again a few times
         */
        chargeFailed: 'تعذّر الخصم من وسيلة الدفع الخاصة بك.',
        /**
         * Note on a recurring bank transfer deposit whose payment did not arrive by its due day
         */
        missed: 'لم تصل الدفعة التلقائية.',
        /**
         * Note on a deposit whose payment the payment provider is processing
         */
        processing: 'الدفعة قيد المعالجة.',
        /**
         * Note on a one-time bank transfer, cash or Bitcoin deposit whose payment has not arrived yet, or on a recurring bank transfer deposit whose payment is due today
         */
        waiting: 'بانتظار وصول الدفعة.',
        /**
         * Note on a recurring bank transfer deposit whose first payment has not arrived yet
         */
        waitingFirst: 'بانتظار وصول الدفعة الأولى.',
        /**
         * Note on a one-time deposit through the payment provider whose payment did not complete, such as when the user left the payment page
         */
        notReceived: 'لم تصل الدفعة.',
        /**
         * Note on a recurring deposit through the payment provider whose first payment did not complete, such as when the user left the payment page
         */
        firstNotReceived: 'لم تصل الدفعة الأولى.',
      },
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'لمنع فقدان البيانات، لا يمكنك تغيير كلمة المرور إلا من جهاز موثوق. يرجى تسجيل الدخول مجددًا وتحديد «{trust}». {more}',
      /**
       * Tooltip of the link to the naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'تغيير كلمة المرور',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'naito Wallet مجاني',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: 'مجاني، {forever}. كل ما يفوتك هو المزامنة المشفّرة الفورية والمشاركة. تريدهما؟ أنشئ حسابًا وادفع عن عدد الأشهر الذي تشاء، بسعر {price}. سنذكّرك بأخذ نسخة احتياطية، وبصدور إصدار جديد. وغير ذلك، هذه هي الرسالة المزعجة الوحيدة التي سترى في التطبيق كله. والآن، استمتع!',
      /**
       * Name of the link to the page explaining naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'للأبد',
      /**
       * Tooltip of the link to the naito Wallet documentation about commitments
       */
      foreverTooltip: 'اقرأ التزامات naito Wallet',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'إنشاء حساب',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'جرّب naito Wallet بلا حساب',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        'يمكنك استخدام naito Wallet بلا حساب حتى {date}. بعد ذلك، أنشئ حسابًا للاحتفاظ بمحافظك ومزامنتها بين أجهزتك.',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'الفترة الزمنية',
      groups: {
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'الفترات التقويمية',
        /**
         * Heading of the spans as long as a calendar period but starting on a day the user picks, such as a month from the 25th, in the span selector
         */
        cycles: 'بداية مخصّصة',
      },
      /**
       * Name of the span covering every moment, which only the records page offers
       */
      allTime: 'كل الأوقات',
      /**
       * Name of the span covering the days the user picks, in the span selector
       */
      custom: 'مخصّص',
      /**
       * Accessible name of the field choosing the first day of a custom span
       */
      from: 'تاريخ البدء',
      /**
       * Accessible name of the field choosing the last day of a custom span, which is included
       */
      to: 'تاريخ الانتهاء',
      /**
       * Accessible name of the select next to the span selector choosing the day a span from the group "Periods from a chosen day" starts on: a weekday, a day of the month or a month
       */
      start: 'تبدأ في',
      /**
       * Option of the select choosing the day of the month a span starts on, where the day is interpolated as {day}. A day past the end of a shorter month starts on its last day
       */
      startDay: 'اليوم {day}',
      cycles: {
        /**
         * Name of a span of one week starting on a weekday the user picks in a select next to it, in the span selector
         */
        week: 'أسبوع من',
        /**
         * Name of a span of one month starting on a day of the month the user picks in a select next to it, in the span selector
         */
        month: 'شهر من',
        /**
         * Name of a span of three months starting on a month the user picks in a select next to it, in the span selector
         */
        quarter: 'ربع سنة من',
        /**
         * Name of a span of six months starting on a month the user picks in a select next to it, in the span selector
         */
        halfyear: 'نصف سنة من',
        /**
         * Name of a span of twelve months starting on a month the user picks in a select next to it, in the span selector
         */
        year: 'سنة من',
      },
      /**
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'الفترة السابقة',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'الفترة التالية',
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: 'يوم',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: 'أسبوع',
        /**
         * Name of the calendar month as a span the list of records can cover
         */
        month: 'شهر',
        /**
         * Name of the calendar quarter as a span the list of records can cover
         */
        quarter: 'ربع سنة',
        /**
         * Name of the calendar year as a span the list of records can cover
         */
        year: 'سنة',
      },
      relative: {
        day: {
          /**
           * Shown when the list of records covers the current day
           */
          current: 'اليوم',
          /**
           * Shown when the list of records covers the day before the current one
           */
          previous: 'أمس',
          /**
           * Shown when the list of records covers an earlier day, where how many days back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'قبل {count} يوم | قبل يوم | قبل يومين | قبل {count} أيام | قبل {count} يومًا | قبل {count} يوم',
        },
        week: {
          /**
           * Shown when the list of records covers the current week
           */
          current: 'هذا الأسبوع',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: 'الأسبوع الماضي',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'قبل {count} أسبوع | قبل أسبوع | قبل أسبوعين | قبل {count} أسابيع | قبل {count} أسبوعًا | قبل {count} أسبوع',
        },
        month: {
          /**
           * Shown when the list of records covers the current month
           */
          current: 'هذا الشهر',
          /**
           * Shown when the list of records covers the month before the current one
           */
          previous: 'الشهر الماضي',
          /**
           * Shown when the list of records covers an earlier month, where how many months back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'قبل {count} شهر | قبل شهر | قبل شهرين | قبل {count} أشهر | قبل {count} شهرًا | قبل {count} شهر',
        },
        quarter: {
          /**
           * Shown when the list of records covers the current quarter
           */
          current: 'هذا الربع',
          /**
           * Shown when the list of records covers the quarter before the current one
           */
          previous: 'الربع الماضي',
          /**
           * Shown when the list of records covers an earlier quarter, where how many quarters back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'قبل {count} ربع | قبل ربع | قبل ربعين | قبل {count} أرباع | قبل {count} ربعًا | قبل {count} ربع',
        },
        halfyear: {
          /**
           * Shown when the list of records covers the current six months of a span from the group "Periods from a chosen day"
           */
          current: 'نصف السنة هذا',
          /**
           * Shown when the list of records covers the six months before the current ones
           */
          previous: 'نصف السنة الماضي',
          /**
           * Shown when the list of records covers earlier six months, where how many half-years back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'قبل {count} نصف سنة | قبل نصف سنة | قبل نصفي سنة | قبل {count} أنصاف سنة | قبل {count} نصف سنة | قبل {count} نصف سنة',
        },
        year: {
          /**
           * Shown when the list of records covers the current year
           */
          current: 'هذه السنة',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: 'السنة الماضية',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: 'قبل {count} سنة | قبل سنة | قبل سنتين | قبل {count} سنوات | قبل {count} سنة | قبل {count} سنة',
        },
      },
    },
    statisticsBalance: {
      /**
       * Title of the chart drawing what the wallet held over the period
       */
      trend: 'اتجاه الرصيد',
      /**
       * Title of the chart drawing what each account held at the end of the period
       */
      perAccount: 'الرصيد لكل حساب',
      /**
       * Shown in place of the chart drawing what each account held at the end of the period, when the filter leaves no account to draw
       */
      noAccounts: 'لا حساب للعرض',
    },
    statisticsCashFlow: {
      /**
       * Title of the figures and the chart comparing what came in with what went out over the period
       */
      title: 'التدفق النقدي',
      /**
       * Label of the money that came in over the period
       */
      income: 'الدخل',
      /**
       * Label of the money that went out over the period
       */
      expense: 'المصروفات',
      /**
       * Title of the chart drawing what came in and what went out over the period, with the difference as a line
       */
      trend: 'اتجاه التدفق النقدي',
      /**
       * Title of the chart comparing the period with the one before it and with the same period a year ago
       */
      comparison: 'المقارنة',
      /**
       * Accessible name of the control choosing which figure the three periods are compared on
       */
      comparedOn: 'المقارنة على',
      compared: {
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what the periods were left with: what came in less what went out
         */
        net: 'التدفق النقدي',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what came in over the periods
         */
        income: 'الدخل',
        /**
         * Option of the control choosing which figure the cash flow comparison chart compares the periods on, which compares what went out over the periods
         */
        expense: 'المصروفات',
      },
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen
       */
      thisPeriod: 'هذه الفترة',
      /**
       * Name of the line of the cash flow comparison chart drawing the period before the one on screen
       */
      lastPeriod: 'الفترة الماضية',
      /**
       * Name of the line of the cash flow comparison chart drawing the period on screen, a year earlier
       */
      lastYear: 'السنة الماضية',
    },
    statisticsExpenses: {
      /**
       * Title of the chart splitting the expenses of the period, which the user can open a category of
       */
      perCategory: 'المصروفات لكل فئة',
      /**
       * Accessible name of the control choosing whether the expenses are split by category or by label
       */
      groupedBy: 'التجميع حسب',
      grouping: {
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the category each record is filed under
         */
        categories: 'الفئات',
        /**
         * Option of the control choosing how the expenses chart splits the expenses of the period, which splits them by the labels each record carries
         */
        labels: 'الوسوم',
      },
      /**
       * Step of the trail back to the whole period, shown before the category the user opened
       */
      everyCategory: 'كل الفئات',
      /**
       * Step of the trail back to the whole period, shown before the label the user picked in the expenses chart split by label
       */
      everyLabel: 'كل الوسوم',
      /**
       * Title of the chart drawing what each category spent over the buckets of the period
       */
      stacks: 'على مدى الفترة',
      /**
       * Title of the list of the biggest expenses of the period
       */
      highest: 'أعلى المصروفات',
      /**
       * Title of the chart drawing the categories that spent the most, each one on its own
       */
      main: 'الفئات المحددة الرئيسية',
      /**
       * Title of the chart comparing what each expense budget spent over the shown period with what it expected
       */
      budgets: 'الميزانيات',
      /**
       * Bar of the budgets chart holding what the budget's records spent over the shown period
       */
      budgetSpent: 'المنفَق',
      /**
       * Bar of the budgets chart holding what the budget expected over the shown period
       */
      budgetExpected: 'المتوقّع',
      /**
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'لا مصروفات في هذه الفترة',
      tip: {
        /**
         * Title of the first step of the tip on the statistics page, pointing at the pie of expenses
         */
        pieTitle: 'فتح شريحة',
        /**
         * Text of the first step of the tip on the statistics page, on the pie of expenses per category
         */
        pieBody: 'انقر على شريحة لترى فئاتها الفرعية.',
        /**
         * Title of the second step of the tip on the statistics page, pointing at the select switching the pie between categories and labels
         */
        groupingTitle: 'الإجماليات حسب الوسم',
        /**
         * Text of the second step of the tip on the statistics page. A record has one category and any number of labels
         */
        groupingBody:
          'حوّل المخطط الدائري إلى الوسوم لترى إجمالي كل وسم، أيا كانت فئة سجلاته.',
        /**
         * Title of the third step of the tip on the statistics page, pointing at the pie again
         */
        adjustmentsTitle: 'التسويات مستبعَدة',
        /**
         * Text of the third step of the tip on the statistics page. "Adjustments" is the category of the records the app creates when the user corrects an account's balance
         */
        adjustmentsBody:
          'لا تُحتسب في الإحصاءات سجلات التسوية، كتلك التي تُنشأ عند تصحيح رصيد حساباتك الحالي.',
      },
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments and budgets come to until the end of the period ahead, per category
       */
      payments: 'دفعات الفترة القادمة',
      /**
       * Figure holding what every planned payment and budget comes to until the end of the period ahead
       */
      plannedTotal: 'المتوقّع',
      /**
       * Dataset of the payments chart holding what a budget still expects, after its records and planned payments. {name} is the name of the budget
       */
      remaining: '{name}، بقية الميزانية',
      /**
       * Dataset of the payments chart holding records outside any running budget. {name} is the name of the category
       */
      recorded: '{name}، المسجّل',
      /**
       * Shown in place of the chart drawing what the planned payments and budgets come to, when nothing is planned or budgeted for the period ahead
       */
      noPayments: 'لا شيء مخطّط له أو متوقّع للفترة القادمة',
      /**
       * Step of the trail back to every period of the payments chart, shown before the period the user opened
       */
      everyPeriod: 'كل الفترات',
      tip: {
        /**
         * Title of the tip on the statistics page, pointing at the chart of the payments expected per period
         */
        paymentsTitle: 'افتح فترة',
        /**
         * Text of the tip on the statistics page, on the chart of the payments expected per period
         */
        paymentsBody: 'انقر على عمود لرؤية دخله ومصروفاته بالتفصيل.',
      },
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'الرصيد في نهاية الفترة القادمة',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'الآن',
      /**
       * Bar of the chart drawing what the accounts held at the end of the period ahead, once that period is over, holding what they held when it started
       */
      periodStart: 'بداية الفترة',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets bring in until then
       */
      income: 'الدخل المتوقّع',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments and budgets take out until then
       */
      expense: 'المصروفات المتوقّعة',
      /**
       * Accessible name of the line of the payments chart holding the income minus the expenses of each bar
       */
      net: 'الصافي',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts would hold once the period ahead is over
       */
      final: 'نهاية الفترة',
    },
    statisticsReports: {
      /**
       * Title of the table holding the figures of what came in and what went out over the period
       */
      cashFlow: 'التدفق النقدي',
      /**
       * Column of the cash flow table of the reports, holding the records that brought money in
       */
      income: 'الدخل',
      /**
       * Column of the cash flow table of the reports, holding the records that took money out
       */
      expense: 'المصروفات',
      /**
       * Row of the cash flow table of the reports, holding how many records brought money in and how many took it out
       */
      count: 'السجلات',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out per day of the period, which stays a day whatever the period is
       */
      dailyAverage: 'المتوسط اليومي',
      /**
       * Row of the cash flow table of the reports, holding what one record bringing money in, and one taking it out, is worth on average
       */
      recordAverage: 'لكل سجل',
      /**
       * Row of the cash flow table of the reports, holding what came in and what went out in total
       */
      total: 'الإجمالي',
      /**
       * Figure holding what the period was left with, which is what came in less what went out
       */
      net: 'التدفق النقدي',
      /**
       * Title of the table holding what each category came to over the period
       */
      book: 'دفتر السجلات',
      /**
       * Line of the records book table of the reports, holding what every category comes to
       */
      grandTotal: 'الإجمالي',
      /**
       * Tooltip of a category row with subcategories. Tapping the row shows them
       */
      open: 'تبديل عرض الفئات الفرعية',
      /**
       * Shown in the records book table of the reports in place of the income or the expenses side when no category holds anything on it
       */
      noCategories: 'لا شيء في هذا الجانب',
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: 'حذف الحساب «{name}»؟',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: 'تُحذف سجلاته ودفعاته المخطّطة معه.',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'تعذّر حذف الحساب',
    },
    labelFormModal: {
      /**
       * Placeholder of the name field of the label form
       */
      namePlaceholder: 'عمل',
      /**
       * Title of the error notification shown when storing the label fails
       */
      failed: 'تعذّر حفظ الوسم',
    },
    labelPicker: {
      /**
       * Shown in the dropdown of the labels field of the record form when no label has the typed name, before a preview of the label it creates and selects
       */
      create: 'إنشاء',
    },
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: 'حذف الوسم «{name}»؟',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting: 'يُزيله من السجلات والدفعات المخطّطة والميزانيات المرتبطة به.',
      /**
       * Paragraph of the modal warning that deleting the label also deletes the budgets that only counted records with this label. {n} is the number of budgets
       */
      budgets:
        'تُحذف الميزانيات التي تحتسب هذا الوسم وحده أيضًا. | تُحذف الميزانية التي تحتسب هذا الوسم وحده أيضًا. | تُحذف الميزانيتان اللتان تحتسبان هذا الوسم وحده أيضًا. | تُحذف {n} ميزانيات تحتسب هذا الوسم وحده أيضًا. | تُحذف {n} ميزانية تحتسب هذا الوسم وحده أيضًا. | تُحذف {n} ميزانية تحتسب هذا الوسم وحده أيضًا.',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'تعذّر حذف الوسم',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'سلمى أحمد',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'تذاكر حفلة',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: 'تعذّر حفظ الدين',
    },
    debtItem: {
      /**
       * Line under a debt's amount giving what is left once every planned payment on the debt is recorded, interpolated as {amount}
       */
      projected: 'بعد الدفعات المخطّطة: {amount}',
      /**
       * Line under a debt's amount giving what is left once the planned payments of the next year are recorded, when some planned payments on the debt go on longer. The amount is interpolated as {amount}
       */
      projectedYear: 'بعد سنة: {amount}',
    },
    unlockModal: {
      /**
       * Title of the modal and label of the button that submits the unlock form
       */
      unlock: 'فتح',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'فشل الفتح',
      /**
       * Label of the password field. The username of the locked account is interpolated as {username}
       */
      password: 'كلمة مرور «{username}»',
      /**
       * Tooltip of the button in the unlock modal that exports every wallet this device holds, for a user who forgot their password. The files hold only what the device downloaded, so some may be incomplete
       */
      recoverTooltip: 'نسيت كلمة المرور؟ نزّل ما يحتفظ به هذا الجهاز من محافظك',
    },
    walletExportAll: {
      /**
       * Label of the button that exports every wallet on this device, once the wallets were exported. The button can't be pressed again
       */
      exported: 'تم تصدير المحافظ',
      /**
       * Title of the error notification shown when exporting every wallet on this device fails
       */
      failed: 'فشل تصدير المحافظ',
      /**
       * Title of the notification shown when the user asks to export every wallet, but this device holds none
       */
      nothing: 'لا محافظ على هذا الجهاز',
    },
    walletExportListModal: {
      /**
       * Text of the modal listing every wallet, each with a button saving its export file. The modal closes once every wallet was saved
       */
      description: 'صدّر كل محفظة إلى ملف خاص بها.',
      /**
       * Button of a row of the wallet list, saving that wallet's export file. Shows a check once saved
       */
      export: 'تصدير',
    },
    settingsDeleteAccountModal: {
      /**
       * Notice at the top of the account deletion modal, proposing to switch to the offline version instead, which keeps the wallets on this device
       */
      offline:
        'تريد حذف حسابك مع مواصلة استخدام التطبيق بلا اتصال؟ انتقل إلى النسخة بلا اتصال بدلًا من ذلك!',
      /**
       * Title of the modal that confirms deleting the account
       */
      title: 'حذف حسابك؟',
      /**
       * Item of the list of warnings in the account deletion modal, saying the deletion can't be undone
       */
      permanent: 'هذا نهائي. لا يستطيع أحد استرجاع حسابك أو محافظه بعد ذلك.',
      /**
       * Paragraph of the account deletion modal, above the button that exports every wallet. A link to the documentation about portability, named "in another app", is interpolated as {portability}
       */
      backup:
        'صدّر محافظك أولًا للاحتفاظ بنسخة. يمكنك استيرادها مجددًا في حساب جديد، أو استخدامها بلا اتصال، أو {portability}.',
      /**
       * Name of the link to the documentation about portability, interpolated in the paragraph of the account deletion modal, which ends with "use them offline or in another app"
       */
      portability: 'في تطبيق آخر',
      /**
       * Tooltip of the link to the naito Wallet documentation about portability
       */
      portabilityTooltip: 'اقرأ عن قابلية نقل بيانات naito Wallet',
      /**
       * Label of the button in the account deletion modal that opens the list of every wallet on this device, to export each to its own file
       */
      export: 'تصدير كل المحافظ',
      /**
       * Warning in the account deletion modal after the export, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'قد لا يحتفظ هذا الجهاز بكل {names}، وتعذّر عليه تنزيل ما قد ينقص، لذا قد تكون ملفاتها ناقصة.',
      /**
       * Label of the button that deletes the account
       */
      delete: 'حذف حسابي',
    },
    subscriptionOffer: {
      /**
       * Heading of the card presenting the subscription, on the subscription page and on the paywall of the iOS app, saying there is only one plan
       */
      tagline: 'سعر واحد',
      /**
       * Shown below the price to indicate that value added tax is included in the price
       */
      note: 'شامل ضريبة القيمة المضافة',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying it includes everything the app does without an account
       */
      freeFeatures: 'كل الميزات المجانية',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying the server can't read the user's data and needs no personal details
       */
      zeroTrust: 'انعدام الثقة، مجهول الهوية',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      e2ee: 'تشفير من طرف إلى طرف',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      sync: 'مزامنة فورية',
      /**
       * Item of the list of what the subscription includes, on the card presenting it
       */
      share: 'مشاركة المحافظ',
      /**
       * Item of the list of what the subscription includes, on the card presenting it, saying how much data the server stores for the account
       */
      storage: 'تخزين 100 ميغابايت',
      /**
       * Tooltip of the info icon beside the storage item. The icon links to the documentation explaining why 100 MB is enough storage
       */
      storageDetails: 'لماذا تكفي 100 ميغابايت',
    },
    subscriptionStoreOffer: {
      renewal: {
        /**
         * Paragraph under the price of the subscription in the Android app. Google requires that it says the subscription renews automatically and how to cancel it
         */
        google:
          'يتجدد الاشتراك تلقائيًا. يمكنك إلغاؤه في أي وقت من Google Play.',
        /**
         * Paragraph under the price of the subscription in the iOS app. Apple requires that it says the subscription renews automatically and how to cancel it
         */
        apple:
          'يتجدد الاشتراك تلقائيًا. ألغه قبل نهاية الفترة الحالية بـ 24 ساعة على الأقل من إعدادات جهازك.',
      },
      /**
       * Label of the button in the Android and iOS apps that buys the subscription
       */
      subscribe: 'اشتراك',
      /**
       * Label of the button in the Android and iOS apps that buys the subscription when it starts with a free trial
       */
      startTrial: 'ابدأ التجربة المجانية',
      /**
       * Label of the button in the Android and iOS apps that looks for a subscription the user's Google or Apple account already holds
       */
      restore: 'استعادة المشتريات',
      /**
       * Title of the error shown when the price of the subscription could not be loaded from Google Play or the App Store
       */
      productFailed: 'تعذّر تحميل السعر',
      /**
       * Title of the error shown when buying the subscription through Google Play or the App Store failed
       */
      buyFailed: 'تعذّر إتمام الشراء',
      nothingRestored: {
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Google account
         */
        google: 'لم يُعثر على اشتراك في حساب Google الخاص بك',
        /**
         * Title of the notification shown when restoring purchases found no running subscription on the user's Apple account
         */
        apple: 'لم يُعثر على اشتراك في حساب Apple الخاص بك',
      },
    },
    subscriptionOfflineModal: {
      /**
       * Title of the modal that deletes the account and keeps its wallets on this device, to use the app without an account
       */
      title: 'الانتقال إلى النسخة بلا اتصال؟',
    },
    subscriptionOfflineForm: {
      /**
       * Item of the list in the switch to offline modal, saying every wallet on this device stays, shared ones included, as wallets only the user has
       */
      kept: 'تبقى كل محفظة على هذا الجهاز هنا، بما فيها المشاركة معك، كمحافظ لك وحدك.',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account: 'يُحذف حسابك. وتحتفظ أجهزتك الموثوقة الأخرى بنسخها.',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'قد لا يحتفظ هذا الجهاز بكل {names}، وتعذّر عليه تنزيل ما قد ينقص. حوّل الحساب على أي حال للاحتفاظ بما لديه.',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'التحويل إلى بلا اتصال',
    },
    settingsSupportProof: {
      /**
       * Label of the button opening the window where the user enters a code support gave them in a ticket, to prove the account is theirs
       */
      title: 'أثبت ملكية حسابك للدعم',
      /**
       * Label of the button the user presses after reading the warning about proving the account to support, to show the field for the code
       */
      continue: 'أدرك ذلك، متابعة',
      warning: {
        /**
         * Description of the warning above the form proving the account to support. Proving it lets support restore access to the data or refund paid time
         */
        description:
          'يحتاج دعم naito.one إلى معرفة أي حساب هو حسابك فقط لاسترداد وقتك المدفوع، أو ليتيح لك تنزيل محافظك مجددًا بعد انتهاء اشتراكك. في هذه الحالات يعطيك رمزًا في تذكرتك. إدخاله يربط حسابك بتلك التذكرة، فلا تبقى مجهول الهوية، لكن الدعم لا يزال لا يرى محافظك. لا تدخل أبدًا رمزًا حصلت عليه بأي طريقة أخرى.',
      },
      /**
       * Label of the field where the user types the code support gave them
       */
      code: 'الرمز من الدعم',
      /**
       * Label of the checkbox the user has to tick before proving the account to support
       */
      understood:
        'أدرك أن استخدام هذه الميزة يكسر إخفاء هوية حسابي، لكن بياناتي تبقى مقروءة لي وحدي.',
      /**
       * Label of the button that sends the code to prove the account to support
       */
      submit: 'أثبت أن هذا الحساب لي',
      /**
       * Notification shown once the code was accepted. Support can now see which account the ticket is about
       */
      proven: 'أُرسل الإثبات. اطلب من موظف الدعم التحقق منه.',
      /**
       * Title of the error notification when the code could not be sent
       */
      failed: 'تعذّر إرسال الرمز',
    },
    shareApiAccessModal: {
      /**
       * Title of the modal that explains API keys before the user turns API access on
       */
      title: 'الوصول عبر API',
      /**
       * Paragraph of the API access modal saying what an API key does
       */
      what: 'مع الوصول عبر API يمكنك إنشاء مفاتيح API تتيح لبرامج خارجية التعامل مع naito Wallet.',
      /**
       * Paragraph of the API access modal saying that the key is shown once and is as sensitive as the wallets it reaches
       */
      secret:
        'كل من يحمل أحد مفاتيح API الخاصة بك يستطيع قراءة المحافظ التي حدّدتها أو الكتابة فيها. لذا فهو حساس مثل كلمة مرورك!',
      /**
       * Paragraph of the API access modal saying what revoking a key does, and that a wallet's key changing cuts the API key off it
       */
      revoke:
        'إلغاء مفتاح API يستبدل مفاتيح المحافظ التي تملكها والتي وصل إليها، لحماية بياناتك. وعندما يتغيّر مفتاح محفظة لأي سبب آخر، تفقد مفاتيح API الخاصة بك الوصول إليها وعليك إنشاء مفاتيح جديدة.',
      /**
       * Warning of the API access modal about wallets other users shared with the current user, whose keys only their owner can change
       */
      trust:
        'إذا تسرّب مفتاح API يصل إلى محفظة شاركها معك غيرك، فألغِه واطلب من المالك استخدام «استبدال المفتاح» في نافذة مشاركة المحفظة. وإلا فبياناتها السابقة واللاحقة معرّضة للخطر.',
      /**
       * Label of the button that closes the API access modal without turning API access on
       */
      leaveOff: 'إبقاؤه معطّلًا',
      /**
       * Label of the button that turns API access on, in the API access modal
       */
      confirm: 'تفعيل',
    },
    apiKeyCreateModal: {
      /**
       * Warning in the modal creating an API key, against scammers asking for a key
       */
      warning:
        'لن يطلب منك دعم naito Wallet إنشاء مفتاح API أبدًا. أنشئ مفتاحًا فقط إن كنت تعرف ما تفعله. لا تعطه لشخص أو برنامج لا تثق به، فهو يستطيع عرض كل محفظة حدّدتها، وربما تعديلها.',
      /**
       * Title of the modal creating an API key
       */
      title: 'إنشاء مفتاح API',
      /**
       * Label of the field naming an API key
       */
      name: 'الاسم',
      /**
       * Hint under the field naming an API key
       */
      nameHint: 'لا يراه غيرك، لتميّز بين مفاتيحك',
      /**
       * Heading of the list of wallets an API key can reach, in the modal creating one
       */
      wallets: 'المحافظ',
      /**
       * Hint under the heading of the wallets an API key can reach. The access level of a wallet can't be higher than the user's own
       */
      walletsHint: 'اختر المحافظ التي يستطيع المفتاح عرضها أو تعديلها',
      /**
       * Label of the button that creates the API key
       */
      create: 'إنشاء',
      /**
       * Title of the error toast when creating an API key failed
       */
      failed: 'تعذّر إنشاء مفتاح API',
    },
    apiKeyShownModal: {
      /**
       * Title of the modal showing a newly created API key
       */
      title: 'مفتاح API الجديد',
      /**
       * Paragraph of the modal showing a new API key, saying it is never shown again
       */
      once: 'انسخه الآن. لن تستطيع عرضه مجددًا بعد الإغلاق.',
    },
    apiKeyWalletBadge: {
      /**
       * Tooltip of the badge of a wallet an API key can read but not change, on the API keys page
       */
      read: 'يستطيع هذا المفتاح عرض المحفظة، لا تغييرها',
      /**
       * Tooltip of the badge of a wallet an API key can read and change, on the API keys page
       */
      write: 'يستطيع هذا المفتاح عرض المحفظة وتغييرها',
      /**
       * Tooltip of the badge of a wallet an API key can no longer reach, because the wallet's key was replaced, on the API keys page
       */
      lostTooltip:
        'فقد هذا المفتاح المحفظة عند استبدال مفتاحها. أنشئ مفتاحًا جديدًا للوصول إليها مجددًا',
    },
    apiKeyRevokeModal: {
      /**
       * Title of the modal revoking an API key
       */
      title: 'إلغاء مفتاح API',
      /**
       * Paragraph of the revoke modal saying what revoking does
       */
      warning: 'يتوقف المفتاح عن العمل فورًا.',
      /**
       * Title of the revoke modal when the user turns API access off, which revokes every API key
       */
      allTitle: 'إيقاف الوصول عبر API',
      /**
       * Paragraph of the revoke modal when the user turns API access off, saying that every API key is revoked
       */
      allWarning: 'تُلغى كل مفاتيح API الخاصة بك وتتوقف عن العمل فورًا.',
      /**
       * Paragraph of the revoke modal introducing the list of wallets the user owns whose keys are replaced, so a copy of the API key can't open their new rows
       */
      rotates:
        'سنستبدل أيضًا مفاتيح هذه المحافظ، فلا يستطيع من عرف مفتاح API قراءة ما تضيفه من الآن:',
      /**
       * Paragraph of the revoke modal for an account without paid time, which can't replace wallet keys. The key is only deleted
       */
      unpaid:
        'بلا وقت مدفوع لا نستطيع استبدال مفاتيح المحافظ التي وصل إليها، فقد يظل من نسخه قادرًا على قراءة صفوفها الجديدة إن حصل عليها بطريقة أخرى. نحذف المفتاح فقط.',
      /**
       * Paragraph of the revoke modal introducing the list of wallets others shared with the user, which the API key reached
       */
      shared:
        'المالكون وحدهم يستطيعون استبدال مفاتيح هذه المحافظ. إذا تسرّب مفتاح API، فاطلب منهم استخدام «استبدال المفتاح» في نافذة مشاركة:',
      /**
       * Shown in the revoke modal while the wallets are still loading
       */
      blockedSyncing: 'بانتظار تحميل محافظك…',
      /**
       * Shown in the revoke modal on a device that isn't trusted, which can't change wallet keys
       */
      blockedUntrusted:
        'تغيير مفاتيح المحافظ يتطلب جهازًا موثوقًا. ألغِ المفتاح من أحدها.',
      /**
       * Shown in the revoke modal while offline
       */
      blockedOffline: 'يجب أن تكون متصلًا لإلغاء مفتاح.',
      /**
       * Shown in the revoke modal when one of the wallets is being rotated or can't be changed right now
       */
      blockedUnavailable:
        'لا يمكن تغيير إحدى هذه المحافظ الآن. حاول مجددًا حين تتوفر.',
      /**
       * Progress of the revoke modal while it changes a wallet's key. {name} is the wallet's name, {current} and {total} count the wallets
       */
      rotating: 'جارٍ تغيير مفتاح {name} ({current}/{total})…',
      /**
       * Progress of the revoke modal while it deletes the API keys
       */
      deleting: 'جارٍ حذف المفاتيح…',
      /**
       * Label of the button that revokes the API key
       */
      revoke: 'إلغاء الوصول',
      /**
       * Label of the button that revokes every API key and turns API access off
       */
      allRevoke: 'إيقاف',
      /**
       * Title of the error toast when revoking failed. Confirming again continues where it stopped
       */
      failed: 'تعذّر إلغاء مفتاح API',
    },
    settingsBackupModal: {
      android: {
        /**
         * Title of the modal that explains Android backups before the user turns them on, in the Android app
         */
        title: 'نسخ Google الاحتياطي',
        /**
         * Paragraph of the Android backup modal saying when Android backs up and how the user gets the data back
         */
        what: 'ينسخ Android بيانات هذا التطبيق إلى حساب Google الخاص بك مرة في اليوم تقريبًا، أثناء شحن الهاتف على Wi-Fi. وهاتف جديد مسجَّل بحساب Google نفسه يستعيدها عند إعداده.',
        /**
         * Paragraph of the Android backup modal saying that Google alone decides how the backup is encrypted, and pointing the user to Google's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'تتحكم Google في كيفية تخزين النسخة الاحتياطية وتشفيرها ومن يستطيع قراءتها. اقرأ كيف تعمل في {help} قبل تفعيلها.',
        /**
         * Text of the link to Google's help page about Android backups, in the Android backup modal's encryption paragraph
         */
        help: 'صفحات مساعدة Google',
        /**
         * Warning of the Android backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'أنت تثق بـ Google وبقفل شاشتك في هذه النسخة. وهي خارج شروط خدمتنا وسياسة خصوصيتنا: تسري شروط Google، ولا نستطيع رؤيتها أو حذفها أو استعادتها.',
        /**
         * Note of the Android backup modal for phones without Google services, such as custom Android versions, which may send backups to another service
         */
        otherServices:
          'قد تنسخ الهواتف بلا خدمات Google احتياطيًا إلى خدمة أخرى، بتشفير تلك الخدمة نفسها.',
      },
      ios: {
        /**
         * Title of the modal that explains iCloud backups before the user turns them on, in the iOS app
         */
        title: 'نسخ iCloud الاحتياطي',
        /**
         * Paragraph of the iCloud backup modal saying when iOS backs up and how the user gets the data back. iOS also puts the data in backups made with a computer
         */
        what: 'ينسخ جهازك بيانات هذا التطبيق إلى iCloud مرة في اليوم تقريبًا، أثناء شحنه على Wi-Fi والشاشة مقفلة، وإلى النسخ الاحتياطية المأخوذة بالحاسوب. وجهاز جديد مسجَّل بحساب Apple نفسه يستعيدها عند إعداده.',
        /**
         * Paragraph of the iCloud backup modal saying that Apple alone decides how the backup is encrypted, and pointing the user to Apple's own explanation. {help} is a link whose text is `help`
         */
        encryption:
          'تتحكم Apple في كيفية تخزين النسخة الاحتياطية وتشفيرها ومن يستطيع قراءتها. اقرأ كيف تعمل في {help} قبل تفعيلها.',
        /**
         * Text of the link to Apple's help page about iCloud data security, in the iCloud backup modal's encryption paragraph
         */
        help: 'صفحات مساعدة Apple',
        /**
         * Warning of the iCloud backup modal saying who the user trusts with the backup, and that it is outside the app's terms
         */
        trust:
          'أنت تثق بـ Apple وبحساب Apple الخاص بك في هذه النسخة. وهي خارج شروط خدمتنا وسياسة خصوصيتنا: تسري شروط Apple، ولا نستطيع رؤيتها أو حذفها أو استعادتها.',
      },
      /**
       * Paragraph of the backup modal saying what the backup holds. The app stores wallets on the phone without its own end-to-end encryption, and never stores the password or the keys
       */
      contents:
        'تحتوي النسخة الاحتياطية على محافظك كما يخزّنها هذا الجهاز، دون التشفير من طرف إلى طرف في naito Wallet. ولا تحتوي كلمة مرورك ولا مفاتيحك، فتحتاج إلى كلمة مرورك لفتح حسابك بعد الاستعادة.',
      /**
       * Button of the backup modal that turns backups on
       */
      confirm: 'تفعيل النسخ الاحتياطي',
    },
    settingsPreferences: {
      /**
       * Title of the menu section that allows setting display preferences for the current device
       */
      preferences: 'التفضيلات',
      /**
       * Label of the setting that blurs every amount the app shows, so nobody next to the user can read them
       */
      hideAmounts: 'إخفاء المبالغ',
      backup: {
        /**
         * Label of the setting, in the Android app, that lets Android copy the app's data to the user's Google account, so a new phone can restore it. Turning it on opens a modal explaining it first
         */
        android: 'نسخ Google الاحتياطي',
        /**
         * Label of the setting, in the iOS app, that lets iOS copy the app's data to the user's iCloud, so a new iPhone or iPad can restore it. Turning it on opens a modal explaining it first
         */
        ios: 'نسخ iCloud الاحتياطي',
      },
      /**
       * Label of the setting that sets the locale used specifically to display numbers
       */
      numberLocale: 'تنسيق الأرقام',
      /**
       * Option of the number locale preference that formats numbers like the interface language does
       */
      defaultNumberLocale: 'الافتراضي',
    },
    depositModal: {
      /**
       * Label of the field in the top-up modal choosing between a one-time and an automatic top-up
       */
      type: 'النوع',
      oneTime: {
        /**
         * Option of the deposit type field for a single payment
         */
        label: 'شحن لمرة واحدة',
        /**
         * Shown under the option of the deposit type field for a single payment
         */
        description: 'ادفع عن عدد الأشهر الذي تشاء. لا شيء يتجدد.',
      },
      recurring: {
        /**
         * Option of the deposit type field for a payment repeated automatically
         */
        label: 'شحن تلقائي',
        /**
         * Shown under the option of the deposit type field for a payment repeated automatically
         */
        description: 'يدفع مجددًا بالفاصل الذي تختاره. ألغِه في أي وقت.',
      },
      /**
       * Label of the field in the deposit modal where the user enters how much to pay for a one-time deposit
       */
      amount: 'المبلغ',
      /**
       * Label of the select in the deposit modal choosing how many months pass between the payments of a recurring deposit
       */
      interval: 'الفاصل',
      /**
       * Shown under the amount of a one-time deposit, above the day the paid time will end after the deposit. The time the amount pays for, such as "3 months", is interpolated as {added}
       */
      newExpiration: '+{added}، مدفوع حتى:',
      /**
       * Shown under the interval of a recurring deposit, above the amount each payment charges. The day of the second payment is interpolated as {date}
       */
      amountBilled: 'يُحاسَب الآن، والتالي في {date}:',
      method: {
        /**
         * Label of the field in the deposit modal choosing how to pay
         */
        title: 'الطريقة',
        iban: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'IBAN',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'ادفع إلى IBAN بتحويل مصرفي SEPA',
        },
        twint: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'TWINT',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'ادفع بـ TWINT في سويسرا',
        },
        visa: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Visa',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'الدفع عبر Visa',
        },
        mastercard: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'الدفع عبر Mastercard',
        },
        'american-express': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'American Express',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'الدفع عبر American Express',
        },
        alipay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'Alipay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'الدفع عبر Alipay',
        },
        'wechat-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'WeChat Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'الدفع عبر WeChat Pay',
        },
        btcpay: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'BTCPay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'ادفع بالعملات المشفّرة عبر Bitcoin',
        },
        cash: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}"
           */
          name: 'نقد بالبريد',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'أرسل إلينا نقدًا فعليًا بالفرنك السويسري أو اليورو بالبريد',
        },
      },
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when it can't make automatic top-ups
       */
      noRecurring: 'لا يدعم الشحن التلقائي',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when the amount is below the minimum it takes because of its fees. The minimum, such as "CHF 10.00", is interpolated as {min}
       */
      hasMinimum: 'بحد أدنى {min} بسبب الرسوم',
      /**
       * Shown after the name of a payment method in the tooltip of its logo, when this server isn't set up to take it
       */
      unavailable: 'غير متاح',
      acceptTerms: {
        /**
         * Label of the checkbox in the deposit modal accepting the Payment Policy and giving up the EU right of withdrawal. We credit the payment as soon as it arrives, so the user can't withdraw afterwards
         *
         * A link to the Payment Policy, named "payment terms", is interpolated as {terms}
         */
        base: 'أوافق على {terms}، وأطلب إضافة دفعتي إلى حسابي فورًا، ما ينهي حقي في الانسحاب',
        /**
         * Name of the link to the Payment Policy, interpolated in the label of the deposit modal checkbox that starts with "I accept the payment terms"
         */
        terms: 'شروط الدفع',
      },
      /**
       * Label of the button that starts the deposit, where the name of the selected payment method is interpolated as {method}
       */
      proceed: 'المتابعة بـ {method}',
      /**
       * Title of the error notification shown when starting a deposit failed
       */
      payFailed: 'تعذّر بدء الدفع',
      /**
       * Shown full screen while the browser loads the payment provider's page
       */
      redirecting: 'جارٍ نقلك إلى صفحة الدفع…',
    },
    depositResult: {
      /**
       * Shown when coming back from the payment provider after the payment failed or the user cancelled it
       */
      failed: 'فشلت الدفعة أو أُلغيت. لم يُخصم أي مبلغ.',
      /**
       * Shown while waiting for the payment provider to confirm the payment
       */
      waiting: 'بانتظار تأكيد الدفعة…',
      /**
       * Shown once the payment was added to the account
       */
      credited: 'وصلت الدفعة. شكرًا لك!',
      /**
       * Shown when the payment provider didn't confirm the payment within two minutes
       */
      timeout: 'لم تُؤكَّد الدفعة بعد. إن كانت قد تمت، فستظهر في حسابك لاحقًا.',
      /**
       * Shown when we couldn't check whether the payment arrived, for example because the server was unreachable. The payment itself may have gone through
       */
      error: 'تعذّر التحقق من الدفعة. إن كانت قد تمت، فستظهر في حسابك لاحقًا.',
      /**
       * Shown when coming back from the Bitcoin payment page. We credit the payment once the Bitcoin network confirms it, which usually takes up to an hour
       */
      btcpay: 'ستظهر دفعتك في حسابك حين تؤكدها شبكة Bitcoin، عادةً خلال ساعة.',
      /**
       * Label of the button that opens the print dialog, where the user can save the payment confirmation as a PDF
       */
      save: 'حفظ بصيغة PDF',
      receipt: {
        /**
         * Shown under the notice when the app couldn't confirm a payment made on a payment provider's page, such as by card or TWINT. {support} is a link to the support form, with the text of `support`
         */
        base: 'لأسباب تقنية، لن تستطيع الحصول على إيصال لاحقًا في التطبيق. إن احتجت إليه، فاطلبه من {support}.',
        /**
         * Text of the link to the support form, inside `base`
         */
        support: 'الدعم لدينا',
      },
      /**
       * Title of the printed payment confirmation
       */
      printName: 'تأكيد دفع naito Wallet',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'تأكيد دفع naito Wallet {date}',
    },
    depositConfirmation: {
      /**
       * Label of the code identifying the payment, shown on the payment confirmation
       */
      transactionId: 'معرّف المعاملة',
      /**
       * Label of the date and time the payment was received
       */
      date: 'التاريخ',
      /**
       * Label of the amount paid, in Swiss Francs
       */
      amount: 'المبلغ',
      /**
       * Label of the price of one month of subscription when the user paid
       */
      monthlyPrice: 'السعر الشهري',
      /**
       * Label of how much subscription time the payment adds, such as "3 months"
       */
      time: 'الوقت المدفوع',
      /**
       * Label of how often an automatic top-up charges the user again
       */
      renews: 'يتجدد',
      /**
       * How often an automatic top-up charges the user again. {interval} is a duration, such as "3 months"
       */
      renewsEvery: 'كل {interval}',
      /**
       * Label of the dates the payment pays for
       */
      period: 'الفترة المدفوعة',
      /**
       * The dates the payment pays for. {from} and {to} are dates
       */
      periodRange: 'من {from} إلى {to}',
      /**
       * Label of who received the payment: name, postal address and email
       */
      payee: 'المدفوع إلى',
    },
  },
  iosShortcuts: {
    addPayment: {
      /**
       * Name of the Shortcuts action that records a payment without opening the app, typically run by an automation when the user pays with a card in Apple Wallet
       */
      title: 'إضافة دفعة',
      /**
       * Description of the Shortcuts action that records a payment without opening the app
       */
      description: 'تسجّل دفعة في naito Wallet دون فتح التطبيق.',
    },
    reviewPayment: {
      /**
       * Name of the Shortcuts action that opens the app with a new record filled in from a payment, for the user to check and save
       */
      title: 'مراجعة دفعة',
      /**
       * Description of the Shortcuts action that opens the app with a new record filled in from a payment
       */
      description: 'تفتح naito Wallet وقد عُبّئت بدفعتك لتعدّلها أو تسجّلها.',
    },
    parameters: {
      /**
       * Label of the Shortcuts actions' field for the amount paid
       */
      amount: 'المبلغ',
      /**
       * Label of the Shortcuts actions' field for the currency of the amount paid
       */
      currency: 'العملة',
      /**
       * Label of the Shortcuts actions' field for the shop or person paid
       */
      merchant: 'التاجر',
      /**
       * Label of the Shortcuts actions' field for the name of the card paid with, as Apple Wallet gives it
       */
      card: 'البطاقة',
      /**
       * Label of the Shortcuts actions' field for the app account the payment is recorded in. Also the name Shortcuts gives to this kind of value
       */
      account: 'الحساب',
    },
    accounts: {
      /**
       * Choice of the account field that lets the user pick the account in the app instead
       */
      other: 'أخرى',
      /**
       * Name shown for an account an automation was set up with, which the app no longer lists, for example because it was deleted
       */
      unknown: 'حساب غير معروف',
    },
  },
} as const
