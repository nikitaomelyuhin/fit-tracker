<template>
  <ul :class="$style.streaks" aria-label="Стрики по уровням">
    <li v-for="streak in streaks" :key="streak.level" :class="$style.row">
      <WorkLevelBadge :level="streak.level" />
      <span :class="$style.current">
        <AppIcon v-if="streak.current > 0" name="flame" :class="$style.flame" />
        {{ streak.current }} {{ pluralRu(streak.current, DAYS) }}
      </span>
      <span :class="$style.best">рекорд {{ streak.best }}</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { AppIcon, WorkLevelBadge } from '@/shared/ui'
import { pluralRu } from '@/shared/lib/plural'
import type { WorkLevelStreak } from '../../model/types'

defineProps<{ streaks: WorkLevelStreak[] }>()

const DAYS: [string, string, string] = ['день', 'дня', 'дней']
</script>

<style module>
.streaks {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  list-style: none;
}

.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto var(--stat-value-min-width);
  align-items: center;
  gap: var(--space-m);
}

.current {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--font-size-m);
  font-weight: 600;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.flame {
  color: var(--warning);
}

.best {
  font-size: var(--font-size-s);
  text-align: right;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
