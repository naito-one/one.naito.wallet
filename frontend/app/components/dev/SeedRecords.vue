<script setup lang="ts">
import { DateTime } from 'luxon'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { recordCategories } from '~/lib/categories'
import { toMoney } from '~/lib/money'
import { createRecord } from '~/lib/records'

const props = defineProps<{
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
}>()

const failed = useErrorToast()

const COUNT = 100

const lorem =
  'Minima recusandae minus repudiandae maiores Assumenda omnis nobis facere perspiciatis Hic sint asperiores adipisci quaerat quia Tenetur aut qui dolor aut aut numquam distinctio Laborum consequatur saepe consequatur voluptas magni Aut atque et eligendi ducimus distinctio quo'.split(
    ' ',
  )

function choose<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)]!
}

function chooseMany<T>(array: T[], amount: number): T[] {
  const left = [...array]
  if (amount >= array.length) {
    return left
  }
  return Array.from(
    { length: amount },
    () => left.splice(Math.floor(Math.random() * left.length), 1)[0]!,
  )
}

function randomText() {
  return Array.from({ length: Math.floor(Math.random() * 7) + 3 }, () =>
    choose(lorem),
  ).join(' ')
}

// filing a record under the wallet's `transfers` category would make it read as a transfer with no second half, which is not what a random record is meant to be
const chosenCategories = computed(() => recordCategories(props.categories))

const busy = ref(false)

async function seed() {
  busy.value = true
  try {
    const start = DateTime.fromObject({ year: 2022, month: 1, day: 1 })
    const span = DateTime.now().diff(start).toMillis()
    for (let i = 0; i < COUNT; i++) {
      await createRecord({
        accountId: choose(props.accounts).id,
        categoryId: choose(chosenCategories.value).id,
        labelIds: chooseMany(
          props.labels,
          Math.round(Math.random() * props.labels.length),
        ).map((label) => label.id),
        value: toMoney(Math.random() * 1000 - 500),
        payee: null,
        description: randomText(),
        datetime: start.plus(Math.random() * span).toJSDate(),
      })
    }
  } catch (e) {
    failed('Failed to add test data', e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UButton
    color="neutral"
    variant="soft"
    icon="material-symbols:data-object-rounded"
    :loading="busy"
    :disabled="accounts.length === 0 || categories.length === 0"
    @click="seed"
  >
    Add test data
  </UButton>
</template>
