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
  target: Ref<HTMLInputElement | null>
  /**
   * Text to fit, such as the current amount
   */
  text: MaybeRefOrGetter<string>
  /**
   * Maximum font size in px. Defaults to 72, the size of `text-7xl`
   */
  max?: MaybeRefOrGetter<number>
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
  const fontSize = ref(toValue(max))
  // font size in px the text is measured at
  const REF_SIZE = 100

  let ro: ResizeObserver | null = null
  let probe: HTMLSpanElement | null = null

  function measure(str: string, cs: CSSStyleDeclaration): number {
    if (!probe) {
      probe = document.createElement('span')
      probe.style.cssText =
        'position:absolute;left:-9999px;top:-9999px;white-space:pre;visibility:hidden;'
      document.body.appendChild(probe)
    }
    probe.style.fontFamily = cs.fontFamily
    probe.style.fontWeight = cs.fontWeight
    probe.style.fontStyle = cs.fontStyle
    probe.style.letterSpacing = cs.letterSpacing
    probe.style.fontVariantNumeric = cs.fontVariantNumeric
    probe.style.fontSize = `${REF_SIZE}px`
    probe.textContent = str
    return probe.getBoundingClientRect().width
  }

  async function fit() {
    const el = target.value
    if (!el) return

    const cs = getComputedStyle(el)
    // layout width, ignores css animations
    const width = el.offsetWidth
    const border =
      (parseFloat(cs.borderLeftWidth) || 0) +
      (parseFloat(cs.borderRightWidth) || 0)
    const pad =
      (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)
    const available = width - border - pad - padding
    if (available <= 0) return

    const str = el.value || '0'

    // measure with a span and not a canvas. more robust
    const widthAtRef = measure(str, cs)
    if (widthAtRef <= 0) return

    const ideal = (available / widthAtRef) * REF_SIZE
    fontSize.value = Math.max(min, Math.min(toValue(max), ideal))
  }

  onMounted(() => {
    // debounce by about one frame
    const fitDebounced = useDebounceFn(fit, 16)
    useEventListener(window, 'resize', fitDebounced, { passive: true })
  })

  onBeforeUnmount(() => {
    ro?.disconnect()
    ro = null
    probe?.remove()
    probe = null
  })

  // a new maximum usually comes with a new layout, so the width changed too.
  // the target is watched too, since an input behind a v-if can mount after its text is set
  watch([target, () => toValue(text), () => toValue(max)], fit, {
    flush: 'post',
  })

  return { fontSize, fit }
}
