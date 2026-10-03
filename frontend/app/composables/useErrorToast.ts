/**
 * Show an error to the user and log it
 */
export default function useErrorToast() {
  const toast = useToast()

  return function failed(title: string, e: unknown) {
    console.error(title, e)
    toast.add({
      title,
      // TODO: i18n api error messages
      description: String(e),
      color: 'error',
      icon: 'i-material-symbols-error-outline-rounded',
    })
  }
}
