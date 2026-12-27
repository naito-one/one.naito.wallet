<script setup lang="ts">
import { DateTime } from 'luxon'
import type * as schema from '~/db/schema'
import { type FormState, localInput } from '~/composables/recordForm/state'
import type { FormSchedule } from '~/composables/recordForm/useSchedule'

const props = defineProps<{
  state: FormState
  schedule: FormSchedule
  walletId: string
  record: schema.Record | null
  planned?: schema.Planned | null
}>()

const emit = defineEmits<{
  /**
   * The user followed the link to the planned payment of the record. Preventing the default of `event` keeps them on the page
   */
  leave: [event: Event]
}>()

const { t } = useI18n()
const { describeRecurrence } = useRecurrenceText()

const pickingRecurrence = ref(false)

/**
 * Label of the date field. A new entry in the future becomes a planned payment
 */
const dateLabel = computed(() => {
  if (!props.schedule.planning || props.schedule.recordOfPlanned) {
    return t('components.recordFormSchedule.datetime')
  }
  return props.state.recurring
    ? t('components.recordFormSchedule.startDate')
    : t('components.recordFormSchedule.futureDate')
})

/**
 * Options of the recurrence dropdown. The second one opens the recurrence picker
 */
const recurrenceItems = computed(() => [
  {
    value: 'once',
    label: t('components.recordFormSchedule.oneTime'),
    disabled: props.schedule.lockedRecurring && props.state.recurring,
  },
  {
    value: 'pick',
    label: props.state.recurring
      ? t('components.recordFormSchedule.editRecurrence')
      : t('components.recordFormSchedule.chooseRecurrence'),
    disabled: props.schedule.lockedRecurring && !props.state.recurring,
  },
])

/**
 * Selected option of the recurrence dropdown. A recurring entry matches no option, and the dropdown shows its rule instead
 */
const recurrenceChoice = computed({
  get: () => (props.state.recurring ? 'recurring' : 'once'),
  set: (value: string) => {
    if (value === 'pick') {
      pickingRecurrence.value = true
      return
    }
    props.schedule.chooseOneTime()
  },
})

/**
 * Text of the recurrence dropdown for a recurring entry
 */
function recurrenceText() {
  if (props.state.recurrence) {
    return describeRecurrence(
      props.state.recurrence,
      props.schedule.startDate,
      props.schedule.zone,
    )
  }
  return props.state.keptRule
}
</script>

<template>
  <!-- one tip target for when the record happens -->
  <div class="flex flex-col gap-2" data-tip="record-schedule">
    <UFormField
      :required="!schedule.editingPlanned"
      :label="dateLabel"
      :description="
        schedule.editingPlanned
          ? $t('components.recordFormSchedule.startDateHelp')
          : undefined
      "
      :error="schedule.startDateError"
      name="datetime"
    >
      <DateInput
        v-model="state.datetime"
        type="datetime-local"
        :max="schedule.recordOnly ? localInput(DateTime.now()) : undefined"
        :placeholder="
          planned ? localInput(DateTime.fromJSDate(planned.startDate)) : ''
        "
      />
    </UFormField>

    <UFormField
      required
      :label="$t('components.recordFormSchedule.recurrence')"
      name="recurrence"
    >
      <template v-if="schedule.recordOfPlanned" #description>
        <i18n-t
          scope="global"
          keypath="components.recordFormSchedule.recurrenceFromPlanned.base"
          tag="span"
        >
          <template v-slot:page>
            <ULink
              :to="`/wallets/${walletId}/planned/${record!.plannedId}`"
              class="text-primary underline"
              @click="emit('leave', $event)"
              >{{
                $t('components.recordFormSchedule.recurrenceFromPlanned.page')
              }}</ULink
            >
          </template>
        </i18n-t>
      </template>
      <div v-if="!schedule.recordOfPlanned" class="flex flex-col gap-2">
        <TouchSelect
          v-model="recurrenceChoice"
          :items="recurrenceItems"
          class="min-w-0 flex-1"
        >
          <template v-if="state.recurring" #default>
            <span
              class="pointer-events-none min-w-0 grow text-start wrap-break-word"
              >{{ recurrenceText() }}</span
            >
          </template>
        </TouchSelect>
        <RecordRecurrenceModal
          v-model:open="pickingRecurrence"
          :recurrence="state.recurrence"
          :start="schedule.startDate"
          :zone="schedule.zone"
          @choose="schedule.chooseRecurrence"
        />
        <!-- invisible rather than removed, so the fields below don't shift when the record becomes recurring -->
        <USwitch
          v-model="state.autoValidate"
          data-tip="record-auto-validate"
          size="xl"
          :label="$t('components.recordFormSchedule.autoValidate')"
          class="shrink-0"
          :class="{ invisible: !state.recurring }"
        />
      </div>
    </UFormField>
  </div>
</template>
