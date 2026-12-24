<template>
  <div :class="$style.bar">
    <BaseChips
      :model-value="store.compare"
      :options="store.compareOptions"
      aria-label="Сравнить"
      @update:model-value="store.setCompare($event)"
    />
    <DateChip
      v-if="store.compare === 'custom'"
      :model-value="store.customDate ?? store.start"
      aria-label="Дата сравнения"
      @update:model-value="store.setCustomDate($event)"
    />
  </div>
</template>

<script setup lang="ts">
import { BaseChips, DateChip } from '@/shared/ui'
import { useHeroOverviewStore } from '../../model/store'

const store = useHeroOverviewStore()
</script>

<style module>
.bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  min-width: 0;
}
</style>
