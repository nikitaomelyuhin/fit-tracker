<template>
  <div :class="$style.scale">
    <div
      :class="$style.track"
      role="progressbar"
      :aria-valuenow="percent"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-label="День до уровня «Топ»"
    >
      <span :class="$style.fill" :style="{ width: `${percent}%`, background: `var(${fillToken})` }" />
      <span v-for="tick in ticks" :key="tick.key" :class="$style.tick" :style="{ left: `${tick.percent}%` }" />
    </div>
    <div :class="$style.labels" aria-hidden="true">
      <span v-for="tick in ticks" :key="tick.key" :class="$style.label" :style="{ left: `${tick.percent}%` }">
        {{ tick.hoursLabel }}
      </span>
      <span :class="[$style.label, $style.labelEnd]">{{ topLabel }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { WorkScaleTick } from '../../model/types'

/** Полоска дня: заливка до набранного, засечки на порогах, правый край — «топ». */
defineProps<{ percent: number; ticks: WorkScaleTick[]; fillToken: string; topLabel: string }>()
</script>

<style module>
.scale {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.track {
  position: relative;
  height: var(--level-scale-height);
  background: var(--bg-elevated);
  border-radius: var(--level-scale-height);
  overflow: hidden;
}

.fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: var(--level-scale-height);
  transition: width var(--duration-slow) var(--ease-out);
}

/* Засечка порога — тонкая щель цвета фона поверх заливки. */
.tick {
  position: absolute;
  top: 0;
  bottom: 0;
  width: var(--border-width-thick);
  background: var(--bg-surface);
  transform: translateX(-50%);
}

.labels {
  position: relative;
  height: var(--space-m);
}

.label {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  font-size: var(--font-size-xs);
  color: var(--text-muted);
  white-space: nowrap;
}

.label-end {
  right: 0;
  transform: none;
}
</style>
