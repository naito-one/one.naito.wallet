<script setup lang="ts">
import { Chart, type ChartConfiguration } from '~/lib/chart'
import { preferences } from '~/lib/preferences'

const props = withDefaults(
  defineProps<{
    config: ChartConfiguration
    /**
     * Which axis carries the amounts, so the hide-amounts setting blurs the right labels. A pie chart has no axis at all
     */
    valueAxis?: 'x' | 'y' | 'none'
    /**
     * What the chart is, for a reader who only hears the page
     */
    label: string
    /**
     * How tall the chart is, as a CSS length, since a canvas has no size of its own to lay out against
     */
    height?: string
  }>(),
  { valueAxis: 'y', height: '16rem' },
)

const emit = defineEmits<{
  /**
   * The user clicked a point of the chart, named by which dataset it belongs to and where in it it is
   */
  pick: [datasetIndex: number, index: number]
}>()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')

let chart: Chart | undefined

const hidden = computed(() => preferences.value.hideAmounts)

/**
 * The configuration with what every chart of the page shares written in, which is the hide-amounts setting and a tooltip the setting turns off
 *
 * A tooltip names an exact amount, so it is the one part of a chart that cannot be blurred into something unreadable: while the amounts are hidden there is no tooltip at all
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

onMounted(() => {
  chart = new Chart(canvas.value!, resolved.value)
})

// a chart is built once and told its new data, since rebuilding it would animate every bar in from zero each time the user ticks a filter. only a chart of another type has to be built again, which no tab does to one of its own charts
watch(resolved, (next) => {
  if (!chart) {
    return
  }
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
 * What a configuration says the chart is, which a mixed chart naming a type per dataset leaves out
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
