<template>
  <UTooltip :text="$t('components.navLogin.tooltip')">
    <UButton
      to="/login"
      square
      color="neutral"
      variant="soft"
      :aria-label="$t('general.login')"
    >
      <UIcon name="material-symbols:login-rounded" />
    </UButton>
  </UTooltip>
</template>
