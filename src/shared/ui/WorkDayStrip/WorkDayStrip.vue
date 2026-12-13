<template>
  <ol :class="$style.days">
    <li
      v-for="day in days"
      :key="day.date"
      :class="[$style.day, day.isToday && $style.dayToday]"
      :title="dayTitle(day)"
    >
      <span :class="$style.hours">{{ day.minutes ? formatHours(day.minutes) : day.isFuture ? '' : '0' }}</span>
      <span
        :class="[$style.cell, day.isFuture && $style.cellFuture]"
        :style="{ background: `var(${WORK_LEVEL_META[day.level].token})` }"
      />
      <span :class="$style.weekday">{{ day.weekday }}</span>
    </li>
  </ol>
</template>

<script setup lang="ts">
import { WORK_LEVEL_META } from '@/shared/config/work'
import { formatDuration, formatHours } from '@/shared/lib/duration'
import type { WorkStripDay } from '@/shared/types/work'

/** Семь дней недели: часы над клеткой цвета уровня, день недели под ней. */
defineProps<{ days: WorkStripDay[] }>()

function dayTitle(day: WorkStripDay): string {
  return day.minutes ? `${formatDuration(day.minutes)} · ${WORK_LEVEL_META[day.level].label}` : 'Нет записей'
}
</script>

<style module>
.days {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: var(--space-xs);
}

.day {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-xs);
}

.cell {
  width: 100%;
  height: var(--calendar-cell-min);
  border-radius: var(--radius-s);
}

.cell-future {
  opacity: var(--opacity-disabled);
}

.hours {
  min-height: var(--space-m);
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--text-secondary);
}

.weekday {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.day-today .weekday {
  color: var(--accent);
  font-weight: 700;
}
</style>
