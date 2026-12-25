<script setup lang="ts">
import { eq } from 'drizzle-orm'
import { DateTime, Duration } from 'luxon'
import type { AccountWithBalance } from '~/lib/accounts'
import * as schema from '~/db/schema'
import { recordCategories } from '~/lib/categories'
import { insertDebtWithRecord, insertRecordOnDebt } from '~/lib/debts'
import { isZeroMoney, moneyToNumber, toMoney, type Money } from '~/lib/money'
import { insertRecord, insertRecords, type RecordInput } from '~/lib/records'
import { db } from '~/db/database'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  accounts: AccountWithBalance[]
  categories: schema.Category[]
  labels: schema.Label[]
}>()

const failed = useErrorToast()

const COUNTS = [100]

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

const people = [
  'Alice',
  'Bob',
  'Chloé',
  'Daniel',
  'Emma',
  'Farid',
  'Greta',
  'Hiro',
]

/**
 * How many records we add for each new debt
 */
const RECORDS_PER_DEBT = 30

/**
 * Fraction of the records split with debts
 */
const SPLIT_RATIO = 0.15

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

/**
 * Get a random debt share of a record worth `value`. Usually the person owes me part of it, sometimes they paid part of it for me
 *
 * Rounded to whole units, so it fits the decimals of any currency
 */
function randomShare(value: Money): Money {
  const sign = Math.random() < 0.75 ? 1 : -1
  return toMoney(moneyToNumber(value) * sign * (0.2 + Math.random() * 0.8), 0)
}

async function seed(count: number) {
  busy.value = count
  await runAfterRedraw()
  db.transaction(async (tx) => {
    try {
      const span = Duration.fromObject({ years: 3 })
      const start = DateTime.now().minus(span)
      const spanMillis = span.toMillis()
      const randomRecord = (): RecordInput => {
        const account = choose(props.accounts)
        return {
          accountId: account.id,
          categoryId: choose(chosenCategories.value).id,
          labelIds: chooseMany(
            props.labels,
            Math.round(Math.random() * props.labels.length),
          ).map((label) => label.id),
          value: toMoney(Math.random() * 1000 - 500, account.decimals),
          payee: null,
          description: randomText(),
          datetime: start.plus(Math.random() * spanMillis).toJSDate(),
        }
      }

      // each debt opens with a random loan, lent or borrowed. Half of the debts get a repayment
      const walletId = props.accounts[0]!.walletId
      const debtIds: string[] = []
      for (let i = 0; i < Math.ceil(count / RECORDS_PER_DEBT); i++) {
        const opening = randomRecord()
        const debtId = await insertDebtWithRecord(
          tx,
          walletId,
          { payee: choose(people), description: randomText() },
          opening,
        )
        debtIds.push(debtId)
        if (Math.random() < 0.5) {
          const [debt] = await tx
            .select()
            .from(schema.debts)
            .where(eq(schema.debts.id, debtId))
          await insertRecordOnDebt(tx, debt!, {
            ...randomRecord(),
            value: toMoney(-moneyToNumber(opening.value) * Math.random(), 0),
          })
        }
      }

      const split = Math.round(count * SPLIT_RATIO)
      for (let i = 0; i < split; i++) {
        const input = randomRecord()
        await insertRecord(tx, input, {
          shares: chooseMany(debtIds, Math.random() < 0.7 ? 1 : 2)
            .map((debtId) => ({ debtId, value: randomShare(input.value) }))
            // a record of a few cents gives shares that round to nothing
            .filter((share) => !isZeroMoney(share.value)),
        })
      }

      await insertRecords(
        tx,
        Array.from({ length: count - split }, () => ({
          input: randomRecord(),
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
      variant="subtle"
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
