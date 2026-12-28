-- Videos de las clases. El ID de YouTube no va en el código (la web y el repo son públicos):
-- se lee de acá y solo lo reciben los alumnos con el curso y los administradores.
create table if not exists public.lesson_videos (
  lesson_id text primary key,                      -- el mismo id que en lib/lessons.ts, ej. '01-01'
  youtube text not null check (youtube ~ '^[A-Za-z0-9_-]{11}$'),
  updated_at timestamptz not null default now()
);

alter table public.lesson_videos enable row level security;

drop policy if exists "videos del curso" on public.lesson_videos;
create policy "videos del curso" on public.lesson_videos for select to authenticated
  using (public.has_course() or public.is_admin());

revoke all on public.lesson_videos from anon, authenticated;
grant select on public.lesson_videos to authenticated;

-- Cargar o cambiar un video (en el SQL Editor, nunca en el repo):
--   insert into lesson_videos (lesson_id, youtube) values ('01-01', 'ID_DEL_VIDEO')
--   on conflict (lesson_id) do update set youtube = excluded.youtube, updated_at = now();
