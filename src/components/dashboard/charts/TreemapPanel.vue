<script setup lang="ts">
// Treemap: concentration views where the *relative mass* is the point
// (exposure sources, file churn, bus-factor).
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import { useChartTheme } from './chart-theme'

const props = withDefaults(defineProps<{
    items: { label: string; value: number }[]
    height?: number
    colors?: string[]
}>(), {
    height: 240,
})

const { baseOptions, CATEGORICAL } = useChartTheme()

const options = computed(() => baseOptions({
    chart: { type: 'treemap' },
    colors: props.colors?.length ? props.colors : CATEGORICAL,
    legend: { show: false },
    dataLabels: {
        enabled: true,
        style: { fontSize: '11px', fontWeight: 600 },
        formatter: ((val: string | number, opts?: { value?: number }) =>
            `${val}${opts?.value === undefined ? '' : ` (${opts.value})`}`) as never,
    },
    plotOptions: { treemap: { distributed: true, enableShades: false } },
}))

const series = computed(() => [{
    data: props.items.map(i => ({ x: i.label, y: i.value })),
}])
</script>

<template>
    <VueApexCharts
        type="treemap"
        :height="height"
        :options="options"
        :series="series"
    />
</template>
