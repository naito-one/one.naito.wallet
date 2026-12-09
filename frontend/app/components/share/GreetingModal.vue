<script setup lang="ts">
import { qrSvg } from '~/lib/qr'
import { share } from '~/utils'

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
    icon: 'material-symbols:check-circle-outline-rounded',
  })
  open.value = false
}

/**
 * True if the device has a share sheet, as in the apps and most phone browsers
 */
const canShare = ref(false)
onMounted(async () => {
  const { Share } = await import('@capacitor/share')
  canShare.value = (await Share.canShare()).value
})

const failed = useErrorToast()
async function shareLink() {
  try {
    await share({
      url: props.link,
      dialogTitle: t('components.shareGreetingModal.share'),
    })
  } catch (e) {
    // Firefox on Android never settles a dismissed share. It then refuses every later share as still in progress
    if (e instanceof DOMException && e.name === 'InvalidStateError') {
      await copyLink()
      return
    }
    failed(t('components.shareGreetingModal.shareFailed'), e)
  }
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
            v-if="!canShare"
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
          <UButton
            v-else
            leading-icon="material-symbols:share-outline"
            block
            @click="shareLink"
          >
            {{ $t('components.shareGreetingModal.share') }}
          </UButton>
        </div>
      </section>
    </template>
  </UModal>
</template>
