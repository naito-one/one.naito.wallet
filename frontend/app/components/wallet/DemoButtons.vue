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
    <!-- the span takes the taps a disabled button ignores, so they open the tooltip -->
    <TapTooltip
      v-for="{ kind, icon } of kinds"
      :key="kind"
      arrow
      :text="$t('components.settingsDemoWallets.exists')"
      :disabled="!existing?.has(kind)"
      class="flex grow basis-0"
    >
      <span>
        <UButton
          block
          class="disabled:pointer-events-none"
          color="neutral"
          variant="subtle"
          :icon="icon"
          :loading="creating === kind || !existing"
          :disabled="
            existing?.has(kind) || (creating !== null && creating !== kind)
          "
          @click="create(kind)"
          >{{ $t(`general.demo.kinds.${kind}`) }}</UButton
        >
      </span>
    </TapTooltip>
  </div>
</template>
