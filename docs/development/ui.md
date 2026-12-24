# Interface rules

The conventions every screen of the frontend follows.

- **Icon Bundle.** Every icon the interface uses is manually listed in `nuxt.config.ts`'s `icon.clientBundle.icons`. The icons a category can take come from `frontend/modules/categoryIcons.ts`.
- **An icon-only control goes through `IconButton` or `IconLink`.** They wrap a `UButton` or a `ULink` in a `UTooltip` and give both the tooltip and the accessible name from one `label` prop, so the two can never drift apart.
- **A choice from a list goes through `ItemPicker`, `TouchSelect` or `MenuSelect`.** `ItemPicker` is for a list worth searching, picking several or creating in, and opens as a modal on a small screen. `TouchSelect` is a `USelect` for a plain list of options, and `MenuSelect` a button opening one, such as a setting; both open like a native select on a touch screen. Neither focuses a field on its own, so the keyboard only opens when the user taps one.
- **A checkbox accepts, a switch sets an option.** A `UCheckbox` is only for agreeing to something, such as the terms or a warning; a setting that turns something on or off is a `USwitch`.
- **A neutral button's variant says what it does.** Only neutral buttons follow this rule; other colours pick their variant case by case.
  - `soft` opens a page or a modal, including a Cancel or Close that asks for confirmation first.
  - `subtle` acts at once, without confirmation and without navigating, such as creating the demo wallets, "Show tips again", or a Cancel or Close that just closes its modal.
  - `outline` opens a picker, a menu or a popover. Nuxt UI fills it with `bg-default`, so it stays opaque over other content.
  - `ghost` is only for icon buttons over a filled area, such as the actions at the end of a list row.
- **Every overlay the user can dismiss calls `useModalHistory` with its `open` ref**, so the back button closes it instead of leaving the page. That covers each `UModal` and the mobile sidebar, but not popovers.
- **Every element that has a tooltip and no click action shows the tooltip on touch.**
- **Text smaller than standard (16px, md) is only used in very specific cases**, eEvery badge, button, chip, including inside alerts and toats, use standard font sizes by default.
