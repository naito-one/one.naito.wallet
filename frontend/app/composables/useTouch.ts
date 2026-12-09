/**
 * Returns true while the main pointer is a finger
 */
export default function useTouch() {
  return useMediaQuery('(pointer: coarse)')
}
