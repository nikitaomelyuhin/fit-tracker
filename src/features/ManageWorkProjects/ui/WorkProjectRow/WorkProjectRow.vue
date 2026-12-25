<template>
  <li :class="[$style.row, row.project.archived && $style.archived]">
    <ColorSwatch :token="row.colorToken" :class="$style.swatch" />

    <WorkProjectEditForm v-if="editing" />

    <template v-else>
      <div :class="$style.text">
        <span :class="$style.name">{{ row.project.name }}</span>
        <span :class="[$style.total, row.goal?.reached && $style.totalReached]">
          <AppIcon v-if="row.goal?.reached" name="check" />
          {{ summary }}
        </span>
        <WorkStageList v-if="row.stages.length" :stages="row.stages" :token="row.colorToken" :class="$style.stages" />
        <GoalProgressBar
          v-else-if="row.goal"
          :percent="row.goal.percent"
          :token="row.colorToken"
          :aria-label="`Цель «${row.project.name}»`"
          :class="$style.bar"
        />
      </div>
      <div :class="$style.actions">
        <button
          v-if="!row.project.archived"
          type="button"
          :class="$style.iconButton"
          aria-label="Изменить название, цель и уровни"
          @click="emit('edit')"
        >
          <AppIcon name="edit" />
        </button>
        <button
          type="button"
          :class="$style.iconButton"
          :aria-label="row.project.archived ? 'Вернуть из архива' : 'В архив'"
          @click="emit('archive')"
        >
          <AppIcon :name="row.project.archived ? 'undo' : 'archive'" />
        </button>
        <BaseButton variant="subtle" aria-label="Удалить проект" @click="emit('remove')">
          <AppIcon name="trash" />
        </BaseButton>
      </div>
    </template>
  </li>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { AppIcon, BaseButton, ColorSwatch, GoalProgressBar } from '@/shared/ui'
import { WorkStageList } from '@/entities/WorkProject'
import { formatHours } from '@/shared/lib/duration'
import type { WorkProjectRowView } from '../../model/types'
import WorkProjectEditForm from '../WorkProjectEditForm/WorkProjectEditForm.vue'

const props = defineProps<{
  row: WorkProjectRowView
  editing: boolean
}>()

const emit = defineEmits<{
  edit: []
  archive: []
  remove: []
}>()

/** «30 из 40 ч · ещё 10», «40 из 40 ч · готово», без цели — «37,8 ч всего». Коротко — строка узкая. */
const summary = computed(() => {
  const { goal, totalMinutes } = props.row
  if (!goal) return totalMinutes ? `${formatHours(totalMinutes)} ч всего` : 'Пока без часов'
  const progress = `${formatHours(goal.doneMinutes)} из ${formatHours(goal.goalMinutes)} ч`
  return goal.reached ? `${progress} · готово` : `${progress} · ещё ${formatHours(goal.remainingMinutes)}`
})
</script>

<style module>
.row {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  min-height: var(--touch-target);
  padding: var(--space-xs) var(--space-xs) var(--space-xs) var(--space-m);
  background: var(--bg-elevated);
  border-radius: var(--radius-m);
}

.swatch {
  align-self: flex-start;
  margin-top: var(--space-m);
}

.archived .name {
  color: var(--text-secondary);
}

/* Часы и прогресс под названием, чтобы на телефоне названию хватало ширины. */
.text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  padding: var(--space-xs) 0;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
  color: var(--text-primary);
}

.total {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2xs);
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
}

.total-reached {
  color: var(--success);
  font-weight: 600;
}

.bar {
  margin-top: var(--space-2xs);
}

.stages {
  margin-top: var(--space-s);
}

.actions {
  display: flex;
  align-items: center;
}

/* Иконочные кнопки в строке — без рамки, чтобы строка не рябила. */
.icon-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-xs);
  background: transparent;
  border: none;
  border-radius: var(--radius-s);
  color: var(--text-muted);
  font-size: var(--font-size-m);
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.icon-button:active {
  background: var(--bg-pressed);
  color: var(--text-primary);
}

@media (hover: hover) {
  .icon-button:hover {
    color: var(--text-primary);
  }
}
</style>
