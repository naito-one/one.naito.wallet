<script setup lang="ts">
import { logout, session } from '~/lib/session'

const localePath = useLocalePath()

async function onLogout() {
  await logout()
  await navigateTo(localePath('/login'))
}
</script>
<template>
  <main class="relative h-0 min-h-screen bg-neutral-100 pt-16">
    <header
      class="fixed top-0 left-0 z-20 flex h-16 w-full items-center gap-4 bg-white p-4 shadow"
    >
      <span v-if="session" class="ml-auto"> Welcome {{ session.userId }} </span>
      <UButton v-if="session" @click="onLogout"> Logout </UButton>
    </header>
    <slot />
  </main>
</template>
