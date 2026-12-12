<template>
  <span
    :class="$style.track"
    role="progressbar"
    :aria-valuenow="Math.round(percent)"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-label="ariaLabel"
  >
    <span :class="$style.fill" :style="{ width: `${percent}%`, background: `var(${token})` }" />
  </span>
</template>

<script setup lang="ts">
/** Тонкая полоска прогресса к цели. token — CSS-переменная цвета (обычно цвет проекта). */
defineProps<{ percent: number; token: string; ariaLabel?: string }>()
</script>

<style module>
.track {
  display: block;
  width: 100%;
  height: var(--share-bar-height);
  background: var(--bg-pressed);
  border-radius: var(--share-bar-height);
  overflow: hidden;
}

.fill {
  display: block;
  height: 100%;
  border-radius: var(--share-bar-height);
  transition: width var(--duration-fast) var(--ease-out);
}
</style>
