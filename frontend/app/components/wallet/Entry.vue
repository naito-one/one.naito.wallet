<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { session } from '~/lib/session'
import { canModify, type WalletItem } from '~/lib/walletItem'

const props = defineProps<{
  item: WalletItem
  /**
   * Nickname of the user who shared the wallet. Undefined if not shared or unknown
   */
  issuerName: string | undefined
  /**
   * Whether the unverified issuer is a known user whose keys changed
   */
  unverifiedIssuerKnown: boolean
  /**
   * Whether this device keeps the wallet fully downloaded
   */
  keptOffline: boolean
  /**
   * Whether this wallet is being forked
   */
  forking: boolean
  /**
   * Whether any wallet is being forked. Only one can be at a time
   */
  busy: boolean
  /**
   * Whether the row comes from the list saved by the last session. Its actions show as skeletons until the live list replaces it
   */
  stored: boolean
}>()

const emit = defineEmits<{
  offline: [keep: boolean]
  takeOverRotation: []
  share: []
  edit: []
  fork: []
  export: []
  delete: []
}>()

const { t } = useI18n()

/**
 * Warning shown on a wallet that can't be used as usual
 */
interface Note {
  text: string
  icon: string
  color: string
  /**
   * Animate the stripes, to show that something is running
   */
  scroll?: boolean
}

/**
 * Warning to show on the wallet. Null if it can be used as usual
 *
 * Problems the user can act on come before a rotation by another session, which only needs waiting
 */
const note = computed<Note | null>(() => {
  const { item } = props
  if (item.stuck) {
    return {
      text: t('components.walletEntry.status.stuck'),
      icon: 'material-symbols:gpp-maybe-outline-rounded',
      color: 'bg-good',
    }
  }
  if (item.rotatingHere) {
    return {
      text: t('components.walletEntry.status.rotatingHere'),
      icon: 'material-symbols:arming-countdown-outline-rounded',
      color: 'bg-good',
      scroll: true,
    }
  }
  if (item.revoked) {
    return {
      text: t('components.walletEntry.status.revoked'),
      icon: 'material-symbols:database-off-outline-rounded',
      color: 'bg-problem',
    }
  }
  if (item.unverified) {
    return {
      text: t(
        props.unverifiedIssuerKnown
          ? 'components.walletEntry.status.unverifiedKnown'
          : 'components.walletEntry.status.unverified',
      ),
      icon: 'material-symbols:warning-outline-rounded',
      color: 'bg-stale',
    }
  }
  if (item.held && !item.hasKey) {
    return {
      text: t('components.walletEntry.status.unreadable'),
      icon: 'material-symbols:warning-outline-rounded',
      color: 'bg-stale',
    }
  }
  // after `rotatingHere`, because both are true while this session rotates
  if (item.rotating) {
    return {
      text: t('components.walletEntry.status.rotating'),
      icon: 'material-symbols:arming-countdown-outline-rounded',
      color: 'bg-good',
      scroll: true,
    }
  }
  return null
})

// an untrusted device clears its database when the tab closes, so only a trusted one keeps wallets offline
const trusted = computed(() => session.value?.trusted === true)

/**
 * Action on the wallet, shown as a button or in the overflow menu
 */
interface Action {
  icon: string
  /**
   * Classes of the icon
   */
  iconClass?: string
  /**
   * Tooltip of the button, and label in the overflow menu
   */
  text: string
  /**
   * Whether to show the action
   */
  visible?: boolean
  disabled?: boolean
  /**
   * Whether the action is running
   */
  loading?: boolean
  /**
   * Whether the action goes in the overflow menu
   */
  overflow?: boolean
  /**
   * If given, displays a chip with the given text on the action
   */
  chip?: string
  select: () => void
}

