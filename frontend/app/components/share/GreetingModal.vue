<script setup lang="ts">
import { qrSvg } from '~/lib/qr'

const toast = useToast()
const { t } = useI18n()

const props = defineProps<{ link: string }>()
const open = defineModel<boolean>({ required: true })
useModalHistory(open)

const qr = computed(() => qrSvg(props.link))

async function copyLink() {
  await navigator.clipboard.writeText(props.link)
  toast.add({
    title: t('components.shareGreetingModal.copied'),
    color: 'success',
  })
  open.value = false
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="$t('components.shareGreetingModal.title')"
  >
    <template #body>
      <section class="flex flex-col gap-6">
        <i18n-t
          keypath="components.shareGreetingModal.description.base"
          tag="p"
        >
          <template v-slot:channel>
            <NaitoOneLink
              page="secureChannels"
              :tooltip="$t('general.secureChannelsTooltip')"
              >{{
                $t('components.shareGreetingModal.description.channel')
              }}</NaitoOneLink
            >
          </template>
        </i18n-t>
        <!-- black on white in both themes, because cameras expect that contrast -->
        <div
          class="w-full overflow-hidden rounded-md bg-white [&>svg]:w-full"
          role="img"
          :aria-label="$t('components.shareGreetingModal.qr')"
          v-html="qr"
        ></div>
        <UInput variant="subtle" readonly :value="link" />
        <div class="flex gap-2">
          <UButton color="neutral" block variant="soft" @click="open = false">
            {{ $t('general.close') }}
          </UButton>
          <UTooltip
            arrow
            :text="$t('components.shareGreetingModal.copyTooltip')"
          >
            <UButton
              leading-icon="material-symbols:content-copy-outline-rounded"
              block
              @click="copyLink"
            >
              {{ $t('components.shareGreetingModal.copy') }}
            </UButton>
          </UTooltip>
        </div>
      </section>
    </template>
  </UModal>
</template>
