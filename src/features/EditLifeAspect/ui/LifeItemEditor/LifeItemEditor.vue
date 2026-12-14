<template>
  <section :class="$style.item">
    <header :class="$style.head">
      <span :class="$style.title">{{ item.title }}</span>
      <span v-if="item.kind !== 'info'" :class="$style.share">
        {{ formatLifePercent(contribution) }} из {{ formatLifeNumber(item.weight) }}%
      </span>
    </header>
    <p v-if="item.hint" :class="$style.hint">{{ item.hint }}</p>

    <!-- Значение из «Фитнеса» или сумма других пунктов — только показываем. -->
    <p v-if="item.kind === 'scale' && isComputedScale(item)" :class="$style.auto">
      {{ autoText }}
    </p>

    <label v-else-if="hasField" :class="$style.field">
      <BaseTextField
        :model-value="store.form.numbers[item.key] ?? ''"
        :aria-label="item.title"
        inputmode="decimal"
        enterkeyhint="done"
        placeholder="—"
        @update:model-value="store.setNumber(item.key, $event)"
      />
      <span :class="$style.unit">{{ unit }}</span>
    </label>
    <p v-if="store.errors[item.key]" :class="$style.error">{{ store.errors[item.key] }}</p>

    <ul v-if="item.kind === 'scale'" :class="$style.checkpoints" aria-label="Контрольные точки">
      <li
        v-for="point in item.checkpoints.filter((entry) => entry.percent > 0)"
        :key="point.value"
        :class="[$style.checkpoint, store.checkpointReached(item, point) && $style.checkpointReached]"
      >
        <AppIcon v-if="store.checkpointReached(item, point)" name="check" :class="$style.checkIcon" />
        {{ point.label ?? formatLifeNumber(point.value) }}
        <span :class="$style.checkpointShare">{{ formatLifePercent((point.percent * item.weight) / 100) }}</span>
      </li>
    </ul>

    <ul v-if="item.kind === 'checklist' || item.kind === 'ladder'" :class="$style.stages">
      <li v-for="stage in item.stages" :key="stage.key">
        <label :class="$style.stage">
          <input
            type="checkbox"
            :class="$style.checkbox"
            :checked="store.form.stages[stageValueKey(item.key, stage.key)]"
            @change="store.toggleStage(item.key, stage.key)"
          />
          <span :class="$style.stageTitle">{{ stage.title }}</span>
          <span :class="$style.stageShare">
            {{ item.kind === 'checklist' ? '+' : '' }}{{ formatLifePercent((stage.percent * item.weight) / 100) }}
          </span>
        </label>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatLifeNumber, formatLifePercent, isComputedScale, stageValueKey } from '@/entities/LifeValue'
import { AppIcon, BaseTextField } from '@/shared/ui'
import type { LifeItem } from '@/shared/types/life'
import { useEditLifeAspectStore } from '../../model/store'

const props = defineProps<{ item: LifeItem }>()

const store = useEditLifeAspectStore()

const hasField = computed(() => props.item.kind !== 'checklist' && props.item.kind !== 'ladder')

const unit = computed(() => {
  if (props.item.kind === 'subjective') return '%'
  if (props.item.kind === 'scale' || props.item.kind === 'info') return props.item.unit
  return ''
})

/** Вклад пункта в аспект, в процентных пунктах. */
const contribution = computed(() =>
  props.item.kind === 'info' ? 0 : (store.itemPercentOf(props.item) * props.item.weight) / 100,
)

const autoText = computed(() => {
  if (props.item.kind !== 'scale') return ''
  const value = store.scaleValueOf(props.item)
  if (props.item.sumOf) return `Итого ${formatLifeNumber(value ?? 0)} ${props.item.unit}`
  return value == null ? 'Пока нет данных в «Фитнесе»' : `${formatLifeNumber(value)} ${props.item.unit} · из «Фитнеса»`
})
</script>

<style module>
.item {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
  padding-bottom: var(--space-m);
  border-bottom: var(--border-width) solid var(--border);
}

.item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-m);
}

.title {
  font-size: var(--font-size-m);
  font-weight: 600;
  color: var(--text-primary);
}

.share {
  flex-shrink: 0;
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.hint {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.auto {
  font-size: var(--font-size-m);
  color: var(--text-primary);
}

.field {
  display: flex;
  align-items: center;
  gap: var(--space-s);
}

.unit {
  flex-shrink: 0;
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.error {
  font-size: var(--font-size-s);
  color: var(--danger);
}

.checkpoints {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
  list-style: none;
}

.checkpoint {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-2xs) var(--space-s);
  border: var(--border-width) solid var(--border);
  border-radius: var(--radius-s);
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
}

.checkpoint-reached {
  border-color: var(--success);
  background: var(--success-soft);
  color: var(--text-primary);
}

.check-icon {
  width: var(--font-size-s);
  height: var(--font-size-s);
  color: var(--success);
}

.checkpoint-share {
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.stages {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  list-style: none;
}

.stage {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  min-height: var(--touch-target);
  cursor: pointer;
}

.checkbox {
  flex-shrink: 0;
  width: var(--font-size-l);
  height: var(--font-size-l);
  accent-color: var(--success);
}

.stage-title {
  flex: 1;
  font-size: var(--font-size-m);
  color: var(--text-primary);
}

.stage-share {
  flex-shrink: 0;
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
</style>
