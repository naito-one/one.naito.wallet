<template>
  <UAlert
    color="warning"
    variant="soft"
    icon="material-symbols:warning-outline-rounded"
  >
    <template #description>
      <i18n-t keypath="components.alertSecureChannel.base" tag="span">
        <template v-slot:more>
          <NaitoOneLink
            page="secureChannels"
            :tooltip="$t('components.alertSecureChannel.moreTooltip')"
            >{{ $t('general.learnMore') }}</NaitoOneLink
          >
        </template>
      </i18n-t>
    </template>
  </UAlert>
</template>
