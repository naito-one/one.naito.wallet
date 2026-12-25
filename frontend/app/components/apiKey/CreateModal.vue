<script setup lang="ts">
import { createApiKey } from '~/lib/apiKeys'
import type { AccessLevel } from '~/lib/crypto/grant'
import { canModify, type WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const NAME_MAX_LENGTH = 64

const props = defineProps<{
  /**
   * Undefined until loaded
   */
  items: WalletItem[] | undefined
}>()
const open = defineModel<boolean>({ required: true })

const emit = defineEmits<{
  /**
   * The new key, which the user copies now
   */
  created: [apiKey: string]
}>()

const { t } = useI18n()
const failed = useErrorToast()

const busy = ref(false)
useModalHistory(open, () => !busy.value)

const name = ref('')
/**
 * Access level of each wallet the key reaches, by wallet id. A wallet left out has no entry
 */
const levels = reactive<Record<string, AccessLevel>>({})

/**
 * Wallets a key can reach: those whose domain key we hold. A demo wallet stays on this device
 */
const reachable = computed(() =>
  (props.items ?? []).filter(
    (item) => item.held && item.hasKey && !item.demo && canModify(item),
  ),
)

watch(open, (opened) => {
  if (!opened) {
    return
  }
  name.value = ''
  for (const key of Object.keys(levels)) {
    delete levels[key]
  }
})

function toggle(item: WalletItem, reached: boolean | 'indeterminate') {
  if (reached === true) {
    levels[item.wallet.id] = 'read'
  } else {
    delete levels[item.wallet.id]
  }
}

async function onSubmit() {
  if (busy.value || !name.value.trim()) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    const apiKey = await createApiKey(
      name.value.trim(),
      Object.entries(levels).map(([walletId, accessLevel]) => ({
        walletId,
        accessLevel,
      })),
    )
    open.value = false
    emit('created', apiKey)
  } catch (e) {
    failed(t('components.apiKeyCreateModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :dismissible="!busy"
    :close="!busy"
    :title="$t('components.apiKeyCreateModal.title')"
  >
    <template #body>
      <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
        <UAlert
          color="warning"
          variant="soft"
          icon="material-symbols:warning-outline-rounded"
          :description="$t('components.apiKeyCreateModal.warning')"
        />
        <UFormField
          :label="$t('components.apiKeyCreateModal.name')"
          :description="$t('components.apiKeyCreateModal.nameHint')"
          name="name"
          required
        >
          <UInput
            v-model="name"
            :maxlength="NAME_MAX_LENGTH"
            :disabled="busy"
            class="w-full"
          />
        </UFormField>

        <div>
          <h3 class="font-semibold">
            {{ $t('components.apiKeyCreateModal.wallets') }}
          </h3>
          <p class="text-muted text-sm">
            {{ $t('components.apiKeyCreateModal.walletsHint') }}
          </p>
          <ul class="mt-2 flex flex-col gap-2">
            <li
              v-for="item of reachable"
              :key="item.wallet.id"
              class="flex min-h-10 items-center gap-2"
            >
              <UCheckbox
                size="xl"
                class="grow"
                :model-value="item.wallet.id in levels"
                :label="item.wallet.name"
                :disabled="busy"
                @update:model-value="toggle(item, $event)"
              />
              <ShareAccessLevel
                v-model="levels[item.wallet.id]!"
                :class="{ invisible: !(item.wallet.id in levels) }"
                :disabled="busy || !item.canWrite"
              />
            </li>
          </ul>
        </div>

        <div class="mt-3 flex gap-2">
          <UButton
            color="neutral"
            block
            variant="subtle"
            :disabled="busy"
            @click="open = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton
            type="submit"
            block
            :loading="busy"
            :disabled="!name.trim() || Object.keys(levels).length === 0"
          >
            {{ $t('components.apiKeyCreateModal.create') }}
          </UButton>
        </div>
      </form>
    </template>
  </UModal>
</template>
