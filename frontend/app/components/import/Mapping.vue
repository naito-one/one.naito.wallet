<script setup lang="ts">
import * as schema from '~/db/schema'
import { categoryAncestors } from '~/lib/categories'
import type { Decisions, Sources } from '~/lib/import/review'

const { sources, accounts, categories, labels, merge } = defineProps<{
  sources: Sources
  accounts: schema.Account[]
  categories: schema.Category[]
  labels: schema.Label[]
  /**
   * True for a wallet export. Its categories can't be ignored, since every record needs one
   */
  merge: boolean
}>()

const decisions = defineModel<Decisions>({ required: true })

const { t } = useI18n()

const categoriesById = computed(
  () => new Map(categories.map((category) => [category.id, category])),
)

/**
 * The full path of a category, so two categories of the same name can be told apart
 */
function categoryPath(id: string) {
  return categoryAncestors(categoriesById.value, id)
    .map((category) => category.name)
    .reverse()
    .join(' / ')
}

const groups = computed(() =>
  (
    [
      {
        kind: 'accounts',
        own: accounts.map((row) => ({ value: row.id, label: row.name })),
        ignorable: false,
      },
      {
        kind: 'categories',
        own: categories
          .map((row) => ({ value: row.id, label: categoryPath(row.id) }))
          .sort((a, b) => a.label.localeCompare(b.label)),
        ignorable: !merge,
      },
      {
        kind: 'labels',
        own: labels.map((row) => ({ value: row.id, label: row.name })),
        ignorable: true,
      },
    ] as const
  )
    .filter((group) => sources[group.kind].length > 0)
    .map((group) => ({
      ...group,
      items: [
        { value: 'create', label: t('components.importMapping.create') },
        ...(group.ignorable
          ? [{ value: 'ignore', label: t('components.importMapping.ignore') }]
          : []),
        ...group.own,
      ],
    })),
)

function decide(kind: keyof Sources, source: string, decision: string) {
  const next = { ...decisions.value, [kind]: new Map(decisions.value[kind]) }
  next[kind].set(source, decision)
  decisions.value = next
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <UAlert
      color="success"
      variant="soft"
      icon="material-symbols:check-circle-outline-rounded"
      :description="$t('components.importMapping.description')"
    />

    <section v-for="group in groups" :key="group.kind">
      <h3 class="text-highlighted mb-2 font-medium">
        {{ $t(`components.importMapping.${group.kind}`) }}
      </h3>
      <ul class="flex flex-col gap-2">
        <li
          v-for="source in sources[group.kind]"
          :key="source.id"
          class="flex flex-wrap items-center gap-2"
        >
          <span class="w-full truncate sm:w-0 sm:grow">
            {{ source.name || $t('components.importMapping.unnamedAccount') }}
          </span>
          <div class="w-full sm:w-64">
            <ItemPicker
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
  </div>
</template>
