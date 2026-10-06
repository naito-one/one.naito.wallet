<script setup lang="ts">
import { and, desc, eq, getTableColumns, gte, lt, not } from 'drizzle-orm'
import { DateTime } from 'luxon'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { DEFAULT_SPAN, SPANS, spanRange } from '~/lib/spans'

definePageMeta({
  layout: 'wallet',
  sync: ['accounts', 'categories', 'labels', 'records', 'record_labels'],
})

const route = useRoute()
const { locale } = useI18n()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { accounts, categories, labels, labelsByRecord } = useWalletData(walletId)

const range = ref(spanRange(SPANS[DEFAULT_SPAN]!, 0))

const records = liveIncrementalQuery(
  () =>
    db
      .select(getTableColumns(schema.records))
      .from(schema.records)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.records.accountId),
      )
      .where(
        and(
          eq(schema.accounts.walletId, walletId.value),
          not(schema.records.deleted),
          gte(schema.records.datetime, range.value.from),
          lt(schema.records.datetime, range.value.to),
        ),
      )
      .orderBy(desc(schema.records.datetime)),
  schema.records.id,
)

const shownRecords = computed(() => records.rows.value ?? [])

const loading = useFirstSync(['records', 'record_labels'], records)

const dates = computed(() => {
  const from = DateTime.fromJSDate(range.value.from).reconfigure({
    locale: locale.value,
  })
  // the end is exclusive, so the last moment it covers is the one before it
  const to = DateTime.fromJSDate(range.value.to)
    .minus({ millisecond: 1 })
    .reconfigure({ locale: locale.value })
  return `${from.toLocaleString()} - ${to.toLocaleString()}`
})
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-records.wallets-walletId-records') }}
    </h2>
    <span class="mb-4">{{ dates }}</span>

    <ul v-if="loading && shownRecords.length === 0" class="w-full">
      <li class="p-2">
        <RecordSkeleton />
      </li>
      <li class="p-2">
        <RecordSkeleton />
      </li>
      <li class="p-2">
        <RecordSkeleton />
      </li>
    </ul>

    <RecordList
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :labels-by-record="labelsByRecord"
      :records="shownRecords"
    />

    <p
      v-if="!loading && shownRecords.length === 0"
      class="text-muted text-center italic"
    >
      {{ $t('general.noRecords') }}
    </p>

    <RecordCreateButton
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
    />
  </div>
  <RecordSpanPicker v-model:range="range" />
</template>
