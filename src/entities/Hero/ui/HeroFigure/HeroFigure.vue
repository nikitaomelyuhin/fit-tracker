<template>
  <div :class="$style.figure" role="img" :aria-label="label">
    <!-- Разметка собирается только нашим кодом из чисел — пользовательского текста в ней нет. -->
    <svg :class="$style.layer" :viewBox="viewBox" aria-hidden="true" v-html="backdrop" />
    <svg :class="[$style.layer, $style.bear]" :viewBox="viewBox" aria-hidden="true" v-html="bear" />
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, shallowRef, watch } from 'vue'
import { drawBear } from '../../helpers/drawBear'
import { drawScene, drawStudio, heroPlace, SCENE } from '../../helpers/drawScene'
import { mixBody } from '../../helpers/mixBody'
import type { HeroLook } from '../../model/types'

const props = defineProps<{ look: HeroLook; label: string }>()

/** Фигура перетекает между датами, а не прыгает — разница видна глазом. */
const MORPH_MS = 260

const viewBox = `${SCENE.x} ${SCENE.y} ${SCENE.width} ${SCENE.height}`
const body = shallowRef(props.look.body)
const backdrop = computed(() => (props.look.scene ? drawScene(props.look.scene) : drawStudio()))
const bear = computed(() => `<g transform="${heroPlace(!props.look.scene)}">${drawBear(body.value, props.look.outfit)}</g>`)

let frame = 0
watch(
  () => props.look.body,
  (target) => {
    cancelAnimationFrame(frame)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      body.value = target
      return
    }
    const from = body.value
    const startedAt = performance.now()
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - startedAt) / MORPH_MS))
      body.value = progress < 1 ? mixBody(from, target, 1 - (1 - progress) ** 3) : target
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  },
)
onUnmounted(() => cancelAnimationFrame(frame))
</script>

<style module>
.figure {
  position: relative;
  aspect-ratio: 690 / 528;
  overflow: hidden;
  border-radius: var(--radius-l);
}

.layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* Дышит: чуть вытягивается от пола. */
.bear {
  transform-origin: 50% 94%;
  animation: breathe var(--duration-breath) ease-in-out infinite;
}

@keyframes breathe {
  50% {
    transform: scaleY(1.012);
  }
}

@media (prefers-reduced-motion: reduce) {
  .bear {
    animation: none;
  }
}
</style>
