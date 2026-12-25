<template>
  <ol :class="$style.list">
    <li v-for="(stage, index) in stages" :key="index" :class="[$style.stage, stage.current && $style.current]">
      <span :class="$style.head">
        <span :class="$style.name">{{ stage.name }}</span>
        <AppIcon v-if="stage.progress.reached" name="check" :class="$style.check" />
        <span :class="$style.value">
          {{ stage.current ? `${formatHours(stage.progress.doneMinutes)} из ` : ''
          }}{{ formatHours(stage.progress.goalMinutes) }} ч
        </span>
      </span>
      <GoalProgressBar :percent="stage.progress.percent" :token="token" :aria-label="`Уровень «${stage.name}»`" />
    </li>
  </ol>
</template>

<script setup lang="ts">
import { AppIcon, GoalProgressBar } from '@/shared/ui'
import { formatHours } from '@/shared/lib/duration'
import type { WorkStageProgress } from '../../model/types'

/** Уровни проекта с полосками. token — CSS-переменная цвета проекта. */
defineProps<{ stages: WorkStageProgress[]; token: string }>()
</script>

<style module>
.list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.stage {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.head {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.value {
  white-space: nowrap;
}

.current {
  font-weight: 600;
  color: var(--text-primary);
}

.check {
  color: var(--success);
}
</style>
