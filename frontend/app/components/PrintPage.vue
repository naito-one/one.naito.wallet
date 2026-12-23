<template>
  <!-- only printed, and only while mounted, so printing any other page is unchanged -->
  <Teleport to="body">
    <div class="print-page hidden bg-white text-black print:block">
      <slot />
    </div>
  </Teleport>
</template>

<style>
@media print {
  @page print-page {
    size: A4;
    margin: 0;
  }

  body:has(> .print-page) > :not(.print-page) {
    display: none !important;
  }

  .print-page {
    page: print-page;
    position: relative;
    width: 210mm;
    /* no height: every child is positioned, and a 297mm tall box printed an empty second page in Firefox */
  }
}
</style>
