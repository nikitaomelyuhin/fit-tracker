<template>
  <div :class="$style.wrap">
    <template v-if="store.series.length">
      <VChart :option="option" autoresize :class="$style.chart" />

      <section :class="$style.shares">
        <h3 :class="$style.sharesTitle">Последние {{ WORK_SHARE_DAYS }} дней</h3>
        <ul v-if="store.shares.length" :class="$style.shareList">
          <li v-for="share in store.shares" :key="share.projectId ?? 'none'" :class="$style.share">
            <span :class="$style.shareHead">
              <ColorSwatch :token="share.colorToken" />
              <span :class="$style.shareName">{{ share.name }}</span>
              <span :class="$style.shareValue">{{ formatHours(share.minutes) }} ч · {{ share.percent }}%</span>
            </span>
            <span :class="$style.shareTrack">
              <span :class="$style.shareFill" :style="{ width: `${share.percent}%`, background: `var(${share.colorToken})` }" />
            </span>
          </li>
        </ul>
        <p v-else :class="$style.empty">За этот период часов нет.</p>
      </section>
    </template>
    <p v-else :class="$style.empty">Здесь будет видно, сколько часов уходит на каждый проект по неделям.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { ColorSwatch } from '@/shared/ui'
import { formatHuman } from '@/shared/lib/date'
import { formatDuration, formatHours } from '@/shared/lib/duration'
import { cssToken } from '@/shared/lib/theme'
import { escapeHtml } from '@/shared/lib/html'
import { useWorkProjectChartStore, WORK_SHARE_DAYS } from '../../model/store'

use([BarChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])

const store = useWorkProjectChartStore()

const option = computed(() => {
  const border = cssToken('--border', '#2a2f3a')
  const muted = cssToken('--text-muted', '#838b9a')
  const secondary = cssToken('--text-secondary', '#9aa3b2')
  const surface = cssToken('--bg-surface', '#171a21')
  const series = store.series
  const showLegend = series.length > 1

  return {
    grid: { left: 36, right: 16, top: 16, bottom: showLegend ? 64 : 28 },
    legend: showLegend
      ? { bottom: 0, icon: 'circle', itemWidth: 10, itemHeight: 10, textStyle: { color: secondary } }
      : undefined,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: surface,
      borderColor: border,
      textStyle: { color: cssToken('--text-primary', '#f2f4f8') },
      formatter: (params: { dataIndex: number }[]) => {
        const index = params[0].dataIndex
        const rows = series.filter((item) => item.minutes[index] > 0)
        const total = rows.reduce((sum, item) => sum + item.minutes[index], 0)
        const lines = rows.map((item) => `${escapeHtml(item.name)}: ${formatDuration(item.minutes[index])}`)
        return [`Неделя с ${formatHuman(store.weekStarts[index])} — ${formatDuration(total)}`, ...lines].join('<br/>')
      },
    },
    xAxis: {
      type: 'category',
      data: store.weekStarts.map(formatHuman),
      axisLine: { lineStyle: { color: border } },
      axisTick: { show: false },
      axisLabel: { color: muted },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: border } },
      axisLabel: { color: muted, formatter: (value: number) => `${value} ч` },
    },
    // Сегменты стопки разделены щелью цвета фона, а не обводкой.
    series: series.map((item) => ({
      name: item.name,
      type: 'bar',
      stack: 'hours',
      barMaxWidth: 24,
      itemStyle: { color: cssToken(item.colorToken), borderColor: surface, borderWidth: 1, borderRadius: 2 },
      data: item.minutes.map((minutes) => Math.round((minutes / 60) * 10) / 10),
    })),
  }
})
</script>

<style module>
.wrap {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.chart {
  width: 100%;
  height: var(--chart-height);
}

.shares {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.shares-title {
  font-size: var(--font-size-s);
  font-weight: 600;
  color: var(--text-secondary);
}

.share-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.share {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.share-head {
  display: flex;
  align-items: center;
  gap: var(--space-s);
}

.share-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-primary);
}

.share-value {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  white-space: nowrap;
}

.share-track {
  display: block;
  height: var(--share-bar-height);
  background: var(--bg-elevated);
  border-radius: var(--share-bar-height);
  overflow: hidden;
}

.share-fill {
  display: block;
  height: 100%;
  border-radius: var(--share-bar-height);
}

.empty {
  color: var(--text-muted);
  font-size: var(--font-size-m);
  text-align: center;
  padding: var(--space-l);
}
</style>
