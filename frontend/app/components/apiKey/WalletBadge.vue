<script setup lang="ts">
import type { ApiKey } from '~/lib/apiKeys'

const props = defineProps<{
  wallet: ApiKey['wallets'][number]
  name: string
}>()

const { t } = useI18n()
const { levelOf } = useAccessLevels()

// a touch screen has no hover, so tapping the badge opens the tooltip
const open = ref(false)

const explanation = computed(() => {
  if (props.wallet.lost) {
    return t('components.apiKeyWalletBadge.lostTooltip')
  }
  return props.wallet.accessLevel === 'write'
    ? t('components.apiKeyWalletBadge.write')
    : t('components.apiKeyWalletBadge.read')
})
</script>

<template>
  <UTooltip
    v-model:open="open"
    arrow
    :text="explanation"
    disable-closing-trigger
  >
    <UBadge
      size="lg"
      color="neutral"
      variant="outline"
      :class="wallet.lost ? 'bg-problem' : ''"
      :icon="
        wallet.lost
          ? 'material-symbols:database-off-outline-rounded'
          : levelOf(wallet).icon
      "
      @click="open = true"
    >
      {{ name }}
    </UBadge>
  </UTooltip>
</template>
