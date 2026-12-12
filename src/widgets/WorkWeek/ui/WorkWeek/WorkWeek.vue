<template>
  <div :class="$style.week">
    <dl :class="$style.stats">
      <div :class="$style.stat">
        <dt>Часов за неделю</dt>
        <dd>
          {{ formatHours(store.summary.totalMinutes) }} ч
          <span v-if="store.deltaText" :class="$style.delta">{{ store.deltaText }}</span>
        </dd>
      </div>
      <div :class="$style.stat">
        <dt>В среднем в день</dt>
        <dd>{{ store.summary.countedDays ? `${formatHours(store.summary.averageMinutes)} ч` : '—' }}</dd>
      </div>
      <div :class="$style.stat">
        <dt>Дней с минимумом</dt>
        <dd>{{ store.summary.daysAtMin }} из {{ store.daysSoFar }}</dd>
      </div>
    </dl>

    <ol :class="$style.days">
      <li
        v-for="day in store.days"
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
  </div>
</template>

<script setup lang="ts">
import { WORK_LEVEL_META } from '@/shared/config/work'
import { formatDuration, formatHours } from '@/shared/lib/duration'
import { useWorkWeekStore } from '../../model/store'
import type { WorkWeekDay } from '../../model/types'

const store = useWorkWeekStore()

function dayTitle(day: WorkWeekDay): string {
  return day.minutes ? `${formatDuration(day.minutes)} · ${WORK_LEVEL_META[day.level].label}` : 'Нет записей'
}
</script>

<style module>
.week {
  display: flex;
  flex-direction: column;
  gap: var(--space-l);
}

.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(var(--stat-value-min-width), 1fr));
  gap: var(--space-m);
}

.stat dt {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.stat dd {
  display: flex;
  flex-direction: column;
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--text-primary);
}

.delta {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--text-secondary);
}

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
