import { shallowRef } from 'vue'

/**
 * Colour a screen paints behind the phone's status bar, when it isn't the colour mode's background. Null to follow the colour mode
 */
export const statusBarBackground = shallowRef<'dark' | 'light' | null>(null)
