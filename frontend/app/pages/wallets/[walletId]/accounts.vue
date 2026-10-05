<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import { formatMoney } from '~/lib/money'

definePageMeta({
  layout: 'wallet',
  sync: ['accounts', 'records'],
})

const route = useRoute()
const { locale } = useI18n()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { accounts, query } = useWalletAccounts(walletId)

const loading = useFirstSync(['accounts'], query)

const creating = ref(false)
const editing = ref<AccountWithBalance | null>(null)
const deleting = ref<AccountWithBalance | null>(null)

const editingOpen = useTargetModal(editing)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <ul class="flex w-full flex-col gap-2">
      <template v-if="loading && accounts.length === 0">
        <li>
          <USkeleton class="h-14 w-full" />
        </li>

        <li>
          <USkeleton class="h-14 w-full" />
        </li>
      </template>

      <li
        v-if="!loading && accounts.length === 0"
        class="text-muted flex h-14 items-center justify-center italic"
      >
        <p class="text-center">No account yet. Create your first one!</p>
      </li>

      <li
        v-for="account of accounts"
        :key="account.id"
        class="bg-elevated flex rounded-md"
      >
        <UTooltip arrow text="Edit account">
          <button
            class="flex grow items-center p-4 pr-0"
            @click="editing = account"
          >
            <span
              class="size-4 shrink-0 rounded-full"
              :style="{ backgroundColor: account.color }"
            ></span>
            <span class="mx-2 grow truncate text-left">{{ account.name }}</span>
            <span class="shrink-0">{{
              formatMoney(account.balance, account.currency, locale)
            }}</span>
            <UIcon class="w-13" name="material-symbols:edit-outline-rounded" />
          </button>
        </UTooltip>
        <UTooltip arrow :text="$t('general.delete')">
          <UButton
            class="w-13 justify-center"
            color="neutral"
            variant="ghost"
            @click="deleting = account"
          >
            <UIcon name="material-symbols:delete-outline-rounded" />
          </UButton>
        </UTooltip>
      </li>
    </ul>

    <UButton block @click="creating = true">
      {{ $t('pages.wallets-walletId-accounts.create') }}
    </UButton>

    <AccountFormModal
      v-model:open="creating"
      :wallet-id="walletId"
      :account="null"
    />

    <AccountFormModal
      v-model:open="editingOpen"
      :wallet-id="walletId"
      :account="editing"
    />

    <AccountDeleteModal v-model="deleting" />
  </div>
</template>
