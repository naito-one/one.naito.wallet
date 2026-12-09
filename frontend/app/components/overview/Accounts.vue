<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import { useBlackText } from '~/utils'

const props = defineProps<{
  loading: boolean
  walletId: string
  accounts: AccountWithBalance[]
  highlightCreate: boolean
}>()

/**
 * Ids of the accounts the page shows. Empty means every account
 */
const shown = defineModel<Set<string>>('shown', { required: true })

const creating = ref(false)

/**
 * Show only the given account. Show every account if it already was the only one shown
 */
function select(accountId: string) {
  shown.value =
    shown.value.size === 1 && shown.value.has(accountId)
      ? new Set()
      : new Set([accountId])
}

/**
 * Add the given account to the shown accounts, or remove it
 */
function toggle(accountId: string) {
  const next = new Set(shown.value)
  if (!next.delete(accountId)) {
    next.add(accountId)
  }
  // selecting every account is the same as selecting none
  if (next.size === props.accounts.length) {
    next.clear()
  }
  shown.value = next
}

/**
 * How long a press must last to count as a hold, in ms
 */
const HOLD_DURATION = 500

let holdTimeout: ReturnType<typeof setTimeout> | undefined
/**
 * Whether the current press was a hold. A hold already toggled the account, so its click must not select it too
 */
let held = false

function startHold(accountId: string) {
  held = false
  clearTimeout(holdTimeout)
  holdTimeout = setTimeout(() => {
    held = true
    toggle(accountId)
  }, HOLD_DURATION)
}

function cancelHold() {
  clearTimeout(holdTimeout)
}

function onClick(event: MouseEvent, accountId: string) {
  if (held) {
    held = false
  } else if (event.shiftKey) {
    toggle(accountId)
  } else {
    select(accountId)
  }
}

function dimmed(accountId: string) {
  return shown.value.size > 0 && !shown.value.has(accountId)
}

const elementBaseClass = 'w-1/2 p-1 sm:w-1/3'
</script>

<template>
  <section class="flex w-full flex-col gap-2">
    <div class="flex w-full items-center justify-between">
      <h2 class="text-muted text-lg">
        {{ $t('components.overviewAccounts.title') }}
      </h2>
      <IconButton
        :label="$t('components.overviewAccounts.manage')"
        icon="material-symbols:edit-outline-rounded"
        square
        color="neutral"
        variant="soft"
        href="/"
        class="print:hidden"
        :to="`/wallets/${walletId}/accounts`"
      />
    </div>

    <ul class="flex w-full flex-wrap sm:justify-center">
      <template v-if="loading && accounts.length === 0">
        <li :class="elementBaseClass">
          <USkeleton class="h-15 w-full" />
        </li>
        <li :class="elementBaseClass">
          <USkeleton class="h-15 w-full" />
        </li>
      </template>
      <li
        v-else
        v-for="account of accounts"
        :key="account.id"
        :class="elementBaseClass"
      >
        <UTooltip
          arrow
          :disabled="accounts.length < 2"
          :text="
            shown.size === 1 && shown.has(account.id)
              ? $t('components.overviewAccounts.filter.all')
              : $t('components.overviewAccounts.filter.only')
          "
        >
          <button
            class="flex w-full flex-col items-start rounded-md px-4 py-2 text-start transition-[filter] select-none [-webkit-touch-callout:none]"
            :style="{ backgroundColor: account.color }"
            :class="[
              useBlackText(account.color) ? 'text-black' : 'text-white',
              dimmed(account.id) ? 'brightness-150 contrast-50 grayscale' : '',
              accounts.length > 1 ? 'cursor-pointer' : '',
            ]"
            @click="onClick($event, account.id)"
            @pointerdown="startHold(account.id)"
            @pointerup="cancelHold"
            @pointerleave="cancelHold"
            @pointercancel="cancelHold"
            @contextmenu.prevent
          >
            <span class="w-full truncate text-sm">{{ account.name }}</span>
            <Money
              :colored="false"
              :amount="account.balance"
              :currency="account.currency"
              :decimals="account.decimals"
              class="font-medium"
            />
          </button>
        </UTooltip>
      </li>
      <li :class="`${elementBaseClass} relative print:hidden`">
        <div
          class="bg-primary/50 pointer-events-none absolute top-0 left-0 -z-10 h-full w-full rounded-md transition-opacity"
          :class="[
            highlightCreate
              ? 'motion-safe:animate-small-ping motion-safe:opacity-100'
              : 'opacity-0',
          ]"
        ></div>
        <UButton
          v-if="shown.size > 0"
          color="neutral"
          variant="soft"
          icon="material-symbols:filter-alt-off-outline-rounded"
          block
          class="h-full"
          @click="shown = new Set()"
        >
          {{ $t('components.overviewAccounts.filter.all') }}
        </UButton>
        <UTooltip v-else arrow :text="$t('general.createAccountTooltip')">
          <UButton
            color="neutral"
            variant="outline"
            block
            class="h-full"
            @click="creating = true"
          >
            {{ $t('general.createAccount') }}
          </UButton>
        </UTooltip>
      </li>
    </ul>
  </section>

  <AccountFormModal
    v-model:open="creating"
    :wallet-id="walletId"
    :account="null"
  />
</template>
