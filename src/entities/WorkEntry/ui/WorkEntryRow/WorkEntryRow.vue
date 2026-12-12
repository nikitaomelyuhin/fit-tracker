<template>
  <li :class="$style.row">
    <ColorSwatch :token="colorToken" />
    <span :class="$style.text">
      <span :class="$style.project">{{ projectName }}</span>
      <span v-if="note" :class="$style.note">{{ note }}</span>
    </span>
    <span :class="$style.duration">
      {{ formatDuration(minutes) }}
      <span v-if="pending" :class="$style.pending">не отправлено</span>
    </span>
    <BaseButton variant="subtle" aria-label="Удалить запись" @click="emit('remove')">
      <AppIcon name="trash" />
    </BaseButton>
  </li>
</template>

<script setup lang="ts">
import { AppIcon, BaseButton, ColorSwatch } from '@/shared/ui'
import { formatDuration } from '@/shared/lib/duration'

/** Одна запись часов: проект, заметка, длительность. */
defineProps<{
  projectName: string
  colorToken: string
  minutes: number
  note: string | null
  pending?: boolean
}>()

const emit = defineEmits<{ remove: [] }>()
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

.text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.project {
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.duration {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}

.pending {
  font-size: var(--font-size-xs);
  font-weight: 400;
  color: var(--warning);
}
</style>
