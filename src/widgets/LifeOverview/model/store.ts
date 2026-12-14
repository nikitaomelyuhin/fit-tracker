import { defineStore } from 'pinia'
import {
  aspectPercent,
  lifePercent,
  formatLifeNumber,
  formatLifePercent,
  itemPercent,
  nextCheckpoint,
  scaleValue,
  useLifeValueStore,
  type LifeValueReader,
} from '@/entities/LifeValue'
import { LIFE_ASPECTS } from '@/shared/config/life'
import type { LifeItem } from '@/shared/types/life'
import type { LifeAspectSummary, LifeItemRow } from './types'

function valueText(item: LifeItem, reader: LifeValueReader): string {
  switch (item.kind) {
    case 'scale': {
      const value = scaleValue(item, reader)
      return value == null ? 'не задано' : `${formatLifeNumber(value)} ${item.unit}`
    }
    case 'info': {
      const value = reader.number(item.key)
      return value == null ? 'не задано' : `${formatLifeNumber(value)} ${item.unit}`
    }
    case 'subjective': {
      const value = reader.number(item.key)
      return value == null ? 'не задано' : formatLifePercent(value)
    }
    case 'checklist': {
      const done = item.stages.filter((stage) => reader.stageDone(item.key, stage.key, stage.initiallyDone))
      if (item.stages.length === 1) return done.length ? 'да' : 'нет'
      return `${done.length} из ${item.stages.length}`
    }
    case 'ladder': {
      const top = [...item.stages].reverse().find((stage) => reader.stageDone(item.key, stage.key, stage.initiallyDone))
      return top?.title ?? 'впереди'
    }
  }
}

function nextText(item: LifeItem, reader: LifeValueReader): string | null {
  if (item.kind !== 'scale') return null
  const next = nextCheckpoint(scaleValue(item, reader), item.checkpoints)
  return next ? `дальше ${next.label ?? formatLifeNumber(next.value)}` : null
}

function rowOf(item: LifeItem, reader: LifeValueReader): LifeItemRow {
  const weighted = item.kind !== 'info'
  return {
    key: item.key,
    title: item.title,
    valueText: valueText(item, reader),
    nextText: nextText(item, reader),
    contribution: weighted ? (itemPercent(item, reader) * item.weight) / 100 : null,
    weight: weighted ? item.weight : null,
  }
}

/** Обзор «Жизни»: общий процент и сводка по каждому аспекту. Своего состояния нет. */
export const useLifeOverviewStore = defineStore('lifeOverview', {
  getters: {
    overallPercent: (): number => lifePercent(LIFE_ASPECTS, useLifeValueStore().reader),

    /** Таблица ещё не создана — сохранять некуда. */
    tableMissing: (): boolean => useLifeValueStore().tableMissing,

    aspects: (): LifeAspectSummary[] => {
      const reader = useLifeValueStore().reader
      return LIFE_ASPECTS.map((aspect) => ({
        key: aspect.key,
        title: aspect.title,
        vision: aspect.vision,
        percent: aspectPercent(aspect, reader),
        rows: aspect.items.map((item) => rowOf(item, reader)),
      }))
    },
  },
})
