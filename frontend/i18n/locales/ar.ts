export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'تطبيق مالية شخصية محلي أولًا ومشفّر طرفًا إلى طرف',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'لا يمكن أن يكون فارغًا',
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'يجب تحديده',
    /**
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: 'يجب أن يطابق "{field}"',
  },
  general: {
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
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'تسجيل الدخول',
    loggedOutElsewhere: {
      /**
       * Title of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      title: 'تم تسجيل خروجك',
      /**
       * Description of the toast shown when the server no longer accepts this session. The user is sent to the login page at the same time
       */
      description:
        'انتهت هذه الجلسة بواسطة جهاز آخر، أو انتهت صلاحيتها. سجّل الدخول مرة أخرى للمتابعة.',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'إلغاء',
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
    revoke: 'سحب الوصول',
    /**
     * Label of every button that deletes a wallet the current user owns, for everyone it was shared with: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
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
      write: 'يمكنه التعديل',
    },
    /**
     * Label of the button that confirms an action such as in a modal
     */
    confirm: 'تأكيد',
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
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'لقد نسيت كلمة المرور :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'إنشاء حساب',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'الاستخدام دون اتصال وبدون حساب',
    },
    signup: {
      /**
       * Title of the signup page, also shown above the signup form and as a label of the form submit button
       */
      signup: 'التسجيل',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'تأكيد كلمة المرور',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: 'توليد اسم آخر',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: 'جارٍ التوليد...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'لقد قرأت {manual} وأفهم عواقب نسيان كلمة المرور',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'الدليل',
          /**
           * Tooltip of the link to the Naito Wallet user manual in the signup form
           */
          manualTooltip: 'قراءة دليل Naito Wallet',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'أفهم أن Naito One لا يمكنها التواصل معي عبر حسابي بشأن التحديثات القانونية، وأتحمل كامل المسؤولية في متابعة المستجدات عبر إحدى {channels}',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: 'القنوات العامة',
          /**
           * Tooltip of the link to the page listing public channels of Naito Wallet in the signup form
           */
          channelsTooltip:
            'الاطلاع على طرق متابعة التحديثات القانونية وتحديثات المنتج في Naito Wallet',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'استخدام حساب موجود',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'الرئيسية',
      /**
       * Label of the button to create a new wallet on the home page
       */
      create: 'إنشاء محفظة',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'إنشاء محفظة فارغة لا يمكن لأحد قراءتها سواك',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'محفظة مشتركة',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (نسخة)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'فشل النسخ',
      /**
       * Title of the success notification shown when keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      offlineSuccess:
        'تتم مزامنة "{name}" دائمًا لتبقى متاحة بالكامل دون اتصال',
      /**
       * Title of the success notification shown when no longer keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      notOfflineSuccess:
        'تتم مزامنة "{name}" فقط عند استخدامها. قد تفوتك بعض البيانات دون اتصال',
      /**
       * Title of the error notification shown when keeping a wallet available offline, or no longer doing so, could not be stored
       */
      offlineFailed: 'فشل تغيير التوفر دون اتصال',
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
        title: 'رابط التعريف الخاص بك',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          'أنشِئ رابطًا قابلًا للمشاركة ليتحقّق الآخرون من هويتك ويشاركوا المحافظ معك',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'اللقب',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'الحصول على الرابط',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip: 'إنشاء رابط ورمز QR يعرّفان بك بهذا اللقب',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'المستخدمون المعروفون',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'المستخدمون الذين تحقّقت من هوياتهم سابقًا',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'لا أحد بعد. افتح رابط تعريف شخص ما لإضافته، أو امسح رمز QR الخاص به أدناه.',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'إضافة مستخدم من رمز QR',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip: 'فتح الكاميرا لمسح رمز QR التعريفي لشخص موجود معك',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'التعريف',
      /**
       * Shown under the title when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'لقد تحقّقت من هذا المستخدم بالفعل',
      /**
       * Shown under the title when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'يعرّف أحد المستخدمين بنفسه باسم: "{nickname}"',
      /**
       * Shown under the title when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'يعرّف مستخدم تحقّقت منه سابقًا بنفسه باسم: "{nickname}"',
      /**
       * Shown under the title when the greeting link cannot be read
       */
      damaged: 'رابط التعريف هذا غير مكتمل أو تالف',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'المدخل السابق لنفس المستخدم',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'اللقب الذي تمنحه له',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'اللقب الجديد الذي تمنحه له',
      /**
       * Label of the button that stores a new known user
       */
      add: 'إضافة إلى المستخدمين المعروفين',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: 'التحقّق من هذا المستخدم وإضافته إلى المستخدمين المعروفين',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'تحديث المدخل',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip: 'التحقّق من مفاتيح هذا المستخدم الجديدة واستبدال مدخله',
      /**
       * Label of the button that returns to the share page
       */
      back: 'رجوع',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'تم التحقّق من المستخدم',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription: 'اللقب: "{nickname}" (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'فشل التحقّق',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'الإعدادات',
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'تغيير كلمة المرور',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'تغيير كلمة مرورك سيؤدي إلى إعادة تشفير جميع محافظك. سيتعيّن عليك إرسال روابط تعريف جديدة إلى كل من يشارك محفظة معك لاستعادة الوصول',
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
            'أفهم أنني إذا فقدت هذا الجهاز خلال تبديل كلمة المرور، فسأفقد الوصول إلى جميع بياناتي حتى لو تذكّرت كلمات مروري، إلا إذا كان هناك جهاز موثوق آخر يحتفظ بالبيانات دون اتصال. يمكن دائمًا استكمال التبديل المتوقّف.',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'تغيير كلمة مرورك يحتاج إلى جلسة على جهاز موثوق. سجّل الدخول مرة أخرى وثِق بهذا الجهاز.',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'إحدى المحافظ تحصل على مفتاح جديد. انتظر حتى ينتهي ذلك قبل تغيير كلمة المرور.',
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
        rotating: 'جارٍ إعطاء "{name}" مفتاحًا جديدًا...',
        /**
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'تم تغيير كلمة المرور',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'فشل تغيير كلمة مرورك',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed: 'فشل إعطاء محافظك مفاتيح جديدة، تجري المحاولة مرة أخرى',
        confirm: {
          /**
           * Title of the modal asking the user to confirm who keeps access to the wallets they own
           */
          title: 'من يحتفظ بالوصول؟',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'كل من تتركه محدّدًا يستعيد الوصول إلى محافظك بمفاتيحك الجديدة. تحقّق من الإصدار وتاريخ التحقّق لكل واحد. إذا لم يكن أحدهم بالإصدار الذي تحقّقت منه، ألغِ تحديده: سيفقد الوصول، ويمكنك التحقّق منه مرة أخرى عبر رابط تعريف ومشاركة المحفظة معه مرة أخرى بعد ذلك. {more}',
          /**
           * Name of the link to the page explaining what the server can and cannot do
           *
           * Content interpolated in the string above as a link
           */
          more: 'معرفة المزيد',
          /**
           * Tooltip of the link to the Naito Wallet documentation about what the server can and cannot do
           *
           * Check official documentation name in the corresponding language
           */
          moreTooltip: 'نموذج التهديد',
          /**
           * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
           */
          wallet: 'محفظة "{name}"',
        },
      },
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'تسجيل الخروج؟',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'يؤدي تسجيل الخروج إلى حذف كل محفظة وكل معاملة وكل تغيير في قائمة الانتظار من هذا الجهاز. في المرة القادمة لن يتوفّر سوى ما تمت مزامنته مع الخادم.',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'هناك محفظة تحصل على مفتاح جديد على هذا الجهاز. تسجيل الخروج الآن سيُتلفها. ولا يمكن استعادتها إلا إذا كان لديك جهاز موثوق آخر يحتوي على نسخة كاملة من تلك المحفظة.',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        'لا توجد تغييرات لم تُرفع بعد. | تغيير واحد لم يُرفع بعد وسيُفقد. | تغييران لم يُرفعا بعد وسيُفقدان. | {count} تغييرات لم تُرفع بعد وستُفقد. | {count} تغييرًا لم يُرفع بعد وسيُفقد. | {count} تغيير لم يُرفع بعد وسيُفقد.',
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'لا توجد محافظ فقدت الوصول إليها ولا تزال مخزّنة على هذا الجهاز. | لم تعد تملك الوصول إلى محفظة واحدة لا تزال مخزّنة على هذا الجهاز، وستُفقد. انسخها أولًا للحفاظ عليها. | لم تعد تملك الوصول إلى محفظتين لا تزالان مخزّنتين على هذا الجهاز، وستُفقدان. انسخهما أولًا للحفاظ عليهما. | لم تعد تملك الوصول إلى {count} محافظ لا تزال مخزّنة على هذا الجهاز، وستُفقد. انسخها أولًا للحفاظ عليها. | لم تعد تملك الوصول إلى {count} محفظة لا تزال مخزّنة على هذا الجهاز، وستُفقد. انسخها أولًا للحفاظ عليها. | لم تعد تملك الوصول إلى {count} محفظة لا تزال مخزّنة على هذا الجهاز، وستُفقد. انسخها أولًا للحفاظ عليها.',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'جارٍ تبديل المفتاح...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'تبديل المفتاح توقّف قبل أن يكتمل',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'لم يعد لديك وصول إلى هذه المحفظة',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'جارٍ تبديل المفتاح على جهاز آخر...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'شاركها شخص لم تتحقق منه. افتح رابط التعريف الذي يرسله لك لتستخدمها',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'تغيّرت مفاتيح الشخص الذي شاركها. تحقّق من هويته مرة أخرى عبر رابط تعريف جديد لتستخدم هذه المحفظة',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          'أرسِل رابط تعريف جديدًا إلى الشخص الذي شاركها، ليتحقّق من هويتك الجديدة',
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
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: 'متابعة تبديل المفتاح',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: 'إعادة التسمية',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'نسخ',
        /**
         * Tooltip of the checkbox on a wallet row that keeps every row of that wallet downloaded on this device
         */
        offline:
          'المزامنة دائمًا لتبقى متاحة بالكامل دون اتصال. تستهلك مساحة تخزين وشبكة وبطارية أكبر',
        /**
         * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: 'إجراءات أخرى',
      },
      /**
       * Tooltip of the badge that shows the nickname of the user that shared this wallet with you
       */
      issuerTooltip: 'شاركها معك "{nickname}"',
    },
    walletCreateModal: {
      /**
       * Title of the modal that creates a wallet
       */
      title: 'إنشاء محفظة',
      /**
       * Label of the wallet name field, in the modals that create and rename a wallet
       */
      name: 'الاسم',
      /**
       * Label of the button that submits the wallet creation form
       */
      create: 'إنشاء',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'فشل إنشاء المحفظة',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'إعادة تسمية المحفظة',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'حفظ',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'فشلت إعادة تسمية المحفظة',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy a fork would make is incomplete
       */
      title: 'نسخ محفظة غير مكتملة؟',
      /**
       * Paragraph of the fork modal explaining that this device doesn't hold the whole wallet, whose name is interpolated as {name}, so the fork might be incomplete
       */
      incomplete:
        'هذا الجهاز لا يحتوي على "{name}" كاملة، ولا يمكنه تنزيل الباقي، فستكون النسخة غير مكتملة. لا يمكنك فعل أي شيء حيال ذلك.',
      /**
       * Label of the button that forks the wallet despite the copy being incomplete
       */
      fork: 'النسخ على أي حال',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: 'مشاركة "{name}"',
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
      noPeers:
        'أضِف شخصًا إلى المستخدمين المعروفين عبر رابط التعريف الخاص به أولًا.',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: 'منح هذا المستخدم الوصول المحدّد إلى المحفظة',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'سحب وصول هذا المستخدم إلى المحفظة',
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
      deleting: 'حذف "{name}" يزيلها وكل ما فيها من هذا الجهاز.',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'كل من شاركتها معه يفقدها أيضًا ويتوقّف عن استلام تغييراتك. ومن لديه نسخة على جهازه بالفعل يمكنه الاحتفاظ بها، ولا سبيل إلى منع ذلك.',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'أنت تُزيل وصولك الخاص إلى "{name}" فقط. يحتفظ مالكها بها، ويمكنه مشاركتها معك مرة أخرى.',
      /**
       * Tooltip of the button that confirms deleting the wallet
       */
      deleteTooltip: 'حذف هذه المحفظة عن كل من شاركتها معه',
      /**
       * Tooltip of the button that confirms giving up the current user's own access to the wallet
       */
      leaveTooltip: 'إزالة وصولك الخاص إلى هذه المحفظة',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'فشل الحذف',
    },
    walletRevokeModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      title: 'سحب الوصول',
      /**
       * Paragraph of the revoke modal explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'كل من تُلغي تحديده يفقد الوصول إلى "{name}"، وتحصل المحفظة على مفتاح جديد. ويحتفظ بالنسخة الموجودة على جهازه، ولا يستلم أي تغيير بعد ذلك.',
      /**
       * Paragraph of the revoke modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'تحقّق من الإصدار ومن تاريخ التحقّق لكل من يحتفظ بالوصول. إذا لم يكن أحدهم بالإصدار الذي تحقّقت منه، فألغِ العملية وتحقّق منه مرة أخرى عبر رابط تعريف قبل سحب الوصول.',
      /**
       * Shown under the name of each known user in the revoke modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'الإصدار {version}، تم التحقّق في {verifiedAt}',
      /**
       * Shown in place of the version or the verification date of a known user the current user no longer has
       */
      unknown: '؟',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'سحب الوصول من كل من ألغيت تحديده',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failed: 'فشل سحب الوصول',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: 'متابعة تبديل المفتاح؟',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'بدأ تبديل مفتاح "{name}" على هذا الجهاز في جلسة انتهت منذ ذلك الحين، وبياناته تنتظر هنا. لا تتابع إلا إذا كنت قد بدأته على هذا الجهاز. وإذا كان جهاز آخر يبدّل المفتاح الآن، فإن المتابعة هنا تُعطّل ذلك التبديل.',
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: 'متابعة',
      /**
       * Tooltip of the button that confirms continuing the key rotation
       */
      continueTooltip: 'متابعة تبديل المفتاح على هذا الجهاز',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: 'فشلت متابعة تبديل المفتاح',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale: 'تغيّرت هوية هذا المستخدم منذ آخر مرة تحقّقت منها',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'يلزم الوصول إلى الخادم للتحقّق من هويات المستخدمين',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'اللقب الذي اخترته آخر مرة لهذا المستخدم. إن لم يتطابق، فهناك خطب ما.',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'هذا الرقم يزداد كل مرة تعيد التحقّق من هذا المستخدم. إن انخفض يومًا، فهناك خطب ما.',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'التاريخ الذي تحقّقت فيه من هذا الإصدار من هذا المستخدم. إن لم يتطابق، فهناك خطب ما.',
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
        'نسيان "{nickname}" يزيله من المستخدمين المعروفين. لن تستطيع مشاركة المحافظ معه، وستتوقّف المحافظ التي شاركها معك عن العمل، إلى أن تتحقّق منه مرة أخرى عبر رابط تعريف جديد.',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'كل محفظة شاركتها مع "{nickname}" تحصل أولًا على مفتاح جديد، لينتهي وصوله إليها قبل أن تنساه. ويحتفظ بالنسخة الموجودة على جهازه، ولا يستلم أي تغيير بعد ذلك. يستغرق هذا وقتًا أطول كلما زاد ما تحتويه تلك المحافظ، فاترك هذه النافذة مفتوحة حتى ينتهي.',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'تحقّق من الإصدار ومن تاريخ التحقّق لكل من يحتفظ بالوصول. إذا لم يكن أحدهم بالإصدار الذي تحقّقت منه، فألغِ العملية وتحقّق منه مرة أخرى عبر رابط تعريف قبل نسيان هذا المستخدم. {more}',
      /**
       * Name of the link to the page explaining what the server can and cannot do
       *
       * Content interpolated in the string above as a link
       */
      more: 'معرفة المزيد',
      /**
       * Tooltip of the link to the Naito Wallet documentation about what the server can and cannot do
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'نموذج التهديد',
      /**
       * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
       */
      wallet: 'محفظة "{name}"',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        'المحافظ التي شاركها "{nickname}" معك تبقى على هذا الجهاز وتتوقّف عن قابلية الاستخدام، إلى أن تتحقّق منه مرة أخرى عبر رابط تعريف جديد. مفاتيحها خاصة به، فنسيانه لا يمكن أن يسحب وصوله إليها. حدّد عوضًا عن ذلك ما تريد إزالته من هذا الجهاز.',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'التنازل عن وصولك وإزالتها من هذا الجهاز',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'محافظك لا تزال قيد التنزيل. انتظر حتى ينتهي ذلك، حتى لا تفوتك محفظة شاركها هذا المستخدم.',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'إعطاء محافظك مفاتيح جديدة يحتاج إلى جلسة على جهاز موثوق. سجّل الدخول مرة أخرى وثِق بهذا الجهاز لنسيان هذا المستخدم.',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'إعطاء محافظك مفاتيح جديدة يحتاج إلى الخادم. سيعمل نسيان هذا المستخدم مرة أخرى عندما تعود إلى الاتصال.',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'إحدى المحافظ التي شاركتها مع هذا المستخدم لا يمكن تعديلها الآن. تحقّق من محافظك في الصفحة الرئيسية، ثم أعد المحاولة.',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: 'جارٍ إعطاء "{name}" مفتاحًا جديدًا، {current} من {total}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: 'جارٍ إزالة "{name}" من هذا الجهاز',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: 'جارٍ نسيان "{nickname}"',
      /**
       * Shown beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '{count} تغييرات في انتظار الرفع',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed: 'فشل نسيان هذا المستخدم، وما زال من المستخدمين المعروفين.',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip: 'إزالة هذا المستخدم من المستخدمين المعروفين',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'رابط التعريف الخاص بك',
      /**
       * Paragraph of the greeting link modal explaining how to hand the link over
       */
      description:
        'اطلب من الشخص الذي تثق به أن يمسح رمز QR هذا وجهًا لوجه، أو أرسِل له الرابط أدناه عبر قناة آمنة.',
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'نسخ الرابط',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'نسخ رابط التعريف إلى الحافظة',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'تم نسخ رابط التعريف',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'تسجيل الدخول إلى حسابك',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'تسجيل الخروج من حسابك على هذا الجهاز',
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
       * Base text in which the content below is interpolated as a link
       */
      base: 'لا تقبل التعريف إلا من أشخاص تعرفهم، وعبر قنوات آمنة. {more}',
      /**
       * Name of the link to the page explaining what a secure channel is
       *
       * Content interpolated in the string above as a link
       */
      more: 'معرفة المزيد',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'كيف تشارك محفظة بأمان: القنوات الآمنة',
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * Base text in which the label of the login page's trust checkbox is interpolated as {trust}, and the content below as a link
       */
      base: 'لمنع فقدان البيانات، لا يمكنك تغيير كلمة مرورك إلا من جهاز موثوق. سجّل الدخول مرة أخرى وفعّل "{trust}". {more}',
      /**
       * Name of the link to the page explaining what a trusted device is
       *
       * Content interpolated in the string above as a link
       */
      more: 'معرفة المزيد',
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
      title: 'ملاحظة حول النسخة المجانية دون اتصال',
      /**
       * Body of the offline notice
       *
       * Base text in which the two contents below are interpolated as links
       */
      base: 'أنت تستخدم نسخة Naito Wallet التي تعمل دون اتصال، وهي {source} وستبقى كذلك دائمًا. لا توجد أي ميزة ناقصة أو محدودة، سوى تعذّر مزامنة محافظك ومشاركتها. وإذا أردت تشغيل المزامنة الفورية المشفّرة طرفًا إلى طرف ودعم من يقف خلف Naito Wallet، ففكّر في {account}!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments
       *
       * Content interpolated in the string above as a link
       */
      source: 'مجانية ومفتوحة المصدر',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      sourceTooltip: 'قراءة تعهّدات Naito Wallet',
      /**
       * Name of the link to the signup page
       *
       * Content interpolated in the base string as a link
       */
      account: 'إنشاء حساب',
      /**
       * Tooltip of the link to the signup page
       */
      accountTooltip: 'أنشِئ حسابًا لمزامنة محافظك ومشاركتها',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'إلغاء قفل حساب "{username}"',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'إلغاء القفل',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'فشل إلغاء القفل',
    },
  },
} as const
