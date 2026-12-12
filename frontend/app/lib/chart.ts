import { DateTime } from 'luxon'
import { formatMoney } from './money'
import type { BucketUnit } from './spans'
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PieController,
  PointElement,
  Tooltip,
  type Chart as ChartInstance,
  type ChartConfiguration,
  type ChartArea,
  type ChartType,
  type Scale,
  type Plugin,
} from 'chart.js'

/**
 * Blur of hidden axis labels, in pixels. Matches the `blur-md` class of hidden amounts
 */
const HIDE_BLUR = 6

/**
 * Options of the hide-amounts plugin, per chart
 */
export interface HideAmountsOptions {
  /**
   * True if the amounts are hidden. Follows `useAmountsHidden`
   */
  hidden: boolean
  /**
   * Axis of the amounts. `x` for a horizontal bar chart, `y` for the others
   */
  axis: 'x' | 'y'
}

declare module 'chart.js' {
  interface PluginOptionsByType<TType extends ChartType> {
    hideAmounts?: HideAmountsOptions
  }
}

/**
 * Blur the labels of the amount axis while the amounts are hidden
 *
 * Blurring instead of removing the labels keeps the chart's layout, like `Money.vue` does
 */
const hideAmounts: Plugin<'line' | 'bar' | 'pie'> = {
  id: 'hideAmounts',
  beforeDraw(chart, _args, options) {
    if (!options?.hidden) {
      return
    }
    const scale = chart.scales[options.axis]
    if (scale) {
      blurLabelsOf(scale)
    }
  },
}

/**
 * Blur the labels of `scale` on its next draw. The grid lines stay sharp
 */
function blurLabelsOf(scale: Scale) {
  const held = scale.drawLabels.bind(scale)
  scale.drawLabels = (chartArea: ChartArea) => {
    scale.ctx.save()
    scale.ctx.filter = `blur(${HIDE_BLUR}px)`
    held(chartArea)
    scale.ctx.restore()
    // Chart.js rebuilds the scale on every resize and option change, so the wrapper only lasts one draw
    delete (scale as { drawLabels?: unknown }).drawLabels
  }
}

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PieController,
  PointElement,
  Tooltip,
  hideAmounts,
)

export { Chart }
export type { ChartConfiguration, ChartInstance }

/**
 * Axis label format of a bucket, per unit
 */
// hours leave the date out, because an hourly chart covers a couple of days at most
const BUCKET_FORMATS: Record<BucketUnit, string> = {
  hour: 'HH:mm',
  day: 'd MMM',
  week: 'd MMM',
  month: 'MMM yyyy',
}

/**
 * Get the axis labels of the buckets of a range
 */
export function bucketLabels(
  buckets: Date[],
  unit: BucketUnit,
  locale: string,
): string[] {
  return buckets.map((bucket) =>
    DateTime.fromJSDate(bucket)
      .reconfigure({ locale })
      .toFormat(BUCKET_FORMATS[unit]),
  )
}

/**
 * Colours of the amounts in every chart. Hardcoded, because a canvas can't use the theme's classes
 */
export const CHART_COLORS = {
  income: '#15803d',
  expense: '#b91c1c',
  net: '#2563eb',
  /**
   * Colour of the previous period's amounts
   */
  earlier: '#94a3b8',
  lastYear: '#c084fc',
} as const

/**
 * Get the red, green and blue of a `#rgb` or `#rrggbb` colour
 */
function channels(color: string): [number, number, number] {
  const hex = color.slice(1)
  const full =
    hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16)) as [
    number,
    number,
    number,
  ]
}

/**
 * Get a colour at `opacity`, from 0 to 1, for faded bars
 */
export function withOpacity(color: string, opacity: number): string {
  return `rgb(${channels(color).join(' ')} / ${opacity})`
}

/**
 * Get a lighter shade of a colour, mixed with `share` of white, from 0 to 1
 */
export function lighter(color: string, share: number): string {
  const mixed = channels(color).map((channel) =>
    Math.round(channel + (255 - channel) * share),
  )
  return `rgb(${mixed.join(' ')})`
}

/**
 * Format a number from Chart.js as an amount, for a tooltip or an axis label
 */
export function chartMoney(
  value: number | null,
  currency: string,
  decimals: number,
  locale: string,
): string {
  return formatMoney(value ?? 0, currency, decimals, locale)
}
