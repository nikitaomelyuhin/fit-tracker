-- Fit Tracker — раздел «Работа»: часы по проектам, шкала дня.
-- Выполнить в Supabase → SQL Editor ОДИН РАЗ и ДО выкладки версии приложения
-- с переключателем «Фитнес / Работа». Повторный запуск безопасен.

-- ── Проекты (свой список, правится в приложении) ──────────
-- color: номер цвета из палитры проектов (0–7, см. --project-1…8 в tokens.css);
-- null — все 8 цветов заняты, проект рисуется серым.
-- archived: проект скрыт из выбора при записи, но остаётся в истории и графиках.
create table if not exists public.work_projects (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null,
  color      int check (color between 0 and 7),
  archived   boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- goal_minutes: цель проекта — сколько часов всего на него отвести (бюджет, без сброса).
-- null — проект без цели. Колонка добавлена позже, поэтому отдельной командой:
-- если таблица уже создана, достаточно выполнить только её.
alter table public.work_projects
  add column if not exists goal_minutes int check (goal_minutes between 1 and 600000);

-- stages: уровни проекта по порядку — [{"name": "Начало", "minutes": 3000}, …].
-- Часы проекта заполняют их сверху вниз. [] — проект без уровней. Если уровни есть,
-- goal_minutes равен их сумме. Колонка добавлена позже — достаточно выполнить только её.
alter table public.work_projects
  add column if not exists stages jsonb not null default '[]'::jsonb check (jsonb_typeof(stages) = 'array');

-- ── Записи часов (много строк на дату) ────────────────────
-- Удалили проект — записи остаются, но уже «без проекта».
create table if not exists public.work_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date       date not null,
  project_id uuid references public.work_projects (id) on delete set null,
  minutes    int not null check (minutes > 0 and minutes <= 1440),
  note       text,
  created_at timestamptz not null default now()
);

-- ── Шкала дня (одна строка на пользователя) ───────────────
-- Пороги в минутах: меньше min — «ниже минимума», от top — «топ».
create table if not exists public.work_settings (
  user_id       uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  min_minutes   int not null default 60,
  good_minutes  int not null default 120,
  great_minutes int not null default 240,
  top_minutes   int not null default 360,
  updated_at    timestamptz not null default now(),
  check (0 < min_minutes and min_minutes < good_minutes and good_minutes < great_minutes
    and great_minutes < top_minutes and top_minutes <= 1440)
);

create index if not exists work_entries_user_date_idx on public.work_entries (user_id, date desc);

-- ── RLS: каждый видит и меняет только своё ────────────────
alter table public.work_projects enable row level security;
alter table public.work_entries enable row level security;
alter table public.work_settings enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['work_projects', 'work_entries', 'work_settings'] loop
    execute format('drop policy if exists own_rows_select on public.%I;', t);
    execute format('drop policy if exists own_rows_insert on public.%I;', t);
    execute format('drop policy if exists own_rows_update on public.%I;', t);
    execute format('drop policy if exists own_rows_delete on public.%I;', t);

    execute format('create policy own_rows_select on public.%I for select using (user_id = auth.uid());', t);
    execute format('create policy own_rows_insert on public.%I for insert with check (user_id = auth.uid());', t);
    execute format('create policy own_rows_update on public.%I for update using (user_id = auth.uid()) with check (user_id = auth.uid());', t);
    execute format('create policy own_rows_delete on public.%I for delete using (user_id = auth.uid());', t);
  end loop;
end $$;
