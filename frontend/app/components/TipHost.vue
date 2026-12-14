<script setup lang="ts">
import {
  closeTip,
  registeredTips,
  TIPS_OFF,
  triggeredTips,
  type Tip,
  type TipId,
} from '~/lib/tips'
import { noOpenAutoFocus } from '~/utils'

// shows one registered tip at a time, in a single popover that `useTour` moves between the tip's steps

const { t } = useI18n()
const route = useRoute()

const { seen, query } = useSeenTips()
// on a new device, the tips closed on another one are still to come
const loading = useFirstSync(['seen_tips'], query)

/**
 * Tips closed here whose row the live query doesn't return yet, and `TIPS_OFF` once turned off here. Without it, the tip would show again in the meantime
 */
const closed = reactive(new Set<string>())
watch(seen, (stored) => {
  for (const id of closed) {
    if (stored.has(id)) {
      closed.delete(id)
    }
  }
})

function isSeen(id: string) {
  return seen.value.has(id) || closed.has(id)
}

/**
 * Tips the user hid by pressing elsewhere. We show them again on the next page or tab
 */
const postponed = reactive(new Set<TipId>())

/**
 * Tips that apply and that the user hasn't closed
 */
const pending = computed(() =>
  loading.value || isSeen(TIPS_OFF)
    ? []
    : [...registeredTips].filter(
        (tip) => !isSeen(tip.id) && !postponed.has(tip.id) && tip.when(),
      ),
)

// an event belongs to the page it happened on
watch(
  () => route.path,
  () => triggeredTips.clear(),
)
// the pages with tabs keep the open one in the `tab` query param
watch(
  () => [route.path, route.query.tab],
  () => postponed.clear(),
)

/**
 * The tip on screen, with the element of each step. A step whose target isn't on screen when the tip starts is centred
 */
const shown = shallowRef<{ tip: Tip; targets: (Element | null)[] } | null>(null)

const tour = useTour(() => {
  if (!shown.value) {
    return []
  }
  const { tip, targets } = shown.value
  return toValue(tip.steps).map((step, index) => ({
    ...step,
    target: targets[index] ?? null,
  }))
})

function visible(element: Element) {
  return element.isConnected && element.getClientRects().length > 0
}

// a modal hides the rest of the page from screen readers with `data-aria-hidden`. Other covered parts are inert, such as the page behind the mobile menu
function covered(element: Element) {
  return element.closest('[data-aria-hidden], [inert]') !== null
}

function resolve(name: string): Element | null {
  return (
    [...document.querySelectorAll(`[data-tip="${name}"]`)].find(
      (element) => visible(element) && !covered(element),
    ) ?? null
  )
}

/**
 * Step each tip got to before it was hidden, so it shows again from there
 */
const reached = new Map<TipId, number>()
watch(
  () => tour.index.value,
  (index) => {
    if (shown.value) {
      reached.set(shown.value.tip.id, index)
    }
  },
)

/**
 * Show the first pending tip whose target is on screen. Hide the shown tip once it no longer applies or a modal covers it. A hidden tip shows again later, because the user never closed it
 */
function evaluate() {
  if (shown.value) {
    const { tip, targets } = shown.value
    const index = tour.index.value
    const step = toValue(tip.steps)[index]
    // the target may have been drawn again since the tip started, such as a chart whose data changed
    const target = step ? resolve(toValue(step.target)) : null
    if (!pending.value.includes(tip) || (!target && targets[index])) {
      hide()
    } else if (target && target !== targets[index]) {
      shown.value = { tip, targets: targets.with(index, target) }
    }
    return
  }
  for (const tip of pending.value) {
    const steps = toValue(tip.steps)
    const from = Math.min(reached.get(tip.id) ?? 0, steps.length - 1)
    const targets = steps.map((step) => resolve(toValue(step.target)))
    if (targets[from]) {
      shown.value = { tip, targets }
      tour.start(from)
      return
    }
  }
}

// targets appear, move and get covered without anything reactive telling us, so we look again once per frame in which the page changed
let frame = 0
function schedule() {
  if (!frame) {
    frame = requestAnimationFrame(() => {
      frame = 0
      evaluate()
    })
  }
}

watch(pending, schedule)
onMounted(schedule)
useEventListener('resize', schedule)
useMutationObserver(
  () => (pending.value.length > 0 ? document.body : null),
  schedule,
  {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-aria-hidden', 'inert', 'class', 'style'],
  },
)

function hide() {
  shown.value = null
  tour.finish()
}

function remember(id: TipId | typeof TIPS_OFF) {
  closed.add(id)
  closeTip(id).catch(console.error)
}

function close() {
  if (shown.value) {
    remember(shown.value.tip.id)
  }
  hide()
}

/**
 * Hide the tip until the next page or tab. A press elsewhere may be meant for the page rather than the tip, so it doesn't close the tip
 */
function postpone() {
  if (shown.value) {
    postponed.add(shown.value.tip.id)
  }
  hide()
}

const toast = useToast()

