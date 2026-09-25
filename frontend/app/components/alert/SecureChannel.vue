<script setup lang="ts"></script>
<template>
  <UAlert color="neutral" variant="soft">
    <template #description>
      <UIcon name="material-symbols:error-outline-rounded" class="mr-1" />
      <span>
        Only accept greetings from people you know, transmitted through secure
        channels.
        <ULink
          class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
          ><UIcon name="material-symbols:open-in-new-rounded" />Learn
          more</ULink
        >
      </span>
    </template>
  </UAlert>
</template>
