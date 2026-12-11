<template>
  <UAlert
    color="warning"
    variant="soft"
    icon="material-symbols:warning-outline-rounded"
  >
    <template #description>
      <i18n-t
        scope="global"
        keypath="components.alertSecureChannel.base"
        tag="span"
      >
        <template v-slot:more>
          <NaitoOneLink
            page="secureChannels"
            :tooltip="$t('general.secureChannelsTooltip')"
            >{{ $t('general.learnMore') }}</NaitoOneLink
          >
        </template>
      </i18n-t>
    </template>
  </UAlert>
</template>
