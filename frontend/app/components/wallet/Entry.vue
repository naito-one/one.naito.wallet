<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { session } from '~/lib/session'
import { canModify, type WalletItem } from '~/lib/walletItem'

const props = defineProps<{
  item: WalletItem
  /**
   * The nickname of the user who shared the wallet, or undefined when nobody shared it or we don't know them
   */
  issuerName: string | undefined
  /**
   * True when the issuer we have to verify is a known user whose keys changed, rather than someone we never verified
   */
  unverifiedIssuerKnown: boolean
  /**
   * True when this device keeps every row of the wallet downloaded
   */
  keptOffline: boolean
  /**
   * True while this wallet is being copied
   */
  forking: boolean
  /**
   * True while any wallet is being copied, since only one can be at a time
   */
  busy: boolean
}>()

const emit = defineEmits<{
  offline: [keep: boolean]
  continueRotation: []
  share: []
  rename: []
  fork: []
  export: []
  delete: []
}>()

const { t } = useI18n()

/**
 * What the row of a wallet that can't be used as usual shows
 */
interface Note {
  text: string
  icon: string
  color: string
  /**
   * Scroll the stripes, which says something is running rather than waiting
   */
  scroll?: boolean
}

/**
 * The note to show on the wallet, or none when it can be used as usual
 *
 * A rotation this session runs wins over the flag the server publishes for it, so the session running it sees its own progress rather than `rotating`
 *
 * Verifying the issuer of a grant, and holding no key at all, win over a rotation someone else is running: both tell the user something they can act on and that stays true once the rotation ends, while the rotation tells them only to wait
 */
const note = computed<Note | null>(() => {
  const { item } = props
  // nothing is known about a wallet until the session is open and the stored grants are unwrapped, so we show no note meanwhile
  if (!item.ready) {
    return null
  }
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
  // checked after rotatingHere, as both will be true if the current session is rotating, and we want the other message in that case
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

// only a trusted device keeps a wallet available offline, since an untrusted one clears its database when its tab closes
const trusted = computed(() => session.value?.trusted === true)

/**
 * One action on the wallet, which the row shows as a button and the overflow menu as an item
 */
interface Action {
  icon: string
  /**
   * Classes for the icon, where the action draws it differently depending on the state of the wallet
   */
  iconClass?: string
  /**
   * The tooltip of the button, and the label of the item in the overflow menu
   */
  text: string
  /**
   * False when there is nothing for this action to do on this wallet, so the row leaves it out
   */
  visible?: boolean
  disabled?: boolean
  /**
   * True while the action is running, which draws its button as a spinner
   */
  loading?: boolean
  /**
   * True when the overflow menu holds this action below the `md` breakpoint, where the row has no room for every button
   */
  overflow?: boolean
  select: () => void
}

const actions = computed<Action[]>(() => {
  const { item } = props
  const all: Action[] = [
    {
      icon: 'tabler:cloud-down',
      iconClass: `${props.keptOffline ? 'text-primary' : ''} text-xl`,
      text: t('components.walletEntry.actions.offline'),
      visible: trusted.value,
      disabled: item.unopened || item.revoked || item.rotating,
      select: () => emit('offline', !props.keptOffline),
    },
    // FIXME: this button isn't what was mocked up. But right now, rotations resume automatically, so it's never shown
    {
      icon: 'material-symbols:lock-reset-rounded',
      text: t('components.walletEntry.actions.continueRotation'),
      visible: item.stuck,
      select: () => emit('continueRotation'),
    },
    {
      icon: 'material-symbols:share-outline',
      text: t('general.share'),
      // the share action is simply not shown when using without account
      visible: item.owner && Boolean(session.value),
      disabled: !canModify(item),
      select: () => emit('share'),
    },
    {
      icon: 'material-symbols:edit-outline-rounded',
      text: t('components.walletEntry.actions.rename'),
      disabled: !item.canWrite || item.unopened || !canModify(item),
      overflow: true,
      select: () => emit('rename'),
    },
    {
      icon: 'material-symbols:download-rounded',
      text: t('components.walletEntry.actions.export'),
      // nothing of a wallet this device can't open is readable, so there is nothing to write to a file
      disabled: item.unopened,
      overflow: true,
      select: () => emit('export'),
    },
    {
      icon: 'material-symbols:content-copy-outline-rounded',
      text: t('components.walletEntry.actions.fork'),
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
      // the menu has no spinner of its own, so a running action is only closed to further clicks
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
    <!-- Name and actions -->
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
          class="self-center"
        />
      </UTooltip>
      <IconButton
        v-for="action of actions"
        :key="action.icon"
        :label="action.text"
        :class="`${action.overflow ? 'hidden' : ''} w-13 justify-center`"
        color="neutral"
        variant="ghost"
        :disabled="action.disabled"
        :loading="action.loading"
        @click="action.select()"
      >
        <UIcon
          v-if="!action.loading"
          :name="action.icon"
          :class="action.iconClass"
        />
      </IconButton>
      <UDropdownMenu arrow :items="menu">
        <IconButton
          :label="$t('components.walletEntry.actions.more')"
          icon="material-symbols:more-horiz"
          square
          color="neutral"
          variant="ghost"
          class="w-13 justify-center"
        />
      </UDropdownMenu>
    </div>
    <!-- Notes -->
    <div v-if="note" class="relative z-10 p-4 pt-0">
      <UIcon :name="note.icon" class="mr-2" />
      <span> {{ note.text }}</span>
    </div>
  </li>
</template>
