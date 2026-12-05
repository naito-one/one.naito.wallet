import { statusBarBackground } from '~/lib/systemBars'

/**
 * Keep the icons of the phone's status bar and navigation bar readable on the app's colour mode, which the user can set apart from the system's
 */
export default defineNuxtPlugin(() => {
  if (!import.meta.native) return
  const colorMode = useColorMode()
  // imported here, so the web app never downloads it. not awaited, so it doesn't delay the app's start
  void import('@capacitor/core').then(
    ({ SystemBars, SystemBarsStyle, SystemBarType }) =>
      watchEffect(() => {
        const background = colorMode.value === 'dark' ? 'dark' : 'light'
        // `Dark` is the style for a dark background, with light icons
        const styleOn = (color: 'dark' | 'light') =>
          color === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light
        void SystemBars.setStyle({
          style: styleOn(background),
          bar: SystemBarType.NavigationBar,
        })
        void SystemBars.setStyle({
          style: styleOn(statusBarBackground.value ?? background),
          bar: SystemBarType.StatusBar,
        })
      }),
  )
})
