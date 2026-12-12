<template>
  <div :class="$style.calendar">
    <header :class="$style.head">
      <button type="button" :class="$style.navButton" aria-label="Предыдущий месяц" @click="store.shiftMonth(-1)">
        <AppIcon name="chevronLeft" />
      </button>
      <span :class="$style.title">{{ formatMonthTitle(store.month) }}</span>
      <button type="button" :class="$style.navButton" aria-label="Следующий месяц" @click="store.shiftMonth(1)">
        <AppIcon name="chevronRight" />
      </button>
      <button v-if="!store.isCurrentMonth" type="button" :class="$style.todayButton" @click="store.goToToday()">
        Сегодня
      </button>
    </header>

    <div :class="$style.grid">
      <span v-for="weekday in WEEKDAYS" :key="weekday" :class="$style.weekday" aria-hidden="true">{{ weekday }}</span>
      <button
        v-for="cell in store.cells"
        :key="cell.date"
        type="button"
        :class="[
          $style.cell,
          !cell.inMonth && $style.cellOutside,
          cell.isToday && $style.cellToday,
          cell.date === store.selectedDate && $style.cellSelected,
          LIGHT_LEVELS.has(cell.level) && $style.cellLight,
        ]"
        :style="cell.minutes ? { background: `var(${WORK_LEVEL_META[cell.level].token})` } : undefined"
        :aria-label="cellLabel(cell)"
        :aria-pressed="cell.date === store.selectedDate"
        @click="store.select(cell.date)"
      >
        {{ cell.day }}
      </button>
    </div>

    <ul :class="$style.legend" aria-label="Шкала дня">
      <li v-for="level in WORK_LEVELS" :key="level" :class="$style.legendItem">
        <ColorSwatch :token="WORK_LEVEL_META[level].token" square />
        {{ WORK_LEVEL_META[level].label }}
      </li>
    </ul>

    <p :class="$style.summary">
      За месяц {{ formatHours(store.summary.totalMinutes) }} ч · с минимумом {{ store.summary.daysAtMin }}
      {{ pluralRu(store.summary.daysAtMin, DAYS) }} · топ {{ store.summary.topDays }}
    </p>

    <section :class="$style.selected">
      <div :class="$style.selectedHead">
        <span :class="$style.selectedDate">{{ selectedTitle }}</span>
        <span v-if="store.selectedMinutes" :class="$style.selectedTotal">
          {{ formatDuration(store.selectedMinutes) }}
          <WorkLevelBadge :level="store.selectedLevel" />
        </span>
      </div>
      <ul v-if="store.selectedEntries.length" :class="$style.entries">
        <WorkEntryRow
          v-for="entry in store.selectedEntries"
          :key="entry.id"
          :project-name="entry.projectName"
          :color-token="entry.colorToken"
          :minutes="entry.minutes"
          :note="entry.note"
          :pending="entry.pending"
          @remove="store.remove(entry.id)"
        />
      </ul>
      <p v-else :class="$style.empty">Ничего не записано.</p>
      <BaseButton variant="ghost" @click="emit('log', store.selectedDate)">
        <AppIcon name="plus" />
        Записать за этот день
      </BaseButton>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { WorkEntryRow } from '@/entities/WorkEntry'
import { AppIcon, BaseButton, ColorSwatch, WorkLevelBadge } from '@/shared/ui'
import { WORK_LEVEL_META, WORK_LEVELS } from '@/shared/config/work'
import { formatLongWithWeekday, formatMonthTitle } from '@/shared/lib/date'
import { formatDuration, formatHours } from '@/shared/lib/duration'
import { pluralRu } from '@/shared/lib/plural'
import type { WorkLevel } from '@/shared/types/work'
import { useWorkCalendarStore } from '../../model/store'
import type { WorkCalendarCell } from '../../model/types'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const DAYS: [string, string, string] = ['день', 'дня', 'дней']
/** На светлых ступенях шкалы число дня пишется тёмным — иначе не читается. */
const LIGHT_LEVELS = new Set<WorkLevel>(['great', 'top'])

const emit = defineEmits<{ log: [date: string] }>()

const store = useWorkCalendarStore()

const selectedTitle = computed(() => {
  const text = formatLongWithWeekday(store.selectedDate)
  return text.charAt(0).toUpperCase() + text.slice(1)
})

function cellLabel(cell: WorkCalendarCell): string {
  const date = formatLongWithWeekday(cell.date)
  return cell.minutes
    ? `${date}: ${formatDuration(cell.minutes)}, ${WORK_LEVEL_META[cell.level].label}`
    : `${date}: нет записей`
}
</script>

<style module>
.calendar {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.head {
  display: flex;
  align-items: center;
  gap: var(--space-s);
}

.title {
  font-size: var(--font-size-m);
  font-weight: 700;
  color: var(--text-primary);
  min-width: 0;
  text-align: center;
  flex: 1;
}

.nav-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-xs);
  background: var(--bg-elevated);
  border: none;
  border-radius: 50%;
  color: var(--text-secondary);
  font-size: var(--font-size-m);
}

.nav-button:active {
  background: var(--bg-pressed);
}

.today-button {
  padding: var(--space-xs) var(--space-m);
  background: var(--accent-soft);
  border: none;
  border-radius: var(--radius-l);
  color: var(--accent);
  font-size: var(--font-size-s);
  font-weight: 600;
}

.grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--space-xs);
}

.weekday {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
  text-align: center;
}

.cell {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: var(--calendar-cell-min);
  background: var(--bg-elevated);
  border: var(--border-width-thick) solid transparent;
  border-radius: var(--radius-s);
  color: var(--text-primary);
  font-size: var(--font-size-s);
  font-weight: 600;
  transition: border-color var(--duration-fast) var(--ease-out);
}

.cell-light {
  color: var(--level-ink-dark);
}

.cell-outside {
  opacity: var(--opacity-disabled);
}

.cell-today {
  text-decoration: underline;
  text-underline-offset: var(--space-2xs);
}

.cell-selected {
  border-color: var(--text-primary);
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

.summary {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.selected {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  padding-top: var(--space-m);
  border-top: var(--border-width) solid var(--border);
}

.selected-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-s);
}

.selected-date {
  font-weight: 700;
  color: var(--text-primary);
}

.selected-total {
  display: inline-flex;
  align-items: center;
  gap: var(--space-s);
  font-weight: 600;
  color: var(--text-primary);
}

.entries {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.empty {
  font-size: var(--font-size-s);
  color: var(--text-muted);
}
</style>
