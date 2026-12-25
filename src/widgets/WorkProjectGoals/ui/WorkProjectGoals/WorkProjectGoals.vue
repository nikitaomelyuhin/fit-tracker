<template>
  <ul :class="$style.list">
    <li v-for="row in store.rows" :key="row.id" :class="$style.row">
      <div :class="$style.head">
        <ColorSwatch :token="row.colorToken" />
        <span :class="$style.name">{{ row.name }}</span>
        <span :class="$style.value">
          {{ formatHours(row.progress.doneMinutes) }} из {{ formatHours(row.progress.goalMinutes) }} ч
        </span>
      </div>
      <WorkStageList v-if="row.stages.length" :stages="row.stages" :token="row.colorToken" />
      <GoalProgressBar v-else :percent="row.progress.percent" :token="row.colorToken" :aria-label="`Цель «${row.name}»`" />
      <p v-if="row.progress.reached" :class="[$style.note, $style.noteReached]">
        <AppIcon name="check" />
        Цель выполнена{{ row.progress.overMinutes >= 6 ? `, +${formatHours(row.progress.overMinutes)} ч сверх` : '' }}
      </p>
      <p v-else :class="$style.note">
        {{ row.stages.length ? 'До следующего уровня' : 'Осталось' }} {{ formatHours(row.remainingMinutes) }} ч<template v-if="row.forecastLabel">
          · {{ row.forecastLabel }}</template
        >
      </p>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { AppIcon, ColorSwatch, GoalProgressBar } from '@/shared/ui'
import { WorkStageList } from '@/entities/WorkProject'
import { formatHours } from '@/shared/lib/duration'
import { useWorkProjectGoalsStore } from '../../model/store'

const store = useWorkProjectGoalsStore()
</script>

<style module>
.list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-l);
}

.row {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.head {
  display: flex;
  align-items: center;
  gap: var(--space-s);
}

.name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
  color: var(--text-primary);
}

.value {
  font-size: var(--font-size-s);
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
}

.note {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.note-reached {
  color: var(--success);
  font-weight: 600;
}
</style>
