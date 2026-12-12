<template>
  <div :class="$style.panel">
    <form :class="$style.addRow" @submit.prevent="store.add()">
      <span :class="$style.addName">
        <BaseTextField v-model="store.form.name" aria-label="Название проекта" placeholder="Новый проект" enterkeyhint="next" />
      </span>
      <span :class="$style.goalInput">
        <BaseTextField
          v-model="store.form.goal"
          aria-label="Цель, часов всего"
          placeholder="Цель"
          inputmode="decimal"
          enterkeyhint="done"
        />
        <span :class="$style.unit">ч всего</span>
      </span>
      <BaseButton type="submit" :disabled="!store.canAdd">
        <AppIcon name="plus" />
        Добавить
      </BaseButton>
      <p :class="[$style.goalHint, store.formGoalError && $style.goalError]">
        {{ store.formGoalError ?? 'Цель — сколько часов всего отвести на проект. Можно не ставить.' }}
      </p>
    </form>

    <ul v-if="store.activeRows.length" :class="$style.list">
      <WorkProjectRow
        v-for="row in store.activeRows"
        :key="row.project.id"
        :row="row"
        :editing="store.editingId === row.project.id"
        :edit-name="store.editName"
        :edit-goal="store.editGoal"
        :goal-error="store.editGoalError"
        :can-save="store.canSaveEdit"
        @update:edit-name="store.editName = $event"
        @update:edit-goal="store.editGoal = $event"
        @edit="store.startEdit(row.project)"
        @save="store.saveEdit()"
        @cancel="store.cancelEdit()"
        @archive="store.toggleArchive(row.project)"
        @remove="store.remove(row.project.id)"
      />
    </ul>
    <p v-else :class="$style.empty">
      Заведи проекты, по которым считаешь часы, — у каждого будет свой цвет в истории и на графиках.
    </p>

    <template v-if="store.archivedRows.length">
      <button type="button" :class="$style.archiveToggle" :aria-expanded="showArchived" @click="showArchived = !showArchived">
        <AppIcon name="archive" />
        В архиве: {{ store.archivedRows.length }}
        <AppIcon name="chevronDown" :class="[$style.chevron, showArchived && $style.chevronOpen]" />
      </button>
      <ul v-if="showArchived" :class="$style.list">
        <WorkProjectRow
          v-for="row in store.archivedRows"
          :key="row.project.id"
          :row="row"
          :editing="false"
          edit-name=""
          edit-goal=""
          :goal-error="null"
          :can-save="false"
          @archive="store.toggleArchive(row.project)"
          @remove="store.remove(row.project.id)"
        />
      </ul>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { AppIcon, BaseButton, BaseTextField } from '@/shared/ui'
import { useManageWorkProjectsStore } from '../../model/store'
import WorkProjectRow from '../WorkProjectRow/WorkProjectRow.vue'

const store = useManageWorkProjectsStore()

/** Архив нужен редко — по умолчанию свёрнут. */
const showArchived = ref(false)
</script>

<style module>
.panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

/* Название на всю ширину, ниже — цель и кнопка: так помещается и на телефоне. */
.add-row {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: var(--space-s);
}

.add-name,
.goal-hint {
  grid-column: 1 / -1;
}

.goal-input {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-width: 0;
}

.goal-input > :first-child {
  width: var(--duration-input-width);
  flex-shrink: 0;
}

.unit {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  white-space: nowrap;
}

.goal-hint {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.goal-error {
  color: var(--danger);
}

.list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.empty {
  color: var(--text-muted);
  font-size: var(--font-size-m);
  text-align: center;
  padding: var(--space-m);
}

.archive-toggle {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-s);
  background: transparent;
  border: none;
  border-radius: var(--radius-s);
  color: var(--text-secondary);
  font-size: var(--font-size-s);
  font-weight: 600;
}

.archive-toggle:active {
  background: var(--bg-pressed);
}

.chevron {
  transition: transform var(--duration-fast) var(--ease-out);
}

.chevron-open {
  transform: rotate(180deg);
}
</style>
