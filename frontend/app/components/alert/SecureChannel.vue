<template>
  <UAlert color="neutral" variant="soft">
    <template #description>
      <UIcon name="material-symbols:error-outline-rounded" class="me-1" />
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
