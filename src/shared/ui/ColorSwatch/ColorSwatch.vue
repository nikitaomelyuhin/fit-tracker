<template>
  <span :class="[$style.swatch, square && $style.square]" :style="{ background: `var(${token})` }" aria-hidden="true" />
</template>

<script setup lang="ts">
/**
 * Цветная метка. token — имя CSS-переменной из tokens.css.
 * Кружок — проект, квадрат (square) — уровень дня: так синий уровень не спутать с синим проектом.
 */
defineProps<{ token: string; square?: boolean }>()
</script>

<style module>
.swatch {
  display: inline-block;
  flex-shrink: 0;
  width: var(--swatch-size);
  height: var(--swatch-size);
  border-radius: 50%;
}

.square {
  border-radius: var(--swatch-square-radius);
}
</style>
