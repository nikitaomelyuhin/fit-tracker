<template>
  <div :class="$style.today">
    <div :class="$style.headline">
      <span :class="$style.value">{{ formatDuration(store.minutes) }}</span>
      <WorkLevelBadge v-if="store.minutes > 0" :level="store.level" />
    </div>

    <WorkDayScale
      :percent="store.progressPercent"
      :ticks="store.ticks"
      :fill-token="store.levelToken"
      :top-label="store.topLabel"
    />

    <p :class="[$style.next, !store.next && $style.nextTop]">
      <template v-if="store.next">
        До уровня «{{ WORK_LEVEL_META[store.next.level].label }}» — {{ formatDuration(store.next.minutesLeft) }}
      </template>
      <template v-else><AppIcon name="flame" /> Топ-день взят</template>
    </p>

    <dl :class="$style.facts">
      <div :class="$style.fact">
        <dt>Стрик</dt>
        <dd>
          <AppIcon name="flame" :class="$style.flame" />
          {{ store.streak }} {{ pluralRu(store.streak, DAYS) }}
        </dd>
      </div>
      <div :class="$style.fact">
        <dt>Рекорд</dt>
        <dd>{{ store.bestStreak }} {{ pluralRu(store.bestStreak, DAYS) }}</dd>
      </div>
    </dl>

    <WorkLevelStreaks :streaks="store.levelStreaks" />

    <p v-if="store.streakNeedsToday" :class="$style.nudge">
      Запиши сегодня хоть немного — и стрик станет {{ store.streak + 1 }} {{ pluralRu(store.streak + 1, DAYS) }}.
    </p>

    <BaseButton @click="emit('log')">
      <AppIcon name="plus" />
      Записать часы
    </BaseButton>

    <ul v-if="store.entries.length" :class="$style.entries">
      <WorkEntryRow
        v-for="entry in store.entries"
        :key="entry.id"
        :project-name="entry.projectName"
        :color-token="entry.colorToken"
        :minutes="entry.minutes"
        :note="entry.note"
        :pending="entry.pending"
        @remove="store.remove(entry.id)"
      />
    </ul>
  </div>
</template>

<script setup lang="ts">
import { WorkEntryRow } from '@/entities/WorkEntry'
import { AppIcon, BaseButton, WorkLevelBadge } from '@/shared/ui'
import { WORK_LEVEL_META } from '@/shared/config/work'
import { formatDuration } from '@/shared/lib/duration'
import { pluralRu } from '@/shared/lib/plural'
import { useWorkTodayStore } from '../../model/store'
import WorkDayScale from '../WorkDayScale/WorkDayScale.vue'
import WorkLevelStreaks from '../WorkLevelStreaks/WorkLevelStreaks.vue'

const DAYS: [string, string, string] = ['день', 'дня', 'дней']

const emit = defineEmits<{ log: [] }>()

const store = useWorkTodayStore()
</script>

<style module>
.today {
  display: flex;
  flex-direction: column;
  gap: var(--space-m);
}

.headline {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-s) var(--space-m);
}

.value {
  font-size: var(--font-size-xl);
  font-weight: 700;
  line-height: 1.1;
  color: var(--text-primary);
}

.next {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--font-size-s);
  color: var(--text-secondary);
}

.next-top {
  color: var(--text-primary);
  font-weight: 600;
}

.facts {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-m);
}

.fact dt {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.fact dd {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--font-size-m);
  font-weight: 600;
  color: var(--text-primary);
}

.flame {
  color: var(--warning);
}

.nudge {
  padding: var(--space-s) var(--space-m);
  background: var(--warning-soft);
  border-left: var(--border-width-accent) solid var(--warning);
  border-radius: var(--radius-m);
  font-size: var(--font-size-s);
  color: var(--text-primary);
}

.entries {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}
</style>
