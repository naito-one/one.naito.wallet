export default {
  nuxtSiteConfig: {
    /**
     * Brand name, do not translate
     */
    name: 'Naito Wallet',
    /**
     * Used as site description and as tagline on the login/signup/home pages
     */
    description: 'ローカルファースト・E2EE の個人向け家計管理アプリ',
  },
  validation: {
    /**
     * Generic message for validating a nonempty field
     */
    nonempty: '空にはできません',
    /**
     * Generic message for validating a boolean field that must be true
     */
    mustCheck: 'チェックが必要です',
  },
  general: {
    /**
     * Label of the accessibility settings section
     */
    accessibility: 'アクセシビリティ',
    /**
     * Label of the language selector
     */
    language: '言語',
    /**
     * Label of the theme selector
     */
    theme: 'テーマ',
    /**
     * Label of every button that logs out: the header button, the confirmation button of the logout modal and the button of the unlock modal
     *
     * Logging out clears all local data for untrusted sessions, ends the session and redirects to the login page
     */
    logout: 'ログアウト',
    /**
     * Aria Label of the header login button that redirects to the login page
     */
    login: 'ログイン',
    /**
     * Label of the button that closes a modal without doing anything
     */
    cancel: 'キャンセル',
    /**
     * Label of the button that closes a modal showing information, where there is nothing to cancel
     */
    close: '閉じる',
    /**
     * Label of every button that shares a wallet with a known user: the tooltip of the home page button that opens the share modal and the submit button of that modal
     */
    share: '共有',
    /**
     * Label of every button that takes the access of a known user away: the one in the list of people a wallet is shared with and the confirmation button of the revoke modal
     */
    revoke: '取り消す',
    /**
     * Label of every button that deletes a wallet the current user owns, for everyone it was shared with: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    delete: '削除',
    /**
     * Label of every button that removes the current user's own access to a wallet somebody else owns: the tooltip of the home page button, the label of that action in its overflow menu, and the confirmation button of the delete modal
     */
    leave: '退出',
    /**
     * Label of every button that removes a known user: the tooltip of the share page button and the confirmation button of the forget modal
     */
    forget: '忘れる',
    accessLevel: {
      /**
       * Access level that lets a known user read a wallet without changing it, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      read: '閲覧できる',
      /**
       * Access level that lets a known user change a wallet, shown in the list of people a wallet is shared with and as an option of the access level selector
       */
      write: '編集できる',
    },
  },
  pages: {
    login: {
      /**
       * Shown above the login form and as label of the form submit button
       */
      login: 'ログイン',
      form: {
        /**
         * Label of the username field in the login and signup forms
         */
        username: 'ユーザー名',
        /**
         * Label of the password field in the login and signup forms
         */
        password: 'パスワード',
        /**
         * Label of the checkbox to enable trusting the device
         */
        trust: 'このデバイスを信頼する',
      },
      /**
       * Label of the password forgotten button. Ends with a sad ASCII smiley
       */
      passwordForgotten: 'パスワードを忘れました :(',
      /**
       * Label of the button that links to the signup page from the login page
       */
      createAccount: 'アカウントを作成',
      /**
       * Label of the button that links to the home page without logging in
       */
      noAccount: 'アカウントなしでオフラインで使う',
    },
    signup: {
      /**
       * Shown above the signup form and as a label of the form submit button
       */
      signup: '新規登録',
      form: {
        /**
         * Label of the password confirmation field in the signup form
         */
        confirmPassword: 'パスワードの確認',
        /**
         * Label of the button to generate another username in the signup form
         */
        generate: '別の名前を生成',
        /**
         * Placeholder for the username field while waiting for a username to be generated in the signup form
         */
        generating: '生成中...',
        readManual: {
          /**
           * Label of the checkbox to confirm the user read the Naito Wallet user manual in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: '{manual}を読み、パスワードを忘れた場合の影響を理解しました',
          /**
           * Name of the link to the Naito Wallet user manual in the signup form
           *
           * Content interpolated in the string above as a link
           */
          manual: 'マニュアル',
          /**
           * Tooltip of the link to the Naito Wallet user manual in the signup form
           */
          manualTooltip: 'Naito Wallet のマニュアルを読む',
        },
        stayInformed: {
          /**
           * Label of the checkbox to confirm the user takes responsability to stay informed in the signup form
           *
           * Base text in which the content below is interpolated as a link
           */
          base: 'Naito One が法的な更新についてアカウント経由で連絡できないことを理解し、{channels}のいずれかで自ら最新情報を確認する責任を負います',
          /**
           * Name of the link to the page listing public channels of Naito Wallet in the signup form
           *
           * Content interpolated in the string above as a link
           */
          channels: '公開チャンネル',
          /**
           * Tooltip of the link to the page listing public channels of Naito Wallet in the signup form
           */
          channelsTooltip: 'Naito Wallet の法的・製品の更新を追う方法を見る',
        },
      },
      /**
       * Label of the button that links to the login page from the signup page
       */
      withAccount: '既存のアカウントを使う',
    },
    index: {
      /**
       * Title of the page, shown as tooltip in the nav
       */
      index: 'ホーム',
      /**
       * Label of the button to create a new wallet on the home page
       */
      create: 'ウォレットを作成',
      /**
       * Tooltip of the button to create a new wallet on the home page
       */
      createTooltip: '自分だけが読める空のウォレットを作成します',
      /**
       * Placeholder name of a wallet shared with the current user that they can't open yet, so its real name is unknown
       */
      sharedWallet: '共有されたウォレット',
      /**
       * Name given to the copy a fork creates, where the name of the wallet it was copied from is interpolated as {name}
       */
      forkName: '{name}（コピー）',
      /**
       * Title of the error notification shown when a wallet could not be copied
       */
      forkFailed: '複製に失敗しました',
    },
    share: {
      /**
       * Title of the page, shown as tooltip in the nav
       */
      share: '共有',
      greetingLink: {
        /**
         * Heading of the section that creates a greeting link
         */
        title: 'あなたのあいさつリンク',
        /**
         * Shown under the heading of the section that creates a greeting link
         */
        description:
          '共有できるリンクを作成すると、ほかの人があなたの身元を確認し、ウォレットを共有できます',
        /**
         * Label of the field naming the nickname a greeting link introduces the current user under
         */
        nickname: 'ニックネーム',
        /**
         * Label of the button that creates a greeting link
         */
        create: 'リンクを取得',
        /**
         * Tooltip of the button that open the modal containing the greeting link and a QR code
         */
        createTooltip:
          'このニックネームであなたを紹介するリンクと QR コードを作成します',
      },
      knownUsers: {
        /**
         * Heading of the section listing the known users
         */
        title: '確認済みのユーザー',
        /**
         * Shown under the heading of the section listing the known users
         */
        description: '身元をすでに確認したユーザー',
        /**
         * Shown instead of the list of known users when the current user has verified nobody yet
         */
        empty:
          'まだ誰もいません。相手のあいさつリンクを開いて追加するか、下の QR コードを読み取ってください。',
        /**
         * Label of the button that reads a greeting link from a QR code
         */
        scan: 'QR コードからユーザーを追加',
        /**
         * Tooltip of the button that reads a greeting link from a QR code
         */
        scanTooltip:
          'カメラを開いて、その場にいる相手のあいさつ QR コードを読み取ります',
      },
    },
    greeting: {
      /**
       * Title of the page that opens when a user shares a greeting link with you
       */
      greeting: 'あいさつ',
      /**
       * Shown under the title when the greeting link introduces the keys the current user already verified, so there is nothing left to do
       */
      alreadyKnown: 'このユーザーはすでに確認済みです',
      /**
       * Shown under the title when the greeting link introduces someone the current user has never verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducing: 'あるユーザーが「{nickname}」として自己紹介しています',
      /**
       * Shown under the title when the greeting link introduces new keys of someone the current user already verified, where the nickname the link carries is interpolated as {nickname}
       */
      introducingKnown:
        'すでに確認したユーザーが「{nickname}」として自己紹介しています',
      /**
       * Shown under the title when the greeting link cannot be read
       */
      damaged: 'このあいさつリンクは不完全か壊れています',
      /**
       * Shown above the known user entry the current user already holds for whoever the greeting link introduces
       */
      previous: '同じユーザーの以前の登録',
      /**
       * Label of the field naming the known user, shown when the current user has no entry for them yet
       */
      nickname: '相手に付けるニックネーム',
      /**
       * Label of the field naming the known user, shown when the current user already has an entry for them
       */
      newNickname: '相手に付ける新しいニックネーム',
      /**
       * Label of the button that stores a new known user
       */
      add: '確認済みのユーザーに追加',
      /**
       * Tooltip of the button that stores a new known user
       */
      addTooltip: 'このユーザーを確認して、確認済みのユーザーに追加します',
      /**
       * Label of the button that replaces the known user entry the current user already holds
       */
      update: '登録を更新',
      /**
       * Tooltip of the button that replaces the known user entry the current user already holds
       */
      updateTooltip: 'このユーザーの新しい鍵を確認して、登録を置き換えます',
      /**
       * Label of the button that returns to the share page
       */
      back: '戻る',
      /**
       * Title of the notification shown once a known user is stored
       */
      verified: 'ユーザーを確認しました',
      /**
       * Body of the notification shown once a known user is stored, where the name the current user gave them is interpolated as {nickname}, the version of their verified keys as {version} and the date they were verified on as {verifiedAt}. Version number should be prefixed with "v"
       */
      verifiedDescription:
        'ニックネーム：「{nickname}」（v{version}）（{verifiedAt}）',
      /**
       * Title of the error notification shown when the known user could not be stored
       */
      failed: '確認に失敗しました',
    },
  },
  components: {
    logoutModal: {
      /**
       * Title of the modal asking the user to confirm logging out
       */
      title: 'ログアウトしますか？',
      /**
       * Paragraph of the logout modal explaining that logging out deletes the local data
       */
      warning:
        'ログアウトすると、このデバイスからすべてのウォレット、取引、未送信の変更が削除されます。次回ログインしたときに利用できるのは、サーバーに同期済みの内容だけです。',
      /**
       * Paragraph of the logout modal shown while a wallet is getting a new key on this device
       */
      rotating:
        'このデバイスでウォレットが新しい鍵を受け取っている最中です。いまログアウトすると、そのウォレットは壊れます。復元できるのは、そのウォレットの完全なコピーがある別の信頼済みデバイスがある場合だけです。',
      /**
       * Paragraph of the logout modal shown when changes are still waiting to be uploaded
       *
       * The number of changes is interpolated as {count}. Branches are separated by pipes, one per plural form of the language, in the order its rule in i18n.config.ts returns them
       */
      pending:
        'まだアップロードされていない変更が {count} 件あり、失われます。',
    },
    walletEntry: {
      status: {
        /**
         * Shown under the name of a wallet whose key is being replaced by this device right now
         */
        rotatingHere: '鍵を更新しています...',
        /**
         * Shown under the name of a wallet whose key replacement was interrupted and waits to be continued on this device
         */
        stuck: '鍵の更新が中断されました',
        /**
         * Shown under the name of a wallet the current user cannot open anymore, either because its owner took their access away or because the owner left the wallet
         */
        revoked: 'このウォレットへのアクセス権はもうありません',
        /**
         * Shown under the name of a wallet whose key is being replaced by its owner on another device
         */
        rotating: '別のデバイスで鍵を更新しています...',
        /**
         * Shown under the name of a wallet someone shared with the current user who the current user hasn't verified, or no longer has among their known users. Usually under a placeholder name, since neither the wallet's name nor who shared it can be shown
         */
        unverified:
          'まだ確認していない相手から共有されました。相手のあいさつリンクを開くと使えます',
        /**
         * Shown under the name of a wallet whose sharer changed their keys, such as by changing their password. The current user may still be able to read it, under the key of the grant it replaces, but changes to it wait until they verify the sharer again
         */
        unverifiedKnown:
          '共有した相手の鍵が変わりました。新しいあいさつリンクで相手の身元をもう一度確認すると、このウォレットを使えます',
        /**
         * Shown under the name of a wallet whose key the current user cannot unwrap, because their own keys changed since it was shared with them
         */
        unreadable:
          '共有した相手にあいさつリンクをもう一度送り、あなたの新しい身元を確認してもらってください',
      },
      actions: {
        /**
         * Tooltip of the link that opens a wallet
         */
        open: 'このウォレットを開く',
        /**
         * Tooltip of the link of a wallet shared with the current user that they cannot open
         */
        openUnopened: 'このウォレットは開けません',
        /**
         * Tooltip of the button that continues a key rotation an ended session left behind
         */
        continueRotation: '鍵の更新を続ける',
        /**
         * Tooltip of the button that opens the modal to rename a wallet
         */
        rename: '名前を変更',
        /**
         * Tooltip of the button that copies a wallet into a new one, shared with no one, and the label of that action in the overflow menu
         */
        fork: '複製',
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
      title: 'ウォレットを作成',
      /**
       * Label of the wallet name field, in the modals that create and rename a wallet
       */
      name: '名前',
      /**
       * Label of the button that submits the wallet creation form
       */
      create: '作成',
      /**
       * Title of the error notification shown when the wallet could not be created
       */
      failed: 'ウォレットの作成に失敗しました',
    },
    walletEditModal: {
      /**
       * Title of the modal that renames a wallet
       */
      title: 'ウォレットの名前を変更',
      /**
       * Label of the button that submits the wallet rename form
       */
      save: '保存',
      /**
       * Title of the error notification shown when the wallet could not be renamed
       */
      failed: 'ウォレットの名前変更に失敗しました',
    },
    walletShareModal: {
      /**
       * Title of the modal that shares a wallet with a known user, where the name of the wallet is interpolated as {name}
       */
      title: '{name}を共有',
      /**
       * Placeholder of the selector naming the known user to share the wallet with
       */
      peer: '確認済みのユーザー',
      /**
       * Option of the known user selector, where the name the current user gave the known user is interpolated as {nickname} and the version of their verified keys as {version}
       */
      peerOption: '{nickname}（バージョン {version}）',
      /**
       * Shown instead of the sharing form when the current user has no known user to share the wallet with
       */
      noPeers:
        'まず、相手のあいさつリンクで確認済みのユーザーに追加してください。',
      /**
       * Tooltip of the button that submits the sharing form
       */
      shareTooltip:
        'このユーザーに、選んだ権限でウォレットへのアクセスを与えます',
      /**
       * Tooltip of the button that takes the access of a known user away
       */
      revokeTooltip: 'このユーザーのウォレットへのアクセス権を取り消します',
      /**
       * Title of the error notification shown when the wallet could not be shared
       */
      failed: '共有に失敗しました',
    },
    walletDeleteModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm deleting it
       */
      titleDelete: 'ウォレットを削除',
      /**
       * Title of the modal asking a user to confirm giving up their own access to a wallet somebody else owns
       */
      titleLeave: 'ウォレットから退出',
      /**
       * Paragraph of the delete modal shown to the owner of the wallet, where the name of the wallet is interpolated as {name}
       */
      deleting: '「{name}」を削除すると、中身ごとこのデバイスから消えます。',
      /**
       * Paragraph of the delete modal shown to the owner of a wallet they shared with somebody
       */
      shared:
        '共有していた全員もそれを失い、あなたの変更を受け取らなくなります。すでに自分のデバイスにコピーを持っている人は、それを残すことを選べますし、それはどうにもできません。',
      /**
       * Paragraph of the delete modal shown to a user who does not own the wallet, where the name of the wallet is interpolated as {name}
       */
      leaving:
        'あなたは「{name}」への自分のアクセス権だけを外します。所有者はそれを保持し、またあなたに共有できます。',
      /**
       * Tooltip of the button that confirms deleting the wallet
       */
      deleteTooltip: '共有している全員のためにこのウォレットを削除します',
      /**
       * Tooltip of the button that confirms giving up the current user's own access to the wallet
       */
      leaveTooltip: 'このウォレットへの自分のアクセス権を外します',
      /**
       * Title of the error notification shown when the wallet could not be deleted or left
       */
      failed: '削除に失敗しました',
    },
    walletRevokeModal: {
      /**
       * Title of the modal asking the owner of a wallet to confirm taking access away from the known users they unchecked
       */
      title: 'アクセス権を取り消す',
      /**
       * Paragraph of the revoke modal explaining what unchecking someone does, where the name of the wallet is interpolated as {name}
       */
      warning:
        'チェックを外した人は{name}へのアクセス権を失い、このウォレットは新しい鍵を受け取ります。相手はすでにデバイスにあるコピーを保持し、以降の変更は受け取りません。',
      /**
       * Paragraph of the revoke modal asking the owner to check the version of everyone who keeps access, since this is where the server could replay an old known user as the latest version of a peer
       */
      verify:
        'アクセス権を保つ人全員のバージョンと確認日を確かめてください。あなたが確認したバージョンでない人がいる場合は、取り消しをやめ、あいさつリンクでもう一度確認してから進めてください。',
      /**
       * Shown under the name of each known user in the revoke modal, where the version of their verified keys is interpolated as {version} and the date they were verified on as {verifiedAt}
       */
      verified: 'バージョン {version}、{verifiedAt} に確認',
      /**
       * Shown in place of the version or the verification date of a known user the current user no longer has
       */
      unknown: '?',
      /**
       * Tooltip of the button that confirms taking access away
       */
      revokeTooltip: 'チェックを外した全員のアクセス権を取り消します',
      /**
       * Title of the error notification shown when the access could not be taken away
       */
      failed: '取り消しに失敗しました',
    },
    walletContinueRotationModal: {
      /**
       * Title of the modal asking the user to confirm continuing a key rotation an ended session left behind
       */
      title: '鍵の更新を続けますか？',
      /**
       * Paragraph of the continue rotation modal explaining what continuing here does, where the name of the wallet is interpolated as {name}
       */
      warning:
        '{name}の鍵の更新は、このデバイスで、すでに終了したセッションによって始められ、そのデータがここに残っています。このデバイスで始めた場合にかぎり続けてください。いま別のデバイスが更新している場合、ここで続けるとその更新が止まります。',
      /**
       * Label of the button that confirms continuing the key rotation
       */
      continue: '続ける',
      /**
       * Tooltip of the button that confirms continuing the key rotation
       */
      continueTooltip: 'このデバイスで鍵の更新を続けます',
      /**
       * Title of the error notification shown when the key rotation could not be continued
       */
      failed: '鍵の更新の再開に失敗しました',
    },
    shareKnownUser: {
      /**
       * Shown under the name of a known user whose keys changed since the current user verified them
       */
      stale: '前回の確認からこのユーザーの身元が変わりました',
    },
    shareForgetModal: {
      /**
       * Title of the modal asking the user to confirm removing a known user
       */
      title: 'このユーザーを忘れますか？',
      /**
       * Paragraph of the forget modal, where the name the current user gave the known user is interpolated as {nickname}
       */
      warning:
        '「{nickname}」を忘れると、確認済みのユーザーから外れます。相手とウォレットを共有できなくなり、相手が共有したウォレットも使えなくなります。新しいあいさつリンクでもう一度確認するまで、この状態が続きます。',
      /**
       * Tooltip of the button that confirms removing the known user
       */
      forgetTooltip: 'このユーザーを確認済みのユーザーから外します',
    },
    shareGreetingModal: {
      /**
       * Title of the modal showing a greeting link that was just created
       */
      title: 'あなたのあいさつリンク',
      /**
       * Paragraph of the greeting link modal explaining how to hand the link over
       */
      description:
        '信頼する相手に、この QR コードを直接読み取ってもらうか、下のリンクを安全な経路で送ってください。',
      /**
       * Label of the button that copies the greeting link to the clipboard
       */
      copy: 'リンクをコピー',
      /**
       * Tooltip of the button that copies the greeting link to the clipboard
       */
      copyTooltip: 'あいさつリンクをクリップボードにコピーします',
      /**
       * Title of the notification shown once the greeting link is on the clipboard
       */
      copied: 'あいさつリンクをコピーしました',
    },
    navLogin: {
      /**
       * Tooltip of the header button that redirects to the login page
       */
      tooltip: 'アカウントにログインします',
    },
    navLogout: {
      /**
       * Tooltip of the header button that logs out, which opens a confirmation modal
       */
      tooltip: 'このデバイスでアカウントからログアウトします',
    },
    settingsAccessibilityVertical: {
      /**
       * Tooltip of the header button that opens the accessibility settings that allow changing the language and the theme
       */
      tooltip: '言語とテーマを変更します',
    },
    alertSecureChannel: {
      /**
       * Body of the notice shown on the greeting page
       *
       * Base text in which the content below is interpolated as a link
       */
      base: 'あいさつは、知っている相手から安全な経路で届いたものだけを受け入れてください。{more}',
      /**
       * Name of the link to the page explaining what a secure channel is
       *
       * Content interpolated in the string above as a link
       */
      more: '詳しく見る',
      /**
       * Tooltip of the link to the Naito Wallet documentation about sharing safely, section about secure channels
       *
       * Check official documentation name in the corresponding language
       */
      moreTooltip: 'ウォレットを安全に共有する方法：安全な経路',
    },
    alertUsingOffline: {
      /**
       * Title of the notice shown on the home page when the app is used without an account
       */
      title: '無料オフライン版について',
      /**
       * Body of the offline notice
       *
       * Base text in which the two contents below are interpolated as links
       */
      base: 'あなたは Naito Wallet のオフライン版を使っています。これは{source}であり、これからもずっとそうです。ウォレットを同期・共有できない点を除けば、足りない機能も制限された機能もありません。エンドツーエンド暗号化のリアルタイム同期を使い、Naito Wallet を作る人たちを支えたい場合は、{account}をご検討ください。',
      /**
       * Name of the link to the page explaining Naito Wallet's commitments
       *
       * Content interpolated in the string above as a link
       */
      source: '無料でオープンソース',
      /**
       * Tooltip of the link to the Naito Wallet documentation about commitments
       */
      sourceTooltip: 'Naito Wallet のコミットメントを読む',
      /**
       * Name of the link to the signup page
       *
       * Content interpolated in the base string as a link
       */
      account: 'アカウントの作成',
      /**
       * Tooltip of the link to the signup page
       */
      accountTooltip: 'アカウントを作成して、ウォレットを同期・共有します',
    },
    unlockModal: {
      /**
       * Title of the modal asking the user for their password to unlock their session
       *
       * The username is interpolated as {username}
       */
      title: 'ユーザー「{username}」のロックを解除',
      /**
       * Label of the button that submits the unlock form
       */
      unlock: 'ロック解除',
      /**
       * Title of the error notification shown when the password does not unlock the session
       */
      failed: 'ロック解除に失敗しました',
    },
  },
} as const
