<template>
  <div :class="$style.weeks">
    <p v-if="store.averageWeek" :class="$style.average">
      В среднем <b>{{ formatHours(store.averageWeek.minutes) }} ч</b> в неделю · полных недель:
      {{ store.averageWeek.weeks }}
    </p>

    <ul :class="$style.list">
      <li v-for="row in store.rows" :key="row.weekStart">
        <button
          type="button"
          :class="[
            $style.row,
            row.isCurrent && $style.rowCurrent,
            row.weekStart === store.weekStart && $style.rowSelected,
          ]"
          :aria-pressed="row.weekStart === store.weekStart"
          :aria-label="rowLabel(row)"
          @click="pick(row.weekStart)"
        >
          <span :class="$style.rowTop">
            <span :class="$style.rowWeek">
              {{ row.label }}
              <span v-if="row.isCurrent" :class="$style.tag">идёт</span>
              <span v-if="row.isBest" :class="[$style.tag, $style.tagBest]">рекорд</span>
            </span>
            <span :class="$style.rowTotal">{{ formatHours(row.totalMinutes) }} ч</span>
          </span>

          <span :class="$style.bar" aria-hidden="true">
            <span
              v-for="segment in row.segments"
              :key="segment.projectId ?? 'none'"
              :class="$style.segment"
              :style="{ flexBasis: `${segment.width}%`, background: `var(${segment.colorToken})` }"
              :title="`${segment.name}: ${formatDuration(segment.minutes)}`"
            />
          </span>

          <span :class="$style.rowBottom">
            <span :class="$style.rowMeta">
              {{ row.activeDays ? `${row.activeDays} ${pluralRu(row.activeDays, WORK_DAYS)}` : 'без записей' }}
            </span>
            <span v-if="row.delta" :class="[$style.rowDelta, $style[row.delta.tone]]">{{ row.delta.text }}</span>
          </span>
        </button>
      </li>
    </ul>

    <BaseButton v-if="store.hasMore" variant="ghost" @click="store.showMore()">Показать ещё</BaseButton>

    <ul v-if="store.legend.length > 1" :class="$style.legend" aria-label="Проекты">
      <li v-for="item in store.legend" :key="item.projectId ?? 'none'" :class="$style.legendItem">
        <ColorSwatch :token="item.colorToken" />
        {{ item.name }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { BaseButton, ColorSwatch } from '@/shared/ui'
import { formatDuration, formatHours } from '@/shared/lib/duration'
import { pluralRu } from '@/shared/lib/plural'
import { useWorkWeeksStore } from '../../model/store'
import type { WorkWeekRow } from '../../model/types'

const WORK_DAYS: [string, string, string] = ['рабочий день', 'рабочих дня', 'рабочих дней']

/** Выбрал неделю — страница показывает её разбор. */
const emit = defineEmits<{ pick: [] }>()

const store = useWorkWeeksStore()

function pick(monday: string) {
  store.select(monday)
  emit('pick')
}

function rowLabel(row: WorkWeekRow): string {
  const projects = row.segments.map((segment) => `${segment.name} ${formatHours(segment.minutes)} ч`).join(', ')
  return [`${row.label}: ${formatHours(row.totalMinutes)} ч`, row.delta?.text, projects].filter(Boolean).join('; ')
}
</script>

<style module>
.weeks {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.average {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.average b {
  color: var(--text-primary);
}

.list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.row {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  width: 100%;
  padding: var(--space-s) var(--space-m);
  background: var(--bg-elevated);
  border: var(--border-width) solid transparent;
  border-radius: var(--radius-m);
  color: inherit;
  font: inherit;
  text-align: left;
}

.row:active {
  background: var(--bg-pressed);
}

.row-current {
  border-style: dashed;
  border-color: var(--border);
}

.row-selected {
  border-style: solid;
  border-color: var(--accent);
}

.row-top,
.row-bottom {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-s);
}

.row-week {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-xs);
  font-size: var(--font-size-m);
  color: var(--text-secondary);
}

.tag {
  padding: 0 var(--space-xs);
  border-radius: var(--radius-s);
  background: var(--accent-soft);
  color: var(--accent);
  font-size: var(--font-size-xs);
  font-weight: 600;
}

.tag-best {
  background: var(--warning-soft);
  color: var(--warning);
}

.row-total {
  flex-shrink: 0;
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
}

/* Полоска: сегменты проектов, длина — от самой длинной недели в списке. */
.bar {
  display: flex;
  gap: var(--week-bar-gap);
  height: var(--week-bar-height);
}

.segment {
  flex-grow: 0;
  flex-shrink: 1;
  min-width: var(--week-bar-gap);
  border-radius: var(--week-bar-gap);
}

.row-meta {
  font-size: var(--font-size-s);
  color: var(--text-muted);
}

.row-delta {
  font-size: var(--font-size-s);
  font-weight: 600;
  white-space: nowrap;
}

.up {
  color: var(--success);
}

.down {
  color: var(--warning);
}

.flat {
  color: var(--text-secondary);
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
</style>
