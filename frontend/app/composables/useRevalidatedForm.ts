import type { Form } from '@nuxt/ui'

/**
 * Get the `UForm` whose template ref is `form`, and keep its errors up to date with the rules that depend on other fields
 *
 * The form validates a field only when the user edits that field. So an error caused by another field, such as the description a recurring record requires, would stay after the user switches back to one-time. We validate the fields showing an error again whenever the state changes
 *
 * We validate after the render, since the form reads its `schema` prop, which only takes the schema computed from the new state once the parent has rendered
 */
export default function useRevalidatedForm(state: object) {
  const form = useTemplateRef<Form<any>>('form')
  watch(
    state,
    async () => {
      const names = (form.value?.getErrors() ?? []).flatMap((error) =>
        error.name ? [error.name] : [],
      )
      if (names.length > 0) {
        await form.value!.validate({ name: names, silent: true })
      }
    },
    { deep: true, flush: 'post' },
  )
  return form
}
