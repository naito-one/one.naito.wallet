<script setup lang="ts">
interface DockItem {
  icon: string
  /**
   * Translation key of the label
   */
  label: string
  /**
   * Target path, before localization
   */
  to: string
}

const dockItems: DockItem[] = [
  {
    icon: 'material-symbols:account-balance-wallet-outline',
    label: 'pages.index.index',
    to: '/',
  },
  {
    icon: 'material-symbols:share-outline',
    label: 'pages.share.share',
    to: '/share',
  },
  {
    icon: 'material-symbols:encrypted-outline-rounded',
    label: 'pages.settings.settings',
    to: '/settings',
  },
  {
    icon: 'material-symbols:sim-card-outline-rounded',
    label: 'pages.subscription.subscription',
    to: '/subscription',
  },
]
</script>
<template>
  <nav class="fixed bottom-0 left-0 flex w-full justify-center">
    <ul
      class="bg-default border-accented flex grow border-t sm:max-w-md sm:rounded-t-lg sm:border-x"
    >
      <li class="grow basis-0" v-for="item in dockItems">
        <IconLink
          :label="$t(item.label)"
          class="group/nav flex h-12 items-center justify-center"
          active-class="is-active"
          :to="item.to"
        >
          <UIcon
            :name="item.icon"
            class="group-[.is-active]/nav:wallet-primary group-[.is-active:hover]/nav:wallet-primary-hover text-xl"
          />
        </IconLink>
      </li>
    </ul>
  </nav>
</template>
