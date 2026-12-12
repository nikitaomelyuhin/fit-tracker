<template>
  <div ref="root" :class="$style.switcher">
    <button
      type="button"
      :class="$style.trigger"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span :class="$style.triggerIcon"><AppIcon :name="current.icon" /></span>
      <span :class="$style.triggerLabel">{{ current.label }}</span>
      <AppIcon name="chevronsUpDown" :class="$style.chevrons" />
    </button>

    <Transition :enter-from-class="$style.menuHidden" :leave-to-class="$style.menuHidden" :enter-active-class="$style.menuActive" :leave-active-class="$style.menuActive">
      <ul v-if="open" :class="$style.menu" role="menu" aria-label="Приложения">
        <li v-for="app in DASHBOARD_APPS" :key="app.key" role="none">
          <button
            type="button"
            role="menuitemradio"
            :aria-checked="app.key === active"
            :class="[$style.item, app.key === active && $style.itemActive]"
            @click="choose(app.key)"
          >
            <span :class="$style.itemIcon"><AppIcon :name="app.icon" /></span>
            <span :class="$style.itemText">
              <span :class="$style.itemLabel">{{ app.label }}</span>
              <span :class="$style.itemDescription">{{ app.description }}</span>
            </span>
            <AppIcon v-if="app.key === active" name="check" :class="$style.check" />
          </button>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { AppIcon } from '@/shared/ui'
import { DASHBOARD_APPS } from '../../config/apps'
import type { AppKey } from '../../model/types'

const props = defineProps<{ active: AppKey }>()
const emit = defineEmits<{ select: [app: AppKey] }>()

const root = ref<HTMLElement | null>(null)
/** Открыт ли выпадающий список — чисто состояние меню, не данные формы. */
const open = ref(false)

const current = computed(() => DASHBOARD_APPS.find((app) => app.key === props.active) ?? DASHBOARD_APPS[0])

function choose(app: AppKey) {
  open.value = false
  if (app !== props.active) emit('select', app)
}

/** Тап мимо меню или Escape — закрыть. */
function onPointerDown(event: PointerEvent) {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

watch(open, (isOpen) => {
  if (isOpen) {
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeydown)
  } else {
    document.removeEventListener('pointerdown', onPointerDown)
    document.removeEventListener('keydown', onKeydown)
  }
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', onPointerDown)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<style module>
.switcher {
  position: relative;
}

.trigger {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  width: 100%;
  min-height: var(--touch-target);
  padding: var(--space-xs) var(--space-s);
  background: transparent;
  border: none;
  border-radius: var(--radius-m);
  color: var(--text-primary);
  font-size: var(--font-size-l);
  font-weight: 700;
  text-align: left;
  transition: background var(--duration-fast) var(--ease-out);
}

.trigger:active {
  background: var(--bg-pressed);
}

.trigger-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-xs);
  background: var(--accent-soft);
  border-radius: var(--radius-s);
  color: var(--accent);
  font-size: var(--font-size-m);
}

.trigger-label {
  flex: 1;
  min-width: 0;
}

.chevrons {
  color: var(--text-muted);
  font-size: var(--font-size-m);
}

.menu {
  position: absolute;
  top: calc(100% + var(--space-xs));
  left: 0;
  z-index: var(--z-sheet);
  width: max(100%, var(--app-menu-width));
  max-width: calc(100vw - var(--space-m) * 2);
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  padding: var(--space-xs);
  background: var(--bg-elevated);
  border: var(--border-width) solid var(--border);
  border-radius: var(--radius-m);
  box-shadow: var(--shadow-elevated);
}

.item {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  width: 100%;
  padding: var(--space-s);
  background: transparent;
  border: none;
  border-radius: var(--radius-s);
  color: var(--text-primary);
  text-align: left;
  transition: background var(--duration-fast) var(--ease-out);
}

.item:active {
  background: var(--bg-pressed);
}

.item-active {
  background: var(--accent-soft);
}

.item-icon {
  display: flex;
  color: var(--text-secondary);
  font-size: var(--font-size-m);
}

.item-active .item-icon {
  color: var(--accent);
}

.item-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.item-label {
  font-size: var(--font-size-m);
  font-weight: 600;
}

.item-description {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.check {
  color: var(--accent);
}

.menu-active {
  transition:
    opacity var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.menu-hidden {
  opacity: 0;
  transform: translateY(calc(var(--space-xs) * -1));
}

@media (hover: hover) {
  .trigger:hover,
  .item:not(.item-active):hover {
    background: var(--bg-hover);
  }
}
</style>
