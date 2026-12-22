<script setup lang="ts">
// Stacked bars over categories: severity by bucket, ingested-vs-prioritized,
// firewall verdicts by ecosystem.
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import { useChartTheme } from './chart-theme'

const props = withDefaults(defineProps<{
    categories: string[]
    series: { name: string; data: number[]; color?: string }[]
    height?: number
    horizontal?: boolean

    /** 100% stacked, for comparing composition rather than volume. */
    percent?: boolean
}>(), {
    height: 240,
    horizontal: false,
    percent: false,
})

const { baseOptions, CATEGORICAL } = useChartTheme()

const options = computed(() => baseOptions({
    chart: { type: 'bar', stacked: true, stackType: props.percent ? '100%' : 'normal' },
    colors: props.series.map((s, i) => s.color ?? CATEGORICAL[i % CATEGORICAL.length]),
    plotOptions: {
        bar: { horizontal: props.horizontal, borderRadius: 3, columnWidth: '62%', barHeight: '70%' },
    },
    legend: { show: true, position: 'top', horizontalAlign: 'left' },
    xaxis: { categories: props.categories },
    yaxis: { labels: { formatter: (v: number) => String(Math.round(v)) } },
}))

const apexSeries = computed(() => props.series.map(s => ({ name: s.name, data: s.data })))
</script>

<template>
    <VueApexCharts
        type="bar"
        :height="height"
        :options="options"
        :series="apexSeries"
    />
</template>
