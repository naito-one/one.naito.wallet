<template>
  <UAlert color="neutral" variant="soft">
    <template #description>
      <UIcon name="material-symbols:error-outline-rounded" class="me-1" />
      <i18n-t
        scope="global"
        keypath="components.alertUntrustedDevice.base"
        tag="span"
      >
        <template v-slot:trust>
          {{ $t('pages.login.form.trust') }}
        </template>
        <template v-slot:more>
          <NaitoOneLink
            page="changingPassword"
            :tooltip="$t('components.alertUntrustedDevice.moreTooltip')"
            >{{ $t('general.learnMore') }}</NaitoOneLink
          >
        </template>
      </i18n-t>
    </template>
  </UAlert>
</template>
