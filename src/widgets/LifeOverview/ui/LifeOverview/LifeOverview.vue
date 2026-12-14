<template>
  <div :class="$style.overview">
    <p v-if="store.tableMissing" :class="[$style.wide, $style.setupNote]">
      Чтобы сохранять значения, выполни supabase/life.sql в Supabase → SQL Editor.
    </p>

    <BaseCard title="Жизнь в целом" :class="$style.wide">
      <div :class="$style.total">
        <span :class="$style.totalPercent">{{ formatLifePercent(store.overallPercent) }}</span>
        <GoalProgressBar :percent="store.overallPercent" token="--accent" aria-label="Жизнь в целом" />
      </div>
      <ul :class="$style.aspectList">
        <li v-for="aspect in store.aspects" :key="aspect.key">
          <button type="button" :class="$style.aspectRow" @click="emit('edit', aspect.key)">
            <span :class="$style.aspectTitle">{{ aspect.title }}</span>
            <GoalProgressBar :percent="aspect.percent" token="--accent" :aria-label="aspect.title" />
            <span :class="$style.aspectPercent">{{ formatLifePercent(aspect.percent) }}</span>
          </button>
        </li>
      </ul>
    </BaseCard>

    <LifeAspectCard
      v-for="aspect in store.aspects"
      :key="aspect.key"
      :aspect="aspect"
      @edit="emit('edit', aspect.key)"
    />
  </div>
</template>

<script setup lang="ts">
import { formatLifePercent } from '@/entities/LifeValue'
import { BaseCard, GoalProgressBar } from '@/shared/ui'
import type { LifeAspectKey } from '@/shared/types/life'
import { useLifeOverviewStore } from '../../model/store'
import LifeAspectCard from '../LifeAspectCard/LifeAspectCard.vue'

const emit = defineEmits<{ edit: [key: LifeAspectKey] }>()

const store = useLifeOverviewStore()
</script>

<style module>
.overview {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(var(--card-min-width), 1fr));
  gap: var(--space-l);
  align-items: start;
}

.wide {
  grid-column: 1 / -1;
}

.setup-note {
  padding: var(--space-s) var(--space-m);
  background: var(--warning-soft);
  border-left: var(--border-width-accent) solid var(--warning);
  border-radius: var(--radius-m);
  font-size: var(--font-size-m);
  color: var(--text-primary);
}

.total {
  display: flex;
  align-items: center;
  gap: var(--space-m);
}

.total-percent {
  flex-shrink: 0;
  font-size: var(--font-size-display);
  font-weight: 700;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.aspect-list {
  display: flex;
  flex-direction: column;
  list-style: none;
}

.aspect-row {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) var(--stat-value-min-width);
  align-items: center;
  gap: var(--space-m);
  width: 100%;
  min-height: var(--touch-target);
  padding: 0;
  background: none;
  border: none;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.aspect-title {
  font-size: var(--font-size-m);
  color: var(--text-primary);
}

.aspect-percent {
  font-size: var(--font-size-m);
  font-weight: 600;
  text-align: right;
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 520px) {
  .overview {
    grid-template-columns: 1fr;
    gap: var(--space-m);
  }
}
</style>
