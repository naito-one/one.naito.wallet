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
     * Generic message for validating a field that has to repeat another one, where the other field's name is interpolated as {field}
     */
    mustMatch: '"{field}" से मिलना चाहिए',
    /**
     * Generic message for validating a field that has to be a number
     */
    number: 'कोई संख्या होनी चाहिए',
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
    leavingBlocked: {
      /**
       * Title of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      title: 'आपके बदलाव अभी सहेजे जा रहे हैं',
      /**
       * Description of the toast shown when the browser asked the user to confirm leaving, because changes are not on this device's disk yet
       */
      description:
        'आपके हाल के बदलाव अभी इस डिवाइस पर सहेजे नहीं गए हैं। एक क्षण रुकें, फिर दोबारा छोड़ें।',
      /**
       * Description used instead when writing to this device has failed round after round, so waiting will not help on its own
       */
      failing:
        'इस डिवाइस पर सहेजना बार-बार विफल हो रहा है। आपके सबसे नए बदलाव केवल इस टैब में हैं और इसे बंद करने पर खो जाएंगे।',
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
        'यह सेशन किसी दूसरे डिवाइस ने खत्म कर दिया, या यह समय पर खत्म हो गया। जारी रखने के लिए फिर से लॉग इन करें।',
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
        'यह मिटाया गया हो सकता है, या लिंक ग़लत हो सकता है। इसे अपने वॉलेट की सूची से खोलें।',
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
        'यह मिटाया गया हो सकता है, या लिंक ग़लत हो सकता है। इसे वॉलेट के उधार की सूची से खोलें।',
    },
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'रद्द करें',
    /**
     * Names of the currencies an account can be held in, shown beside the currency code in the account form
     */
    currencies: {
      CHF: 'स्विस फ़्रैंक',
      EUR: 'यूरो',
      GBP: 'पाउंड स्टर्लिंग',
      USD: 'अमेरिकी डॉलर',
    },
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
    revoke: 'पहुँच हटाएँ',
    /**
     * Label of every button that deletes something: the tooltip of the delete button of an account or a label, the tooltip of the home page button that deletes a wallet the current user owns for everyone it was shared with, the label of that action in its overflow menu, and the confirmation button of each of those modals
     */
    delete: 'मिटाएँ',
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
      write: 'बदल सकते हैं',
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
    toggleSidebar: 'साइडबार दिखाएँ या छिपाएँ',
    /**
     * Name of every link to the Naito Wallet documentation, wherever one is shown inside a longer sentence
     *
     * Content interpolated in a base string as a link
     */
    learnMore: 'और जानें',
    /**
     * Tooltip of every link to the Naito Wallet documentation about what the server can and cannot do: the one in the password change confirmation and the one in the forget user modal
     *
     * Check official documentation name in the corresponding language
     */
    threatModel: 'थ्रेट मॉडल',
    /**
     * Heading above the people who keep access to one of the wallets being rotated, where the name of the wallet is interpolated as {name}
     */
    walletHeading: 'वॉलेट "{name}"',
    /**
     * Shown in place of the list of records when no record falls in the period being shown, on the records page and on a wallet's overview
     */
    noRecords: 'दिखाने लायक कोई लेन-देन नहीं',
    /**
     * Label of every button that creates a wallet: the one on the home page, the title of the modal it opens
     */
    createWallet: 'वॉलेट बनाएँ',
    /**
     * Label of every button that creates an account: the one at the end of the accounts page, the one on a wallet's overview, and the title and submit button of the modal they open
     */
    createAccount: 'खाता बनाएँ',
    /**
     * Label of every button that edits an account: the tooltip of an account row, and the title and submit button of the modal it opens
     */
    editAccount: 'खाता बदलें',
    /**
     * Label of every button that creates a label: the one at the end of the labels page, and the title and submit button of the modal it opens
     */
    createLabel: 'लेबल बनाएँ',
    /**
     * Label of every button that edits a label: the tooltip of a label row, and the title and submit button of the modal it opens
     */
    editLabel: 'लेबल बदलें',
    /**
     * Label of every button that creates a category: the one at the end of the categories page, and the title and submit button of the modal it opens
     */
    createCategory: 'श्रेणी बनाएँ',
    /**
     * Label of every button that edits a category: a row of the category tree on the categories page, and the title and submit button of the modal it opens
     */
    editCategory: 'श्रेणी बदलें',
    /**
     * Label of every button that creates a debt: the one at the end of the debts page, and the title and submit button of the modal it opens
     */
    createDebt: 'उधार बनाएँ',
    /**
     * Label of every button that edits a debt: the tooltip of a debt row, the tooltip of the button on the page of one debt, and the title and submit button of the modal they open
     */
    editDebt: 'उधार बदलें',
    /**
     * Label of every button that creates a record: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createRecord: 'लेन-देन बनाएँ',
    /**
     * Label of every button that creates a transfer, which is money moved between two accounts of the wallet: the tooltip of the entry in the create menu, and the title and submit button of the modal it opens
     */
    createTransfer: 'ट्रांसफ़र बनाएँ',
    /**
     * Label of every button that edits a record: the tooltip of a record row, and the title and submit button of the modal it opens
     */
    editRecord: 'लेन-देन बदलें',
    /**
     * Label of every button that adds a record to a debt, such as a repayment: the one on the page of one debt, and the title and submit button of the modal it opens
     */
    addRecord: 'लेन-देन जोड़ें',
    /**
     * Label of the name field of every form that has one: the wallet, account and label forms
     */
    name: 'नाम',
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
    description: 'ब्यौरा',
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
    date: 'तारीख',
    /**
     * Label of the field attaching labels to a record or a debt
     */
    labels: 'लेबल',
  },
  pages: {
    login: {
      /**
       * Title of the login page, also shown above the login form and as label of the form submit button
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
       * Title of the signup page, also shown above the signup form and as a label of the form submit button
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
          /**
           * Tooltip of the link to the Naito Wallet user manual in the signup form
           */
          manualTooltip: 'Naito Wallet का मैनुअल पढ़ें',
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
          /**
           * Tooltip of the link to the page listing public channels of Naito Wallet in the signup form
           */
          channelsTooltip:
            'Naito Wallet के कानूनी और प्रोडक्ट अपडेट से जुड़े रहने के तरीके देखें',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: 'मौजूदा खाता इस्तेमाल करें',
    },
    index: {
      /**
       * Title of the home page that shows all wallets, also shown as tooltip in the nav
       */
      index: 'होम',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'एक खाली वॉलेट बनाएँ जिसे सिर्फ़ आप पढ़ सकें',
      /**
       * Shown in place of the list when the current user has no wallet yet
       */
      empty: 'अभी कोई वॉलेट नहीं। अपना पहला वॉलेट बनाएँ!',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'साझा किया गया वॉलेट',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (कॉपी)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'कॉपी नहीं बन सकी',
      /**
       * Title of the success notification shown when keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      offlineSuccess:
        '"{name}" हमेशा सिंक हो रहा है ताकि यह पूरी तरह ऑफ़लाइन उपलब्ध रहे',
      /**
       * Title of the success notification shown when no longer keeping a wallet available offline, where the name of the wallet is interpolated as {name}
       */
      notOfflineSuccess:
        '"{name}" सिर्फ़ इस्तेमाल के समय सिंक होगा। ऑफ़लाइन कुछ डेटा गायब हो सकता है',
      /**
       * Title of the error notification shown when keeping a wallet available offline, or no longer doing so, could not be stored
       */
      offlineFailed: 'ऑफ़लाइन उपलब्धता नहीं बदली जा सकी',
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
          'साझा करने लायक एक लिंक बनाएँ, ताकि दूसरे लोग आपकी पहचान की पुष्टि कर सकें और आपके साथ वॉलेट साझा कर सकें',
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
        createTooltip: 'एक लिंक और QR कोड बनाएँ, जो आपको इस उपनाम से पेश करे',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: 'जाने-पहचाने लोग',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: 'वे लोग जिनकी पहचान की आपने पहले पुष्टि की है',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'अभी कोई नहीं। किसी का ग्रीटिंग लिंक खोलकर उन्हें जोड़ें, या नीचे उनका QR कोड स्कैन करें।',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'QR कोड से जोड़ें',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'कैमरा खोलकर अपने पास मौजूद व्यक्ति का ग्रीटिंग QR कोड स्कैन करें',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'ग्रीटिंग',
      /**
       * Shown under the title when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'आपने इस व्यक्ति की पुष्टि पहले ही कर ली है',
      /**
       * Shown under the title when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'एक व्यक्ति खुद को इस नाम से पेश कर रहा है: "{nickname}"',
      /**
       * Shown under the title when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'जिस व्यक्ति की आपने पहले पुष्टि की थी, वह खुद को इस नाम से पेश कर रहा है: "{nickname}"',
      /**
       * Shown under the title when the greeting link cannot be read
       */
      damaged: 'यह ग्रीटिंग लिंक अधूरा है या ख़राब है',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: 'उसी व्यक्ति की पिछली एंट्री',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: 'इस व्यक्ति के लिए आपका उपनाम',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: 'इस व्यक्ति के लिए आपका नया उपनाम',
      /**
       * Label of the button that stores a new known user
       */
      add: 'जाने-पहचाने लोगों में जोड़ें',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip:
        'इस व्यक्ति की पुष्टि करें और उन्हें अपने जाने-पहचाने लोगों में जोड़ें',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: 'एंट्री अपडेट करें',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip:
        'इस व्यक्ति की नई कुंजियों की पुष्टि करें और उनकी एंट्री बदलें',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'पहचान की पुष्टि हो गई',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription: 'उपनाम: "{nickname}" (v{version}) ({verifiedAt})',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: 'पुष्टि नहीं हो सकी',
    },
    settings: {
      /**
       * Title of the page that allows editing user settings, also shown as tooltip in the nav
       */
      settings: 'सेटिंग्स',
      changePassword: {
        /**
         * Heading of the section that changes the account password, also shown as the form submit label
         */
        title: 'पासवर्ड बदलें',
        /**
         * Shown under the heading of the section that changes the account password
         */
        description:
          'आपका पासवर्ड बदलने पर आपके सभी वॉलेट फिर से एन्क्रिप्ट किए जाएंगे। जिन सबके साथ आप वॉलेट साझा करते हैं, उन सबको पहुँच वापस पाने के लिए नया ग्रीटिंग लिंक भेजना होगा',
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
            'मैं समझता/समझती हूँ कि पासवर्ड बदलने के दौरान यह डिवाइस खोने पर, अपना पासवर्ड याद होने के बावजूद भी मेरा सारा डेटा खो जाएगा, जब तक कोई और भरोसेमंद डिवाइस डेटा ऑफ़लाइन न रखे। बीच में रुका हुआ बदलाव हमेशा जारी रखा जा सकता है।',
        },
        /**
         * Shown when the session does not trust the device, which cannot see the key rotations the password change is followed by through
         */
        blockedUntrusted:
          'पासवर्ड बदलने के लिए भरोसेमंद डिवाइस पर सेशन ज़रूरी है। फिर से लॉग इन करें और इस डिवाइस पर भरोसा करें।',
        /**
         * Shown when a wallet is already getting a new key, whose key the password change would wrap for the new keys before its rows are re-encrypted
         */
        blockedRotating:
          'एक वॉलेट को नई कुंजी मिल रही है। पासवर्ड बदलने से पहले उसके पूरा होने का इंतज़ार करें।',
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
         * Title of the success notification shown once the password is changed
         */
        succeeded: 'पासवर्ड बदल गया',
        /**
         * Title of the error notification shown when the password could not be changed
         */
        failed: 'आपका पासवर्ड नहीं बदला जा सका',
        /**
         * Title of the error notification shown when the password was changed but a wallet could not be given a new key, which is tried again in the background
         */
        rotationFailed:
          'आपके वॉलेट को नई कुंजी नहीं मिल सकी, फिर से कोशिश की जा रही है',
        confirm: {
          /**
           * Title of the modal asking the user to confirm who keeps access to the wallets they own
           */
          title: 'पहुँच किसके पास रहेगी?',
          /**
           * Paragraph of the confirmation modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
           */
          verify:
            'जिन सबको आप चुना रहने देंगे, उन सबको आपकी नई कुंजियों के साथ फिर से आपके वॉलेट तक पहुँच मिल जाएगी। हर एक का वर्शन और पुष्टि की तारीख जाँचें। अगर किसी का वर्शन वह नहीं है जिसकी आपने पुष्टि की थी, तो उसका निशान हटाएँ: वे पहुँच खो देंगे, और आप बाद में उन्हें फिर से ग्रीटिंग लिंक से पुष्टि कर सकते हैं और वॉलेट फिर से साझा कर सकते हैं। {more}',
        },
      },
    },
    'wallets-walletId': {
      /**
       * Title of the overview page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId': 'सारांश',
    },
    'wallets-walletId-accounts': {
      /**
       * Title of the accounts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-accounts': 'खाते',
      /**
       * Shown in place of the list when the wallet has no account yet
       */
      empty: 'अभी कोई खाता नहीं। अपना पहला खाता बनाएँ!',
    },
    'wallets-walletId-records': {
      /**
       * Title of the records page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-records': 'लेन-देन',
    },
    'wallets-walletId-statistics': {
      /**
       * Title of the statistics page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-statistics': 'आँकड़े',
      /**
       * Shown in place of the statistics, which have no interface yet
       */
      empty: 'आँकड़े अभी बने नहीं हैं।',
    },
    'wallets-walletId-planned': {
      /**
       * Title of the planned payments page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-planned': 'नियोजित भुगतान',
      /**
       * Shown in place of the list when the wallet has no planned payment. They cannot be created yet
       */
      empty: 'इस वॉलेट में कोई नियोजित भुगतान नहीं है।',
    },
    'wallets-walletId-debts': {
      /**
       * Title of the debts page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-debts': 'उधार',
      /**
       * Heading of the debts where the user lent money, which they are owed. Also shown as the state of one such debt on its own page
       */
      lent: 'उधार दिया',
      /**
       * Heading of the debts where the user borrowed money, which they owe. Also shown as the state of one such debt on its own page
       */
      borrowed: 'उधार लिया',
      /**
       * Heading of the debts that are settled or were closed. Also shown as the state of one such debt on its own page
       */
      closed: 'बंद',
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
      ignore: 'उधार नज़रअंदाज़ करें',
      /**
       * Label of the button that opens a closed debt again
       */
      reopen: 'उधार फिर से खोलें',
      /**
       * Body of the modal confirming that a debt is closed
       */
      closeWarning:
        'उधार का हर लेन-देन बना रहता है, लेकिन चुकता न होने पर भी यह "बंद" हिस्से में चला जाता है। आप इसे बाद में फिर से खोल सकते हैं।',
      /**
       * Body of the modal confirming that a closed debt is opened again
       */
      reopenWarning: 'उधार फिर से "खुले" हिस्से में चला जाता है।',
      /**
       * Title of the error notification shown when closing or reopening the debt fails
       */
      closeFailed: 'उधार नहीं बदला जा सका',
    },
    'wallets-walletId-categories': {
      /**
       * Title of the categories page of a wallet, also shown as label in the sidebar
       */
      'wallets-walletId-categories': 'श्रेणियाँ',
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
    },
  },
  components: {
    accountFormModal: {
      /**
       * Placeholder of the account name field
       */
      namePlaceholder: 'नकद',
      /**
       * Label of the account currency field
       */
      currency: 'मुद्रा',
      /**
       * Label of the field holding what the account held when the user started tracking it
       */
      openingBalance: 'शुरुआती बैलेंस',
      /**
       * Description under the opening balance field, explaining that it is stored as an ordinary record and is edited there afterwards
       */
      openingBalanceDescription:
        '"समायोजन" श्रेणी में एक लेन-देन के रूप में सहेजा जाता है',
      /**
       * Label of the field holding the date the opening balance is dated at
       */
      openingBalanceDate: 'शुरुआती बैलेंस की तारीख',
      /**
       * Title of the error notification shown when the account could not be stored
       */
      failed: 'खाता सहेजा नहीं जा सका',
    },
    categoryPicker: {
      /**
       * Label of the category button while no category is picked yet, and title of the modal listing the categories to pick from
       */
      choose: 'श्रेणी चुनें',
    },
    categoryFormModal: {
      /**
       * Label of the icon field of the category form
       */
      icon: 'आइकन',
      /**
       * Hint below the icon field, telling the user the field takes the name of an icon
       */
      iconDescription:
        'किसी आइकन का नाम, जैसे material-symbols:home-outline-rounded',
      /**
       * Label of the field of the category form choosing which category this one sits under
       */
      parent: 'इसके अंदर',
      /**
       * Option of the "Inside" field that puts the category at the top level, under no other
       */
      noParent: 'कोई श्रेणी नहीं',
      /**
       * Shown in the category form when the category is one the wallet needs, such as transfers or adjustments, which can be renamed but not deleted
       */
      keyed:
        'वॉलेट को इस श्रेणी की ज़रूरत है। इसका नाम बदला जा सकता है, पर इसे मिटाया नहीं जा सकता।',
      /**
       * Error toast shown when a category could not be saved
       */
      failed: 'श्रेणी सहेजी नहीं जा सकी',
    },
    categoryDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a category. The name of the category is interpolated as {name}
       */
      title: 'श्रेणी "{name}" मिटाएँ?',
      /**
       * Explanation in the delete modal, telling the user that a record must belong to a category so the ones in this category have to move to another
       */
      explanation:
        'इसमें मौजूद हर लेन-देन और नियोजित भुगतान को किसी दूसरी श्रेणी में जाना होगा। चुनें कि कहाँ।',
      /**
       * Label of the field choosing which category the records move to
       */
      destination: 'इसमें ले जाएँ',
      /**
       * Error toast shown when a category could not be deleted
       */
      failed: 'श्रेणी मिटाई नहीं जा सकी',
    },
    overviewAccounts: {
      /**
       * Heading of the accounts section of a wallet's overview page
       */
      title: 'खातों की सूची',
      /**
       * Tooltip of the button leading to the accounts page, where accounts are managed
       */
      manage: 'खाते संभालें',
      filter: {
        /**
         * Tooltip of an account tile while every account is shown, which narrows the page to that one account
         */
        only: 'सिर्फ़ यह खाता दिखाएँ',
        /**
         * Tooltip of an account tile the page is not narrowed to, which adds it to the ones shown
         */
        also: 'यह खाता भी दिखाएँ',
        /**
         * Tooltip of an account tile the page is narrowed to, among others, which takes it out of the ones shown
         */
        stop: 'यह खाता दिखाना बंद करें',
        /**
         * Tooltip of the only account tile the page is narrowed to, which widens the page back to every account
         */
        all: 'सभी खाते दिखाएँ',
      },
    },
    overviewRecords: {
      /**
       * Heading of the records section of a wallet's overview page
       */
      title: 'हाल के लेन-देन',
      /**
       * Aria label of the selector choosing how far back the records go
       */
      span: 'इतने समय के लेन-देन दिखाएँ',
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
      open: 'नया लेन-देन',
    },
    recordFormModal: {
      /**
       * Label of the account a transfer takes money from
       */
      fromAccount: 'इस खाते से',
      /**
       * Label of the account a transfer puts money into
       */
      toAccount: 'इस खाते में',
      /**
       * Message shown when a transfer would move money from an account into itself
       */
      sameAccount: 'कोई दूसरा खाता होना चाहिए',
      /**
       * Label of the category field of a record
       */
      category: 'श्रेणी',
      /**
       * Placeholder of the payee field
       */
      payeePlaceholder: 'किराना स्टोर',
      /**
       * Placeholder of the description field
       */
      descriptionPlaceholder: 'महीने का राशन',
      /**
       * Label of the field holding when a record happened
       */
      datetime: 'तारीख और समय',
      /**
       * Label of the button deleting a record, and title of the modal confirming it
       */
      delete: 'लेन-देन मिटाएँ',
      /**
       * Paragraph of the modal confirming the deletion of a record
       */
      deleteWarning:
        'यह लेन-देन उन सभी डिवाइस से मिट जाएगा जिनके पास यह वॉलेट है।',
      /**
       * Paragraph of the modal confirming the deletion of a record that is one half of a transfer, where both halves go
       */
      deleteTransferWarning:
        'इस ट्रांसफ़र के दोनों हिस्से उन सभी डिवाइस से मिट जाएंगे जिनके पास यह वॉलेट है।',
      /**
       * Title of the error notification shown when the record could not be stored
       */
      failed: 'लेन-देन सहेजा नहीं जा सका',
      /**
       * Title of the error notification shown when the record could not be deleted
       */
      deleteFailed: 'लेन-देन मिटाया नहीं जा सका',
    },
    recordItem: {
      /**
       * Shown in place of the category of a record that is one half of a transfer
       */
      transfer: 'ट्रांसफ़र',
      /**
       * Shown in place of the category of a record whose category this device does not hold
       */
      unknownCategory: 'अनजान श्रेणी',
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
      /**
       * Paragraph of the logout modal shown when the device still stores the rows of a wallet whose access was taken away, which only this device still has
       *
       * The number of wallets is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      revoked:
        'अब आपके पास {count} वॉलेट तक पहुँच नहीं है जो अब भी इस डिवाइस पर रखा है, और वह खो जाएगा। उसे रखने के लिए पहले उसकी कॉपी बनाएँ। | अब आपके पास {count} वॉलेट तक पहुँच नहीं है जो अब भी इस डिवाइस पर रखे हैं, और वे खो जाएंगे। उन्हें रखने के लिए पहले उनकी कॉपी बनाएँ।',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: 'कुंजी बदली जा रही है...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: 'कुंजी बदलने का काम बीच में रुक गया',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'अब इस वॉलेट तक आपकी पहुँच नहीं है',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: 'किसी दूसरे डिवाइस पर कुंजी बदली जा रही है...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'किसी ऐसे व्यक्ति ने साझा किया है जिसकी आपने पुष्टि नहीं की है। इसे इस्तेमाल करने के लिए उनका ग्रीटिंग लिंक खोलें',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          'साझा करने वाले व्यक्ति की कुंजियाँ बदल गई हैं। इस वॉलेट को इस्तेमाल करने के लिए नए ग्रीटिंग लिंक से उनकी पहचान की फिर से पुष्टि करें',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          'साझा करने वाले व्यक्ति को एक और ग्रीटिंग लिंक भेजें, ताकि वे आपकी नई पहचान की पुष्टि कर सकें',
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
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: 'कुंजी बदलना जारी रखें',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: 'नाम बदलें',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: 'कॉपी बनाएँ',
        /**
         * Tooltip of the checkbox on a wallet row that keeps every row of that wallet downloaded on this device
         */
        offline:
          'हमेशा सिंक करें ताकि यह पूरी तरह से ऑफ़लाइन उपलब्ध रहे। इससे ज़्यादा डिस्क, नेटवर्क और बैटरी लगती है',
        /**
         * Tooltip of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: 'अधिक कार्रवाइयाँ',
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
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'वॉलेट नहीं बन सका',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'वॉलेट का नाम बदलें',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: 'सहेजें',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'वॉलेट का नाम नहीं बदल सका',
    },
    walletForkModal: {
      /**
       * Title of the modal warning that the copy a fork would make is incomplete
       */
      title: 'अधूरे वॉलेट की कॉपी बनाएँ?',
      /**
       * Paragraph of the fork modal explaining that this device doesn't hold the whole wallet, whose name is interpolated as {name}, so the fork might be incomplete
       */
      incomplete:
        'इस डिवाइस के पास "{name}" का पूरा हिस्सा नहीं है, और बाकी हिस्सा डाउनलोड नहीं हो सकता, इसलिए कॉपी अधूरी रहेगी। इस बारे में आप कुछ नहीं कर सकते।',
      /**
       * Label of the button that forks the wallet despite the copy being incomplete
       */
      fork: 'फिर भी कॉपी बनाएँ',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: '"{name}" साझा करें',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: 'जाना-पहचाना व्यक्ति',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname} (वर्शन {version})',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers:
        'पहले किसी के ग्रीटिंग लिंक से उन्हें अपने जाने-पहचाने लोगों में जोड़ें।',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip: 'इस व्यक्ति को वॉलेट पर चुनी गई पहुँच दें',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'इस व्यक्ति से वॉलेट की पहुँच हटाएँ',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: 'साझा नहीं हो सका',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'वॉलेट मिटाएँ',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'वॉलेट छोड़ें',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting:
        '"{name}" को मिटाने पर वह और उसमें रखा सब कुछ इस डिवाइस से हट जाता है।',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        'जिन लोगों के साथ आपने इसे साझा किया था, वे भी इसे खो देते हैं और आपके बदलाव पाना बंद कर देते हैं। जिनके डिवाइस पर पहले से कॉपी है, वे उसे रख सकते हैं, और इसके बारे में कुछ नहीं किया जा सकता।',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'आप सिर्फ़ "{name}" पर अपनी पहुँच हटा रहे हैं। इसका मालिक इसे रखता है और आपके साथ फिर से साझा कर सकता है।',
      /**
       * Tooltip of the button that confirms deleting the wallet
       */
      deleteTooltip:
        'जिन सभी लोगों के साथ यह साझा है, उन सभी के लिए इस वॉलेट को मिटाएँ',
      /**
       * Tooltip of the button that confirms giving up the current user's own access to the wallet
       */
      leaveTooltip: 'इस वॉलेट पर अपनी पहुँच हटाएँ',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: 'मिटाया नहीं जा सका',
    },
    walletRevokeModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      title: 'पहुँच हटाएँ',
      /**
       * Paragraph of the revoke modal explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'जिस किसी का भी निशान आप हटाएँगे, वह "{name}" तक पहुँच खो देगा, और इसे नई कुंजी मिलेगी। उनके डिवाइस पर पहले से मौजूद कॉपी उनके पास रहती है, पर उन्हें कोई नया बदलाव नहीं मिलता।',
      /**
       * Paragraph of the revoke modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'जिन लोगों की पहुँच बनी रहती है, उन सबका वर्शन और पुष्टि की तारीख जाँचें। अगर किसी का वर्शन वह नहीं है जिसकी आपने पुष्टि की थी, तो रद्द करें और पहुँच हटाने से पहले ग्रीटिंग लिंक से उनकी फिर से पुष्टि करें।',
      /**
       * Shown under the name of each known user in the revoke modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'वर्शन {version}, {verifiedAt} को पुष्टि की गई',
      /**
       * Shown in place of the version or the verification date of a known user the current user no longer has
       */
      unknown: '?',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'जिन सबका निशान आपने हटाया है, उन सबकी पहुँच हटाएँ',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failed: 'पहुँच नहीं हटाई जा सकी',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: 'कुंजी बदलना जारी रखें?',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        '"{name}" की कुंजी बदलना इस डिवाइस पर एक ऐसे सेशन ने शुरू किया था जो अब ख़त्म हो चुका है, और उसका डेटा यहीं इंतज़ार कर रहा है। जारी सिर्फ़ तभी रखें जब आपने इसे इस डिवाइस पर शुरू किया था। अगर कोई दूसरा डिवाइस अभी कुंजी बदल रहा है, तो यहाँ जारी रखने से वह काम अटक जाएगा।',
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: 'जारी रखें',
      /**
       * Tooltip of the button that confirms continuing the key rotation
       */
      continueTooltip: 'इस डिवाइस पर कुंजी बदलना जारी रखें',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: 'कुंजी बदलना जारी नहीं रखा जा सका',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale: 'आपकी पिछली पुष्टि के बाद से इस व्यक्ति की पहचान बदल गई है',
      /**
       * Shown under the name of a known user whose published keys could not be fetched, such as while the device is offline
       */
      unreachable: 'उपयोगकर्ता की पहचान जाँचने के लिए सर्वर एक्सेस ज़रूरी है',
      /**
       * Tooltip when hovering the nickname of a known user, mentioning it should match their last chosen nickname for this user
       */
      nicknameTooltip:
        'यह उपनाम आपने पिछली बार इस व्यक्ति के लिए चुना था। अगर यह मेल नहीं खाता, तो कुछ गड़बड़ है।',
      /**
       * Tooltip when hovering the version of a known user, mentioning it should not decrease
       */
      versionTooltip:
        'यह नंबर हर बार इस व्यक्ति की फिर से पुष्टि करने पर बढ़ता है। अगर यह कभी घट जाए, तो कुछ गड़बड़ है।',
      /**
       * Tooltip when hovering the date of a known user, mentioning it should match when they last verified this user
       */
      dateTooltip:
        'यह वह तारीख है जब आपने इस व्यक्ति के इस वर्शन की पुष्टि की थी। अगर यह मेल नहीं खाती, तो कुछ गड़बड़ है।',
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'इस व्यक्ति को भूल जाएँ?',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        '"{nickname}" को भूलने पर वे आपके जाने-पहचाने लोगों से हट जाते हैं। आप उनके साथ वॉलेट साझा नहीं कर सकते, और फिर से साझा करने के लिए आपको उनकी नए ग्रीटिंग लिंक से पुष्टि करनी होगी।',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets shared with the known user, where the name the current user gave them is interpolated as {nickname}
       */
      shared:
        'जो भी वॉलेट आपने "{nickname}" के साथ साझा किया है, उसे पहले नई कुंजी मिलेगी, ताकि आप उन्हें भूलें, इससे पहले उनकी पहुँच खत्म हो जाए। उनके डिवाइस पर पहले से मौजूद कॉपी उनके पास रहती है, और उन्हें कोई नया बदलाव नहीं मिलता। उन वॉलेट में जितना ज़्यादा डेटा होगा, इसमें उतना ही ज़्यादा समय लगेगा, तो इसे पूरा होने तक खुला रखें।',
      /**
       * Paragraph of the forget modal asking the user to check the version of everyone who keeps access, since a rotation rewraps their grants, which is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'जिन लोगों की पहुँच बनी रहती है, उन सबका वर्शन और पुष्टि की तारीख जाँचें। अगर किसी का वर्शन वह नहीं है जिसकी आपने पुष्टि की थी, तो रद्द करें और इस व्यक्ति को भूलने से पहले ग्रीटिंग लिंक से उनकी फिर से पुष्टि करें। {more}',
      /**
       * Paragraph of the forget modal explaining what happens to the wallets the known user shared with the current user, whose keys are theirs and cannot be replaced, where the name the current user gave them is interpolated as {nickname}
       */
      received:
        '"{nickname}" ने आपके साथ जो वॉलेट साझा किए हैं, वे इस डिवाइस पर रहते हैं लेकिन इस्तेमाल लायक नहीं रहते, जब तक आप नए ग्रीटिंग लिंक से उनकी फिर से पुष्टि न करें। उनकी कुंजियाँ उनकी हैं, इसलिए भूलने से उनकी पहुँच नहीं जाती। इसके बजाय जो वॉलेट इस डिवाइस से हटाना चाहते हैं, उन्हें चुनें।',
      /**
       * Shown under the name of each wallet the known user shared, as the description of the checkbox that removes it from this device
       */
      leaveWallet: 'अपनी पहुँच छोड़ें और इसे इस डिवाइस से हटाएँ',
      /**
       * Shown in place of the confirmation when the wallets and grants have not finished downloading, since a wallet still on its way could be one shared with the known user
       */
      blockedSyncing:
        'आपके वॉलेट अभी भी डाउनलोड हो रहे हैं। इंतज़ार करें जब तक यह पूरा न हो जाए, ताकि इस व्यक्ति के साथ साझा कोई वॉलेट छूट न जाए।',
      /**
       * Shown in place of the confirmation when the session does not trust the device, which cannot see a key rotation through
       */
      blockedUntrusted:
        'आपके वॉलेट को नई कुंजियाँ देने के लिए भरोसेमंद डिवाइस पर सेशन ज़रूरी है। इस व्यक्ति को भूलने के लिए फिर से लॉग इन करें और इस डिवाइस पर भरोसा करें।',
      /**
       * Shown in place of the confirmation when the server cannot be reached, which a key rotation needs
       */
      blockedOffline:
        'आपके वॉलेट को नई कुंजियाँ देने के लिए सर्वर ज़रूरी है। ऑनलाइन वापस आने पर इस व्यक्ति को भूलना फिर से काम करेगा।',
      /**
       * Shown in place of the confirmation when one of the wallets shared with the known user cannot be changed right now, such as one another session is rotating
       */
      blockedUnavailable:
        'इस व्यक्ति के साथ साझा किए गए किसी वॉलेट को अभी बदला नहीं जा सकता। होम पेज पर अपने वॉलेट जाँचें, फिर फिर से कोशिश करें।',
      /**
       * Progress shown while a wallet shared with the known user is given a new key, where the name of the wallet is interpolated as {name}, its place in the list as {current} and the length of the list as {total}
       */
      rotating: '"{name}" को नई कुंजी दी जा रही है, {total} में से {current}',
      /**
       * Progress shown while a wallet the known user shared is removed from this device, where the name of the wallet is interpolated as {name}
       */
      leaving: '"{name}" इस डिवाइस से हटाया जा रहा है',
      /**
       * Progress shown while the known user is removed from the known users, where the name the current user gave them is interpolated as {nickname}
       */
      forgetting: '"{nickname}" को भूला जा रहा है',
      /**
       * Shown beside the progress, where the number of local changes still to upload is interpolated as {count}
       */
      pending: '{count} बदलाव अपलोड होने का इंतज़ार कर रहे हैं',
      /**
       * Title of the error notification shown when a step failed. The modal stays open so the user can try again, which carries on from where it stopped
       */
      failed:
        'इस व्यक्ति को भूलना नहीं हो सका, वे अब भी एक जाना-पहचाना व्यक्ति हैं।',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip:
        'इस व्यक्ति के साथ साझा हर वॉलेट को नई कुंजी दें, फिर उन्हें अपने जाने-पहचाने लोगों से हटाएँ',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'आपका ग्रीटिंग लिंक',
      /**
       * Paragraph of the greeting link modal explaining how to hand the link over
       */
      description:
        'जिस व्यक्ति पर आप भरोसा करते हैं, उनसे यह QR कोड सामने बैठकर स्कैन कराएँ, या नीचे दिया लिंक किसी सुरक्षित चैनल से भेजें।',
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'लिंक कॉपी करें',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'ग्रीटिंग लिंक को क्लिपबोर्ड पर कॉपी करें',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'ग्रीटिंग लिंक कॉपी हो गया',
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
       * Base text in which the content below is interpolated as a link
       */
      base: 'ग्रीटिंग सिर्फ़ उन लोगों से स्वीकार करें जिन्हें आप जानते हैं, और सिर्फ़ सुरक्षित चैनलों से आई हुई। {more}',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'वॉलेट सुरक्षित तरीके से कैसे साझा करें: सुरक्षित चैनल',
    },
    alertUntrustedDevice: {
      /**
       * Body of the notice shown on the settings page when the session does not trust the device, which cannot see the key rotations the password change is followed by through
       *
       * Base text in which the label of the login page's trust checkbox is interpolated as {trust}, and the content below as a link
       */
      base: 'डेटा खोने से बचने के लिए, आप अपना पासवर्ड सिर्फ़ भरोसेमंद डिवाइस से ही बदल सकते हैं। कृपया फिर से लॉग इन करें और "{trust}" चुनें। {more}',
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
      title: 'मुफ़्त ऑफ़लाइन वर्शन के बारे में',
      /**
       * Body of the offline notice
       *
       * Base text in which the two contents below are interpolated as links
       */
      base: 'आप Naito Wallet का ऑफ़लाइन वर्शन इस्तेमाल कर रहे हैं, जो {source} है और हमेशा रहेगा। वॉलेट सिंक और साझा न कर पाने के अलावा कोई भी सुविधा न गायब है, न सीमित। अगर आप रियल-टाइम एंड-टू-एंड एन्क्रिप्टेड सिंक चालू करना चाहते हैं और Naito Wallet बनाने वाले लोगों का साथ देना चाहते हैं, तो {account} के बारे में सोचें!',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments
       *
       * Content interpolated in the string above as a link
       */
      source: 'मुफ़्त और ओपन सोर्स',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      sourceTooltip: 'Naito Wallet के वादे पढ़ें',
      /**
       * Name of the link to the signup page
       *
       * Content interpolated in the base string as a link
       */
      account: 'खाता बनाने',
      /**
       * Tooltip of the link to the signup page
       */
      accountTooltip: 'अपने वॉलेट सिंक और साझा करने के लिए खाता बनाएँ',
    },
    recordSpanPicker: {
      /**
       * Accessible name of the select choosing how much time the list of records covers
       */
      span: 'समयावधि',
      groups: {
        /**
         * Heading of the spans that end now, such as the last 30 days, in the span selector
         */
        durations: 'अवधियाँ',
        /**
         * Heading of the spans that follow the calendar, such as a month, in the span selector
         */
        periods: 'कैलेंडर अवधियाँ',
      },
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
        weeks: 'पिछला {count} हफ़्ता | पिछले {count} हफ़्ते',
        /**
         * Name of a span of months ending now, where how many months it covers is interpolated as {count}. One form per plural form of the language
         */
        months: 'पिछला {count} महीना | पिछले {count} महीने',
        /**
         * Name of a span of years ending now, where how many years it covers is interpolated as {count}. One form per plural form of the language
         */
        years: 'पिछला {count} साल | पिछले {count} साल',
      },
      units: {
        /**
         * Name of the calendar day as a span the list of records can cover
         */
        day: 'दिन',
        /**
         * Name of the calendar week as a span the list of records can cover
         */
        week: 'हफ़्ता',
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
        year: 'साल',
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
          current: 'इस हफ़्ते',
          /**
           * Shown when the list of records covers the week before the current one
           */
          previous: 'पिछले हफ़्ते',
          /**
           * Shown when the list of records covers an earlier week, where how many weeks back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} हफ़्ता पहले | {count} हफ़्ते पहले',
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
          current: 'इस साल',
          /**
           * Shown when the list of records covers the year before the current one
           */
          previous: 'पिछले साल',
          /**
           * Shown when the list of records covers an earlier year, where how many years back it is interpolated as {count}. One form per plural form of the language
           */
          past: '{count} साल पहले | {count} साल पहले',
        },
      },
    },
    accountDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of an account. The name of the account is interpolated as {name}
       */
      title: 'खाता "{name}" मिटाएँ?',
      /**
       * Paragraph of the modal warning that deleting an account also deletes it's records
       */
      deleting: 'इसके लेन-देन और नियोजित भुगतान भी इसके साथ मिट जाते हैं।',
      /**
       * Title of the error notification shown when deleting the account fails
       */
      failed: 'खाता मिटाया नहीं जा सका',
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
    labelDeleteModal: {
      /**
       * Title of the modal to confirm the deletion of a label. The name of the label is interpolated as {name}
       */
      title: 'लेबल "{name}" मिटाएँ?',
      /**
       * Paragraph of the modal warning that deleting a label removes it from records
       */
      deleting:
        'जिन लेन-देन और नियोजित भुगतानों से यह जुड़ा था, उनसे यह हट जाता है।',
      /**
       * Title of the error notification shown when deleting the label fails
       */
      failed: 'लेबल मिटाया नहीं जा सका',
    },
    debtItem: {
      /**
       * What a debt where the user lent money says under the payee's name, where that name is interpolated as {payee}
       */
      lent: '{payee} को मुझे देना है',
      /**
       * What a debt where the user borrowed money says under the payee's name, where that name is interpolated as {payee}
       */
      borrowed: 'मुझे {payee} को देना है',
      /**
       * What a debt that is settled or was closed says under the payee's name
       */
      closed: 'चुकता',
    },
    debtFormModal: {
      /**
       * Placeholder of the payee field of the debt form
       */
      payeePlaceholder: 'राहुल शर्मा',
      /**
       * Placeholder of the description field of the debt form
       */
      descriptionPlaceholder: 'कॉन्सर्ट के टिकट',
      /**
       * Description of the amount field of the debt form, saying which sign means what
       */
      valueDescription:
        'ऋणात्मक राशि का मतलब उधार देना है, धनात्मक राशि का मतलब उधार लेना।',
      /**
       * Title of the error notification shown when storing the debt fails
       */
      failed: 'उधार सहेजा नहीं जा सका',
    },
    debtRecordFormModal: {
      /**
       * Description of the amount field of the form adding a record to a debt, where what would settle the debt is interpolated as {amount}
       */
      valueDescription: '{amount} से यह उधार चुकता हो जाता है।',
      /**
       * Placeholder of the description field of the form adding a record to a debt
       */
      descriptionPlaceholder: 'पहली किस्त',
      /**
       * Title of the error notification shown when storing the record fails
       */
      failed: 'लेन-देन सहेजा नहीं जा सका',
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
