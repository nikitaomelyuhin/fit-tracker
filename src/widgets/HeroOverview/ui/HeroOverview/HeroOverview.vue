<template>
  <div :class="$style.overview">
    <div :class="$style.stage">
      <HeroFigure :look="store.look" :label="`Медведь: ${store.title}`" />
      <p :class="$style.title">{{ store.title }}</p>
      <p :class="$style.events">{{ store.events.join(' · ') }}</p>
    </div>

    <div :class="$style.side">
      <HeroTimeline />
      <BaseCard>
        <HeroCompareBar :class="$style.compare" />
        <HeroStats :rows="store.rows" :other-date="store.otherDate" />
      </BaseCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { HeroFigure } from '@/entities/Hero'
import { BaseCard } from '@/shared/ui'
import { useHeroOverviewStore } from '../../model/store'
import HeroCompareBar from '../HeroCompareBar/HeroCompareBar.vue'
import HeroStats from '../HeroStats/HeroStats.vue'
import HeroTimeline from '../HeroTimeline/HeroTimeline.vue'

const store = useHeroOverviewStore()
</script>

<style module>
.overview {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-l);
  align-items: start;
}

.stage,
.side {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.side {
  gap: var(--space-m);
}

.compare {
  margin-bottom: var(--space-s);
}

.title {
  margin-top: var(--space-s);
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--text-primary);
}

/* Строка держит место и пустой: иначе при листании дней всё под ней прыгало бы. */
.events {
  min-height: 1.4em;
  line-height: 1.4;
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 860px) {
  .overview {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-m);
  }
}
</style>
