<template>
  <div :class="$style.review">
    <header :class="$style.head">
      <button
        type="button"
        :class="$style.navButton"
        :disabled="!store.canGoBack"
        aria-label="Предыдущая неделя"
        @click="store.shiftWeek(-1)"
      >
        <AppIcon name="chevronLeft" />
      </button>
      <span :class="$style.title">
        {{ review.title }}
        <span v-if="review.isCurrent" :class="$style.titleNote">эта неделя</span>
      </span>
      <button
        type="button"
        :class="$style.navButton"
        :disabled="!store.canGoForward"
        aria-label="Следующая неделя"
        @click="store.shiftWeek(1)"
      >
        <AppIcon name="chevronRight" />
      </button>
      <button v-if="!review.isCurrent" type="button" :class="$style.currentButton" @click="store.goToCurrent()">
        Эта неделя
      </button>
    </header>

    <p v-if="review.isRecord" :class="$style.record">
      <AppIcon name="flame" />
      {{ review.isCurrent ? 'Уже лучшая неделя за всё время' : 'Лучшая неделя за всё время' }}
    </p>

    <dl :class="$style.stats">
      <div :class="$style.stat">
        <dt>Всего</dt>
        <dd>
          {{ formatHours(review.totalMinutes) }} ч
          <span v-if="review.delta" :class="[$style.delta, $style[review.delta.tone]]">{{ review.deltaText }}</span>
        </dd>
      </div>
      <div :class="$style.stat">
        <dt>Рабочих дней</dt>
        <dd>{{ review.activeDays }} из {{ review.daysSoFar }}</dd>
      </div>
      <div :class="$style.stat">
        <dt>В среднем за рабочий день</dt>
        <dd>{{ review.activeDays ? `${formatHours(review.averagePerActiveDay)} ч` : '—' }}</dd>
      </div>
      <div :class="$style.stat">
        <dt>Лучший день</dt>
        <dd>{{ review.bestDay ? `${review.bestDay.weekday} · ${formatHours(review.bestDay.minutes)} ч` : '—' }}</dd>
      </div>
    </dl>

    <WorkDayStrip :days="review.days" />

    <template v-if="review.totalMinutes">
      <ul :class="$style.levels" aria-label="Дни по шкале">
        <li v-for="item in review.levels" :key="item.level" :class="$style.level">
          <ColorSwatch :token="WORK_LEVEL_META[item.level].token" square />
          {{ WORK_LEVEL_META[item.level].label }}
          <b :class="$style.levelDays">{{ item.days }} {{ pluralRu(item.days, DAYS) }}</b>
        </li>
      </ul>

      <section :class="$style.projects">
        <h3 :class="$style.projectsTitle">По проектам</h3>
        <ul :class="$style.projectList">
          <li v-for="item in review.projects" :key="item.projectId ?? 'none'" :class="$style.project">
            <span :class="$style.projectHead">
              <ColorSwatch :token="item.colorToken" />
              <span :class="$style.projectName">{{ item.name }}</span>
              <span :class="$style.projectValue">{{ formatHours(item.minutes) }} ч · {{ item.percent }}%</span>
            </span>
            <GoalProgressBar :percent="item.percent" :token="item.colorToken" :aria-label="`${item.name}: ${item.percent}% недели`" />
          </li>
        </ul>
      </section>
    </template>
    <p v-else :class="$style.empty">
      {{ review.isCurrent ? 'На этой неделе пока ничего не записано.' : 'За эту неделю ничего не записано.' }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { AppIcon, ColorSwatch, GoalProgressBar, WorkDayStrip } from '@/shared/ui'
import { WORK_LEVEL_META } from '@/shared/config/work'
import { formatHours } from '@/shared/lib/duration'
import { pluralRu } from '@/shared/lib/plural'
import { useWorkWeeksStore } from '../../model/store'

const DAYS: [string, string, string] = ['день', 'дня', 'дней']

const store = useWorkWeeksStore()
const review = computed(() => store.review)
</script>

<style module>
.review {
  display: flex;
  flex-direction: column;
  gap: var(--space-l);
}

.head {
  display: flex;
  align-items: center;
  gap: var(--space-s);
}

.title {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  min-width: 0;
  font-size: var(--font-size-m);
  font-weight: 700;
  color: var(--text-primary);
  text-align: center;
}

.title-note {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--accent);
}

.nav-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-xs);
  background: var(--bg-elevated);
  border: none;
  border-radius: 50%;
  color: var(--text-secondary);
  font-size: var(--font-size-m);
}

.nav-button:active {
  background: var(--bg-pressed);
}

.nav-button:disabled {
  opacity: var(--opacity-disabled);
}

.current-button {
  padding: var(--space-xs) var(--space-m);
  background: var(--accent-soft);
  border: none;
  border-radius: var(--radius-l);
  color: var(--accent);
  font-size: var(--font-size-s);
  font-weight: 600;
  white-space: nowrap;
}

.record {
  display: flex;
  align-items: center;
  gap: var(--space-s);
  padding: var(--space-s) var(--space-m);
  background: var(--warning-soft);
  border-radius: var(--radius-m);
  color: var(--warning);
  font-size: var(--font-size-s);
  font-weight: 600;
}

.stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-m);
}

.stat dt {
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.stat dd {
  display: flex;
  flex-direction: column;
  font-size: var(--font-size-l);
  font-weight: 700;
  color: var(--text-primary);
}

.delta {
  font-size: var(--font-size-xs);
  font-weight: 600;
}

.up {
  color: var(--success);
}

.down {
  color: var(--warning);
}

.flat {
  color: var(--text-secondary);
}

.levels {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs) var(--space-m);
}

.level {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
}

.level-days {
  color: var(--text-primary);
}

.projects {
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.projects-title {
  font-size: var(--font-size-s);
  font-weight: 600;
  color: var(--text-secondary);
}

.project-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-s);
}

.project {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.project-head {
  display: flex;
  align-items: center;
  gap: var(--space-s);
}

.project-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-primary);
}

.project-value {
  font-size: var(--font-size-s);
  color: var(--text-secondary);
  white-space: nowrap;
}

.empty {
  color: var(--text-muted);
  font-size: var(--font-size-m);
  text-align: center;
}
</style>
