export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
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
     * Shown as a warning in the password change form and the modals that share, unshare or rotate wallets while the account has no time paid, and as an error when the server refuses one of these changes for that reason. The grace period after the paid time ends doesn't count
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
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: 'مسدَّد',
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
        'حتى {date}، يرجى الإبلاغ عن أي مشكلة أو مشاركة ملاحظاتك عبر زر الملاحظات في أعلى اليسار. استمتع بـ Naito Wallet!',
    },
    updateToast: {
      /**
       * Title of the toast shown at start in the Android and iOS apps, when a newer version is released. {version} is that version, such as 1.2.0
       */
      title: 'صدر Naito Wallet {version}',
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
    seatToast: {
      /**
       * Title of the toast shown once after signing up, to one of the first accounts of the open beta, which got free months
       */
      title: 'شكرًا لكونك من أوائل المختبرين!',
      /**
       * Body of the toast shown once after signing up, to one of the first accounts of the open beta. {n} is how many months the account got for free
       */
      description:
        'شكرًا لك، حسابك مجاني لمدة {n} شهر. | شكرًا لك، حسابك مجاني لمدة شهر واحد. | شكرًا لك، حسابك مجاني لمدة شهرين. | شكرًا لك، حسابك مجاني لمدة {n} أشهر. | شكرًا لك، حسابك مجاني لمدة {n} شهرًا. | شكرًا لك، حسابك مجاني لمدة {n} شهر.',
    },
    /**
     * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels, on the greeting page and in the greeting link modal
     *
     * Check official documentation name in the corresponding language
     */
    secureChannelsTooltip: 'كيف تشارك محفظة بأمان: القنوات الآمنة',
    /**
     * Shown on the login, signup and home pages to a browser that doesn't run JavaScript
     */
    noScript:
      'يشفّر Naito Wallet بياناتك في متصفحك، لذا يحتاج إلى JavaScript. يرجى تفعيله لهذا الموقع.',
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
     * Button accepting the offer to give the picked category to the other records of the same payee
     */
    acceptSamePayee: 'نعم',
    /**
     * Button dismissing the offer to give the picked category to the other records of the same payee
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
        'أنشئ حسابًا أو سجّل الدخول لمواصلة استخدام Naito Wallet. ستنتقل محافظك إلى حسابك، أو يمكنك استرجاعها وإيقاف استخدام التطبيق.',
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
       * Title of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      title: 'هذا الاشتراك يخص حسابًا آخر',
      /**
       * Description of the notification shown when the subscription of the user's Google Play or App Store account already pays for another Naito Wallet account
       */
      description:
        'حسابك في المتجر يدفع بالفعل لحساب Naito Wallet آخر. سجّل الدخول إلى ذلك الحساب، أو اشترك بحساب متجر آخر.',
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
      cardNotDeleted: {
        /**
         * Title of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        title: 'قد تكون بطاقتك ما زالت مخزّنة',
        /**
         * Description of the notification shown after the account was deleted, when the card stored for its recurring payment could not be deleted at the payment provider
         */
        description:
          'حُذف حسابك، لكننا لم نتمكن من حذف البطاقة المخزّنة للدفع المتكرر. سنواصل المحاولة. تواصل معنا إن أردت التأكد من عدم الخصم منها مجددًا.',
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
       * Link at the end of the new version toast's description that opens the list of changes on the Naito One website, in a new tab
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
    /**
     * Placeholder of a search field that narrows a list to what matches it
     */
    search: 'بحث',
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
     * Warning shown before taking over a key rotation another device started and never finished, in the take over modal and in the password change confirmation
     *
     * A link to the Naito Wallet documentation about key rotations, named "Learn more", is interpolated as {more}
     */
    takeOverWarning:
      'لا تستلم إلا إذا فُقد الجهاز الآخر. وإن كان ما زال يدوّر المفاتيح فانتظره. الاستلام يُبقي فقط ما يحتفظ به هذا الجهاز، إضافةً إلى ما يمكنه فتحه من الخادم. التغييرات التي يحتفظ بها الجهاز الآخر وحده تضيع نهائيًا. {more}',
    /**
     * Label of the checkbox confirming the user understands the warning before taking over a key rotation another device started
     */
    takeOverUnderstand:
      'أدرك أن التغييرات التي يحتفظ بها الجهاز الآخر وحده، والصفوف التي دُوّرت ولا يحتفظ بها هذا الجهاز، ستضيع نهائيًا',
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
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: 'يمكنه القراءة',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: 'يمكنه الكتابة',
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
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'اعرف المزيد',
    /**
     * Tooltip of every link to the Naito Wallet documentation about checking the version and verification date of known users: in the password change confirmation, and in the forget, rekey, access and take over modals
     *
     * Check official documentation name in the corresponding language
     */
    knownUsersTooltip: 'التحقق من المستخدمين المعروفين',
    /**
     * Tooltip of the link to the Naito Wallet documentation about key rotations, at the end of the warning shown before taking over a key rotation
     *
     * Check official documentation name in the corresponding language
     */
    keyRotationsTooltip: 'تدوير المفاتيح',
    /**
     * Tooltip of the link to the Naito Wallet documentation about what to do when the password is forgotten, in the signup form and in the password change form
     *
     * Check official documentation name in the corresponding language
     */
    noPasswordRecoveryTooltip: 'لا استرجاع لكلمة المرور',
    /**
     * Name of the link to the Naito One Terms of Service, in the signup form and in the list of links on the settings page
     *
     * Check official document name in the corresponding language
     */
    termsOfService: 'شروط الخدمة',
    /**
     * Name of the link to the Naito One Privacy Policy, in the signup form and in the list of links on the settings page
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
     * Shown in place of the name of an import template the user didn't name, with the name of the sheet it reads as {sheet}
     */
    unnamedTemplate: 'قالب بلا اسم ({sheet})',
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
     * Label of the field naming who the money went to or came from, in the record and debt forms
     */
    payee: 'المستفيد',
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
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
       */
      login: 'تسجيل الدخول',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'اسم المستخدم',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'كلمة المرور',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'الوثوق بهذا الجهاز',
        /**
         * Tooltip of the link to the Naito Wallet documentation about trusted devices, beside the trust checkbox in the login and signup forms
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
         * A link to the Naito Wallet documentation about it, named "Learn more", is interpolated as {more}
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
       * Tooltip of the button that switches to the offline version
       */
      switchOfflineTooltip:
        'أوقف الدفع واحذف حسابك. تبقى محافظك على هذا الجهاز',
      status: {
        /**
         * Heading of the state of the user's account on the subscription page
         */
        title: 'الحالة',
        /**
         * State of an account that never paid
         */
        never: 'لا يوجد وقت متبقٍ',
        /**
         * State of an account that never expires and has nothing to pay
         */
        lifetime: 'لا تنتهي صلاحيته',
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
       * Tooltip of the button next to the account's state on the subscription page. The button opens the list of the user's automatic top-ups and pending payments
       */
      pending: 'عرض عمليات الشحن التلقائية والمعلّقة',
      /**
       * Title of the error shown when the list of the user's top-ups could not be loaded on the subscription page
       */
      loadPendingFailed: 'تعذّر تحميل عمليات الشحن',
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
       * Name of the link to the Naito One Terms of Service, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      terms: 'شروط الخدمة',
      /**
       * Name of the link to the Naito One Privacy Policy, at the bottom of the paywall
       *
       * Check official document name in the corresponding language
       */
      privacy: 'سياسة الخصوصية',
      /**
       * Name of the link to the Naito One Store Subscription Policy, at the bottom of the paywall. It covers paying through Google Play or the App Store
       *
       * Check official document name in the corresponding language
       */
      storeSubscriptions: 'سياسة اشتراكات المتاجر',
      /**
       * Name of the link to the Naito One support page, at the bottom of the paywall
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
         * Heading of the section of the settings page that lists the pages of the Naito One website: documentation, support and legal documents
         */
        title: 'المساعدة والقانون',
        /**
         * Name of the link to the Naito Wallet documentation, in the list of links on the settings page
         */
        docs: 'التوثيق',
        /**
         * Name of the link to the Naito One support page, in the list of links on the settings page
         */
        support: 'الدعم',
        /**
         * Name of the link to the Naito One Payment Policy, in the list of links on the settings page
         *
         * Check official document name in the corresponding language
         */
        payment: 'سياسة الدفع',
        /**
         * Name of the link to the Naito One Store Subscription Policy, in the list of links on the settings page. Shown in place of the Payment Policy in the Google Play and App Store apps
         *
         * Check official document name in the corresponding language
         */
        storeSubscriptions: 'سياسة اشتراكات المتاجر',
        /**
         * Name of the link to the Naito One legal notice, in the list of links on the settings page. The legal notice gives the company's details and how to contact it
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
            'أدرك أنه إذا فُقد هذا الجهاز أثناء تدوير كلمة المرور، فسأفقد الوصول إلى كل بياناتي حتى لو تذكرت كلمات مروري، ما لم يحتفظ جهاز موثوق آخر بالبيانات دون اتصال. يمكن دائمًا استئناف التدوير المتوقف.',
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
          'يجري تدوير مفتاح إحدى المحافظ. انتظر حتى ينتهي قبل تغيير كلمة المرور.',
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
        takingOver: 'جارٍ استلام تدوير مفتاح «{name}»...',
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
            'بدأ جهاز آخر تدوير مفاتيح {names} ولم ينتهِ. تغيير كلمة المرور يستلم ذلك التدوير أولًا.',
          /**
           * Paragraph of the confirmation modal naming the wallets another device is giving a new key that this device doesn't store, so the password change can't take their rotation over. Their ids are interpolated as {ids}
           */
          leftRotating:
            'جهاز آخر يدوّر مفاتيح المحافظ {ids}، وهذا الجهاز لا يخزّنها. تبقى مقفلة حتى ينتهي ذلك الجهاز.',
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
      tabs: {
        /**
         * Tab of the planned payments that still have a payment to come or one waiting for the user's approval
         */
        active: 'النشطة',
        /**
         * Tab of the planned payments whose schedule is over and that have no payment waiting for the user's approval
         */
        ended: 'المنتهية',
      },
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
    },
    'wallets-walletId-planned-plannedId': {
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
       * Button of the modal opened by "Create debt". Opens the form of a new record booked on a new debt
       */
      fromNewRecord: 'من سجل جديد',
      /**
       * Tooltip of the "From a new record" button of the modal opened by "Create debt"
       */
      fromNewRecordTooltip:
        'سجّل المال المُقرَض أو المُقترَض الآن، وافتح دينًا له',
      /**
       * Button of the modal opened by "Create debt". Goes to the list of records, where the user links one of them to a new debt
       */
      fromExistingRecord: 'من سجل موجود',
      /**
       * Tooltip of the "From an existing record" button of the modal opened by "Create debt"
       */
      fromExistingRecordTooltip: 'اختر سجلًا أنشأته سابقًا، وافتح دينًا له',
      /**
       * Title of the notification shown on the list of records after the user chose to create a debt from an existing record
       */
      pickRecordTitle: 'اختر السجل',
      /**
       * Text of the notification shown on the list of records after the user chose to create a debt from an existing record. "Link to a debt" and "New debt" are the labels of the buttons in the record's form
       */
      pickRecordHelp:
        'افتح السجل الذي يبدأ به الدين، واختر «ربط بدين»، ثم «دين جديد».',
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
        'تبقى كل سجلات الدين، لكنه ينتقل إلى قسم «المغلقة» رغم أنه لم يُسدَّد. يمكنك إعادة فتحه لاحقًا.',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'سينتقل الدين إلى قسم «المفتوحة» مجددًا.',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'تعذّر تغيير الدين',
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
       * Title of the page of a wallet that imports files into it and exports it, also shown as label in the sidebar
       */
      'wallets-walletId-import': 'استيراد/تصدير',
      /**
       * Heading of the import section
       */
      importTitle: 'الاستيراد',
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
       * Heading of the export section
       */
      exportTitle: 'التصدير',
      /**
       * Under the export heading
       */
      exportDescription:
        'صدّر هذه المحفظة لعمل نسخة احتياطية أو لاستخدامها في تطبيق آخر',
      /**
       * Label of the button that opens the modal exporting the wallet to a file
       */
      exportWallet: 'تصدير المحفظة',
      /**
       * Heading of the list of import templates
       */
      templatesTitle: 'القوالب',
      /**
       * Under the templates heading, explaining what a template is
       */
      templatesDescription:
        'يتذكر التطبيق طريقة قراءتك لجدول بيانات، فيُقرأ الملف التالي بنفس التنسيق بالطريقة نفسها. صُمّمت القوالب بحيث لا تحتاج إلى التفكير فيها',
      /**
       * Tooltip of the button that renames a template, and title of the modal doing it
       */
      rename: 'إعادة تسمية القالب',
      /**
       * Label of the button that saves the new name of a template
       */
      save: 'حفظ',
      /**
       * Title of the error notification shown when a template could not be renamed
       */
      templateFailed: 'فشل تغيير القالب',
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
    },
    busyIndicator: {
      /**
       * Tooltip of the sync indicator in the header while the app is syncing data with the server
       */
      busy: 'جارٍ المزامنة',
      /**
       * Tooltip of the sync indicator in the header while the app can't reach the server, so changes stay on this device until it can
       */
      offline: 'غير متصل',
      /**
       * Tooltip of the sync indicator in the header once everything is synced with the server
       */
      online: 'محدَّث',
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
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: 'اختر فئة',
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
       * Error toast shown when a category could not be saved
       */
      failed: 'تعذّر حفظ الفئة',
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
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'حذف الفئة «{name}»؟',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        'يجب نقل كل سجل ودفعة مخطّطة فيها إلى فئة أخرى. اختر وجهتها.',
      /**
       * Label of the field choosing which category the records move to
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
    },
    recordFilter: {
      /**
       * Placeholder and accessible name of the box the user types text to look for in, on the records page
       */
      search: 'ابحث في المستفيد أو الوصف',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's accounts
       */
      accounts: 'الحسابات',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's categories
       */
      categories: 'الفئات',
      /**
       * Placeholder and accessible name of the control narrowing the records to some of the wallet's labels
       */
      labels: 'الوسوم',
      /**
       * Accessible name of the control narrowing the records to money coming in or money going out
       */
      sign: 'الدخل أو المصروفات',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which narrows to neither side. The records page starts on it
       */
      anySign: 'الاثنان',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records bringing money in
       */
      income: 'الدخل',
      /**
       * Option of the records page filter narrowing to money coming in or going out, which keeps only the records taking money out
       */
      expense: 'المصروفات',
      /**
       * Button of the records page filter putting every part of it but the span back to showing everything
       */
      clear: 'مسح',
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
       * Option of the field next to the currency picker, setting how many decimals the amounts of that currency show. The number is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      decimals:
        'بلا منازل عشرية | منزلة عشرية واحدة | منزلتان عشريتان | {count} منازل عشرية | {count} منزلة عشرية | {count} منزلة عشرية',
      /**
       * Accessible name of the field next to the currency picker, setting how many decimals the amounts of that currency show
       */
      decimalsLabel: 'المنازل العشرية',
      /**
       * Option of the currency picker using the currency the user typed, when the list doesn't have it. The typed currency is interpolated as {currency}
       */
      use: 'استخدام {currency}',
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
       * Label of the account a transfer takes money from
       */
      fromAccount: 'من الحساب',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'إلى الحساب',
      /**
       * Label of the amount arriving on the other account of a transfer between accounts of different currencies
       */
      toAmount: 'المبلغ المستلَم',
      /**
       * Label of the exchange rate of a transfer between accounts of different currencies: how much arrives for one unit sent. Changing it doesn't change the rate of the accounts
       */
      transferRate: 'سعر الصرف',
      /**
       * Message shown under the second side of a transfer when it names the same thing as the first, which would move no money: the same account twice, or Outside on both sides
       */
      sameSide: 'يجب أن يكون الطرف الآخر من التحويل',
      /**
       * Placeholder of the payee field of the record form
       */
      payeePlaceholder: 'بقالة الحي',
      /**
       * Placeholder of the description field of the record form
       */
      descriptionPlaceholder: 'مشتريات البقالة الشهرية',
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'التاريخ والوقت',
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
      },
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
      /**
       * Label of the field holding when a planned payment starts, which replaces the date of a one-off entry
       */
      startDate: 'تاريخ ووقت البدء',
      /**
       * Description under the start date field while a planned payment is being edited, where leaving the field empty keeps the date it has
       */
      startDateHelp: 'يجب أن يأتي تاريخ البدء الجديد بعد كل دفعة سُجّلت بالفعل',
      /**
       * Message shown under the start date field of a planned payment when the new start date would fall on or before a payment that was already recorded
       */
      badStartDate: 'تاريخ ووقت غير صالحين',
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
       * Label of the button that books the entry on a debt, and title of the modal listing the debts to pick from
       */
      linkDebt: 'ربط بدين',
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
      /**
       * Title of the form while a planned payment is being edited
       */
      editPlanned: 'تعديل الدفعة المخطّطة',
      /**
       * Title of the form while one payment of a planned payment is being turned into a record
       */
      validate: 'سجّل هذه الدفعة',
      /**
       * Title of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastTitle: 'هذا التاريخ مضى',
      /**
       * Title of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedTitle: 'هل الرصيد محدَّث؟',
      /**
       * Paragraph of the modal asking, when creating a debt from the debts page, whether the account's balance already includes the debt
       */
      countedQuestion:
        'هل هذا الدين محتسب بالفعل في رصيد الحساب؟ إن لم يكن، فسيتغير الرصيد.',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt without changing the account's balance
       */
      alreadyCounted: 'محتسب بالفعل',
      /**
       * Tooltip of the "Already counted" button of the modal asking whether the balance includes the debt
       */
      alreadyCountedTooltip: 'احفظ الدين واترك رصيد الحساب كما هو',
      /**
       * Button of the modal asking whether the balance includes the debt. Stores the debt and changes the account's balance by its amount
       */
      changeBalance: 'تغيير الرصيد',
      /**
       * Tooltip of the "Change the balance" button of the modal asking whether the balance includes the debt
       */
      changeBalanceTooltip: 'احفظ الدين وغيّر رصيد الحساب بمبلغه',
      /**
       * Paragraph of the modal shown when the entry is dated in the past, so it is recorded instead of planned
       */
      pastWarning:
        'التاريخ الذي اخترته مضى، لذا سيُسجَّل كإدخال عادي بدل أن يكون مخطّطًا. ألغِ لتغيير التاريخ.',
      /**
       * Paragraph of the modal confirming the deletion of a planned payment, where the records it already produced stay
       */
      deletePlannedWarning:
        'ستُحذف هذه الدفعة المخطّطة من كل جهاز يحتفظ بهذه المحفظة. أما الإدخالات التي سجّلتها فتبقى.',
    },
    recordItem: {
      /**
       * Screen reader text on a record created by a planned payment. Sighted users only see an icon
       */
      planned: 'من دفعة مخطّطة',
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
    },
    filterBar: {
      /**
       * Tooltip of the button at the bottom of a list that opens the options to sort it
       */
      sort: 'الترتيب',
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
        'يجري تدوير مفتاح إحدى المحافظ على هذا الجهاز. تسجيل الخروج الآن سيفسدها، ولا يمكن استرجاعها إلا إن كان لديك جهاز موثوق آخر يحتفظ بنسخة كاملة منها.',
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
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'تدوير المفتاح جارٍ...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'توقف تدوير المفتاح',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'لم يعد لديك وصول إلى هذه المحفظة',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'تدوير المفتاح جارٍ على جهاز آخر...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'شاركها معك شخص لم تتحقق منه. افتح رابط تحية منه لاستخدامها',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'تغيّرت مفاتيح من شاركها. تحقق من هويته مجددًا برابط تحية جديد لاستخدام هذه المحفظة',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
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
         * Tooltip of the button that opens the modal to take over a key rotation another device started and never finished
         */
        takeOverRotation: 'استلام تدوير المفتاح',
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
    },
    walletExportModal: {
      /**
       * Title of the modal that writes a wallet to a file the user downloads
       */
      title: 'تصدير المحفظة',
      modes: {
        /**
         * Label of the tab of the export modal that exports everything in the wallet
         */
        all: 'تصدير الكل',
        /**
         * Label of the tab of the export modal that exports only the records a filter narrows the wallet to
         */
        filtered: 'تصدير مصفّى',
      },
      formats: {
        json: {
          /**
           * Label of the export modal's choice writing a wallet export file, which the app can import whole
           */
          label: 'ملف المحفظة',
          /**
           * Under the wallet file choice of the export modal
           */
          description: 'نسخة احتياطية كاملة يمكن للتطبيق استيرادها مجددًا',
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
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to as CSV, saying what the file holds
         */
        filtered:
          'يحتوي الملف على السجلات التي تختارها هنا، كل سجل في صف، مع كتابة حسابه وفئته ووسومه نصًا.',
      },
      descriptions: {
        /**
         * Paragraph of the export modal, shown when exporting the whole wallet, saying what the file holds
         */
        all: 'يحتوي الملف على كل ما في المحفظة: كل سجل ودفعة مخطّطة وحساب وفئة ووسم ودين.',
        /**
         * Paragraph of the export modal, shown when exporting the records a filter narrows the wallet to, saying what the file holds
         */
        filtered:
          'يحتوي الملف على السجلات التي تختارها هنا وعلى كل ما تشير إليه.',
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
       * How an app we don't read a file from yet is named in the list of supported formats, where its name is interpolated as {format}
       */
      planned: '{format} (قريبًا)',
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
    importTemplateDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an import template. The name of the template is interpolated as {name}
       */
      title: 'حذف القالب «{name}»؟',
      /**
       * Paragraph of the modal saying what deleting an import template changes
       */
      deleting: 'ستضيع القرارات السابقة حول كيفية استيراد ملفاته.',
      /**
       * Title of the error notification shown when deleting the import template fails
       */
      failed: 'تعذّر حذف القالب',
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
         * Title of the import modal while the user says what each column of the file holds
         */
        columns: 'الأعمدة',
        /**
         * Title of the import modal while the user maps the file's accounts, categories and labels to the wallet's
         */
        mapping: 'الحسابات والفئات والوسوم',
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
       * Heading on the first step of the import modal, above the table where the user says what each column of the file holds
       */
      mappingTitle: 'المطابقة',
      /**
       * Label of the field picking which sheet of a workbook to import
       */
      sheet: 'الورقة',
      /**
       * Shown under the columns when a template the user saved before reads this file
       */
      templateUsed: 'قُرئ بقالب للملفات المشابهة لهذا.',
      skipped: {
        /**
         * Shown on the second step of the import modal when it opened there, because a template the user saved before read the columns
         */
        mapping: 'تُخطّيت الخطوة 1 لأنه استُخدم قالب.',
        /**
         * Shown on the third step of the import modal when it opened there, because a template the user saved before read the columns and every account, category and label
         */
        rows: 'تُخطّيت الخطوتان 1 و2 لأنه استُخدم قالب.',
      },
      /**
       * Label of the switch that picks a category for each row from its text and the wallet's history
       */
      autoCategorise: 'اختيار الفئات تلقائيًا',
      /**
       * Under the switch picking categories automatically
       */
      autoCategoriseDescription:
        'من الفئات التي استخدمتها سابقًا للمستفيد نفسه، ثم من الكلمات المفتاحية. الأموال الواردة الأخرى تذهب إلى «الدخل»، أو إلى «المستردّات» إن بدت كمشتريات، والأموال الصادرة الأخرى تذهب إلى «المفقود».',
      /**
       * Shown when the columns hold no date or no amount yet, so the user can't go on
       */
      needsColumns: 'اختر عمودًا للتاريخ وآخر للمبلغ.',
      /**
       * Name of the account created for the rows of a file that names no account
       */
      unnamedAccount: 'حساب مستورد',
      /**
       * Label of the field naming the template saved with the import
       */
      templateName: 'اسم القالب المخصص',
      /**
       * Under the template name field
       */
      templateNameDescription: 'اختياري، للتعرف عليه لاحقًا',
      /**
       * Shown when some picked rows have no category, because the wallet has no "Missing" category. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      uncategorised:
        'لا صفوف تحتاج فئة | اختر فئة لصف واحد | اختر فئة لصفين | اختر فئة لـ {count} صفوف | اختر فئة لـ {count} صفًا | اختر فئة لـ {count} صف',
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
       * Title of the notification shown once the rows are imported. The number of rows is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      imported:
        'لم يُستورد أي صف | استُورد صف واحد | استُورد صفان | استُوردت {count} صفوف | استُورد {count} صفًا | استُورد {count} صف',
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
       * Button of the confirmation that closes the import modal without importing
       */
      discard: 'تجاهل',
      /**
       * Above the tabs of the import's rows step, saying what will be imported and what is worth checking first. Categorised, Missing, Warnings and Skipped are the names of the tabs
       */
      rowsDescription:
        'سيُستورد كل صف عدا المتخطّاة. اخترنا فئة حيثما أمكن، ويمكنك تصحيح الباقي الآن أو لاحقًا. قبل الاستيراد، راجع «التحذيرات» لصفوف تبدو غريبة، و«المتخطّاة» لصفوف تركناها عن طريق الخطأ.',
    },
    importColumns: {
      /**
       * Above the columns of the file
       */
      description:
        'حاولنا اختيار أفضل الإعدادات تلقائيًا. تأكد من مطابقة الأعمدة بشكل صحيح. الأعمدة المضبوطة على «تجاهل» لا تُستورد.',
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
      },
      /**
       * Heading above the fields saying how to read the file: which rows are headers, and how it writes dates and numbers
       */
      parsingTitle: 'التحليل',
      /**
       * Heading above the switches that find the payee in the description and pick a category for each row
       */
      smartImportTitle: 'خيارات الاستيراد الذكي',
      /**
       * Label of the field holding which row of the file names the columns
       */
      header: 'صفوف الترويسة',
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
      /**
       * Under the switch finding the payee
       */
      cleanTextDescription:
        'ينقل اسم التاجر إلى حقل المستفيد، ويحذف من الوصف أرقام البطاقات والمراجع والتواريخ. إذا أُوقف، يُستخدم العمود الخام المختار أعلاه كوصف ويبقى المستفيد فارغًا.',
    },
    importMapping: {
      /**
       * Above the lists of accounts, categories and labels the file names
       */
      description:
        'حاولنا المطابقة تلقائيًا مع العناصر الموجودة. تأكد من صحة المطابقة. إن لم تكن موجودة، يمكنك ضبطها لإنشاء عناصر جديدة.',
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
    importRows: {
      tabs: {
        categorised: 'المصنّفة',
        missing: 'الناقصة',
        warnings: 'التحذيرات',
        skipped: 'المتخطّاة',
      },
      hints: {
        categorised:
          'اخترناها من سجلاتك السابقة ومن الكلمات المفتاحية. غيّر ما يبدو خاطئًا.',
        missing:
          'بمجرد اختيارك فئة، يغادر الصف هذه القائمة. للقيام بذلك لاحقًا، صفّ صفحة السجلات بفئة «المفقود».',
        warnings: 'راجع السبب في كل صف، وأزل ما لا تريد استيراده.',
        skipped: 'أضف ما تريده، عدا الصفوف غير المقروءة.',
      },
      empty: {
        categorised: 'لا صف للاستيراد له فئة بعد.',
        missing: 'كل صف للاستيراد له فئة!',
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
      /**
       * Shown in place of the date of a row whose date could not be read
       */
      noDate: 'بلا تاريخ',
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
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'مشاركة «{name}»',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: 'مستخدم معروف',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname} (الإصدار {version})',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers: 'أضف أحدهم إلى مستخدميك المعروفين برابط تحيته أولًا.',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip:
        'امنح هذا المستخدم المعروف مستوى الوصول المختار إلى المحفظة',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'اسحب وصول هذا المستخدم إلى المحفظة',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'فشلت المشاركة',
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
       * Title of the modal asking the owner of a wallet to confirm who keeps access when sharing it again with a known user whose keys changed, where the nickname of that known user is interpolated as {nickname}
       */
      titleShare: 'المشاركة مع {nickname} مجددًا',
      /**
       * Paragraph of the access modal opened by revoking, explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      revoking:
        'كل من تلغي تحديده يفقد الوصول إلى «{name}»، التي تحصل على مفتاح جديد. يحتفظون بالنسخة الموجودة على أجهزتهم ولا يتلقون أي تغيير بعد ذلك.',
      /**
       * Paragraph of the access modal opened by sharing again with a known user whose keys changed since they last had access, where the name of the wallet is interpolated as {name} and the nickname of that known user as {nickname}
       */
      sharing:
        'غيّر {nickname} مفاتيحه منذ آخر مرة كان له وصول، لذا تحصل «{name}» على مفتاح جديد. كل من تلغي تحديده يفقد الوصول إليها.',
      /**
       * Paragraph of the access modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
       */
      verify:
        'تحقق من إصدار كل من يبقى له وصول وتاريخ التحقق منه. إذا لم يكن أحدهم بالإصدار الذي تحققت منه، فألغِ وتحقق منه مجددًا برابط تحية. {more}',
      /**
       * Shown under the name of each known user in the access modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'الإصدار {version}، تم التحقق في {verifiedAt}',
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
      title: 'استلام تدوير المفتاح؟',
      /**
       * Paragraph of the take over modal saying which wallet it is about, where the name of the wallet is interpolated as {name}
       */
      intro: 'بدأ جهاز آخر إعطاء «{name}» مفتاحًا جديدًا ولم ينتهِ.',
      /**
       * Paragraph of the take over modal asking the owner to check the version of everyone who keeps access, since taking over rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       *
       * A link to the Naito Wallet documentation about known users, named "Learn more", is interpolated as {more}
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
      takeOverTooltip: 'دوّر المفتاح بالبيانات التي يحتفظ بها هذا الجهاز',
      /**
       * Title of the error notification shown when the key rotation could not be taken over
       */
      failed: 'فشل استلام التدوير',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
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
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'يزداد هذا الرقم كلما أعدت التحقق من هذا المستخدم. إذا نقص يومًا، فثمة خطب ما.',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'تاريخ تحققك من هذا الإصدار من هذا المستخدم. إذا لم يطابقه، فثمة خطب ما.',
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
        'كل محفظة شاركتها مع «{nickname}» تحصل أولًا على مفتاح جديد، فينتهي وصوله قبل أن تنساه. يحتفظ بالنسخة الموجودة على جهازه ولا يتلقى أي تغيير بعد ذلك. يطول ذلك كلما زاد محتوى تلك المحافظ، فأبقِ هذه النافذة مفتوحة حتى ينتهي.',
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
      rotating: 'جارٍ تدوير «{name}»، {current} من {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: 'جارٍ إزالة «{name}» من هذا الجهاز',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: 'جارٍ نسيان «{nickname}»',
      /**
       * Shown in the forget modal beside the progress of forgetting a known user, where the number of local changes still to upload is interpolated as {count}
       */
      pending:
        'لا تغييرات بانتظار الرفع | تغيير واحد بانتظار الرفع | تغييران بانتظار الرفع | {count} تغييرات بانتظار الرفع | {count} تغييرًا بانتظار الرفع | {count} تغيير بانتظار الرفع',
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
        'ما زالت هذه المحافظ مشاركة بمفاتيح «{nickname}» القديمة، التي يستطيع فتحها كل من يملك كلمة مروره القديمة. تحصل كل منها على مفتاح جديد، لكل من تُبقيه محدّدًا، ومنهم «{nickname}». يطول ذلك كلما زاد محتوى تلك المحافظ، فأبقِ هذه النافذة مفتوحة حتى ينتهي.',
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
      rotating: 'جارٍ تدوير «{name}»، {current} من {total}',
      /**
       * Shown in the rekey modal beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending:
        'لا تغييرات بانتظار الرفع | تغيير واحد بانتظار الرفع | تغييران بانتظار الرفع | {count} تغييرات بانتظار الرفع | {count} تغييرًا بانتظار الرفع | {count} تغيير بانتظار الرفع',
      /**
       * Title of the error notification shown when a wallet could not be given a new key. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'فشل تدوير المفتاح',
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
         * A link to the Naito Wallet documentation about secure channels, named "secure channel", is interpolated as {channel}
         */
        base: 'دع من تثق به يمسح رمز QR هذا شخصيًا، أو أرسل إليه الرابط أدناه عبر {channel}.',
        /**
         * Name of the link to the Naito Wallet documentation about secure channels, interpolated in the paragraph of the greeting link modal that starts with "Have the person you trust scan this QR code"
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
       * Tooltip of the header button shown during the open beta, which opens the support page in a new tab so the user can send feedback
       */
      tooltip: 'أرسل إلينا ملاحظاتك خلال النسخة التجريبية!',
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
       * A link to the Naito Wallet documentation about secure channels, named "Learn more", is interpolated as {more}
       */
      base: 'اقبل التحيات من أشخاص تعرفهم فقط، وعبر قنوات آمنة. {more}',
    },
    alertSubscription: {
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
         * Note on a recurring card deposit whose renewal charge failed. We try again a few times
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
       * The label of the login page's trust checkbox, "Trust this device", is interpolated as {trust}, and a link to the Naito Wallet documentation about trusted devices, named "Learn more", as {more}
       */
      base: 'لمنع فقدان البيانات، لا يمكنك تغيير كلمة المرور إلا من جهاز موثوق. يرجى تسجيل الدخول مجددًا وتحديد «{trust}». {more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about trusted devices
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'تغيير كلمة المرور',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: 'Naito Wallet مجاني',
      /**
       * Body of the notice shown on the home page when the app is used without an account
       *
       * A link to the page explaining Naito Wallet's commitments, named "forever", is interpolated as {forever}, and the price of the service as {price}
       */
      base: 'مجاني، {forever}. كل ما يفوتك هو المزامنة المشفّرة الفورية والمشاركة. تريدهما؟ أنشئ حسابًا وادفع عن عدد الأشهر الذي تشاء، بسعر {price}. سنذكّرك بأخذ نسخة احتياطية، وبقراءة التنبيهات الأمنية، وبصدور إصدار جديد. وغير ذلك، هذه هي الرسالة المزعجة الوحيدة التي سترى في التطبيق كله. والآن، استمتع!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments, interpolated in the notice shown on the home page when the app is used without an account, which starts with "Free, forever"
       */
      forever: 'للأبد',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      foreverTooltip: 'اقرأ التزامات Naito Wallet',
      /**
       * Label of the button that opens the signup page, in the notice shown on the home page when the app is used without an account
       */
      createAccount: 'إنشاء حساب',
      /**
       * Title of the notice shown on the home page of the Android and iOS apps while they are used without an account, which works for 3 days after the first start
       */
      trialTitle: 'جرّب Naito Wallet بلا حساب',
      /**
       * Body of the notice shown on the home page of the Android and iOS apps while they are used without an account. {date} is the day this stops working
       */
      trial:
        'يمكنك استخدام Naito Wallet بلا حساب حتى {date}. بعد ذلك، أنشئ حسابًا للاحتفاظ بمحافظك ومزامنتها بين أجهزتك.',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'الفترة الزمنية',
      groups: {
        /**
         * Heading of the spans that end now, such as the last 30 days, in the span selector
         */
        durations: 'المدد',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'الفترات',
      },
      /**
       * Name of the span covering every moment, which only the export offers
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
       * Tooltip and accessible name of the button moving to the period before the one shown
       */
      older: 'الفترة السابقة',
      /**
       * Tooltip and accessible name of the button moving to the period after the one shown
       */
      newer: 'الفترة التالية',
      durations: {
        /**
         * Name of a span of days ending now, where how many days it covers is interpolated as {count}. One form per plural form of the language. Keyed by Luxon's duration units, so the keys are plural
         */
        days: 'آخر {count} يوم | آخر يوم | آخر يومين | آخر {count} أيام | آخر {count} يومًا | آخر {count} يوم',
        /**
         * Name of a span of weeks ending now, where how many weeks it covers is interpolated as {count}. One form per plural form of the language
         */
        weeks:
          'آخر {count} أسبوع | آخر أسبوع | آخر أسبوعين | آخر {count} أسابيع | آخر {count} أسبوعًا | آخر {count} أسبوع',
        /**
         * Name of a span of months ending now, where how many months it covers is interpolated as {count}. One form per plural form of the language
         */
        months:
          'آخر {count} شهر | آخر شهر | آخر شهرين | آخر {count} أشهر | آخر {count} شهرًا | آخر {count} شهر',
        /**
         * Name of a span of years ending now, where how many years it covers is interpolated as {count}. One form per plural form of the language
         */
        years:
          'آخر {count} سنة | آخر سنة | آخر سنتين | آخر {count} سنوات | آخر {count} سنة | آخر {count} سنة',
      },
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
       * Shown in place of the charts when the period holds no expense
       */
      noExpenses: 'لا مصروفات في هذه الفترة',
    },
    statisticsProjections: {
      /**
       * Title of the chart drawing what the planned payments of the period ahead come to, per category
       */
      payments: 'دفعات الفترة القادمة',
      /**
       * Figure holding what every planned payment of the period ahead comes to
       */
      plannedTotal: 'المخطّط',
      /**
       * Shown in place of the chart drawing what the planned payments of the period ahead come to, when nothing is planned for the period ahead
       */
      noPayments: 'لا شيء مخطّط للفترة القادمة',
      /**
       * Title of the chart drawing what the accounts would hold at the end of the period ahead
       */
      balance: 'الرصيد في نهاية الفترة القادمة',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the accounts hold now, which is where the projection starts
       */
      starting: 'الآن',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead bring in
       */
      income: 'الدخل المخطّط',
      /**
       * Bar of the chart drawing what the accounts would hold at the end of the period ahead, holding what the planned payments of the period ahead take out
       */
      expense: 'المصروفات المخطّطة',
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
      deleting: 'يُزال من السجلات والدفعات المخطّطة المرتبطة به.',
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
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'فتح المستخدم «{username}»',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'فتح',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'فشل الفتح',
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
       * Tooltip of the link to the Naito Wallet documentation about portability
       */
      portabilityTooltip: 'اقرأ عن قابلية نقل بيانات Naito Wallet',
      /**
       * Label of the button in the account deletion modal that exports every wallet on this device, one file each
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
      kept: 'تبقى كل محفظة على هذا الجهاز هنا، ومنها المشاركة معك، كمحافظ لك وحدك.',
      /**
       * Item of the list in the switch to offline modal, saying the account is deleted, and the other trusted devices of the account keep their own copy once they notice
       */
      account: 'يُحذف حسابك. تحتفظ أجهزتك الموثوقة الأخرى بنسخها.',
      /**
       * Warning in the switch to offline modal, when we can't confirm this device holds all of some wallets, and couldn't download what may be missing. Their names are interpolated as {names}
       */
      incomplete:
        'قد لا يحتفظ هذا الجهاز بكل {names}، وتعذّر عليه تنزيل ما قد ينقص. انتقل على أي حال للاحتفاظ بما لديه.',
      /**
       * Label of the button that deletes the account and keeps the wallets on this device
       */
      switch: 'الانتقال إلى بلا اتصال',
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
          'يحتاج دعم Naito One إلى معرفة أي حساب هو حسابك فقط لاسترداد وقتك المدفوع، أو ليتيح لك تنزيل محافظك مجددًا بعد انتهاء اشتراكك. في هذه الحالات يعطيك رمزًا في تذكرتك. إدخاله يربط حسابك بتلك التذكرة، فلا تبقى مجهول الهوية، لكن الدعم لا يزال لا يرى محافظك. لا تدخل أبدًا رمزًا حصلت عليه بأي طريقة أخرى.',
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
        'تحتوي النسخة الاحتياطية على محافظك كما يخزّنها هذا الجهاز، دون التشفير من طرف إلى طرف في Naito Wallet. ولا تحتوي كلمة مرورك ولا مفاتيحك، فتحتاج إلى كلمة مرورك لفتح حسابك بعد الاستعادة.',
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
        'postfinance-pay': {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'PostFinance Pay',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'ادفع بحسابك في PostFinance في سويسرا',
        },
        card: {
          /**
           * Name of a payment method, shown as the tooltip of its logo in the deposit modal and in the submit button, which reads "Proceed with {method}". Brand name, don't translate
           */
          name: 'VISA / Mastercard',
          /**
           * Shown in the deposit modal above the logos of the payment methods while this one is selected
           */
          note: 'ادفع ببطاقة VISA أو Mastercard',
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
      /**
       * Shown in the top-up modal above the checkbox accepting the payment terms. We want to avoid the user loosing their account after they paid
       */
      saveCredentials: 'تأكد من حفظ اسم المستخدم وكلمة المرور قبل الدفع.',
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
         * Shown under the notice when the app couldn't confirm a card, TWINT or PostFinance Pay payment. {support} is a link to the support form, with the text of `support`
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
      printName: 'تأكيد دفع Naito Wallet',
      /**
       * Suggested file name of the payment confirmation saved as a PDF. {date} is the payment date, such as 2026-12-06
       */
      fileName: 'تأكيد دفع Naito Wallet {date}',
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
} as const
