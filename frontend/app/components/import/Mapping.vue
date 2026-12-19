<script setup lang="ts">
import * as schema from '~/db/schema'
import { defaultNames, shownCategoryName } from '~/lib/categories'
import type { Decisions, Sources } from '~/lib/import/review'

const {
  sources: fileSources,
  walletIdKey,
  accounts,
  categories,
  labels,
  merge,
} = defineProps<{
  sources: Sources
  /**
   * `idKey` of the wallet the file goes into. The file's default categories already have the ids they get in it
   */
  walletIdKey: Uint8Array
  accounts: schema.Account[]
  categories: schema.Category[]
  labels: schema.Label[]
  /**
   * True for a wallet export. Its categories can't be ignored, since every record needs one
   */
  merge: boolean
  /**
   * Currencies of the accounts to create that the wallet has no rate for
   */
  currencies: string[]
  mainCurrency: string
}>()

const decisions = defineModel<Decisions>({ required: true })

/**
 * Rate of each currency of `currencies`, as the user typed it
 */
const rates = defineModel<Map<string, string>>('rates', { required: true })

function setRate(currency: string, rate: string) {
  rates.value = new Map(rates.value).set(currency, rate)
}

const { t } = useI18n()

const sources = computed<Sources>(() => {
  const defaults = defaultNames(walletIdKey)
  return {
    ...fileSources,
    categories: fileSources.categories.map((category) => ({
      ...category,
      name: shownCategoryName(category, defaults, t),
    })),
  }
})

const groups = computed(() =>
  (
    [
      {
        kind: 'accounts',
        own: accounts.map((row) => ({ value: row.id, label: row.name })),
        ignorable: false,
      },
      { kind: 'categories', own: [], ignorable: !merge },
      { kind: 'labels', own: [], ignorable: true },
    ] as const
  )
    .filter((group) => sources.value[group.kind].length > 0)
    .map((group) => {
      const choices = [
        { value: 'create', label: t('components.importMapping.create') },
        ...(group.ignorable
          ? [{ value: 'ignore', label: t('components.importMapping.ignore') }]
          : []),
      ]
      return { ...group, choices, items: [...choices, ...group.own] }
    }),
)

function decide(kind: keyof Sources, source: string, decision: string) {
  const next = { ...decisions.value, [kind]: new Map(decisions.value[kind]) }
  next[kind].set(source, decision)
  decisions.value = next
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <p>{{ $t('components.importMapping.description') }}</p>

    <section v-for="group in groups" :key="group.kind">
      <h3 class="text-highlighted mb-2 font-medium">
        {{ $t(`components.importMapping.${group.kind}`) }}
      </h3>
      <div class="text-muted mb-1 hidden gap-2 text-sm sm:flex">
        <span class="grow">{{ $t('components.importMapping.inFile') }}</span>
        <span class="w-64">{{ $t('components.importMapping.inWallet') }}</span>
      </div>
      <ul class="flex flex-col gap-2">
        <li
          v-for="source in sources[group.kind]"
          :key="source.id"
          class="flex flex-wrap items-center gap-2"
        >
          <div class="flex w-full min-w-0 items-center gap-2 sm:w-0 sm:grow">
            <UBadge
              color="neutral"
              variant="outline"
              size="lg"
              class="max-w-full min-w-0"
            >
              <span class="truncate">
                {{
                  source.name || $t('components.importMapping.unnamedAccount')
                }}
              </span>
            </UBadge>
            <UIcon
              name="material-symbols:arrow-forward-rounded"
              class="text-muted ms-auto size-5 shrink-0"
            />
          </div>
          <div class="w-full sm:w-64">
            <CategoryPicker
              v-if="group.kind === 'categories'"
              :model-value="decisions.categories.get(source.id) ?? 'create'"
              :categories="categories"
              :choices="group.choices"
              :title="source.name"
              @update:model-value="decide('categories', source.id, $event!)"
            />
            <LabelPicker
              v-else-if="group.kind === 'labels'"
              :model-value="decisions.labels.get(source.id) ?? 'create'"
              :labels="labels"
              :choices="group.choices"
              :title="source.name"
              @update:model-value="decide('labels', source.id, $event!)"
            />
            <ItemPicker
              v-else
              :model-value="decisions[group.kind].get(source.id) ?? 'create'"
              :items="group.items"
              :title="
                source.name || $t('components.importMapping.unnamedAccount')
              "
              @update:model-value="decide(group.kind, source.id, $event!)"
            />
          </div>
        </li>
      </ul>
    </section>

    <section v-if="currencies.length > 0">
      <h3 class="text-highlighted font-medium">
        {{ $t('components.importMapping.ratesTitle') }}
      </h3>
      <p class="text-muted mb-2 text-sm">
        {{ $t('components.importMapping.ratesDescription') }}
      </p>
      <div class="flex flex-col gap-2">
        <UFormField
          v-for="currency in currencies"
          :key="currency"
          required
          :label="
            $t('components.accountFormModal.rate', {
              currency,
              main: mainCurrency,
            })
          "
        >
          <div class="flex gap-2">
            <UInput
              :model-value="rates.get(currency) ?? ''"
              type="text"
              inputmode="decimal"
              class="grow sm:max-w-64"
              @update:model-value="setRate(currency, String($event))"
            />
            <RateSearchButton :from="currency" :to="mainCurrency" />
          </div>
        </UFormField>
      </div>
    </section>
  </div>
</template>
