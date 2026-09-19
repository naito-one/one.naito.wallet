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
} as const
