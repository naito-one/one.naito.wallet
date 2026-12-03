/**
 * Get the classes that fade out each side of a horizontal scroller where more content is hidden. Shows the user that the area scrolls
 */
export function useScrollVeil(
  scroller: MaybeRefOrGetter<HTMLElement | null | undefined>,
) {
  const { arrivedState, measure } = useScroll(scroller)

  // useScroll only measures on scroll. the scroller and its content can also change size, such as the import table getting columns
  useResizeObserver(() => {
    const el = toValue(scroller)
    return el ? [el, ...(Array.from(el.children) as HTMLElement[])] : null
  }, measure)

  return computed(() =>
    [
      'scroll-veil',
      arrivedState.left ? '' : 'scroll-veil-left',
      arrivedState.right ? '' : 'scroll-veil-right',
    ].join(' '),
  )
}
