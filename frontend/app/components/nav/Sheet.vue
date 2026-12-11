<script setup lang="ts">
// a bottom sheet for phones. a full-screen scroller holds an empty screen above the sheet, so the sheet and its content scroll as one: one swipe can scroll the menu back to its top and keep going to close it
// we move the scroller ourselves instead of letting the browser scroll it. the WebView's flings stop too soon, and its scrolling fights our animations when the user drags or presses the menu button while the sheet still moves
// we cancel touchmove on the sheet too. without it, Chrome ignores the first tap anywhere on the page after a swipe on the sheet, even with touch-action: none

const open = defineModel<boolean>('open', { required: true })

const scroller = useTemplateRef('scroller')
const sheet = useTemplateRef('sheet')
const backdrop = useTemplateRef('backdrop')

useModalHistory(open)

/**
 * How far a swipe must carry the sheet down for it to close, as a share of the distance from open to closed. A shorter one settles back open
 */
const CLOSE_THRESHOLD = 0.55
/**
 * How long a fling keeps going, in ms. Its speed falls by a factor e every `FLING_TIME`, so it travels its release speed times `FLING_TIME` in all
 */
const FLING_TIME = 200
/**
 * How quickly the sheet settles open or closed, per ms
 */
const STIFFNESS = 0.025
/**
 * How far a finger moves before its touch is a drag rather than a tap, in px
 */
const DRAG_SLOP = 8
/**
 * Share of the screen's height, from its top, where a touch on the scrolled menu must start for its momentum to close the sheet. Lower down, only dragging the sheet past the threshold closes it
 */
const CLOSE_REGION = 1 / 3
/**
 * How far back we measure a swipe's speed when the finger lifts, in ms
 */
const VELOCITY_WINDOW = 100

// the scroll position in px. 0 is closed, openTop() is open, and beyond it the menu's content is scrolled
let y = 0
// in px per ms, positive towards the end of the menu
let velocity = 0
let frame = 0

/**
 * Get the scroll position where the sheet is fully open
 *
 * The sheet's top is then below the status bar and a small gap. When the sheet is shorter than the screen, the scroller stops earlier, at its end
 */
function openTop() {
  return Math.min(
    sheet.value!.offsetTop -
      parseFloat(getComputedStyle(scroller.value!).scrollPaddingTop),
    endTop(),
  )
}

/**
 * Get the scroll position where the menu's content is scrolled to its end
 */
function endTop() {
  return scroller.value!.scrollHeight - scroller.value!.clientHeight
}

function render() {
  backdrop.value!.style.opacity = String(Math.min(y / openTop(), 1))
  scroller.value!.scrollTop = y
}

function stop() {
  cancelAnimationFrame(frame)
}
onBeforeUnmount(stop)

/**
 * Run `step` on every frame, with the ms elapsed since the start, until it returns false
 */
