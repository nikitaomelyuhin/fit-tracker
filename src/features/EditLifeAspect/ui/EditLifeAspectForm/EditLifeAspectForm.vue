<template>
  <form v-if="store.aspect" :class="$style.aspectForm" @submit.prevent="onSubmit">
    <div :class="$style.summary">
      <span :class="$style.percent">{{ formatLifePercent(store.draftPercent) }}</span>
      <p :class="$style.vision">{{ store.aspect.vision }}</p>
    </div>

    <LifeItemEditor v-for="item in store.aspect.items" :key="item.key" :item="item" />

    <BaseButton type="submit" :disabled="!store.canSubmit">
      {{ store.submitting ? 'Сохраняю…' : 'Сохранить' }}
    </BaseButton>
  </form>
</template>

<script setup lang="ts">
import { formatLifePercent } from '@/entities/LifeValue'
import { BaseButton } from '@/shared/ui'
import { useEditLifeAspectStore } from '../../model/store'
import LifeItemEditor from '../LifeItemEditor/LifeItemEditor.vue'

const emit = defineEmits<{ saved: [] }>()

const store = useEditLifeAspectStore()

async function onSubmit() {
  if (await store.submit()) emit('saved')
}
</script>

<style module>
.aspect-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.summary {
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
</style>
