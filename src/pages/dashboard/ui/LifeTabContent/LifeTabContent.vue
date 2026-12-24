<template>
  <HeroOverview v-if="tab === 'hero'" :class="$style.wide" />
  <LifeOverview v-else :class="$style.wide" @edit="onEdit" />

  <BaseSheet :open="sheets.active === 'life'" :title="form.aspect?.title ?? 'Жизнь'" @close="sheets.close()">
    <EditLifeAspectForm @saved="sheets.close()" />
  </BaseSheet>
</template>

<script setup lang="ts">
/**
 * Раздел «Жизнь» целиком — Герой, обзор и шторка правки аспекта. Грузится одним
 * отдельным куском: конфиг аспектов и формы не входят в стартовый бандл.
 */
import { EditLifeAspectForm, useEditLifeAspectStore } from '@/features/EditLifeAspect'
import { HeroOverview } from '@/widgets/HeroOverview'
import { LifeOverview } from '@/widgets/LifeOverview'
import { BaseSheet } from '@/shared/ui'
import type { LifeAspectKey } from '@/shared/types/life'
import { useDashboardSheetsStore } from '../../model/sheets'
import type { LifeTabKey } from '../../model/types'

defineProps<{ tab: LifeTabKey }>()

const sheets = useDashboardSheetsStore()
const form = useEditLifeAspectStore()

function onEdit(key: LifeAspectKey) {
  form.open(key)
  sheets.openLife()
}
</script>

<style module>
.wide {
  grid-column: 1 / -1;
}
</style>