function animate(step: (elapsed: number) => boolean) {
  stop()
  const start = performance.now()
  const tick = (now: number) => {
    const running = step(Math.max(now - start, 0))
    if (!running) velocity = 0
    render()
    if (running) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
}

/**
 * Scroll the menu's content on from the current velocity, slowing down by friction, and stop hard at its top or its end
 */
function fling() {
  const from = y
  const initial = velocity
  const end = initial < 0 ? openTop() : endTop()
  animate((elapsed) => {
    const decay = Math.exp(-elapsed / FLING_TIME)
    velocity = initial * decay
    const position = from + initial * FLING_TIME * (1 - decay)
    y = initial < 0 ? Math.max(position, end) : Math.min(position, end)
    return Math.abs(velocity) > 0.01 && y !== end
  })
}

/**
 * Move to `target` like a critically damped spring, starting from the current velocity, so the sheet never jumps in speed
 *
 * A spring overshoots when it starts fast towards its target. We stiffen it just enough to land on the target without passing it
 */
function glide(target: number) {
  const offset = y - target
  if (offset === 0) {
    velocity = 0
    return stop()
  }
  const initial = velocity
  const stiffness =
    initial * offset < 0 ? Math.max(STIFFNESS, -initial / offset) : STIFFNESS
  const drift = initial + stiffness * offset
  animate((elapsed) => {
    const decay = Math.exp(-stiffness * elapsed)
    const remaining = (offset + drift * elapsed) * decay
    velocity = (initial - stiffness * drift * elapsed) * decay
    const done = Math.abs(remaining) < 0.5
    y = done ? target : target + remaining
    return !done
  })
}

/**
 * Bring the sheet to rest where `open` says, from wherever it is and however fast it moves
 */
function settle() {
  if (!open.value) glide(0)
  else if (y > openTop()) fling()
  else glide(openTop())
}
watch(open, settle)

// the finger moving the sheet. a second finger takes over from the first
let pointer:
  | { id: number; lastY: number; momentumCloses: boolean; dragging: boolean }
  | undefined
let samples: { time: number; y: number }[] = []
// the browser may count a short drag as a tap. we swallow the click after a drag, so letting go over a menu item doesn't open it
let dragged = false

// a finger landing while the sheet moves catches it where it is
function onPointerDown(event: PointerEvent) {
  dragged = false
  if (event.pointerType === 'mouse') return
  stop()
  velocity = 0
  pointer = {
    id: event.pointerId,
    lastY: event.clientY,
    // a sheet that fits on the screen only scrolls into the gap above its open position, so it counts as at its top
    momentumCloses:
      y <= openTop() ||
      endTop() <= sheet.value!.offsetTop ||
      event.clientY < innerHeight * CLOSE_REGION,
    dragging: false,
  }
  samples = [{ time: event.timeStamp, y }]
}

function onPointerMove(event: PointerEvent) {
  if (event.pointerId !== pointer?.id) return
  if (!pointer.dragging) {
    if (Math.abs(event.clientY - pointer.lastY) < DRAG_SLOP) return
    pointer.dragging = true
    pointer.lastY = event.clientY
  }
  y = Math.min(Math.max(y + pointer.lastY - event.clientY, 0), endTop())
  pointer.lastY = event.clientY
  samples.push({ time: event.timeStamp, y })
  render()
}

/**
 * Get the swipe's speed over its last moves before the finger lifted. A finger that rested before lifting has a speed of 0
 */
function releaseVelocity(time: number) {
  const first = samples.find((sample) => sample.time >= time - VELOCITY_WINDOW)
  return first && time > first.time ? (y - first.y) / (time - first.time) : 0
}

// we close when the swipe would carry the sheet past the threshold
function onPointerUp(event: PointerEvent) {
  if (event.pointerId !== pointer?.id) return
  const { momentumCloses, dragging } = pointer
  pointer = undefined
  dragged = dragging
  velocity = releaseVelocity(event.timeStamp)
  const rest = momentumCloses ? y + velocity * FLING_TIME : y
  const closing = rest < openTop() * (1 - CLOSE_THRESHOLD)
  if (open.value === !closing) settle()
  else open.value = !closing
}

function onClickCapture(event: MouseEvent) {
  if (!dragged) return
  event.stopPropagation()
  event.preventDefault()
}

// a mouse wheel scrolls the menu but never moves the sheet
function onWheel(event: WheelEvent) {
  stop()
  y = Math.min(Math.max(y + event.deltaY, openTop()), endTop())
  render()
}
</script>
<template>
  <div class="fixed inset-0 z-100" :class="{ 'pointer-events-none': !open }">
    <div ref="backdrop" class="absolute inset-0 bg-black/50 opacity-0" />
    <div
      ref="scroller"
      class="relative h-full touch-none scroll-pt-[calc(env(safe-area-inset-top)+2rem)] overflow-hidden"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @touchmove.prevent
      @click.capture="onClickCapture"
      @wheel.prevent="onWheel"
    >
      <div class="h-full" @click="open = false" />
      <div
        ref="sheet"
        class="bg-default relative flow-root rounded-t-xl pb-(--safe-bottom)"
      >
        <div class="bg-accented mx-auto mt-4 mb-4 h-1.5 w-12 rounded-full" />
        <slot />
      </div>
    </div>
  </div>
</template>
