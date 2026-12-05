<script setup lang="ts">
import { DateTime, Duration } from 'luxon'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { recordCategories } from '~/lib/categories'
import { toMoney } from '~/lib/money'
import { insertRecords } from '~/lib/records'
import { db } from '~/db/database'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
}>()

const failed = useErrorToast()

const COUNTS = [100, 10_000]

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

// excludes the transfers category, which would make records half transfers
const chosenCategories = computed(() => recordCategories(props.categories))

/**
 * Number of records being added. Null while idle
 */
const busy = ref<number | null>(null)

async function seed(count: number) {
  busy.value = count
  await runAfterRedraw()
  db.transaction(async (tx) => {
    try {
      const span = Duration.fromObject({ years: 3 })
      const start = DateTime.now().minus(span)
      const spanMillis = span.toMillis()
      await insertRecords(
        tx,
        Array.from({ length: count }, () => ({
          input: {
            accountId: choose(props.accounts).id,
            categoryId: choose(chosenCategories.value).id,
            labelIds: chooseMany(
              props.labels,
              Math.round(Math.random() * props.labels.length),
            ).map((label) => label.id),
            value: toMoney(Math.random() * 1000 - 500),
            payee: null,
            description: randomText(),
            datetime: start.plus(Math.random() * spanMillis).toJSDate(),
          },
        })),
      )
    } catch (e) {
      tx.rollback()
      failed('Failed to add test data', e)
    } finally {
      busy.value = null
    }
  })
}
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <UButton
      v-for="count in COUNTS"
      :key="count"
      color="neutral"
      variant="soft"
      icon="material-symbols:data-object-rounded"
      :loading="busy === count"
      :disabled="
        busy !== null || accounts.length === 0 || categories.length === 0
      "
      @click="seed(count)"
    >
      Add {{ count }} test records
    </UButton>
  </div>
</template>
