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

const route = useRoute()

// a sub page, such as /share/api, keeps its main page's entry highlighted
function active(to: string) {
  return to === '/'
    ? route.path === '/'
    : route.path === to || route.path.startsWith(`${to}/`)
}
</script>
<template>
  <nav class="pointer-events-none sticky bottom-0 flex w-full justify-center">
    <!-- the height includes the border. Chrome draws a 1px border as a whole device pixel, which is a fraction of a pixel at some zoom levels. the bar would then shift by that fraction when we reach the bottom of the page -->
    <ul
      class="bg-default dark:bg-elevated border-accented pointer-events-auto flex h-[calc(--spacing(14)+var(--safe-bottom))] grow border-t pb-(--safe-bottom) sm:max-w-md sm:rounded-t-lg sm:border-x"
    >
      <li class="grow basis-0" v-for="item in dockItems">
        <IconLink
          :label="$t(item.label)"
          class="group/nav flex h-full items-center justify-center"
          active-class="is-active"
          :active="active(item.to)"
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
