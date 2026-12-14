-- Fit Tracker — раздел «Жизнь»: архитектура жизни по аспектам.
-- Выполнить в Supabase → SQL Editor ОДИН РАЗ и ДО выкладки версии приложения
-- с разделом «Жизнь». Повторный запуск безопасен.
--
-- Сами аспекты, пункты, контрольные точки и веса заданы в коде
-- (src/shared/config/life.ts). Здесь — только то, что вводится руками:
-- текущие значения шкал, субъективные проценты и отметки этапов.
--
-- key — ключ пункта ('income', 'media.subscribers'…) или этапа ('housing.house');
-- value — число: значение шкалы, процент 0–100 или 1/0 для этапа.

create table if not exists public.life_values (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key        text not null check (char_length(key) between 1 and 100),
  value      numeric not null,
  updated_at timestamptz not null default now(),
  unique (user_id, key)
);

-- ── RLS: каждый видит и меняет только своё ────────────────
alter table public.life_values enable row level security;

drop policy if exists own_rows_select on public.life_values;
drop policy if exists own_rows_insert on public.life_values;
drop policy if exists own_rows_update on public.life_values;
drop policy if exists own_rows_delete on public.life_values;

create policy own_rows_select on public.life_values for select using (user_id = auth.uid());
create policy own_rows_insert on public.life_values for insert with check (user_id = auth.uid());
create policy own_rows_update on public.life_values for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_rows_delete on public.life_values for delete using (user_id = auth.uid());
