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

    <WorkDayStrip :days="store.days" />
  </div>
</template>

<script setup lang="ts">
import { WorkDayStrip } from '@/shared/ui'
import { formatHours } from '@/shared/lib/duration'
import { useWorkWeekStore } from '../../model/store'

const store = useWorkWeekStore()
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
</style>
