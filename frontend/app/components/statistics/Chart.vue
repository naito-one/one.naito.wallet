<script setup lang="ts">
import { Chart, type ChartConfiguration } from '~/lib/chart'
import { preferences } from '~/lib/preferences'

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

const hidden = computed(() => preferences.value.hideAmounts)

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

onMounted(() => {
  // serialised first, because Chart.js writes its resolved scales into the options we pass it
  shown = JSON.stringify(resolved.value)
  chart = new Chart(canvas.value!, resolved.value)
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
    chart = new Chart(canvas.value!, next)
    return
  }
  chart.data = next.data
  chart.options = next.options ?? {}
  chart.update()
})

onBeforeUnmount(() => {
  chart?.destroy()
  chart = undefined
})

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