const actions = computed<Action[]>(() => {
  const { item } = props
  const all: Action[] = [
    {
      icon: 'tabler:cloud-down',
      iconClass: `${props.keptOffline ? 'text-primary' : ''} size-5!`,
      text: t('components.walletEntry.actions.offline'),
      // the apps keep every wallet offline
      visible: trusted.value && !import.meta.native,
      disabled: item.unopened || item.revoked || item.rotating,
      select: () => emit('offline', !props.keptOffline),
    },
    // a rotation this session runs needs no takeover, unless another session holds its lock. an untrusted device would lose the rotation with the tab
    {
      icon: 'material-symbols:lock-reset-rounded',
      text: t('components.walletEntry.actions.takeOverRotation'),
      visible:
        trusted.value &&
        item.owner &&
        item.rotating &&
        (!item.rotatingHere || item.stuck) &&
        !item.unopened,
      select: () => emit('takeOverRotation'),
    },
    {
      icon: 'material-symbols:share-outline',
      text: t('general.share'),
      // sharing needs an account
      visible: item.owner && Boolean(session.value),
      disabled: !canModify(item),
      chip: item.issued.length
        ? String(Math.min(99, item.issued.length))
        : undefined,
      select: () => emit('share'),
    },
    {
      icon: 'material-symbols:edit-outline-rounded',
      text: t('components.walletEntry.actions.edit'),
      disabled: !item.canWrite || item.unopened || !canModify(item),
      overflow: true,
      select: () => emit('edit'),
    },
    {
      icon: 'material-symbols:download-rounded',
      text: t('components.walletEntry.actions.export'),
      // we can't read an unopened wallet, so there is nothing to export
      disabled: item.unopened,
      overflow: true,
      select: () => emit('export'),
    },
    {
      icon: 'material-symbols:content-copy-outline-rounded',
      text: item.revoked
        ? t('components.walletEntry.actions.keepCopy')
        : t('components.walletEntry.actions.fork'),
      disabled: props.busy || item.unopened,
      loading: props.forking,
      overflow: true,
      select: () => emit('fork'),
    },
    {
      icon: 'material-symbols:delete-outline-rounded',
      text: item.owner ? t('general.delete') : t('general.leave'),
      overflow: true,
      select: () => emit('delete'),
    },
  ]
  return all.filter((action) => action.visible !== false)
})

const menu = computed<DropdownMenuItem[]>(() =>
  actions.value
    .filter((action) => action.overflow)
    .map((action) => ({
      label: action.text,
      icon: action.icon,
      // the menu has no spinner, so a running action is disabled
      disabled: action.disabled || action.loading,
      onSelect: action.select,
    })),
)
</script>
<template>
  <li
    :class="`${note?.color ?? 'bg-elevated'} relative overflow-hidden rounded-md`"
  >
    <!-- stripes -->
    <div
      v-if="note"
      :class="`stripes ${note.scroll ? 'stripes-scroll' : ''} absolute top-0 left-0 h-full w-full`"
    ></div>
    <!-- name and actions -->
    <div class="relative z-10 flex">
      <UTooltip
        arrow
        :text="
          item.unopened
            ? $t('components.walletEntry.actions.openUnopened')
            : $t('components.walletEntry.actions.open')
        "
      >
        <ULink
          :to="`wallets/${item.wallet.id}`"
          :disabled="item.unopened"
          class="text-default flex w-0 grow flex-col p-4"
        >
          <span class="truncate">{{ item.wallet.name }}</span>
        </ULink>
      </UTooltip>
      <UTooltip
        arrow
        v-if="issuerName"
        :text="
          $t('components.walletEntry.issuerTooltip', { nickname: issuerName })
        "
      >
        <UBadge
          size="lg"
          color="secondary"
          variant="solid"
          :label="issuerName"
          class="max-w-1/3 self-center"
          :ui="{ label: 'truncate' }"
        />
      </UTooltip>
      <!-- in place of the buttons, until the live list replaces the stored row -->
      <template v-if="stored">
        <div class="mx-4 my-2 flex h-10 w-5 items-center justify-center">
          <div class="bg-muted size-4 rounded-xs"></div>
        </div>
        <div class="mx-4 my-2 flex h-10 w-5 items-center justify-center">
          <div class="bg-muted size-4 rounded-xs"></div>
        </div>
        <div class="mx-4 my-2 flex h-10 w-5 items-center justify-center">
          <div class="bg-muted size-4 rounded-xs"></div>
        </div>
      </template>
      <template v-else>
        <UChip
          v-for="action of actions"
          :key="action.icon"
          :text="action.chip"
          :show="Boolean(action.chip)"
          size="3xl"
          inset
          color="neutral"
          :ui="{
            base: 'size-5 -translate-x-1 translate-y-1 rtl:translate-x-1 rtl:left-0 rtl:right-[unset]! pointer-events-none',
          }"
        >
          <IconButton
            :label="action.text"
            :class="`${action.overflow ? 'hidden' : ''} h-full w-13 justify-center`"
            color="neutral"
            variant="ghost"
            :disabled="action.disabled"
            :loading="action.loading"
            :icon="action.icon"
            :ui="{ leadingIcon: action.iconClass }"
            @click="action.select()"
          />
        </UChip>
        <UDropdownMenu arrow :items="menu">
          <IconButton
            :label="$t('general.more')"
            icon="material-symbols:more-horiz"
            square
            color="neutral"
            variant="ghost"
            class="w-13 justify-center"
          />
        </UDropdownMenu>
      </template>
    </div>
    <!-- notes -->
    <div v-if="note" class="relative z-10 p-4 pt-0">
      <UIcon :name="note.icon" class="me-2" />
      <span> {{ note.text }}</span>
    </div>
  </li>
</template>
