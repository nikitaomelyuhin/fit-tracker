<template>
  <li :class="[$style.row, row.project.archived && $style.archived]">
    <ColorSwatch :token="row.colorToken" />

    <form v-if="editing" :class="$style.editForm" @submit.prevent="emit('save')">
      <BaseTextField
        :model-value="editName"
        aria-label="Новое название"
        enterkeyhint="done"
        autofocus
        @update:model-value="emit('update:editName', $event)"
      />
      <BaseButton type="submit" variant="ghost" aria-label="Сохранить название">
        <AppIcon name="check" />
      </BaseButton>
      <BaseButton variant="ghost" aria-label="Отменить" @click="emit('cancel')">
        <AppIcon name="close" />
      </BaseButton>
    </form>

    <template v-else>
      <div :class="$style.text">
        <span :class="$style.name">{{ row.project.name }}</span>
        <span :class="$style.total">{{ row.totalMinutes ? `${formatHours(row.totalMinutes)} ч всего` : 'Пока без часов' }}</span>
      </div>
      <div :class="$style.actions">
        <button v-if="!row.project.archived" type="button" :class="$style.iconButton" aria-label="Переименовать" @click="emit('edit')">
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
import { AppIcon, BaseButton, BaseTextField, ColorSwatch } from '@/shared/ui'
import { formatHours } from '@/shared/lib/duration'
import type { WorkProjectRowView } from '../../model/types'

defineProps<{ row: WorkProjectRowView; editing: boolean; editName: string }>()

const emit = defineEmits<{
  'update:editName': [string]
  edit: []
  save: []
  cancel: []
  archive: []
  remove: []
}>()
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

.archived .name {
  color: var(--text-secondary);
}

/* Часы под названием, чтобы на телефоне названию хватало ширины. */
.text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
  color: var(--text-primary);
}

.total {
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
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

.edit-form {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: var(--space-xs);
}
</style>
