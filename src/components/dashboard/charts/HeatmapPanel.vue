<script setup lang="ts">
// Matrix heatmap: fix×exploit, age×severity, commit calendars, CWE grids.
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import { useTheme } from 'vuetify'
import { useChartTheme } from './chart-theme'

const props = withDefaults(defineProps<{

    /** One entry per row; x is the column label. */
    rows: { name: string; data: { x: string; y: number }[] }[]
    height?: number

    /** Low→high colour stops. */
    ranges?: { from: number; to: number; color: string; name?: string }[]
}>(), {
    height: 240,
})

const { baseOptions } = useChartTheme()
const theme = useTheme()

/** A theme role (a #rrggbb string) at an opacity: ApexCharts needs a real colour, not a var(). */
const shade = (hex: string, alpha: number): string => {
    const n = Number.parseInt(hex.replace(/^#/, ``).slice(0, 6), 16)

    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

// An empty cell is the sunken panel; counts climb through the info role, so
// the ramp follows a light/dark flip.
const defaultRanges = computed(() => {
    const roles = theme.current.value.colors

    return [
        { from: 0, to: 0, color: roles[`surface-variant`], name: `none` },
        { from: 1, to: 5, color: shade(roles.info, 0.3) },
        { from: 6, to: 20, color: shade(roles.info, 0.55) },
        { from: 21, to: 100, color: shade(roles.info, 0.8) },
        { from: 101, to: 1_000_000, color: roles.info },
    ]
})

const options = computed(() => baseOptions({
    chart: { type: 'heatmap' },
    dataLabels: { enabled: false },
    stroke: { width: 1, colors: ['transparent'] },
    legend: { show: false },
    plotOptions: {
        heatmap: {
            radius: 3,
            enableShades: false,
            colorScale: { ranges: props.ranges ?? defaultRanges.value },
        },
    },
}))
</script>

<template>
    <VueApexCharts
        type="heatmap"
        :height="height"
        :options="options"
        :series="rows"
    />
</template>
