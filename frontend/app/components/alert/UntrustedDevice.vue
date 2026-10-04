<template>
  <UAlert color="neutral" variant="soft">
    <template #description>
      <UIcon name="material-symbols:error-outline-rounded" class="mr-1" />
      <i18n-t keypath="components.alertUntrustedDevice.base" tag="span">
        <template v-slot:trust>
          {{ $t('pages.login.form.trust') }}
        </template>
        <template v-slot:more>
          <UTooltip
            arrow
            :text="$t('components.alertUntrustedDevice.moreTooltip')"
          >
            <ULink
              class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
              ><UIcon name="material-symbols:open-in-new-rounded" />
              {{ $t('components.alertUntrustedDevice.more') }}</ULink
            >
          </UTooltip>
        </template>
      </i18n-t>
    </template>
  </UAlert>
</template>
