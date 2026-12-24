<script setup lang="ts">
const props = defineProps<{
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

// position and size of the transaction ID's block, in mm. The block is the header line above the ID's line. It sits on the top half when folded in two, and on the middle panel when folded in three
const BLOCK_TOP = 110
const BLOCK_LEFT = 25
const HEADER_HEIGHT = 6
const ID_HEIGHT = 12
const BLOCK_HEIGHT = HEADER_HEIGHT + ID_HEIGHT

// how far, in mm, the decoys spread above and below the spot the fold lays them on. A fold 1mm off moves them by 2mm
const DECOY_SPREAD = 5
// how far, in mm, each decoy moves at random within that spread
const DECOY_JITTER = 1
// how far, in mm, each decoy moves at random to the left or right, so a sheet folded askew shows no decoy standing out from the others
const DECOY_SHIFT = 2

/**
 * Get the top of the decoys' spot, in mm. Folding the page at `fold` lays this spot on the transaction ID's block
 */
function mirroredTop(fold: number) {
  return 2 * fold - BLOCK_TOP - BLOCK_HEIGHT
}

/**
 * Make three fake IDs, each placed at random around the decoys' spot. Light through the envelope shows them written over the real ID
 */
function makeDecoys() {
  return [-1, 0, 1].map((step) => ({
    id: Array.from({ length: props.transactionId.length }, () =>
      Math.floor(Math.random() * 10),
    ).join(''),
    top:
      step * (DECOY_SPREAD - DECOY_JITTER) +
      (Math.random() * 2 - 1) * DECOY_JITTER,
    left: (Math.random() * 2 - 1) * DECOY_SHIFT,
  }))
}

// new decoys after each print, so no two printed slips share them
const decoys = ref(makeDecoys())
useEventListener('afterprint', () => {
  decoys.value = makeDecoys()
})

// the real block, then the decoys for each fold. The decoys are printed upside down, so the fold turns them the same way as the real block
const blocks = computed(() => [
  { id: props.transactionId, top: BLOCK_TOP, left: BLOCK_LEFT, decoy: false },
  ...[FOLD_IN_TWO, FOLDS_IN_THREE[1]!].flatMap((fold) =>
    decoys.value.map(({ id, top, left }) => ({
      id,
      top: mirroredTop(fold) + top,
      left: BLOCK_LEFT + left,
      decoy: true,
    })),
  ),
])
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
      v-for="(block, index) in blocks"
      :key="index"
      :aria-hidden="block.decoy"
      class="absolute"
      :class="{ '-scale-y-100': block.decoy }"
      :style="{ top: `${block.top}mm`, left: `${block.left}mm` }"
    >
      <div class="text-[10pt]" :style="{ lineHeight: `${HEADER_HEIGHT}mm` }">
        {{ t('components.depositInstructionsModal.transactionId') }}
      </div>
      <div
        class="font-mono text-[28pt] font-bold tracking-wider"
        :style="{ lineHeight: `${ID_HEIGHT}mm` }"
      >
        {{ block.id }}
      </div>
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
