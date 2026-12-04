/**
 * Keep the icons of the phone's status bar and navigation bar readable on the app's colour mode, which the user can set apart from the system's
 */
export default defineNuxtPlugin(() => {
  if (!import.meta.native) return
  const colorMode = useColorMode()
  // imported here, so the web app never downloads it. not awaited, so it doesn't delay the app's start
  void import('@capacitor/core').then(({ SystemBars, SystemBarsStyle }) =>
    watchEffect(() => {
      void SystemBars.setStyle({
        style:
          colorMode.value === 'dark'
            ? SystemBarsStyle.Dark
            : SystemBarsStyle.Light,
      })
    }),
  )
})
