<template>
  <div class="w-full">
    <div class="flex w-full gap-4">
      <USkeleton class="size-10 shrink-0 rounded-full" />
      <div class="flex grow flex-col items-start">
        <USkeleton class="my-1 h-4 w-40" />
        <USkeleton class="my-1 h-4 w-80" />
      </div>
      <div class="flex shrink-0 flex-col items-end">
        <USkeleton class="my-1 h-4 w-20" />
        <USkeleton class="my-1 h-3 w-18" />
      </div>
    </div>
  </div>
</template>
