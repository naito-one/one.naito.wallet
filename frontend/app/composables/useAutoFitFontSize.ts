import {
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'
import { useEventListener, useDebounceFn } from '@vueuse/core'

export interface UseAutoFitFontSizeOptions {
  /** Element whose width constrains the text (usually the input). */
  target: Ref<HTMLElement | null>
  /** Reactive text used for measurement (e.g. the current amount as a string). */
  text: MaybeRefOrGetter<string>
  /** Maximum font size in px. @default 72 (text-7xl) */
  max?: number
  /** Minimum font size in px. @default 20 */
  min?: number
  /** Extra px of breathing room subtracted from available width. @default 4 */
  padding?: number
}

/**
 * Returns a reactive font size that keeps `text` fully visible inside `target`,
 * shrinking smoothly as the text grows (or the container narrows).
 */
export function useAutoFitFontSize({
  target,
  text,
  max = 72,
  min = 20,
  padding = 4,
}: UseAutoFitFontSizeOptions) {
  const fontSize = ref(max)
  const REF_SIZE = 100 // reference px used for canvas measurement

  let ctx: CanvasRenderingContext2D | null = null
  let ro: ResizeObserver | null = null

  function getCtx() {
    if (!ctx) {
      ctx = document.createElement('canvas').getContext('2d')
    }
    return ctx
  }

  function fit() {
    const el = target.value
    if (!el) return

    const cs = getComputedStyle(el)
    const padX =
      (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)
    const available = el.clientWidth - padX - padding
    if (available <= 0) return

    const str = toValue(text) || '0'

    const c = getCtx()
    if (!c) return

    // Use the element's actual weight + family so measurement matches rendering.
    c.font = `${cs.fontWeight} ${REF_SIZE}px ${cs.fontFamily}`
    const widthAtRef = c.measureText(str).width
    if (widthAtRef <= 0) return

    const ideal = (available / widthAtRef) * REF_SIZE
    fontSize.value = Math.max(min, Math.min(max, ideal))
  }

  onMounted(async () => {
    fit()

    if (target.value) {
      ro = new ResizeObserver(fit)
      ro.observe(target.value)
    }

    // debounce by around 1 frame
    const fitDebounced = useDebounceFn(fit, 16)
    useEventListener(window, 'resize', fitDebounced, { passive: true })

    // Re-measure once webfonts are loaded (canvas measurement depends on them).
    if (document.fonts?.ready) {
      await document.fonts.ready
      fit()
    }
  })

  onBeforeUnmount(() => {
    ro?.disconnect()
    ro = null
  })

  // Re-fit when the text or the target element changes.
  watch([() => toValue(text), target], fit, { flush: 'post' })

  return { fontSize, fit }
}
