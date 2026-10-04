<script setup lang="ts">
import { and, desc, eq, getTableColumns, gte, lt, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { DEFAULT_SPAN, SPANS, spanRange } from '~/lib/spans'

definePageMeta({
  layout: 'wallet',
  sync: ['accounts', 'categories', 'labels', 'records', 'record_labels'],
})

const route = useRoute()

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
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <RecordSpanPicker v-model:range="range" />

    <USkeleton
      v-if="loading && shownRecords.length === 0"
      class="h-24 w-full"
    />

    <RecordList
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :labels-by-record="labelsByRecord"
      :records="shownRecords"
    />

    <RecordCreateButton
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
    />
  </div>
</template>
