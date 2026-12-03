<script setup lang="ts">
import { naitoOne } from '~/lib/naitoOne'
import { subscription } from '~/lib/subscription'
</script>

<template>
  <IconButton
    v-if="subscription?.openBetaEnd"
    :label="$t('components.navFeedback.tooltip')"
    :to="naitoOne.support"
    target="_blank"
    square
    color="info"
    variant="solid"
    icon="material-symbols:forum-outline-rounded"
  />
</template>
