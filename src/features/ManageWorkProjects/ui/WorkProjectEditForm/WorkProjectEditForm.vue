<template>
  <form :class="$style.editForm" @submit.prevent="store.saveEdit()">
    <BaseTextField v-model="store.editName" aria-label="Название проекта" enterkeyhint="done" autofocus />

    <div v-if="!store.editStages.length" :class="$style.hours">
      <span :class="$style.unit">Цель</span>
      <BaseTextField
        v-model="store.editGoal"
        aria-label="Цель, часов всего"
        placeholder="нет"
        inputmode="decimal"
        enterkeyhint="done"
        :class="$style.hoursInput"
      />
      <span :class="$style.unit">ч</span>
    </div>

    <ol v-else :class="$style.stages">
      <li v-for="(stage, index) in store.editStages" :key="stage.key" :class="$style.stage">
        <BaseTextField
          v-model="stage.name"
          :aria-label="`Уровень ${index + 1}, название`"
          :placeholder="`Уровень ${index + 1}`"
          enterkeyhint="next"
          :class="$style.stageName"
        />
        <span :class="$style.hours">
          <BaseTextField
            v-model="stage.hours"
            :aria-label="`Уровень ${index + 1}, часов`"
            placeholder="0"
            inputmode="decimal"
            enterkeyhint="done"
            :class="$style.hoursInput"
          />
          <span :class="$style.unit">ч</span>
          <BaseButton
            variant="subtle"
            aria-label="Поднять уровень выше"
            :disabled="index === 0"
            @click="store.moveStageUp(index)"
          >
            <AppIcon name="chevronDown" :class="$style.up" />
          </BaseButton>
          <BaseButton variant="subtle" aria-label="Удалить уровень" @click="store.removeStage(index)">
            <AppIcon name="trash" />
          </BaseButton>
        </span>
      </li>
    </ol>

    <BaseButton variant="ghost" :class="$style.addStage" @click="store.addStage()">
      <AppIcon name="plus" />
      {{ store.editStages.length ? 'Уровень' : 'Разбить на уровни' }}
    </BaseButton>

    <p v-if="store.editGoalError" :class="[$style.hint, $style.error]">{{ store.editGoalError }}</p>
    <p v-else-if="store.hasUnfinishedStage" :class="$style.hint">У каждого уровня нужны название и часы.</p>
    <p v-else-if="stagesMinutes" :class="$style.hint">Всего {{ formatHours(stagesMinutes) }} ч</p>

    <div :class="$style.buttons">
      <BaseButton type="submit" :disabled="!store.canSaveEdit">Сохранить</BaseButton>
      <BaseButton variant="ghost" @click="store.cancelEdit()">Отмена</BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { stagesTotal } from '@/entities/WorkProject'
import { AppIcon, BaseButton, BaseTextField } from '@/shared/ui'
import { formatHours } from '@/shared/lib/duration'
import { useManageWorkProjectsStore } from '../../model/store'

const store = useManageWorkProjectsStore()

const stagesMinutes = computed(() => stagesTotal(store.parsedStages))
</script>

<style module>
.edit-form {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  padding: var(--space-xs) var(--space-s) var(--space-s) 0;
}

.stages {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

/* На компе уровень в одну строку; на телефоне часы и кнопки уходят под название. */
.stage {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs) var(--space-s);
}

.stage-name {
  flex: 1 1 var(--stage-name-min-width);
}

.hours {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.hours-input {
  width: var(--duration-input-width);
  flex-shrink: 0;
}

.unit {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  white-space: nowrap;
}

.up {
  transform: rotate(180deg);
}

.add-stage {
  align-self: flex-start;
}

.hint {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.error {
  color: var(--danger);
}

.buttons {
  display: flex;
  gap: var(--space-s);
}
</style>
