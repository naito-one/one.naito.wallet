<template>
  <div class="flex w-full items-center gap-4">
    <USkeleton class="size-10 shrink-0 rounded-full" />
    <div class="flex grow flex-col gap-1">
      <div class="flex justify-between gap-2">
        <USkeleton class="my-1 h-4 w-28" />
        <USkeleton class="my-0.5 h-3.5 w-48" />
      </div>
      <USkeleton class="h-1 w-full" />
      <USkeleton class="my-0.75 h-3.5 w-20" />
    </div>
  </div>
</template>
