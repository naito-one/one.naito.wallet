<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { DateTime } from 'luxon'
import type { deposits } from '~/lib/client'
import { btcpayCheckout } from '~/utils'

const props = defineProps<{
  item: deposits.DepositView
  /**
   * Whether the deposit is being cancelled
   */
  cancelling: boolean
}>()

const emit = defineEmits<{
  cash: []
  iban: []
  delete: []
}>()

const { t, locale, localeProperties } = useI18n()

const now = useClock()

/**
 * The current UTC day, as `YYYY-MM-DD`
 */
const today = computed(() =>
  DateTime.fromJSDate(now.value, { zone: 'utc' }).toISODate()!,
)

/**
 * Format a UTC day `YYYY-MM-DD` for the user's language
 */
function formatDay(day: string): string {
  return DateTime.fromISO(day, { zone: 'utc' }).toLocaleString(
    DateTime.DATE_MED,
    { locale: localeProperties.value.language },
  )
}

const recurring = computed(() => props.item.recurringInterval !== null)

/**
 * Note shown on a deposit that needs attention
 */
interface Note {
  text: string
  icon: string
  /**
   * Background with stripes. Undefined for a plain note
   */
  color?: string
  /**
   * Animate the stripes, to show that something is running
   */
  scroll?: boolean
}

/**
 * Note to show on the deposit. Null if it runs as usual
 */
const note = computed<Note | null>(() => {
  const { item } = props
  const processing = {
    text: t('components.depositEntry.status.processing'),
    icon: 'material-symbols:arming-countdown-outline-rounded',
    color: 'bg-good',
    scroll: true,
  }
  // we can't know whether the user set up a standing order, so a bank or cash payment is only waited for
  const waiting = {
    text: t('components.depositEntry.status.waiting'),
    icon: 'material-symbols:schedule-outline-rounded',
  }
  if (!item.credited) {
    // we don't know whether a Bitcoin payment was sent before it confirms. The deposit goes once BTCPay stops watching its invoice
    if (!item.provider || item.link) {
      return recurring.value
        ? { ...waiting, text: t('components.depositEntry.status.waitingFirst') }
        : waiting
    }
    // Payrexx confirms a payment within minutes, so a page still unpaid the next day was abandoned
    if (item.dueOn < today.value) {
      return {
        text: recurring.value
          ? t('components.depositEntry.status.firstNotReceived')
          : t('components.depositEntry.status.notReceived'),
        icon: 'material-symbols:error-outline-rounded',
        color: 'bg-problem',
      }
    }
    return processing
  }
  if (item.dueOn < today.value) {
    return {
      text: item.provider
        ? t('components.depositEntry.status.chargeFailed')
        : t('components.depositEntry.status.missed'),
      icon: 'material-symbols:error-outline-rounded',
      color: 'bg-problem',
    }
  }
  if (item.dueOn === today.value) {
    return item.provider ? processing : waiting
  }
  return null
})

const date = computed(() => {
  const { item } = props
  if (!item.credited) {
    return t('components.depositEntry.expires', {
      date: formatDay(item.expiresOn),
    })
  }
  if (item.dueOn < today.value) {
    return t('components.depositEntry.expired', { date: formatDay(item.dueOn) })
  }
  return t('components.depositEntry.next', { date: formatDay(item.dueOn) })
})

/**
 * Action on the deposit. Shown as a button, or in the overflow menu below the `xs` breakpoint
 */
interface Action {
  icon: string
  /**
   * Tooltip of the button, and label in the overflow menu
   */
  text: string
  /**
   * Whether to show the action
   */
  visible?: boolean
  /**
   * Whether the action is running
   */
  loading?: boolean
  select: () => void
}

// a deposit without a provider is paid by hand. cash can't be sent at an interval
const actions = computed<Action[]>(() => {
  const { item } = props
  const all: Action[] = [
    {
      icon: 'material-symbols:money-bag-outline-rounded',
      text: t('components.depositInstructionsModal.cash.title'),
      visible: !item.provider && !recurring.value,
      select: () => emit('cash'),
    },
    {
      icon: 'material-symbols:account-balance-outline-rounded',
      text: t('components.depositInstructionsModal.iban.title'),
      visible: !item.provider,
      select: () => emit('iban'),
    },
    {
      icon: 'material-symbols:open-in-new-rounded',
      text: t('components.depositEntry.openPaymentPage'),
      visible: item.link !== null,
      select: () => {
        window.location.href = btcpayCheckout(item.link!, locale.value)
      },
    },
    {
      icon: 'material-symbols:delete-outline-rounded',
      text: t('general.delete'),
      loading: props.cancelling,
      select: () => emit('delete'),
    },
  ]
  return all.filter((action) => action.visible !== false)
})

const menu = computed<DropdownMenuItem[]>(() =>
  actions.value.map((action) => ({
    label: action.text,
    icon: action.icon,
    // the menu has no spinner, so a running action is disabled
    disabled: action.loading,
    onSelect: action.select,
  })),
)
</script>
<template>
  <li
    :class="`${note?.color ?? 'bg-elevated'} relative overflow-hidden rounded-md`"
  >
    <!-- stripes -->
    <div
      v-if="note?.color"
      :class="`stripes ${note.scroll ? 'stripes-scroll' : ''} absolute top-0 left-0 h-full w-full`"
    ></div>
    <!-- type, date and actions -->
    <div class="relative z-10 flex">
      <span class="w-0 grow truncate p-4">
        {{
          recurring
            ? t('components.depositEntry.recurring')
            : t('components.depositEntry.oneTime')
        }}
      </span>
      <UBadge
        size="lg"
        color="secondary"
        variant="solid"
        :label="date"
        class="self-center"
      />
      <IconButton
        v-for="action of actions"
        :key="action.icon"
        :label="action.text"
        class="max-xs:hidden w-13 justify-center"
        color="neutral"
        variant="ghost"
        :loading="action.loading"
        :icon="action.icon"
        @click="action.select()"
      />
      <!-- below the `xs` breakpoint, every action goes in the overflow menu -->
      <UDropdownMenu arrow :items="menu">
        <IconButton
          :label="t('general.more')"
          icon="material-symbols:more-horiz"
          square
          color="neutral"
          variant="ghost"
          :loading="cancelling"
          class="xs:hidden w-13 justify-center"
        />
      </UDropdownMenu>
    </div>
    <!-- notes -->
    <div v-if="note" class="relative z-10 p-4 pt-0">
      <UIcon :name="note.icon" class="me-2 align-[-0.125em]" />
      <span> {{ note.text }}</span>
    </div>
  </li>
</template>
