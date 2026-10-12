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
  /**
   * Element whose width constrains the text, usually the input
   */
  target: Ref<HTMLElement | null>
  /**
   * Text to fit, such as the current amount
   */
  text: MaybeRefOrGetter<string>
  /**
   * Maximum font size in px. Defaults to 72, the size of `text-7xl`
   */
  max?: number
  /**
   * Minimum font size in px. Defaults to 20
   */
  min?: number
  /**
   * Margin in px subtracted from the available width. Defaults to 4
   */
  padding?: number
}

/**
 * Get a reactive font size that keeps `text` fully visible inside `target`
 */
export function useAutoFitFontSize({
  target,
  text,
  max = 72,
  min = 20,
  padding = 4,
}: UseAutoFitFontSizeOptions) {
  const fontSize = ref(max)
  // font size in px the text is measured at
  const REF_SIZE = 100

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

    // measure with the element's own font, so it matches the rendering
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

    // debounce by about one frame
    const fitDebounced = useDebounceFn(fit, 16)
    useEventListener(window, 'resize', fitDebounced, { passive: true })

    // measure again once web fonts are loaded
    if (document.fonts?.ready) {
      await document.fonts.ready
      fit()
    }
  })

  onBeforeUnmount(() => {
    ro?.disconnect()
    ro = null
  })

  watch([() => toValue(text), target], fit, { flush: 'post' })

  return { fontSize, fit }
}
