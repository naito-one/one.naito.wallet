import { statusBarBackground } from '~/lib/systemBars'
import {
  adjustBackgroundColor,
  getControlColors,
  noOpenAutoFocus,
  useBlackText,
} from '~/utils'
import type { FormState } from './state'
import type { FormAccounts } from './useAccounts'

/**
 * Colours of the top of the form, from the colour of its account
 */
export function useFormColors(
  open: Ref<boolean>,
  fullscreen: Ref<boolean>,
  state: FormState,
  accounts: FormAccounts,
) {
  // defaults to the same color as the transfers category
  const accentColor = computed(
    () => accounts.accountsById.get(state.accountId)?.color || '#206270',
  )

  const background = computed(() =>
    adjustBackgroundColor(accentColor.value, 0.15, 0.25),
  )

  const controls = computed(() => getControlColors(background.value, 0.05, 2))

  // the background of the modal body reads --overscroll-top from the content element. The type of the content prop has no `style`, but Vue still sets it on that element
  const modalContent = computed(
    () =>
      ({
        ...noOpenAutoFocus,
        style: { '--overscroll-top': controls.value.darker },
      }) as typeof noOpenAutoFocus,
  )

  const blackText = computed(() => useBlackText(background.value))

  // fullscreen, the coloured top of the form runs under the status bar
  watchEffect(() => {
    statusBarBackground.value =
      open.value && fullscreen.value
        ? blackText.value
          ? 'light'
          : 'dark'
        : null
  })
  onScopeDispose(() => {
    statusBarBackground.value = null
  })

  return reactive({ background, controls, modalContent, blackText })
}
