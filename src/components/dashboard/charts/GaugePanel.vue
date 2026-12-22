<script setup lang="ts">
// Radial gauge for a single 0–100 percentage (PQC readiness, workflow success,
// quota consumption).
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import { useTheme } from 'vuetify'
import { useChartTheme } from './chart-theme'

const props = withDefaults(defineProps<{
    value: number
    label?: string
    height?: number
    color?: string

    /** Green at high values is wrong for risk gauges, invert for those. */
    invertScale?: boolean
}>(), {
    label: '',
    height: 200,
    invertScale: false,
})

const { baseOptions } = useChartTheme()

// ApexCharts needs a real colour, so the band reads the theme's roles and
// follows a light/dark flip.
const theme = useTheme()

const pct = computed(() => Math.max(0, Math.min(100, Math.round(props.value))))

const color = computed(() => {
    if (props.color) return props.color
    const v = props.invertScale ? 100 - pct.value : pct.value
    const roles = theme.current.value.colors
    if (v >= 80) return roles.success
    if (v >= 50) return roles.warning

    return roles.error
})

const options = computed(() => baseOptions({
    chart: { type: 'radialBar' },
    colors: [color.value],
    plotOptions: {
        radialBar: {
            hollow: { size: '62%' },
            track: { background: 'rgba(127,127,127,0.15)' },
            dataLabels: {
                name: { fontSize: '11px', offsetY: 18 },
                value: { fontSize: '22px', fontWeight: 700, offsetY: -14, formatter: (v: number) => `${Math.round(v)}%` },
            },
        },
    },
    labels: [props.label],
}))
</script>

<template>
    <VueApexCharts
        type="radialBar"
        :height="height"
        :options="options"
        :series="[pct]"
    />
</template>
