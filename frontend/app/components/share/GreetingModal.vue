<script setup lang="ts">
const toast = useToast()

const props = defineProps<{ link: string }>()
const open = defineModel<boolean>({ required: true })

async function copyLink() {
  await navigator.clipboard.writeText(props.link)
  toast.add({ title: 'Greeting link copied', color: 'success' })
  open.value = false
}
</script>
<template>
  <UModal v-model:open="open" title="Your greeting link">
    <template #body>
      <section class="flex flex-col gap-6">
        <p>
          Have the person you trust scan this QR code in person, or send them
          the link below through a secure channel.
        </p>
        <!-- TODO: QR Code from link with medium-high density, full-width, height = width -->
        <UInput variant="subtle" readonly :value="link" />
        <div class="flex gap-2">
          <UButton color="neutral" block variant="soft" @click="open = false">
            {{ $t('general.close') }}
          </UButton>
          <UButton
            leading-icon="material-symbols:content-copy-outline-rounded"
            block
            @click="copyLink"
          >
            Copy link
          </UButton>
        </div>
      </section>
    </template>
  </UModal>
</template>
