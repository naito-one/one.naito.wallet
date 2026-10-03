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
     * Label of every button that deletes a wallet the current user owns, for everyone it was shared with: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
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
      withAccount: 'मौजूदा खाते का इस्तेमाल करें',
    },
    index: {
      /**
       * Title of the page, shown as tooltip in the nav
       */
      index: 'होम',
      /**
       * Label of the button to create a new wallet on the home page
       */
      create: 'वॉलेट बनाएँ',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: 'एक खाली वॉलेट बनाएँ, जिसे सिर्फ़ आप पढ़ सकें',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: 'साझा वॉलेट',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name} (कॉपी)',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: 'कॉपी नहीं बन सकी',
    },
    share: {
      /**
       * Title of the page, shown as tooltip in the nav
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
       * Label of the button that returns to the share page
       */
      back: 'वापस जाएँ',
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
         * Tooltip and aria label of the button that opens the menu holding the actions a narrow screen has no room for
         */
        more: 'More actions',
      },
    },
    walletCreateModal: {
      /**
       * Title of the modal that creates a wallet
       */
      title: 'वॉलेट बनाएँ',
      /**
       * Label of the wallet name field, in the modals that create and rename a wallet
       */
      name: 'नाम',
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
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: '{name} साझा करें',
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
        'जिस किसी का भी निशान आप हटाएँगे, वह {name} तक पहुँच खो देगा, और इसे नई कुंजी मिलेगी। उनके डिवाइस पर पहले से मौजूद कॉपी उनके पास रहती है, पर उन्हें कोई नया बदलाव नहीं मिलता।',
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
        '{name} की कुंजी बदलना इस डिवाइस पर एक ऐसे सेशन ने शुरू किया था जो अब ख़त्म हो चुका है, और उसका डेटा यहीं इंतज़ार कर रहा है। जारी सिर्फ़ तभी रखें जब आपने इसे इस डिवाइस पर शुरू किया था। अगर कोई दूसरा डिवाइस अभी कुंजी बदल रहा है, तो यहाँ जारी रखने से वह काम अटक जाएगा।',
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
        '"{nickname}" को भूलने पर वे आपके जाने-पहचाने लोगों से हट जाते हैं। आप उनके साथ वॉलेट साझा नहीं कर सकते, और उन्होंने जो वॉलेट आपके साथ साझा किए हैं वे इस्तेमाल लायक नहीं रहते, जब तक आप नए ग्रीटिंग लिंक से उनकी फिर से पुष्टि न करें।',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip: 'इस व्यक्ति को अपने जाने-पहचाने लोगों से हटाएँ',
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
       * Name of the link to the page explaining what a secure channel is
       *
       * Content interpolated in the string above as a link
       */
      more: 'और जानें',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'वॉलेट सुरक्षित तरीके से कैसे साझा करें: सुरक्षित चैनल',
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
