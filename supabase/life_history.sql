-- Fit Tracker — история раздела «Жизнь» (для перемотки Героя по датам).
-- Выполнить в Supabase → SQL Editor ОДИН РАЗ, после life.sql. Повторный запуск безопасен.
--
-- life_values хранит только текущее значение: поправил — прежнее пропало. Здесь
-- каждое изменение остаётся отдельной строкой. Пишет триггер, приложение только читает.
-- value null — значение убрали.
--
-- Внешнего ключа на auth.users нет намеренно: при удалении пользователя каскад по
-- life_values запускает этот же триггер, и ссылка на уже удалённого его бы сломала.

create table if not exists public.life_value_history (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null,
  key        text not null,
  value      numeric,
  changed_at timestamptz not null default now()
);

create index if not exists life_value_history_user_idx on public.life_value_history (user_id, changed_at);

-- ── RLS: каждый видит и дописывает только своё ────────────
alter table public.life_value_history enable row level security;

drop policy if exists own_rows_select on public.life_value_history;
drop policy if exists own_rows_insert on public.life_value_history;

create policy own_rows_select on public.life_value_history for select using (user_id = auth.uid());
create policy own_rows_insert on public.life_value_history for insert with check (user_id = auth.uid());

-- ── Запись каждого изменения ──────────────────────────────
create or replace function public.log_life_value_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    insert into public.life_value_history (user_id, key, value) values (old.user_id, old.key, null);
  elsif tg_op = 'INSERT' or new.value is distinct from old.value then
    insert into public.life_value_history (user_id, key, value) values (new.user_id, new.key, new.value);
  end if;
  return null;
end;
$$;

drop trigger if exists life_values_history on public.life_values;
create trigger life_values_history
  after insert or update or delete on public.life_values
  for each row execute function public.log_life_value_change();

-- ── Уже введённое — первой записью ────────────────────────
insert into public.life_value_history (user_id, key, value, changed_at)
select v.user_id, v.key, v.value, v.updated_at
from public.life_values v
where not exists (
  select 1 from public.life_value_history h where h.user_id = v.user_id and h.key = v.key
);
