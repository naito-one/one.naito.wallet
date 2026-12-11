<script setup lang="ts">
import { clone } from 'chart.js/helpers'
import { Chart, type ChartConfiguration } from '~/lib/chart'

const props = withDefaults(
  defineProps<{
    config: ChartConfiguration
    /**
     * Axis of the amounts, blurred when amounts are hidden. `none` for pie charts
     */
    valueAxis?: 'x' | 'y' | 'none'
    /**
     * Accessible label of the chart
     */
    label: string
    /**
     * Height of the chart as a CSS length
     */
    height?: string
  }>(),
  { valueAxis: 'y', height: '16rem' },
)

const emit = defineEmits<{
  /**
   * The user clicked a point of the chart
   */
  pick: [datasetIndex: number, index: number]
}>()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')

let chart: Chart | undefined

const hidden = useAmountsHidden()
const colorMode = useColorMode()

/**
 * Chart configuration with the shared options, such as hidden amounts
 *
 * Hidden amounts also disable the tooltip, because it can't be blurred
 */
const resolved = computed<ChartConfiguration>(() => ({
  ...props.config,
  options: {
    maintainAspectRatio: false,
    ...props.config.options,
    plugins: {
      ...props.config.options?.plugins,
      tooltip: {
        enabled: !hidden.value,
        ...props.config.options?.plugins?.tooltip,
      },
      hideAmounts: {
        hidden: hidden.value,
        axis: props.valueAxis === 'none' ? 'y' : props.valueAxis,
      },
    },
  },
}))

/**
 * Serialised configuration on screen, to skip updates that change nothing
 *
 * JSON leaves out functions. Our callbacks read the props and the locale when called, so a rebuilt callback works like the old one
 */
let shown = ''

/**
 * Copy the theme's font and colours into the Chart.js defaults. A canvas can't use CSS
 */
function applyTheme() {
  // Chart.js asks for Helvetica, which Windows replaces with a thin system font
  Chart.defaults.font.family = getComputedStyle(canvas.value!).fontFamily
  const style = getComputedStyle(document.documentElement)
  Chart.defaults.color = style.getPropertyValue('--ui-text-muted')
  const border = style.getPropertyValue('--ui-border-muted')
  Chart.defaults.borderColor = border
  // pie slices have a white outline of their own by default
  Chart.defaults.elements.arc.borderColor = border
}

/**
 * Draw a new chart from a copy of the given configuration
 *
 * Chart.js writes resolved options such as the grid colour into the configuration it gets. A rebuild from the same object would keep the old theme
 */
function build(config: ChartConfiguration): Chart {
  return new Chart(canvas.value!, clone(config))
}

onMounted(() => {
  applyTheme()
  shown = JSON.stringify(resolved.value)
  chart = build(resolved.value)
})

// update the chart instead of rebuilding it, so bars don't animate from zero. only a type change rebuilds it
watch(resolved, (next) => {
  if (!chart) {
    return
  }
  // an update restarts the running animation, even towards the same values
  const serialised = JSON.stringify(next)
  if (serialised === shown) {
    return
  }
  shown = serialised
  if (chartType(chart.config) !== chartType(next)) {
    chart.destroy()
    chart = build(next)
    return
  }
  // we skip the animation when only the style changed, such as the outline of the picked slice. An animation would look like new data
  const restyled = values(chart.config) === values(next)
  chart.data = next.data
  // a copy, because Chart.js writes resolved options into it
  chart.options = clone(next.options ?? {})
  chart.update(restyled ? 'none' : undefined)
})

// the color mode module updates the class of <html> after this change, so we wait for the DOM
// we rebuild the chart, because an update keeps the defaults it already resolved
watch(
  () => colorMode.value,
  async () => {
    await nextTick()
    if (!chart) {
      return
    }
    applyTheme()
    chart.destroy()
    chart = build(resolved.value)
  },
)

onBeforeUnmount(() => {
  chart?.destroy()
  chart = undefined
})

/**
 * Serialise the labels and values a configuration draws, without their style
 */
function values(config: ChartConfiguration | Chart['config']): string {
  return JSON.stringify([
    config.data.labels,
    config.data.datasets.map((dataset) => dataset.data),
  ])
}

/**
 * Get the chart type of a configuration
 */
function chartType(
  config: ChartConfiguration | Chart['config'],
): string | undefined {
  return (config as { type?: string }).type
}

function pick(event: MouseEvent) {
  if (!chart) {
    return
  }
  const [element] = chart.getElementsAtEventForMode(
    event,
    'nearest',
    { intersect: true },
    false,
  )
  if (element) {
    emit('pick', element.datasetIndex, element.index)
  }
}
</script>

<template>
  <div class="relative w-full" :style="{ height }">
    <canvas ref="canvas" :aria-label="label" role="img" @click="pick" />
  </div>
</template>
