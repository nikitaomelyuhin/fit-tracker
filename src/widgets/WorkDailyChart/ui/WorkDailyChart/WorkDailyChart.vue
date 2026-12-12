<template>
  <div :class="$style.wrap">
    <BaseSegmented v-model="store.range" :options="WORK_CHART_RANGES" aria-label="Период" />

    <template v-if="store.hasData">
      <dl :class="$style.stats">
        <div :class="$style.stat">
          <dt>Всего</dt>
          <dd>{{ formatHours(store.summary.totalMinutes) }} ч</dd>
        </div>
        <div :class="$style.stat">
          <dt>В среднем в день</dt>
          <dd>{{ formatHours(store.summary.averageMinutes) }} ч</dd>
        </div>
        <div :class="$style.stat">
          <dt>Дней с минимумом</dt>
          <dd>{{ store.summary.daysAtMin }} из {{ store.summary.countedDays }}</dd>
        </div>
        <div :class="$style.stat">
          <dt>Топ-дней</dt>
          <dd>{{ store.summary.topDays }}</dd>
        </div>
      </dl>

      <VChart :option="option" autoresize :class="$style.chart" />

      <ul :class="$style.legend" aria-label="Шкала дня">
        <li v-for="level in WORK_LEVELS" :key="level" :class="$style.legendItem">
          <ColorSwatch :token="WORK_LEVEL_META[level].token" square />
          {{ WORK_LEVEL_META[level].label }}
        </li>
      </ul>
    </template>
    <p v-else :class="$style.empty">За этот период часов нет — запиши пару дней, и здесь появится график.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, MarkLineComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import { BaseSegmented, ColorSwatch } from '@/shared/ui'
import { WORK_LEVEL_META, WORK_LEVELS } from '@/shared/config/work'
import { formatHuman, weekdayShort } from '@/shared/lib/date'
import { formatDuration, formatHours } from '@/shared/lib/duration'
import { cssToken } from '@/shared/lib/theme'
import { useWorkDailyChartStore, WORK_CHART_RANGES } from '../../model/store'

use([BarChart, GridComponent, TooltipComponent, MarkLineComponent, CanvasRenderer])

const store = useWorkDailyChartStore()
const settings = useWorkSettingsStore()

const option = computed(() => {
  const border = cssToken('--border', '#2a2f3a')
  const muted = cssToken('--text-muted', '#838b9a')
  const secondary = cssToken('--text-secondary', '#9aa3b2')
  const surface = cssToken('--bg-surface', '#171a21')
  const rows = store.rows
  const { min, top } = settings.thresholds

  return {
    grid: { left: 36, right: 16, top: 24, bottom: 28 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: surface,
      borderColor: border,
      textStyle: { color: cssToken('--text-primary', '#f2f4f8') },
      formatter: (params: { dataIndex: number }[]) => {
        const row = rows[params[0].dataIndex]
        const date = `${weekdayShort(row.date)}, ${formatHuman(row.date)}`
        return row.minutes
          ? `${date}<br/>${formatDuration(row.minutes)} · ${WORK_LEVEL_META[row.level].label}`
          : `${date}<br/>Нет записей`
      },
    },
    xAxis: {
      type: 'category',
      data: rows.map((row) => formatHuman(row.date)),
      axisLine: { lineStyle: { color: border } },
      axisTick: { show: false },
      axisLabel: { color: muted },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      // Линия «Топ» видна всегда, даже если до топа пока не дотянул ни один день.
      max: (extent: { max: number }) => Math.ceil(Math.max(extent.max, top / 60)),
      splitLine: { lineStyle: { color: border } },
      axisLabel: { color: muted, formatter: (value: number) => `${value} ч` },
    },
    series: [
      {
        name: 'Часы',
        type: 'bar',
        barMaxWidth: 24,
        barCategoryGap: '20%',
        data: rows.map((row) => ({
          value: Math.round((row.minutes / 60) * 10) / 10,
          itemStyle: { color: cssToken(WORK_LEVEL_META[row.level].token), borderRadius: [4, 4, 0, 0] },
        })),
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: secondary, type: [6, 4], width: 1.5 },
          label: {
            color: secondary,
            position: 'insideEndTop',
            backgroundColor: surface,
            padding: [2, 4],
            borderRadius: 4,
          },
          data: [
            { yAxis: min / 60, label: { formatter: `Минимум ${formatHours(min)} ч` } },
            { yAxis: top / 60, label: { formatter: `Топ ${formatHours(top)} ч` } },
          ],
        },
      },
    ],
  }
})
</script>

<style module>
.wrap {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(var(--summary-tile-min-width), 1fr));
  gap: var(--space-m);
}

.stat dt {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.stat dd {
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--text-primary);
}

.chart {
  width: 100%;
  height: var(--chart-height);
}

.legend {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs) var(--space-m);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
}

.empty {
  color: var(--text-muted);
  font-size: var(--font-size-m);
  text-align: center;
  padding: var(--space-l);
}
</style>
