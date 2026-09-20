<script setup lang="ts">
interface DockItem {
  icon: string
  /**
   * i18n translation label
   */
  label: string
  /**
   * Non-localized target path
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
  <nav>
    <ul class="border-accented flex border-t">
      <li
        class="grow basis-0"
        v-for="item in dockItems"
        :aria-label="$t(item.label)"
      >
        <UTooltip :text="$t(item.label)">
          <ULink
            class="group/nav flex h-14 items-center justify-center"
            active-class="is-active"
            :to="item.to"
          >
            <UIcon
              :name="item.icon"
              class="group-[.is-active]/nav:wallet-primary group-[.is-active:hover]/nav:wallet-primary-hover text-[1.75rem]"
            />
          </ULink>
        </UTooltip>
      </li>
    </ul>
  </nav>
</template>
