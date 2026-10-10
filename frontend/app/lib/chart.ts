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
 * The axis the amounts are on, which is the one the hide-amounts setting blurs
 *
 * A horizontal bar chart puts them on `x` and every other chart on `y`, so the plugin reads the scale's own axis rather than its id
 */
const VALUE_AXIS_IDS = ['x', 'y'] as const

/**
 * How much the hidden figures of an axis are blurred, in pixels, matched to the `blur-md` the amounts elsewhere carry
 */
const HIDE_BLUR = 6

/**
 * What the hide-amounts plugin is told, per chart
 */
export interface HideAmountsOptions {
  /**
   * Whether the figures are hidden, which is the user's `hideAmounts` preference
   */
  hidden: boolean
  /**
   * Which axis carries the amounts, so a horizontal bar chart blurs its x labels and a line chart its y labels
   */
  axis: 'x' | 'y'
}

declare module 'chart.js' {
  interface PluginOptionsByType<TType extends ChartType> {
    hideAmounts?: HideAmountsOptions
  }
}

/**
 * Blur the labels of the value axis while the user has the amounts hidden
 *
 * The labels are drawn and then blurred rather than left out, so the chart keeps the shape and the spacing it has with them: a hidden figure is unreadable over the user's shoulder and comes back the moment they turn the setting off, the way `Money.vue` blurs a figure in the page
 */
const hideAmounts: Plugin<'line' | 'bar' | 'pie'> = {
  id: 'hideAmounts',
  beforeDraw(chart, _args, options) {
    if (!options?.hidden) {
      return
    }
    for (const id of VALUE_AXIS_IDS) {
      const scale = chart.scales[id]
      if (!scale || id !== options.axis) {
        continue
      }
      blurLabelsOf(scale)
    }
  },
}

/**
 * Draw one scale's labels through a blur, by wrapping the method the scale draws them with
 *
 * Chart.js draws a scale's labels and its grid in two passes, which is what lets the figures be blurred while the lines behind them stay sharp
 */
function blurLabelsOf(scale: Scale) {
  const held = scale.drawLabels.bind(scale)
  scale.drawLabels = (chartArea: ChartArea) => {
    scale.ctx.save()
    scale.ctx.filter = `blur(${HIDE_BLUR}px)`
    held(chartArea)
    scale.ctx.restore()
    // the wrapper is put on the scale instance, which Chart.js builds again on every resize and option change, so it is taken off after the one draw it was added for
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
 * How a bucket is named on an axis, one format per unit
 *
 * The hour format leaves the date out, since a chart cut by the hour never covers more than a couple of days
 */
const BUCKET_FORMATS: Record<BucketUnit, string> = {
  hour: 'HH:mm',
  day: 'd MMM',
  week: 'd MMM',
  month: 'MMM yyyy',
}

/**
 * What the buckets of a range read as on an axis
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
 * The colours every chart of the page draws money with, which say which side of zero a figure is on before the user reads it
 *
 * Written out rather than read off the theme, since a canvas has no class to inherit a colour through
 */
export const CHART_COLORS = {
  income: '#15803d',
  expense: '#b91c1c',
  net: '#2563eb',
  /**
   * What a figure of the period before is drawn with, which reads as the same chart a step back rather than as a figure of its own
   */
  earlier: '#94a3b8',
  lastYear: '#c084fc',
} as const

/**
 * A number the chart hands a tooltip or an axis, as the amount it stands for
 *
 * Chart.js works in numbers, so an amount reaches it as one and is named again here. The figures it draws are a few pixels wide, which is well short of what the fourth decimal of an exact amount would say
 */
export function chartMoney(
  value: number | null,
  currency: string,
  locale: string,
): string {
  return formatMoney(value ?? 0, currency, locale)
}
