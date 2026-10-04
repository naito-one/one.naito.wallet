<script setup lang="ts">
import { and, asc, eq, getTableColumns, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { CURRENCIES } from '~/lib/accounts'
import { formatMoney } from '~/lib/money'

// TODO: this page only lists the planned payments. Creating and editing one, turning its recurrence rule into the entries it is due, and approving an entry into a record or dismissing it, all still want an interface
definePageMeta({
  layout: 'wallet',
  sync: ['accounts', 'planned'],
})

const route = useRoute()
const { locale } = useI18n()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { accountsById } = useWalletAccounts(walletId)

// a planned payment belongs to a wallet through its account, the way a record does
const planned = liveIncrementalQuery(
  () =>
    db
      .select(getTableColumns(schema.planned))
      .from(schema.planned)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.planned.accountId),
      )
      .where(
        and(
          eq(schema.accounts.walletId, walletId.value),
          not(schema.planned.deleted),
        ),
      )
      .orderBy(asc(schema.planned.startDate)),
  schema.planned.id,
)

const items = computed(() => planned.rows.value ?? [])

const loading = useFirstSync(['planned'], planned)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <USkeleton v-if="loading && items.length === 0" class="h-24 w-full" />

    <p v-else-if="items.length === 0" class="text-muted">
      {{ $t('pages.wallets-walletId-planned.empty') }}
    </p>

    <ul class="w-full">
      <li
        v-for="payment of items"
        :key="payment.id"
        class="border-default flex items-center gap-4 border-b p-3"
      >
        <div class="flex grow flex-col text-left">
          <span class="font-medium">{{ payment.name }}</span>
          <span v-if="payment.description" class="italic"
            >"{{ payment.description }}"</span
          >
        </div>
        <!-- the account names the currency, and the first currency the app offers stands in while its row hasn't arrived -->
        <span class="shrink-0">{{
          formatMoney(
            payment.value,
            accountsById.get(payment.accountId)?.currency ?? CURRENCIES[0],
            locale,
          )
        }}</span>
      </li>
    </ul>
  </div>
</template>
