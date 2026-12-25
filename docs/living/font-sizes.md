# Font sizes

Where the decision on the interface's font sizes stands. Text keeps its current size until the rule is settled, then the rule moves to [ui.md](../development/ui.md) and this file goes.

## The draft rule

> Text smaller than standard (16px, md) is only used in very specific cases. Every badge, button and chip, including inside alerts and toasts, uses the standard font size by default.

It is not clear enough to apply. Still open:

- Which paragraphs may be smaller than 16px, such as a field's hint, a chart's legend or a tooltip.
- Whether badges, chips and small buttons always take 16px, or keep a smaller size in some places, such as a badge inside a list row or a counter on an icon.

## What breaks the draft today

Found by an audit on 2026-12-25. Line numbers drift, so search for the component in the file.

The theme, in `frontend/app/app.config.ts`:

- `badge`: Nuxt UI's `md` size is `text-xs` and `lg` is `text-sm`, with no override, so every badge is smaller than 16px.
- `toast`: the title and description keep Nuxt UI's `text-sm`, where `alert` overrides them to `text-base`.
- `tooltip`: the content is `text-sm`.
- `chip`: `size="3xl"`, used by `CountChip.vue` and `planned/Item.vue`, draws 12px text.

Badges with a small size of their own: `share/KnownUser.vue` (`sm`, twice), and `lg` in `deposit/Entry.vue`, `apiKey/WalletBadge.vue`, `planned/Item.vue`, `label/Badge.vue`, `wallet/Entry.vue` (twice), `budget/Item.vue` and `import/Mapping.vue`.

Buttons at `xs` or `sm`: `TipHost.vue` (×, "Turn off tips", Back, Next), `ColorInput.vue`, `CopyButton.vue` (every copy button), `FilterBar.vue`, `budget/FormModal.vue`, `category/FormModal.vue`, `pages/signup.vue`, `record/Shares.vue`, the weekdays of `record/RecurrenceModal.vue` (`text-sm`), the rate search in `record/form/Amounts.vue`, and the breadcrumbs of `statistics/Expenses.vue` and `statistics/Projections.vue`.

Body text at `text-sm`, or `text-xs` where marked, in `frontend/app/`:

- components: `CurrencyModal`, `ItemPicker` (one `xs`), `PendingUploads`, `SelectModal`, `TipHost` (body, learn-more link, `xs` step counter), `apiKey/CreateModal`, `budget/Item`, `category/FormModal`, `category/IconPicker`, `debt/Item`, `deposit/InstructionsModal`, `import/Check`, `import/Columns` (the whole table), `import/DropzoneNote`, `import/Mapping`, `import/RecurringRow`, `import/Rows`, `import/Smart`, `label/Picker`, `overview/Accounts`, `payment/UnfiledModal`, `planned/Item`, `record/Item`, `record/Shares`, `record/form/Debt`, `record/form/Sides`, `settings/ApplePay`, `settings/BackupModal`, `subscription/Offer`, `subscription/StoreOffer`, `wallet/CreateModal`, `wallet/ExportModal`
- statistics: `Balance`, `CashFlow`, `Change`, `Expenses`, `Figure`, `Projections`, `Reports`
- `layouts/wallet.vue` (`xs`), and the pages `paywall`, `share/api`, `subscription`, `wallets/[walletId]/categories`, `wallets/[walletId]/import`, `wallets/[walletId]/planned/index`

The audit only read classes written in templates, not classes built in scripts.

## Checking the result

Many of these sites only show in a given state, such as an import halfway through or a wallet shared with someone. Once the rule is settled, the change should come with screenshots of each site in context, or with the list of screens and states to open, so every site gets checked.
