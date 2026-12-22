<script setup lang="ts">
import { decodeQr, greetingFragment } from '~/lib/qr'
import { runAfterRedraw } from '~/utils'

const open = defineModel<boolean>({ required: true })
useModalHistory(open)

const localePath = useLocalePath()

/**
 * Longest edge in pixels of the frames we decode. Larger frames are scaled down to save time
 */
const FRAME_MAX_EDGE = 720

/**
 * Reason the camera can't be used
 */
type CameraProblem = 'unsupported' | 'denied' | 'unavailable'

/**
 * Content found in a frame or photo
 */
type Read = 'greeting' | 'other' | 'none'

/**
 * Why the last read failed
 */
type Failure = 'wrongCode' | 'noCode'

const video = useTemplateRef<HTMLVideoElement>('video')
const canvas = document.createElement('canvas')
const context = canvas.getContext('2d', { willReadFrequently: true })

/**
 * Camera stream shown in the modal
 */
// not `useUserMedia`, because we have to release a stream that arrives after the modal closed
const stream = ref<MediaStream | null>(null)
const problem = ref<CameraProblem | null>(null)
const starting = ref(false)
const reading = ref(false)
const failure = ref<Failure | null>(null)

watch(open, (isOpen) => (isOpen ? scan() : release()))
onUnmounted(release)
// the system stops the camera while the app or the tab is in the background, so we stop it ourselves and start it again when the page is visible
// a permission prompt also hides the page while the camera is starting. that request carries on by itself, so we don't start a second one
useEventListener(document, 'visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    release()
  } else {
    restart()
  }
})
// once Android froze the page in the background, the WebView doesn't fire `visibilitychange` on the way back, only `resume`
useEventListener(document, 'resume', restart)

/**
 * Start the camera again if the page is visible and the modal still waits for it
 */
function restart() {
  if (
    document.visibilityState === 'visible' &&
    open.value &&
    !stream.value &&
    !starting.value &&
    !problem.value
  ) {
    void scan()
  }
}

/**
 * Returns true while the modal is open and still shows `camera`
 */
function scanning(camera: MediaStream): boolean {
  return open.value && stream.value === camera && !problem.value
}

/**
 * Stop the camera, which turns its light off
 */
function release(camera: MediaStream | null = stream.value) {
  camera?.getTracks().forEach((track) => track.stop())
  if (stream.value === camera) {
    stream.value = null
  }
}

async function scan() {
  problem.value = null
  failure.value = null
  if (!navigator.mediaDevices?.getUserMedia) {
    problem.value = 'unsupported'
    return
  }
  starting.value = true
  let camera: MediaStream
  try {
    // ideal, so a device with only a front camera still works
    camera = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
    })
  } catch (e) {
    problem.value =
      e instanceof DOMException && e.name === 'NotAllowedError'
        ? 'denied'
        : 'unavailable'
    return
  } finally {
    starting.value = false
  }
  // the modal closed while the camera started, or another camera is already shown
  if (!open.value || stream.value) {
    release(camera)
    return
  }
  stream.value = camera
  // the modal is teleported, so the `<video>` only exists after rendering
  await runAfterRedraw()
  if (video.value) {
    video.value.srcObject = camera
    await video.value.play()
  }
  while (scanning(camera)) {
    await nextFrame()
    const result = await read(frame(), false)
    if (result === 'other') {
      failure.value = 'wrongCode'
    }
  }
}

/**
 * Wait for the next video frame, or the next paint in Firefox, which lacks `requestVideoFrameCallback`
 */
function nextFrame(): Promise<unknown> {
  const element = video.value
  return new Promise((resolve) =>
    element?.requestVideoFrameCallback
      ? element.requestVideoFrameCallback(resolve)
      : requestAnimationFrame(resolve),
  )
}

/**
 * Get the current frame, scaled down to `FRAME_MAX_EDGE`. Null if there is none yet
 */
function frame(): ImageData | null {
  const element = video.value
  if (!context || !element?.videoWidth || !element.videoHeight) {
    return null
  }
  const scale = Math.min(
    1,
    FRAME_MAX_EDGE / Math.max(element.videoWidth, element.videoHeight),
  )
  canvas.width = Math.round(element.videoWidth * scale)
  canvas.height = Math.round(element.videoHeight * scale)
  context.drawImage(element, 0, 0, canvas.width, canvas.height)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

/**
 * Decode a frame or a photo, and go to the greeting page if it holds a greeting link
 *
 * @param tryHarder Spend longer on damaged codes. Worth it for photos only
 */
async function read(
  source: Blob | ImageData | null,
  tryHarder: boolean,
): Promise<Read> {
  if (!source) {
    return 'none'
  }
  const text = await decodeQr(source, tryHarder)
  if (!text) {
    return 'none'
  }
  const fragment = greetingFragment(text)
  if (!fragment) {
    return 'other'
  }
  open.value = false
  await navigateTo({ path: localePath('/greeting'), hash: `#${fragment}` })
  return 'greeting'
}

/**
 * Decode the photo the user picked, locally
 */
async function readPhoto(file: File | undefined | null) {
  if (!file || reading.value) {
    return
  }
  reading.value = true
  failure.value = null
  try {
    const result = await read(file, true)
    if (result !== 'greeting') {
      failure.value = result === 'other' ? 'wrongCode' : 'noCode'
    }
  } finally {
    reading.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="$t('components.shareScanModal.title')"
    :description="$t('components.shareScanModal.description')"
  >
    <template #body>
      <section class="flex flex-col gap-4">
        <div
          v-if="!problem"
          class="bg-elevated relative aspect-square w-full overflow-hidden rounded-md"
        >
          <!-- `playsinline` stops Safari from going fullscreen, where we can't read frames -->
          <video
            ref="video"
            class="size-full object-cover"
            autoplay
            muted
            playsinline
          ></video>
          <div
            v-if="starting"
            class="absolute inset-0 flex items-center justify-center"
          >
            <UIcon
              name="material-symbols:photo-camera-outline-rounded"
              class="text-muted size-10 animate-pulse"
            />
          </div>
        </div>

        <UAlert
          v-if="problem"
          color="neutral"
          variant="soft"
          icon="material-symbols:no-photography-outline-rounded"
          :description="$t(`components.shareScanModal.${problem}`)"
        />
        <p v-else-if="failure" class="text-error text-center">
          {{ $t(`components.shareScanModal.${failure}`) }}
        </p>
        <p v-else class="text-center">
          {{ $t('components.shareScanModal.scanning') }}
        </p>

        <UFileUpload
          accept="image/*"
          reset
          :preview="false"
          class="w-full"
          @update:model-value="readPhoto"
        >
          <template #default="{ open: pickPhoto }">
            <UButton
              color="neutral"
              variant="subtle"
              block
              :loading="reading"
              leading-icon="material-symbols:image-outline-rounded"
              @click="pickPhoto()"
            >
              {{ $t('components.shareScanModal.photo') }}
            </UButton>
          </template>
        </UFileUpload>
        <UButton color="neutral" block variant="soft" @click="open = false">
          {{ $t('general.close') }}
        </UButton>
      </section>
    </template>
  </UModal>
</template>
