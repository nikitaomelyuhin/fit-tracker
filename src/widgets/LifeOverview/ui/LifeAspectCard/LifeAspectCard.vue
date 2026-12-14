<template>
  <BaseCard :title="aspect.title">
    <div :class="$style.head">
      <span :class="$style.percent">{{ formatLifePercent(aspect.percent) }}</span>
      <GoalProgressBar :percent="aspect.percent" token="--accent" :aria-label="aspect.title" />
    </div>
    <p :class="$style.vision">{{ aspect.vision }}</p>

    <ul :class="$style.rows">
      <li v-for="row in aspect.rows" :key="row.key" :class="$style.row">
        <span :class="$style.rowText">
          <span :class="$style.rowTitle">{{ row.title }}</span>
          <span :class="$style.rowValue">
            {{ row.valueText }}<template v-if="row.nextText"> · {{ row.nextText }}</template>
          </span>
        </span>
        <span v-if="row.contribution != null" :class="$style.rowShare">
          {{ formatLifePercent(row.contribution) }} / {{ formatLifeNumber(row.weight ?? 0) }}
        </span>
      </li>
    </ul>

    <BaseButton variant="ghost" :class="$style.edit" @click="emit('edit')">
      <AppIcon name="edit" />
      Обновить
    </BaseButton>
  </BaseCard>
</template>

<script setup lang="ts">
import { formatLifeNumber, formatLifePercent } from '@/entities/LifeValue'
import { AppIcon, BaseButton, BaseCard, GoalProgressBar } from '@/shared/ui'
import type { LifeAspectSummary } from '../../model/types'

defineProps<{ aspect: LifeAspectSummary }>()
const emit = defineEmits<{ edit: [] }>()
</script>

<style module>
.head {
  display: flex;
  align-items: center;
  gap: var(--space-m);
}

.percent {
  flex-shrink: 0;
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.vision {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  list-style: none;
}

.row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-m);
}

.row-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.row-title {
  font-size: var(--font-size-m);
  color: var(--text-primary);
}

.row-value {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.row-share {
  flex-shrink: 0;
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.edit {
  align-self: flex-start;
}
</style>
