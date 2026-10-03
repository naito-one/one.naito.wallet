<script setup lang="ts">
const toast = useToast()
const { t } = useI18n()

const props = defineProps<{ link: string }>()
const open = defineModel<boolean>({ required: true })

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
        <p>{{ $t('components.shareGreetingModal.description') }}</p>
        <!-- TODO: QR Code from link with medium-high density, full-width, height = width -->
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
