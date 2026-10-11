<script setup lang="ts">
import { decodeQr, greetingFragment } from '~/lib/qr'
import { runAfterRedraw } from '~/utils'

const open = defineModel<boolean>({ required: true })

const localePath = useLocalePath()

/**
 * The longest edge, in pixels, of the frame the decoder reads. A camera hands out frames far larger than a QR code needs, and every pixel above this costs time on every frame
 */
const FRAME_MAX_EDGE = 720

/**
 * Why the camera can't be used. `denied` and `unsupported` need the user to act, `unavailable` covers a device that has no camera to offer
 */
type CameraProblem = 'unsupported' | 'denied' | 'unavailable'

/**
 * What one frame or one photograph turned out to hold
 */
type Read = 'greeting' | 'other' | 'none'

/**
 * What the last read got wrong, so the user is told whether they are holding up the wrong code or no code at all
 */
type Failure = 'wrongCode' | 'noCode'

const video = useTemplateRef<HTMLVideoElement>('video')
const canvas = document.createElement('canvas')
const context = canvas.getContext('2d', { willReadFrequently: true })

/**
 * The camera stream the modal is showing, which we hold ourselves rather than through `useUserMedia`: the modal can be closed while the camera is still starting, and only the code that received a stream can release one that nothing else knows about yet
 */
const stream = ref<MediaStream | null>(null)
const problem = ref<CameraProblem | null>(null)
const starting = ref(false)
const reading = ref(false)
const failure = ref<Failure | null>(null)

watch(open, (isOpen) => (isOpen ? scan() : release()))
onUnmounted(release)

/**
 * Whether the loop reading `camera`'s frames keeps going: the modal is still open and that camera is still the one on screen
 */
function scanning(camera: MediaStream): boolean {
  return open.value && stream.value === camera && !problem.value
}

/**
 * Stop the camera and forget it, which turns its light off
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
    // an ideal constraint, so a device with only a front camera still hands one over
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
  // the modal was closed while the camera was starting, or was reopened and a second camera got there first, so this one is nobody's
  if (!open.value || stream.value) {
    release(camera)
    return
  }
  stream.value = camera
  // the modal's body is teleported, so the `<video>` only exists once it has been rendered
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
 * Returns once the camera has painted its next frame, or once the browser has painted anything (`requestVideoFrameCallback` is missing in Firefox)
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
 * The pixels of the frame the camera is showing, scaled down to `FRAME_MAX_EDGE`, or null while it has none yet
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
 * Read one frame or one photograph, and go to the greeting page when it holds a greeting link
 *
 * @param tryHarder Spend longer on a damaged code, which a photograph is worth and a camera frame is not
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
 * Read the photograph the user picked. The file is never uploaded: it is decoded here and only its greeting link is used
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
          <!-- `playsinline` keeps Safari from taking the stream fullscreen, where nothing can read frames out of it -->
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
