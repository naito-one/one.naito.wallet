<script setup lang="ts">
import { openBetaEnd } from '~/lib/debugLog'
import { naitoOne } from '~/lib/naitoOne'
import { lockedSession, session } from '~/lib/session'
import { subscription } from '~/lib/subscription'
import { saveFiles } from '~/utils'

const { t } = useI18n()
const failed = useErrorToast()
const appVersion = useRuntimeConfig().public.appVersion

const open = ref(false)
useModalHistory(open)

const downloading = ref(false)

async function download() {
  downloading.value = true
  try {
    // only when asked, so the login and signup pages don't load the database
    const [{ db }, { buildDebugReport }] = await Promise.all([
      import('~/db/database'),
      import('~/lib/debugReport'),
    ])
    const report = await buildDebugReport({
      db,
      appVersion,
      userId: (session.value ?? lockedSession.value)?.userId ?? null,
      account: subscription.value,
    })
    const date = new Date().toISOString().slice(0, 10)
    await saveFiles([
      {
        name: `naito-wallet-debug-report-${date}.json`,
        type: 'application/json',
        text: JSON.stringify(report, null, 2),
      },
    ])
  } catch (e) {
    failed(t('components.navFeedback.downloadFailed'), e)
  } finally {
    downloading.value = false
  }
}
</script>

<template>
  <template v-if="openBetaEnd">
    <IconButton
      :label="$t('components.navFeedback.tooltip')"
      square
      color="info"
      variant="solid"
      icon="material-symbols:forum-outline-rounded"
      @click="open = true"
    />
    <UModal v-model:open="open" :title="$t('components.navFeedback.title')">
      <template #body>
        <div class="flex flex-col gap-3">
          <p>{{ $t('components.navFeedback.description') }}</p>
          <ol class="flex list-decimal flex-col gap-4 ps-5">
            <li>{{ $t('components.navFeedback.screenshot') }}</li>
            <li class="space-y-2">
              <p>{{ $t('components.navFeedback.report') }}</p>
              <UButton
                :loading="downloading"
                color="neutral"
                variant="soft"
                icon="material-symbols:download-rounded"
                @click="download"
                >{{ $t('components.navFeedback.download') }}</UButton
              >
            </li>
            <li>
              <div class="flex flex-col gap-2">
                <span>{{ $t('components.navFeedback.send') }}</span>
              </div>
            </li>
          </ol>
          <p class="mt-3">{{ $t('components.navFeedback.wentWell') }}</p>
          <UButton
            class="mt-3"
            :to="naitoOne.support"
            target="_blank"
            block
            icon="material-symbols:forum-outline-rounded"
            >{{ $t('components.navFeedback.contact') }}</UButton
          >
        </div>
      </template>
    </UModal>
  </template>
</template>
