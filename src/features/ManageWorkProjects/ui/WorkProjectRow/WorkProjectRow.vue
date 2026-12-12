<template>
  <li :class="[$style.row, row.project.archived && $style.archived]">
    <ColorSwatch :token="row.colorToken" :class="$style.swatch" />

    <form v-if="editing" :class="$style.editForm" @submit.prevent="emit('save')">
      <span :class="$style.editName">
        <BaseTextField
          :model-value="editName"
          aria-label="Название проекта"
          enterkeyhint="done"
          autofocus
          @update:model-value="emit('update:editName', $event)"
        />
      </span>
      <span :class="$style.goalInput">
        <span :class="$style.unit">Цель</span>
        <BaseTextField
          :model-value="editGoal"
          aria-label="Цель, часов всего"
          placeholder="нет"
          inputmode="decimal"
          enterkeyhint="done"
          @update:model-value="emit('update:editGoal', $event)"
        />
        <span :class="$style.unit">ч</span>
      </span>
      <BaseButton type="submit" variant="ghost" aria-label="Сохранить" :disabled="!canSave">
        <AppIcon name="check" />
      </BaseButton>
      <BaseButton variant="ghost" aria-label="Отменить" @click="emit('cancel')">
        <AppIcon name="close" />
      </BaseButton>
      <p v-if="goalError" :class="$style.error">{{ goalError }}</p>
    </form>

    <template v-else>
      <div :class="$style.text">
        <span :class="$style.name">{{ row.project.name }}</span>
        <span :class="[$style.total, row.goal?.reached && $style.totalReached]">
          <AppIcon v-if="row.goal?.reached" name="check" />
          {{ summary }}
        </span>
        <GoalProgressBar
          v-if="row.goal"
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
          aria-label="Изменить название и цель"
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
import { AppIcon, BaseButton, BaseTextField, ColorSwatch, GoalProgressBar } from '@/shared/ui'
import { formatHours } from '@/shared/lib/duration'
import type { WorkProjectRowView } from '../../model/types'

const props = defineProps<{
  row: WorkProjectRowView
  editing: boolean
  editName: string
  editGoal: string
  goalError: string | null
  canSave: boolean
}>()

const emit = defineEmits<{
  'update:editName': [string]
  'update:editGoal': [string]
  edit: []
  save: []
  cancel: []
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

/* Правка: название на всю ширину, ниже — цель и кнопки. */
.edit-form {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) 0;
}

.edit-name {
  grid-column: 1 / -1;
}

.goal-input {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-width: 0;
}

.goal-input > label {
  width: var(--duration-input-width);
  flex-shrink: 0;
}

.unit {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  white-space: nowrap;
}

.error {
  grid-column: 1 / -1;
  font-size: var(--font-size-s);
  color: var(--danger);
}
</style>
