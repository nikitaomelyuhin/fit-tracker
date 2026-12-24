<template>
  <table :class="$style.stats">
    <thead>
      <tr>
        <th scope="col"><span :class="$style.hidden">Показатель</span></th>
        <th scope="col"><span :class="$style.hidden">Значение</span></th>
        <th scope="col" :class="$style.compare">к {{ formatHuman(otherDate) }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.key">
        <th scope="row" :class="$style.label">{{ row.label }}</th>
        <td :class="$style.value">{{ row.value }}</td>
        <td :class="[$style.delta, $style[row.tone]]">{{ row.delta ?? '' }}</td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import { formatHuman } from '@/shared/lib/date'
import type { HeroStatRow } from '../../model/types'

defineProps<{ rows: HeroStatRow[]; otherDate: string }>()
</script>

<style module>
.stats {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-m);
  font-variant-numeric: tabular-nums;
}

.stats th,
.stats td {
  padding: var(--space-xs) 0;
}

.label {
  font-weight: 400;
  text-align: left;
  color: var(--text-secondary);
}

.value {
  padding-left: var(--space-s);
  font-weight: 600;
  text-align: right;
  white-space: nowrap;
  color: var(--text-primary);
}

/* Ширина постоянная: при листании дат столбцы не ездят. */
.compare,
.delta {
  width: var(--stat-value-min-width);
  text-align: right;
  white-space: nowrap;
}

.compare {
  font-size: var(--font-size-xs);
  font-weight: 400;
  color: var(--text-muted);
}

.good {
  color: var(--success);
}

.bad {
  color: var(--danger);
}

.neutral {
  color: var(--text-muted);
}

.hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
