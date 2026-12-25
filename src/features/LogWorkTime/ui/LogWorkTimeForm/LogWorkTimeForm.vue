<template>
  <form :class="$style.workForm" @submit.prevent="onSubmit">
    <DateChip :model-value="store.form.date" aria-label="Дата" @update:model-value="store.setDate($event)" />

    <div :class="$style.group">
      <span :class="$style.label">Проект</span>
      <BaseChips
        v-if="store.projectOptions.length"
        :model-value="store.form.projectId"
        :options="store.projectOptions"
        aria-label="Проект"
        @update:model-value="store.setProject($event)"
      />
      <p v-if="store.projectStage" :class="[$style.hint, store.projectStage.progress.reached && $style.reached]">
        {{ store.projectStage.name }}: {{ store.totalMinutes && !store.durationError ? 'станет ' : '' }}
        {{ formatHours(store.projectStage.progress.doneMinutes) }} из
        {{ formatHours(store.projectStage.progress.goalMinutes) }} ч{{
          store.projectStage.progress.reached ? ' — пройден' : ''
        }}
      </p>
      <p v-else-if="store.projectGoal" :class="[$style.hint, store.projectGoal.reached && $style.reached]">
        Цель проекта: {{ store.totalMinutes && !store.durationError ? 'станет ' : '' }}
        {{ formatHours(store.projectGoal.doneMinutes) }} из {{ formatHours(store.projectGoal.goalMinutes) }} ч{{
          store.projectGoal.reached ? ' — выполнена' : ''
        }}
      </p>
      <p v-else-if="!store.projectOptions.length" :class="$style.hint">
        Проектов пока нет — их можно завести во вкладке «Проекты». А пока запись уйдёт без проекта.
      </p>
    </div>

    <div :class="$style.group">
      <div :class="$style.duration">
        <BaseTextField
          v-model="store.form.hours"
          label="Часы"
          inputmode="decimal"
          enterkeyhint="next"
          placeholder="0"
          autofocus
        />
        <BaseTextField v-model="store.form.minutes" label="Минуты" inputmode="numeric" enterkeyhint="done" placeholder="0" />
      </div>
      <BaseChips
        :model-value="store.activePreset"
        :options="store.presetOptions"
        aria-label="Быстрый выбор длительности"
        @update:model-value="store.applyPreset(Number($event))"
      />
    </div>

    <BaseTextField v-model="store.form.note" label="Заметка" placeholder="Что делал — необязательно" />

    <p v-if="store.durationError" :class="[$style.hint, $style.error]">{{ store.durationError }}</p>
    <p v-else-if="store.totalMinutes" :class="$style.hint">
      За {{ dayLabel }} станет {{ formatDuration(store.dayMinutes + store.totalMinutes) }} ·
      <WorkLevelBadge :level="store.dayLevelAfter" />
    </p>
    <p v-else-if="store.dayMinutes" :class="$style.hint">
      За {{ dayLabel }} уже записано {{ formatDuration(store.dayMinutes) }}.
    </p>

    <BaseButton type="submit" :disabled="!store.canSubmit || store.submitting">
      {{ store.submitting ? 'Сохраняю…' : 'Записать часы' }}
    </BaseButton>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BaseButton, BaseChips, BaseTextField, DateChip, WorkLevelBadge } from '@/shared/ui'
import { useFreshDate } from '@/shared/lib/freshDate'
import { relativeDayLabel } from '@/shared/lib/date'
import { formatDuration, formatHours } from '@/shared/lib/duration'
import { useLogWorkTimeStore } from '../../model/store'

const emit = defineEmits<{ saved: [] }>()

const store = useLogWorkTimeStore()

useFreshDate(() => store.refreshDateIfUntouched())

/** «сегодня», «вчера», «30 авг» — в середине фразы. */
const dayLabel = computed(() => {
  const label = relativeDayLabel(store.form.date)
  return /^\d/.test(label) ? label : label.toLowerCase()
})

async function onSubmit() {
  if (await store.submit()) emit('saved')
}
</script>

<style module>
.work-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.group {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.label {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.duration {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-s);
}

.hint {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-xs);
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  text-align: center;
}

.reached {
  color: var(--success);
  font-weight: 600;
}

.error {
  color: var(--danger);
}
</style>
