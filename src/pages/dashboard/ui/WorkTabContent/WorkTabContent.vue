<template>
  <template v-if="tab === 'today'">
    <p :class="$style.dayTitle">{{ dayTitle }}</p>
    <BaseCard title="Сегодня">
      <WorkToday @log="emit('log')" />
    </BaseCard>
    <BaseCard title="Неделя">
      <WorkWeek />
    </BaseCard>
    <BaseCard v-if="goals.hasGoals" title="Цели проектов">
      <WorkProjectGoals />
    </BaseCard>
  </template>

  <template v-else-if="tab === 'history'">
    <BaseButton :class="$style.wide" @click="emit('log')">
      <AppIcon name="plus" />
      Записать часы
    </BaseButton>
    <BaseCard title="Календарь">
      <WorkCalendar @log="emit('log', $event)" />
    </BaseCard>
    <BaseCard title="Записи">
      <WorkHistory />
    </BaseCard>
  </template>

  <template v-else-if="tab === 'weeks'">
    <BaseCard ref="reviewCard" title="Как прошла неделя" :class="$style.reviewCard">
      <WorkWeekReview />
    </BaseCard>
    <BaseCard title="Все недели">
      <WorkWeekList @pick="showReview" />
    </BaseCard>
  </template>

  <template v-else-if="tab === 'charts'">
    <BaseCard title="Часы по дням" :class="$style.wide">
      <WorkDailyChart />
    </BaseCard>
    <BaseCard title="По проектам" :class="$style.wide">
      <WorkProjectChart />
    </BaseCard>
  </template>

  <template v-else-if="tab === 'projects'">
    <BaseCard title="Проекты">
      <ManageWorkProjectsPanel />
    </BaseCard>
    <BaseCard title="Шкала дня">
      <EditWorkScaleForm />
    </BaseCard>
  </template>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, useTemplateRef } from 'vue'
import { ManageWorkProjectsPanel } from '@/features/ManageWorkProjects'
import { EditWorkScaleForm } from '@/features/EditWorkScale'
import { WorkToday } from '@/widgets/WorkToday'
import { WorkWeek } from '@/widgets/WorkWeek'
import { WorkProjectGoals, useWorkProjectGoalsStore } from '@/widgets/WorkProjectGoals'
import { WorkCalendar } from '@/widgets/WorkCalendar'
import { WorkHistory } from '@/widgets/WorkHistory'
import { WorkWeekList, WorkWeekReview } from '@/widgets/WorkWeeks'
import { AppIcon, BaseButton, BaseCard } from '@/shared/ui'
import { formatLongWithWeekday } from '@/shared/lib/date'
import { today } from '@/shared/lib/today'
import type { WorkTabKey } from '../../model/types'

// Графики (echarts) грузим лениво — как и в фитнесе.
const WorkDailyChart = defineAsyncComponent(() => import('@/widgets/WorkDailyChart').then((m) => m.WorkDailyChart))
const WorkProjectChart = defineAsyncComponent(() =>
  import('@/widgets/WorkProjectChart').then((m) => m.WorkProjectChart),
)

/** Вкладки приложения «Работа». Сетку и переходы задаёт DashboardPage. */
defineProps<{ tab: WorkTabKey }>()
const emit = defineEmits<{ log: [date?: string] }>()

/** Карточка целей — только если хоть у одного проекта цель задана. */
const goals = useWorkProjectGoalsStore()

/** Выбрал неделю в списке на телефоне — поднимаем к её разбору, если он уехал вверх. */
const reviewCard = useTemplateRef<{ $el: HTMLElement }>('reviewCard')
function showReview() {
  const el = reviewCard.value?.$el
  if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const dayTitle = computed(() => {
  const text = formatLongWithWeekday(today.value)
  return text.charAt(0).toUpperCase() + text.slice(1)
})
</script>

<style module>
.wide {
  grid-column: 1 / -1;
}

/* Чтобы при прокрутке к разбору заголовок не прятался под шапкой. */
.review-card {
  scroll-margin-top: var(--space-l);
}

.day-title {
  grid-column: 1 / -1;
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--text-primary);
}
</style>
