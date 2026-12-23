<script setup lang="ts">
defineProps<{
  /**
   * Transaction ID of the deposit, as shown to the user
   */
  transactionId: string
}>()

const { t } = useI18n()
const { deposit } = useRuntimeConfig().public

// fold lines in mm from the top of the A4 page, for folding in two or in three equal parts
const FOLD_IN_TWO = 148.5
const FOLDS_IN_THREE = [99, 198]

// top and height of the transaction ID's line, in mm. The ID sits on the top half when folded in two, and on the middle panel when folded in three
const ID_TOP = 110
const ID_HEIGHT = 12

// space around the ID that the covers also hide, in mm. A fold 1mm off moves a cover by 2mm, so the vertical space is larger
const COVER_MARGIN_X = 3
const COVER_MARGIN_Y = 5

/**
 * Get the top of a black cover, in mm. Folding the page at `fold` lays the cover on the transaction ID, so light through the envelope can't reveal it
 */
function coverTop(fold: number) {
  return 2 * fold - ID_TOP - ID_HEIGHT - COVER_MARGIN_Y
}
</script>

<template>
  <PrintPage>
    <!-- the address twice, for envelopes with a left or a right window -->
    <!-- Swiss windows are 100×45mm, 12mm from the side, and start 52mm from the top on C5 and 48mm on C5/6. The folded sheet slides by up to 13.5mm in a C5 and 15mm in a C5/6. At 54mm, the four lines stay inside both windows wherever the sheet sits -->
    <address
      v-for="side in ['left-[33mm]', 'left-[130mm]']"
      :key="side"
      class="absolute top-[54mm] text-[11pt] leading-snug not-italic"
      :class="side"
    >
      <div>{{ deposit.holder }}</div>
      <div>{{ deposit.street }} {{ deposit.number }}</div>
      <div>{{ deposit.postcode }} {{ deposit.city }}</div>
      <div class="uppercase">{{ deposit.country }}</div>
    </address>
    <div
      class="absolute left-[25mm] text-[10pt]"
      :style="{ top: `${ID_TOP - 6}mm` }"
    >
      {{ t('components.depositInstructionsModal.transactionId') }}
    </div>
    <div
      class="absolute left-[25mm] font-mono text-[28pt] font-bold tracking-wider"
      :style="{ top: `${ID_TOP}mm`, lineHeight: `${ID_HEIGHT}mm` }"
    >
      {{ transactionId }}
    </div>
    <!-- each cover holds a hidden copy of the ID, so it gets the ID's exact width. Browsers skip backgrounds when printing, unless print-color-adjust is exact -->
    <div
      v-for="fold in [FOLD_IN_TWO, FOLDS_IN_THREE[1]!]"
      :key="fold"
      aria-hidden="true"
      class="absolute bg-black font-mono text-[28pt] font-bold tracking-wider [print-color-adjust:exact]"
      :style="{
        top: `${coverTop(fold)}mm`,
        left: `${25 - COVER_MARGIN_X}mm`,
        padding: `${COVER_MARGIN_Y}mm ${COVER_MARGIN_X}mm`,
        lineHeight: `${ID_HEIGHT}mm`,
      }"
    >
      <span class="invisible">{{ transactionId }}</span>
    </div>
    <!-- fold marks -->
    <div
      v-for="fold in [FOLD_IN_TWO, ...FOLDS_IN_THREE]"
      :key="fold"
      class="absolute left-[5mm] w-[5mm] border-t border-black"
      :style="{ top: `${fold}mm` }"
    />
  </PrintPage>
</template>
