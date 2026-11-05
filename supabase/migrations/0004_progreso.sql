-- Agus Martín Academy · progreso del curso por cuenta (se ve igual en el celular y en la compu).
-- Se corre después de 0001–0003.

-- Clases que el alumno marcó como vistas.
create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users on delete cascade,
  lesson_id text not null,
  seen_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- Última clase abierta, para retomar donde quedó.
create table if not exists public.course_state (
  user_id uuid primary key references auth.users on delete cascade,
  last_lesson text,
  updated_at timestamptz not null default now()
);

alter table public.lesson_progress enable row level security;
alter table public.course_state enable row level security;

-- Cada alumno lee y escribe solo lo suyo.
drop policy if exists "mi progreso" on public.lesson_progress;
create policy "mi progreso" on public.lesson_progress for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "mi ultima clase" on public.course_state;
create policy "mi ultima clase" on public.course_state for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.lesson_progress, public.course_state to authenticated;
