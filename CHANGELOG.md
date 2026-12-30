# Changelog

All notable changes to naito Wallet are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versioning follows [Semantic Versioning](https://semver.org/).

Add entries under `## [Unreleased]` as you work, grouped under `### Added`, `### Changed`, `### Fixed`, `### Removed`, `### Deprecated`, `### Security` or `### Breaking changes in the SDK` — only the categories that apply. The last one lists every change to what `@naito.one/wallet-sdk` exports, such as the client schema. `pnpm release <version>` turns `[Unreleased]` into the new version, as [releasing.md](docs/development/releasing.md) describes, and each version's section becomes its GitHub Release notes.

## [Unreleased]

## [1.4.2] - 2026-12-30

### Added

- The SDK reads the payments of a bank file in CAMT.053, MT940, OFX or QIF, through `@naito.one/wallet-sdk/statement`. It needs no API key, and also runs in a browser

### Changed

- The app from Google Play shows the yearly subscription before the one for 3 months
- Adding time in the web app starts on a year, for a single payment and for a recurring one

## [1.4.1] - 2026-12-29

### Changed

- If the app closed while starting, it offers to try again the next time you open it, instead of saying your device isn't supported

## [1.4.0] - 2026-12-28

### Added

- Part of a record can be moved to another category from its edit form, such as the household items of a supermarket payment. The part becomes a record of its own when you save
- Importing a bank file can use the payee names of your wallet, such as "Migros" for "MIGROS 4471"
- The amount of a record, and the amount you move to another category, can be a calculation, such as 4.5+12 or 12/3, with the result shown next to it
- You can check that the Android APK from GitHub was built from our public source code, as [Checking the APK](https://naito.one/wallet/docs/security-and-privacy#checking-the-apk) explains

### Changed

- Payees that only differ by a store or order number count as the same payee, when picking categories, finding recurring payments, matching planned payments and offering to change the category of a payee's other records
- Your changes reach your other devices faster, especially if you have several wallets

### Fixed

- Changing the category of one payment of a recurring payment found in an import changes it for all of its payments
- Opening a window moves the keyboard and screen reader focus into it, instead of leaving it on the button behind
- Syncing starts right away when you open the app or come back online, instead of sometimes up to a second later
- The web app opens without a network in Firefox
- The API keys and subscription pages say when something isn't available offline, and load it once you are back online
- A device that can't update its local data and holds no wallets can reset it right away, without downloading an empty backup
- The same error no longer piles up on screen when it happens again
- Changing page no longer reloads the app when a new version came out more than an hour ago

## [1.3.1] - 2026-12-27

### Added

- Opening the web app inside Instagram, Facebook or Messenger shows a warning to open it in your browser instead, since what you enter there may be lost
- Budgets and planned payments can be filtered by category and label, and budgets by income or expenses

### Fixed

- Importing a bank file recognises a cash withdrawal written "Retrait", and files it as a transfer out of the wallet
- The export window keeps showing the number of exported records while it closes
- The search box of a list keeps the space you type between two words
- Filtering by income, expenses or transfers recognises every transfer in a wallet with several transfer categories
- Reloading the login or signup page while your session is locked shows the page, without the unlock window over it

## [1.3.0] - 2026-12-25

### Added

- Budgets can roll over. What a period doesn't spend is added to the next one, and what it overspends is taken from it. Setting a new amount starts again from zero. The budget's chart shows both the amount and the total with rollover, and the projections spread the rollover over the period they show
- Records and statistics can show a week, month, quarter, semester or year starting when you choose, such as a month from the 25th, and step back through earlier ones
- Clicking a period of the projected payments chart shows its income and expenses each as one bar across the whole width, split by category and budget.

### Changed

- Pressing the back button exits a sub chart
- Applied consistent style rules based on what a button does
- Changed between checkboxes and switches to be more consistent with style rules

### Fixed

- The mouse's back button closes an open window without also leaving the page
- The API access switch no longer shows as loading when you use the app without an account
- Exporting every wallet shows a list with a button for each, since many browsers do not support downloading multiple files at once
- Use stable alphabetical ordering for everything
- Merging a backup into the wallet it came from no longer copies its debts, planned payments and budgets
- On a phone, tapping a badge, a name, an icon or a disabled button shows its tooltip, such as why the button is disabled
- On a phone, the importer's dropdowns open as a touch-friendly list, like the other dropdowns

### Removed

- Spans such as the last 30 days are gone, since the spans from a chosen day cover them

### Breaking changes in the SDK

- `budgets` has a `rollover` column

## [1.2.0] - 2026-12-24

### Added

- API keys, which allow external programs to interact with naito Wallet. Turn them on under Share
- The naito Wallet SDK, published on npm as `@naito.one/wallet-sdk`. It syncs the wallets of an API key into a local database, end-to-end encrypted. A Node program can then query and write to that database
- Replace a wallet's key manually from its sharing options, when someone it is shared with tells you their password or an API key leaked
- Import bank statements in CAMT.053, MT940, OFX and QIF, along with CAMT.052 and .054, MT942 and QFX, without choosing any column
- A pending payment in a bank statement, or in a spreadsheet's Pending column, is imported as a planned payment, which the booked payment confirms when a later file brings it. When the bank books another amount, the row shows the old amount and waits for you to tick it

### Changed

- The import history remembers the accounts of every file read the same way, not only those of the last one
- Options such as Hide amounts and Trust this device are switches, and checkboxes only ask you to agree to something

### Fixed

- The Android app opens on a new install, instead of loading forever
- Rows imported from now on show as already imported when the same file is imported again in another timezone, instead of as possible duplicates
- An imported payment confirming a planned payment you already validated keeps the category and labels you gave it
- A device that can't update its local data to a new version asks you to download a backup, resets the local data, then restores the wallets that were only on that device, instead of opening on data the app can't read
- The printed cash slip fits on one page in Firefox, shows its address fully in Swiss window envelopes, folds in three equal parts, and hides its transaction ID from light through the envelope

## [1.1.6] - 2026-12-22

### Fixed

- The Android app would not resume correctly after Android froze the app, leaving the QR scanner and payment redirection stuck

## [1.1.5] - 2026-12-22

### Removed

- The warning shown before the first load on devices that might lack memory. Only a device where loading actually failed says it isn't supported

## [1.1.4] - 2026-12-21

### Added

- A warning on devices who probably lack memory for the local database, recommending the web app in Firefox Mobile

### Changed

- The Android and iOS apps open their local database faster the first time

### Fixed

- The Android app shows that the device isn't supported instead of closing when it runs out of memory

## [1.1.3] - 2026-12-21

### Added

- Demo wallets of made-up data, personal or small business, to explore the app with examples

## [1.1.2] - 2026-12-21

### Fixed

- The categories page shows the default categories in your language

## [1.1.1] - 2026-12-21

### Fixed

- A top-up on its way, such as cash sent by post, keeps an expired account from being deleted, and the app shows the later deletion date

## [1.1.0] - 2026-12-20

### Added

- Pay with American Express, Alipay or WeChat Pay
- Automatic top-ups with TWINT or American Express
- The importer finds recurring payments in your file and links them to new planned payments, which you can turn off one by one
- Pick the categories a new wallet starts with: personal, business, or only the ones the app needs
- Import from Board by BudgetBakers, with its business categories, its budgets and the payee of each record
- Import budgets from Wallet by BudgetBakers
- The default categories show in your language until you rename them, and a renamed one can go back to its default name
- Fixing the spelling of a payee on a record or planned payment, or while validating a planned payment, offers to fix it on every other record, planned payment and debt with that payee
- Changing the category while validating a planned payment offers it to the other records of the payee, like editing a record already does
- Add support for Shortcuts Apple Pay automation on iOS
- Transfer money between two of your wallets. Each wallet only sees its own side, and editing or deleting one side offers to update or delete the other

### Changed

- The Android and iOS apps open straight on the overview of your wallet when you own only one and are logged in
- Sharing a wallet nobody has access to yet goes straight to picking who to share it with
- Picking a tab in statistics or import scrolls it to the middle, showing the tabs on either side
- The importer shows its smart options on a step of their own, after the mapping
- Name who a debt was settled with
- The importer links a row to a planned payment of the same payee even when its amount or date is a little off
- A planned payment under Missing takes the category you give one of its records
- Giving a record or a planned payment a category offers it to the records and planned payments of the same payee
- Card and TWINT payments go through Payrexx instead of PostFinance
- Visa and Mastercard are two payment methods to pick from
- End stream without failure when a client leaves before initial sync is complete
- Split UI works better on very small screens

### Fixed

- An unpaid account unlocks as soon as it is paid for on another device, without reloading the app
- Opening a debt, budget or planned payment that no longer exists goes back to its list instead of freezing the app
- Switching a transfer to income or expense leaves the category empty instead of "Transfers", which can't be picked
- On Android, Money Manager's `.mmbak` backups and other files to import can be picked instead of being greyed out
- The selected icon in the bottom menu no longer flashes as a coloured square while the app starts on slower phones
- A field's error message stays inside the field and doesn't cover the trailing icon
- The notice that a language is still under review shows once per language on each device, instead of every time the app opens
- When your account no longer exists or you were logged out, the app no longer also says the wallet or page you were on doesn't exist
- Importing from Wallet by BudgetBakers keeps the payee of planned payments
- Pickers, such as a budget's period or a record's recurrence, don't cut their labels on small screens
- Importing the CSV export of BudgetBakers reads its dates, notes and transfers, and imports expenses as expenses instead of income

### Removed

- PostFinance Pay

## [1.0.3] - 2026-12-17

### Added

- The subscription page says when a Google Play or App Store subscription is cancelled and won't renew

### Fixed

- A subscription bought in a test version of the iPhone app is no longer refused with "Could not complete the purchase"
- A greeting or invite link opened while the app is closed shows its page instead of the home page
- On an iPhone or an iPad, a supported file opened while the app is closed is no longer dropped

## [1.0.2] - 2026-12-17

### Changed

- Forms no longer focus their first field when they open, so the keyboard only opens once you tap a field
- The menu opens and closes smoothly on slower phones
- On an iPhone or an iPad, greeting, invite links and supported files open in the app

### Fixed

- On an iPhone or an iPad, a dialog moves above the keyboard instead of staying behind it, such as while searching a list
- A scroll that starts on a dropdown, such as the recurrence of a record, no longer opens it on an iPhone or an iPad
- On an iPad, the side menu no longer runs under the status bar and the home indicator
- Editing a label, a category or an account whose colour comes from its name no longer shows that colour as a custom one, so renaming it changes its colour again
- On an iPhone or an iPad, the app no longer logs you out when the phone runs low on space

## [1.0.1] - 2026-12-17

### Fixed

- Typing the code of a currency missing from the list, such as CZK, now picks it, instead of asking to create it as a custom currency and then saying it already exists

## [1.0.0] - 2026-12-15

naito Wallet first public release
