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
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'إلغاء',
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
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
       * Shown above the signup form and as a label of the form submit button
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
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'استخدام حساب موجود',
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
