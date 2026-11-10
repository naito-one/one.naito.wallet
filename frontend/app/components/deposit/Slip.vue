<script setup lang="ts">
defineProps<{
  /**
   * Transaction ID of the deposit, as shown to the user
   */
  transactionId: string
}>()

const { t } = useI18n()
const { deposit } = useRuntimeConfig().public
</script>

<template>
  <!-- only printed, and only while mounted, so printing any other page is unchanged -->
  <Teleport to="body">
    <div class="deposit-slip hidden bg-white text-black print:block">
      <!-- the address twice, in the DIN 5008 address field for a left window and in the one for a right window. Its height fits envelopes for A4 folded in two or in three -->
      <address
        v-for="side in ['left-[25mm]', 'left-[120mm]']"
        :key="side"
        class="absolute top-[63mm] text-[11pt] leading-snug not-italic"
        :class="side"
      >
        <div>{{ deposit.holder }}</div>
        <div>{{ deposit.street }} {{ deposit.number }}</div>
        <div>{{ deposit.postcode }} {{ deposit.city }}</div>
        <div class="uppercase">{{ deposit.country }}</div>
      </address>
      <div class="absolute top-[120mm] right-[25mm] left-[25mm]">
        <div class="text-[10pt]">
          {{ t('components.depositInstructionsModal.transactionId') }}
        </div>
        <div class="mt-[2mm] font-mono text-[28pt] font-bold tracking-wider">
          {{ transactionId }}
        </div>
      </div>
      <!-- fold marks for A4 folded in three, at 105mm and 210mm, or in two, at 148.5mm -->
      <div
        v-for="fold in ['top-[105mm]', 'top-[148.5mm]', 'top-[210mm]']"
        :key="fold"
        class="absolute left-[5mm] w-[5mm] border-t border-black"
        :class="fold"
      />
    </div>
  </Teleport>
</template>

<style>
@media print {
  @page deposit-slip {
    size: A4;
    margin: 0;
  }

  body:has(> .deposit-slip) > :not(.deposit-slip) {
    display: none !important;
  }

  .deposit-slip {
    page: deposit-slip;
    position: relative;
    width: 210mm;
    height: 297mm;
  }
}
</style>
