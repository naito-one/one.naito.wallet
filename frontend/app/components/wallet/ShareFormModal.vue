<script setup lang="ts">
import * as z from 'zod'
import type * as schema from '~/db/schema'
import type { AccessLevel } from '~/lib/crypto/grant'
import { coercedString } from '~/utils'

const props = defineProps<{
  /**
   * Known users who don't have access to the wallet yet
   */
  peers: schema.KnownUser[]
  busy: boolean
  /**
   * Share the wallet with a known user. Resolves to true when it succeeded
   */
  share: (userId: string, accessLevel: AccessLevel) => Promise<boolean>
}>()

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const { t } = useI18n()

const formSchema = computed(() =>
  z.object({
    userId: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    accessLevel: z.enum(['read', 'write']),
  }),
)

const state = reactive<z.output<typeof formSchema.value>>({
  userId: '',
  accessLevel: 'read',
})

watch(open, () => {
  state.userId = ''
  state.accessLevel = 'read'
})

const checks = usePeerChecks(toRef(props, 'peers'))

const items = computed(() =>
  props.peers.map((peer) => ({
    value: peer.userId,
    label: peer.nickname,
    peer,
  })),
)

async function onSubmit() {
  if (await props.share(state.userId, state.accessLevel)) {
    open.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="$t('components.walletShareFormModal.title')"
  >
    <template #body>
      <UForm
        :schema="formSchema"
        :state="state"
        class="flex flex-col gap-4"
        @submit="onSubmit"
      >
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <UFormField name="userId" class="min-w-0 grow">
            <ItemPicker
              v-model="state.userId"
              :items="items"
              :title="$t('components.walletShareFormModal.peer')"
              width="w-(--reka-popover-trigger-width)"
            >
              <template #default="{ picked }">
                <button
                  type="button"
                  class="focus-visible:outline-primary block w-full cursor-pointer rounded-md text-start"
                >
                  <ShareKnownUser
                    v-if="picked[0]"
                    :peer="picked[0].peer"
                    :check="checks.get(picked[0].peer.id)"
                  />
                  <!-- built like the known user's row, so picking one doesn't change the height -->
                  <span
                    v-else
                    class="ring-accented text-dimmed flex items-center rounded-md text-base ring ring-inset"
                  >
                    <span class="grow truncate p-4">
                      {{ $t('components.walletShareFormModal.peer') }}
                    </span>
                    <UIcon
                      name="material-symbols:keyboard-arrow-down-rounded"
                      class="me-4 size-5 shrink-0"
                    />
                  </span>
                </button>
              </template>
              <template #item="{ item }">
                <ShareKnownUser
                  :peer="item.peer"
                  :check="checks.get(item.peer.id)"
                />
              </template>
            </ItemPicker>
          </UFormField>
          <ShareAccessLevel v-model="state.accessLevel" />
        </div>
        <UButton type="submit" block :loading="busy">
          {{ $t('general.share') }}
        </UButton>
      </UForm>
    </template>
  </UModal>
</template>
