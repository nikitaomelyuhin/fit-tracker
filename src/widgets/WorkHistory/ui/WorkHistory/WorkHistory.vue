<template>
  <div v-if="store.allDays.length" :class="$style.wrap">
    <DateRangeFilter v-model:from="store.filterFrom" v-model:to="store.filterTo" />

    <p v-if="!store.visibleDays.length" :class="$style.empty">За этот период записей нет.</p>

    <section v-for="day in store.visibleDays" :key="day.date" :class="$style.day">
      <header :class="$style.dayHead">
        <span :class="$style.date">{{ dayTitle(day.date) }}</span>
        <span :class="$style.total">
          {{ formatDuration(day.minutes) }}
          <WorkLevelBadge :level="day.level" />
        </span>
      </header>
      <ul :class="$style.entries">
        <WorkEntryRow
          v-for="entry in day.entries"
          :key="entry.id"
          :project-name="entry.projectName"
          :color-token="entry.colorToken"
          :minutes="entry.minutes"
          :note="entry.note"
          :pending="entry.pending"
          @remove="store.remove(entry.id)"
        />
      </ul>
    </section>

    <BaseButton
      v-if="!store.isFiltered && store.allDays.length > WORK_HISTORY_DEFAULT_DAYS"
      variant="ghost"
      @click="store.expanded = !store.expanded"
    >
      {{ store.expanded ? 'Свернуть' : `Показать все дни (${store.allDays.length})` }}
    </BaseButton>
  </div>
  <p v-else :class="$style.empty">Записей пока нет</p>
</template>

<script setup lang="ts">
import { WorkEntryRow } from '@/entities/WorkEntry'
import { BaseButton, DateRangeFilter, WorkLevelBadge } from '@/shared/ui'
import { relativeDayLabel, weekdayShort } from '@/shared/lib/date'
import { formatDuration } from '@/shared/lib/duration'
import { useWorkHistoryStore, WORK_HISTORY_DEFAULT_DAYS } from '../../model/store'

const store = useWorkHistoryStore()

/** «Сегодня», «Вчера» или «Пн, 7 дек». */
function dayTitle(date: string): string {
  const label = relativeDayLabel(date)
  return /^\d/.test(label) ? `${weekdayShort(date)}, ${label}` : label
}
</script>

<style module>
.wrap {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.day {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.day-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-s);
  padding: 0 var(--space-xs);
}

.date {
  font-size: var(--font-size-s);
  font-weight: 700;
  color: var(--text-secondary);
}

.total {
  display: inline-flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-s);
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
  color: var(--text-muted);
  font-size: var(--font-size-m);
  text-align: center;
  padding: var(--space-l);
}
</style>