function turnOff() {
  remember(TIPS_OFF)
  hide()
  toast.add({
    title: t('components.tipHost.turnedOff'),
    description: t('components.tipHost.turnedOffDescription'),
  })
}

// a click on the target goes through to it, then moves to the next step, or closes the tip after the last one, because the user did what the step asked
useEventListener(document, 'click', (event) => {
  if (onTarget(event)) {
    if (tour.hasNext.value) {
      tour.next()
    } else {
      close()
    }
  }
})

function onTarget(event: Event) {
  const target = tour.reference.value
  return (
    target instanceof Element &&
    event.target instanceof Node &&
    target.contains(event.target)
  )
}

// we outline the target with a style rule instead of a measured overlay. The outline then follows the target while a modal scales in
watch(
  () => tour.reference.value,
  (element, previous) => {
    if (previous instanceof Element) {
      previous.removeAttribute('data-tip-target')
    }
    if (element instanceof Element) {
      element.setAttribute('data-tip-target', '')
    }
  },
)
onScopeDispose(() => {
  const element = tour.reference.value
  if (element instanceof Element) {
    element.removeAttribute('data-tip-target')
  }
})

const centred = computed(() => tour.current.value?.target === null)
</script>

<template>
  <!-- mounted only while a tip shows, so its portal comes after any open modal in the page. A modal takes a click on a layer placed before it as a click outside, and closes. The z-index keeps it above the sidebar's z-100 -->
  <UPopover
    v-if="tour.open.value"
    open
    :reference="tour.reference.value"
    :arrow="!centred"
    :ui="{ content: 'z-110 ring-info', arrow: 'stroke-info' }"
    :content="{
      side: tour.current.value?.side ?? 'bottom',
      sideOffset: 10,
      collisionPadding: 8,
      // the popover hides while the user scrolls the target away, instead of floating over the rest of the page
      hideWhenDetached: true,
      // follows a target that moves without resizing, such as one in a modal that is still scaling in
      updatePositionStrategy: 'always',
      // a press elsewhere hides the tip and still reaches what is under it. Focus moving elsewhere doesn't hide it, such as a closing modal giving the focus back to its button
      onInteractOutside: (event: Event) => {
        if (
          event.type !== 'dismissableLayer.pointerDownOutside' ||
          onTarget(event)
        ) {
          event.preventDefault()
        }
      },
      // a tip never takes the focus from the field the user is typing in, nor gives it to the target when it closes
      onCloseAutoFocus: (event: Event) => event.preventDefault(),
      ...noOpenAutoFocus,
    }"
    @update:open="
      (open: boolean) => {
        if (!open) postpone()
      }
    "
  >
    <template #content>
      <div
        v-if="tour.current.value"
        data-tip-popover
        class="flex w-[min(20rem,calc(100vw-1rem))] flex-col gap-2 p-4"
      >
        <div class="flex items-start gap-2">
          <UIcon
            name="material-symbols:lightbulb-outline-rounded"
            class="text-info mt-0.5 size-5 shrink-0"
          />
          <p class="text-highlighted grow font-semibold">
            {{ tour.current.value.title }}
          </p>
          <IconButton
            icon="material-symbols:close-rounded"
            :label="$t('components.tipHost.close')"
            color="neutral"
            variant="ghost"
            size="xs"
            class="-m-1"
            @click="close"
          />
        </div>
        <p class="text-muted text-sm">{{ tour.current.value.body }}</p>
        <NaitoOneLink
          v-if="tour.current.value.link"
          :page="tour.current.value.link"
          class="self-start text-sm"
          >{{ $t('general.learnMore') }}</NaitoOneLink
        >
        <div class="flex items-center gap-2 pt-1">
          <UButton
            variant="link"
            color="neutral"
            size="sm"
            class="-ms-2.5"
            @click="turnOff"
          >
            {{ $t('components.tipHost.turnOff') }}
          </UButton>
          <span class="grow" />
          <span
            v-if="tour.total.value > 1"
            class="text-muted text-xs tabular-nums"
          >
            {{ tour.index.value + 1 }} / {{ tour.total.value }}
          </span>
          <UButton
            v-if="tour.hasPrev.value"
            color="neutral"
            variant="outline"
            size="sm"
            @click="tour.prev()"
          >
            {{ $t('components.tipHost.back') }}
          </UButton>
          <UButton
            color="info"
            size="sm"
            @click="tour.hasNext.value ? tour.next() : close()"
          >
            {{
              tour.hasNext.value
                ? $t('components.tipHost.next')
                : $t('components.tipHost.gotIt')
            }}
          </UButton>
        </div>
      </div>
    </template>
  </UPopover>
</template>

<style>
[data-tip-target] {
  outline: 2px solid color-mix(in oklab, var(--ui-info) 50%, transparent);
  outline-offset: 3px;
}

/* the outline follows the target's corners. A target without rounded corners, such as a form field, gets some, while Tailwind's rounded-* utilities still win from their later layer */
@layer base {
  [data-tip-target] {
    border-radius: calc(var(--ui-radius) * 2);
  }
}
</style>
