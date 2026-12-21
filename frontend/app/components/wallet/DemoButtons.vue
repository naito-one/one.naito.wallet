<script setup lang="ts">
import type { DemoKind } from '~/lib/wallet'

const { existing, creating, create } = useDemoWallets()

const kinds: { kind: DemoKind; icon: string }[] = [
  { kind: 'personal', icon: 'material-symbols:person-outline-rounded' },
  { kind: 'business', icon: 'material-symbols:storefront-outline-rounded' },
]
</script>

<template>
  <div class="flex gap-2">
    <UTooltip
      v-for="{ kind, icon } of kinds"
      :key="kind"
      arrow
      :text="$t('components.settingsDemoWallets.exists')"
      :disabled="!existing?.has(kind)"
      class="grow basis-0"
    >
      <UButton
        block
        color="neutral"
        variant="outline"
        :icon="icon"
        :loading="creating === kind || !existing"
        :disabled="
          existing?.has(kind) || (creating !== null && creating !== kind)
        "
        @click="create(kind)"
        >{{ $t(`general.demo.kinds.${kind}`) }}</UButton
      >
    </UTooltip>
  </div>
</template>
