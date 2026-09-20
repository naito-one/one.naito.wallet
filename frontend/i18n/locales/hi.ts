export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'लोकल-फ़र्स्ट, E2EE निजी वित्त ऐप',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: 'खाली नहीं हो सकता',
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'चुनना ज़रूरी है',
  },
  general: {
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'सुलभता',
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
    logout: 'लॉग आउट करें',
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'लॉग इन करें',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'रद्द करें',
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'लॉग इन करें',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'उपयोगकर्ता नाम',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'पासवर्ड',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'इस डिवाइस पर भरोसा करें',
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'मुझे अपना पासवर्ड याद नहीं है :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'खाता बनाएँ',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'बिना खाते के ऑफ़लाइन इस्तेमाल करें',
    },
    signup: {
      /**
       * Shown above the signup form and as a label of the form submit button
       */
      signup: 'साइन अप करें',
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
        generating: 'बन रहा है...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'मैंने {manual} पढ़ा है और पासवर्ड भूलने के नतीजे मुझे समझ में आते हैं',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'मैनुअल',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'मुझे समझ में आता है कि Naito One कानूनी अपडेट के लिए मेरे खाते के ज़रिए मुझसे संपर्क नहीं कर सकता, और {channels} में से किसी एक के ज़रिए जानकारी रखने की पूरी ज़िम्मेदारी मेरी है',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: 'सार्वजनिक चैनलों',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'मौजूदा खाते का इस्तेमाल करें',
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'लॉग आउट करें?',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'लॉग आउट करने पर इस डिवाइस से हर वॉलेट, हर लेन-देन और अपलोड के लिए बाकी हर बदलाव मिट जाता है। अगली बार लॉग इन करने पर सिर्फ़ वही उपलब्ध होगा जो सर्वर से सिंक हो चुका है।',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'इस डिवाइस पर एक वॉलेट को नई कुंजी मिल रही है। अभी लॉग आउट करने पर वह ख़राब हो जाएगा। उसे सिर्फ़ तभी वापस पाया जा सकेगा, जब आपके पास उस वॉलेट की पूरी कॉपी वाला कोई दूसरा भरोसेमंद डिवाइस हो।',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        '{count} बदलाव अभी तक अपलोड नहीं हुआ है और खो जाएगा। | {count} बदलाव अभी तक अपलोड नहीं हुए हैं और खो जाएंगे।',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'उपयोगकर्ता "{username}" को अनलॉक करें',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'अनलॉक करें',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'अनलॉक नहीं हो सका',
    },
  },
} as const
