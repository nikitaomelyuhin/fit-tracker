<template>
  <form :class="$style.scaleForm" @submit.prevent="store.submit()">
    <p :class="$style.hint">
      Каждый день окрашивается по сумме часов. Меньше минимума — «{{ WORK_LEVEL_META.below.label.toLowerCase() }}»,
      но стрик такой день всё равно держит.
    </p>

    <div :class="$style.fields">
      <div v-for="field in WORK_SCALE_FIELDS" :key="field.key" :class="$style.field">
        <span :class="$style.level">
          <ColorSwatch :token="WORK_LEVEL_META[field.level].token" square />
          {{ WORK_LEVEL_META[field.level].label }} — от
        </span>
        <span :class="$style.input">
          <BaseTextField
            :model-value="store.form[field.key]"
            :aria-label="`${WORK_LEVEL_META[field.level].label}, часов`"
            inputmode="decimal"
            enterkeyhint="done"
            @update:model-value="store.setField(field.key, $event)"
          />
          <span :class="$style.unit">ч</span>
        </span>
      </div>
    </div>

    <p v-if="store.error" :class="$style.error">{{ store.error }}</p>

    <div :class="$style.actions">
      <BaseButton type="submit" :disabled="!store.canSubmit">
        {{ store.submitting ? 'Сохраняю…' : 'Сохранить шкалу' }}
      </BaseButton>
      <BaseButton v-if="!store.isDefault" variant="ghost" @click="store.resetToDefaults()">По умолчанию</BaseButton>
    </div>
  </form>
</template>

<script setup lang="ts">
import { watch } from 'vue'
import { useWorkSettingsStore } from '@/entities/WorkSettings'
import { BaseButton, BaseTextField, ColorSwatch } from '@/shared/ui'
import { WORK_LEVEL_META } from '@/shared/config/work'
import { useEditWorkScaleStore, WORK_SCALE_FIELDS } from '../../model/store'

const store = useEditWorkScaleStore()
const settings = useWorkSettingsStore()

// Шкала могла прийти с сервера уже после открытия экрана — подхватываем, пока поля не правили.
watch(() => settings.thresholds, () => store.syncFromSettings(), { immediate: true, deep: true })
</script>

<style module>
.scale-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.hint {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.fields {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-m);
}

.level {
  display: inline-flex;
  align-items: center;
  gap: var(--space-s);
  font-size: var(--font-size-m);
  color: var(--text-primary);
}

.input {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  width: var(--duration-input-width);
  flex-shrink: 0;
}

.unit {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.error {
  font-size: var(--font-size-s);
  color: var(--danger);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-s);
}
</style>
