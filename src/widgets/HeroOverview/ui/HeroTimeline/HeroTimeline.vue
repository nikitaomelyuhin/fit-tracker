<template>
  <div :class="$style.timeline">
    <div :class="$style.row">
      <button type="button" :class="$style.arrow" :disabled="!store.earlier" aria-label="Раньше" @click="step(store.earlier)">
        <AppIcon name="chevronLeft" />
      </button>
      <input
        :class="$style.slider"
        type="range"
        min="0"
        :max="store.lastDayIndex"
        :value="store.dayIndex"
        aria-label="Дата"
        :aria-valuetext="store.title"
        @input="store.scrubTo(Number(($event.target as HTMLInputElement).value))"
        @change="store.endScrub()"
      />
      <button type="button" :class="$style.arrow" :disabled="!store.later" aria-label="Позже" @click="step(store.later)">
        <AppIcon name="chevronRight" />
      </button>
    </div>

    <div ref="strip" :class="$style.strip">
      <BaseChips
        :model-value="store.period.to"
        :options="options"
        aria-label="Период"
        @update:model-value="store.pick($event)"
      />
    </div>

    <BaseSegmented v-model="store.step" :options="STEPS" aria-label="Шаг" />

    <div :class="$style.row">
      <BaseButton variant="ghost" :class="$style.swap" :disabled="store.otherDate === store.date" @click="store.swap()">
        <AppIcon name="swap" />
        {{ formatHuman(store.otherDate) }}
      </BaseButton>
      <BaseSegmented v-model="store.view" :class="$style.view" :options="VIEWS" aria-label="Вид" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { AppIcon, BaseButton, BaseChips, BaseSegmented } from '@/shared/ui'
import { formatHuman } from '@/shared/lib/date'
import { useHeroOverviewStore } from '../../model/store'
import type { HeroPeriod, HeroStep, HeroView } from '../../model/types'

const STEPS: { value: HeroStep; label: string }[] = [
  { value: 'day', label: 'Дни' },
  { value: 'week', label: 'Недели' },
  { value: 'month', label: 'Месяцы' },
]
const VIEWS: { value: HeroView; label: string }[] = [
  { value: 'day', label: 'Как был' },
  { value: 'body', label: 'Фигура' },
]

const store = useHeroOverviewStore()
const strip = ref<HTMLElement | null>(null)
const options = computed(() => store.periods.map((period) => ({ value: period.to, label: period.label })))

function step(period: HeroPeriod | null) {
  if (period) store.pick(period.to)
}

/** Выбранный отрезок — в середину ленты. Двигаем только ленту, страница остаётся на месте. */
function centerActive() {
  const active = strip.value?.querySelector<HTMLElement>('[aria-checked="true"]')
  const scroller = active?.parentElement
  if (!active || !scroller) return
  const shift = active.getBoundingClientRect().left - scroller.getBoundingClientRect().left
  scroller.scrollLeft += shift - (scroller.clientWidth - active.clientWidth) / 2
}

onMounted(centerActive)
watch(
  () => [store.period.to, store.step],
  () => void nextTick(centerActive),
)
</script>

<style module>
.timeline {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  min-width: 0;
}

.row {
  display: flex;
  align-items: center;
  gap: var(--space-s);
}

.arrow {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: var(--touch-target);
  height: var(--touch-target);
  background: var(--bg-elevated);
  border: none;
  border-radius: var(--radius-m);
  color: var(--text-primary);
  /* Быстрые тапы подряд — это листание, а не зум. */
  touch-action: manipulation;
}

.arrow:active {
  background: var(--bg-pressed);
}

.arrow:disabled {
  opacity: var(--opacity-disabled);
}

.slider {
  flex: 1;
  min-width: 0;
  height: var(--touch-target);
  accent-color: var(--accent);
  /* Горизонтальный жест — ползунку, вертикальный — прокрутке страницы. */
  touch-action: pan-y;
}

.strip {
  min-width: 0;
}

.swap {
  flex-shrink: 0;
  touch-action: manipulation;
}

.view {
  flex: 1;
}
</style>
