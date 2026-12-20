import { insertLabels, type NewLabel } from '~/lib/labels'
import type { LocalTx } from '~/sync/store'
import { nameColor } from '~/utils'
import type { FormState, RecordFormProps } from './state'

/**
 * The labels the form picks from, including those the user creates in it
 */
export function useLabels(props: RecordFormProps, state: FormState) {
  /**
   * Labels the user created in the labels field. Stored with the record, if still selected
   */
  const newLabels = ref<NewLabel[]>([])

  const pickable = computed(() => [...props.labels, ...newLabels.value])

  function add(name: string) {
    const id = crypto.randomUUID()
    newLabels.value.push({ id, name, color: nameColor(name) })
    return id
  }

  function reset() {
    newLabels.value = []
  }

  /**
   * Store the labels the user created and still selected
   */
  function store(tx: LocalTx) {
    return insertLabels(
      tx,
      props.walletId,
      newLabels.value.filter((label) => state.labelIds.includes(label.id)),
    )
  }

  return reactive({ pickable, add, reset, store })
}
