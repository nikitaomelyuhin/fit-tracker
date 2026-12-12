<template>
  <span :class="$style.badge">
    <ColorSwatch :token="meta.token" square />
    {{ meta.label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { WORK_LEVEL_META } from '@/shared/config/work'
import type { WorkLevel } from '@/shared/types/work'
import ColorSwatch from '../ColorSwatch/ColorSwatch.vue'

/** Уровень дня: цвет шкалы всегда вместе с подписью — цвет один ничего не значит. */
const props = defineProps<{ level: WorkLevel }>()
const meta = computed(() => WORK_LEVEL_META[props.level])
</script>

<style module>
.badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--font-size-s);
  font-weight: 600;
  color: var(--text-secondary);
  white-space: nowrap;
}
</style>
