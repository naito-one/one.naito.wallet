<script setup lang="ts">
import {
  fittingRoles,
  ROLES,
  withRole,
  type ReadSettings,
  type Role,
  type Sheet,
} from '~/lib/import/sheet'

const { sheet } = defineProps<{ sheet: Sheet }>()

const settings = defineModel<ReadSettings>({ required: true })

const { t } = useI18n()

// enough rows to recognise the columns, few enough to stay readable on a phone
const PREVIEW_ROWS = 5

const width = computed(() =>
  sheet.rows.reduce((widest, row) => Math.max(widest, row.length), 0),
)

const header = computed(() =>
  settings.value.header === -1 ? [] : (sheet.rows[settings.value.header] ?? []),
)

const preview = computed(() =>
  sheet.rows
    .slice(settings.value.header + 1)
    .filter((row) => row.some((cell) => cell !== null))
    .slice(0, PREVIEW_ROWS),
)

// true to offer every role, even those the data of a column doesn't fit
const allRoles = ref(false)

const fitting = computed(() => fittingRoles(sheet, settings.value.header))

/**
 * The roles offered for column `c`: those its data fits, and the one it holds
 */
function roleItems(c: number) {
  const held = settings.value.roles[c] ?? 'ignore'
  return ROLES.filter(
    (role) =>
      allRoles.value || role === held || fitting.value[c]?.includes(role),
  ).map((value) => ({
    value,
    label: t(`components.importColumns.roles.${value}`),
  }))
}

const dateOrderItems = computed(() =>
  (['dmy', 'mdy', 'ymd'] as const).map((value) => ({
    value,
    label: t(`components.importColumns.dateOrders.${value}`),
  })),
)

const decimalItems = computed(() =>
  (['.', ','] as const).map((value) => ({
    value,
    label: t(
      `components.importColumns.decimals.${value === '.' ? 'dot' : 'comma'}`,
    ),
  })),
)

/**
 * The header row as the user counts it: 1 for the first row, 0 for none
 */
const headerNumber = computed({
  get: () => settings.value.header + 1,
  set: (value: number | null) => patch({ header: Math.max(0, value ?? 0) - 1 }),
})

function setRole(column: number, role: Role) {
  patch({ roles: withRole(settings.value.roles, column, role) })
}

const scroller = useTemplateRef('scroller')
const veil = useScrollVeil(scroller)

function patch(fields: Partial<ReadSettings>) {
  settings.value = { ...settings.value, ...fields }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div ref="scroller" class="overflow-x-auto" :class="veil">
      <table class="text-sm">
        <thead>
          <tr>
            <th
              v-for="(_, c) in width"
              :key="c"
              class="min-w-36 p-1 text-start align-bottom font-normal"
            >
              <p class="text-muted mb-1 truncate">
                {{
                  header[c] ??
                  $t('components.importColumns.column', { position: c + 1 })
                }}
              </p>
              <TouchSelect
                :model-value="settings.roles[c] ?? 'ignore'"
                :items="roleItems(c)"
                class="w-full"
                :color="
                  (settings.roles[c] ?? 'ignore') === 'ignore'
                    ? 'neutral'
                    : 'primary'
                "
                @update:model-value="setRole(c, $event)"
              />
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, r) in preview"
            :key="r"
            class="border-default border-t"
          >
            <td
              v-for="(_, c) in width"
              :key="c"
              class="max-w-48 truncate p-1"
              :class="{
                'text-dimmed': (settings.roles[c] ?? 'ignore') === 'ignore',
              }"
            >
              {{ row[c] ?? '' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <USwitch
      v-model="allRoles"
      :label="$t('components.importColumns.allRoles')"
    />

    <h3 class="text-highlighted font-medium">
      {{ $t('components.importColumns.parsingTitle') }}
    </h3>
    <div class="grid gap-4 sm:grid-cols-3">
      <UFormField
        :label="$t('components.importColumns.header')"
        :help="$t('components.importColumns.headerDescription')"
      >
        <NumberInput v-model="headerNumber" :min="0" :max="sheet.rows.length" />
      </UFormField>
      <UFormField :label="$t('components.importColumns.dateOrder')">
        <TouchSelect
          :model-value="settings.dateOrder"
          :items="dateOrderItems"
          class="w-full"
          @update:model-value="patch({ dateOrder: $event })"
        />
      </UFormField>
      <UFormField :label="$t('components.importColumns.decimal')">
        <TouchSelect
          :model-value="settings.decimal"
          :items="decimalItems"
          class="w-full"
          @update:model-value="patch({ decimal: $event })"
        />
      </UFormField>
    </div>
  </div>
</template>
