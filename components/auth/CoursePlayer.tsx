"use client";

import { useEffect, useMemo, useState } from "react";
import { modules, allLessons } from "@/lib/lessons";
import { supabase } from "@/lib/session";

type Progress = { seen: string[]; last?: string };

// El progreso vive en la cuenta (Supabase: lesson_progress y course_state), así se ve igual en el celular y en la compu.
// El navegador guarda una copia para que la pantalla aparezca al instante y para la muestra sin cuenta.
let KEY = "ama-progress";
let uid: string | null = null;
function load(): Progress {
  try { return JSON.parse(localStorage.getItem(KEY) || "") as Progress; } catch { return { seen: [] }; }
}
function save(p: Progress) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* modo privado */ } }

// Escrituras a la cuenta: no frenan la pantalla; si fallan (sin conexión), queda la copia local y se sube la próxima vez.
const remote = {
  seen(id: string, on: boolean) {
    const sb = supabase();
    if (!sb || !uid) return;
    if (on) sb.from("lesson_progress").upsert({ user_id: uid, lesson_id: id }).then(() => {});
    else sb.from("lesson_progress").delete().eq("user_id", uid).eq("lesson_id", id).then(() => {});
  },
  last(id: string) {
    const sb = supabase();
    if (!sb || !uid) return;
    sb.from("course_state").upsert({ user_id: uid, last_lesson: id, updated_at: new Date().toISOString() }).then(() => {});
  },
};

// Junta lo de la cuenta con lo guardado en este navegador y sube lo que falte.
async function sync(local: Progress): Promise<Progress> {
  const sb = supabase();
  if (!sb) return local;
  const { data } = await sb.auth.getSession();
  const user = data.session?.user;
  if (!user) return local;
  uid = user.id;
  KEY = `ama-progress:${user.id}`;
  const mine = load();
  const [{ data: rows }, { data: state }] = await Promise.all([
    sb.from("lesson_progress").select("lesson_id"),
    sb.from("course_state").select("last_lesson").maybeSingle(),
  ]);
  const remoteSeen = new Set((rows ?? []).map((r: { lesson_id: string }) => r.lesson_id));
  const missing = mine.seen.filter((id) => !remoteSeen.has(id));
  if (missing.length) await sb.from("lesson_progress").upsert(missing.map((lesson_id) => ({ user_id: user.id, lesson_id })));
  const merged = { seen: [...new Set([...remoteSeen, ...mine.seen])], last: state?.last_lesson ?? mine.last };
  save(merged);
  return merged;
}

// ID de YouTube de cada clase. La base solo los entrega a quien tiene el curso (o a un administrador).
async function loadVideos(): Promise<Record<string, string>> {
  const sb = supabase();
  if (!sb) return {};
  const { data, error } = await sb.from("lesson_videos").select("lesson_id,youtube");
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((v: { lesson_id: string; youtube: string }) => [v.lesson_id, v.youtube]));
}

// El curso por dentro: video, datos de la clase, anterior/siguiente y el temario con lo visto.
export default function CoursePlayer() {
  const [progress, setProgress] = useState<Progress>({ seen: [] });
  const [current, setCurrent] = useState(allLessons[0].id);
  const [videos, setVideos] = useState<Record<string, string> | "loading" | "error">("loading");

  useEffect(() => { loadVideos().then(setVideos).catch(() => setVideos("error")); }, []);

  // Retoma donde quedó el alumno (o la clase del link #c-02-03).
  useEffect(() => {
    const fromHash = location.hash.startsWith("#c-") ? location.hash.slice(3) : null;
    const apply = (p: Progress) => {
      setProgress(p);
      const start = [fromHash, p.last].find((id) => id && allLessons.some((l) => l.id === id));
      if (start) setCurrent(start);
    };
    apply(load());
    sync(load()).then(apply).catch(() => {});
  }, []);

  const i = allLessons.findIndex((l) => l.id === current);
  const lesson = allLessons[i];
  const video = typeof videos === "string" ? undefined : videos[lesson.id];
  const prev = allLessons[i - 1];
  const next = allLessons[i + 1];
  const seen = useMemo(() => new Set(progress.seen), [progress]);
  const pct = Math.round((seen.size / allLessons.length) * 100);

  const update = (p: Progress) => { setProgress(p); save(p); };
  const open = (id: string) => {
    setCurrent(id);
    update({ ...progress, last: id });
    remote.last(id);
    history.replaceState(null, "", `#c-${id}`);
    document.querySelector(".player-video")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const toggleSeen = () => {
    const s = new Set(seen);
    const on = !s.has(lesson.id);
    if (on) s.add(lesson.id); else s.delete(lesson.id);
    update({ ...progress, seen: [...s] });
    remote.seen(lesson.id, on);
  };
  const goNext = () => {
    if (!next) return;
    const s = new Set(seen); s.add(lesson.id);
    setProgress({ seen: [...s], last: next.id }); save({ seen: [...s], last: next.id });
    if (!seen.has(lesson.id)) remote.seen(lesson.id, true);
    remote.last(next.id);
    setCurrent(next.id);
    history.replaceState(null, "", `#c-${next.id}`);
    document.querySelector(".player-video")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const inModule = lesson.module.lessons.findIndex((l) => l.id === lesson.id) + 1;

  return (
    <div className="player">
      <div className="player-main">
        <div className="player-video" data-vertical={(video && lesson.vertical) || undefined}>
          {video ? (
            <iframe
              key={lesson.id}
              src={`https://www.youtube-nocookie.com/embed/${video}?rel=0&modestbranding=1&playsinline=1`}
              title={lesson.title}
              allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <div className="player-empty">
              <img src="/brand/monograma-hueso.png" alt="" width={447} height={427} />
              <p className="t-note t-soft">{videos === "loading" ? "Cargando video…" : videos === "error" ? "No pudimos cargar el video. Recargá la página." : "El video de esta clase se carga cuando esté subido."}</p>
            </div>
          )}
        </div>

        <div className="player-info">
          <p className="t-label t-soft">Módulo {lesson.module.n} · Clase {inModule} de {lesson.module.lessons.length} · {lesson.length}</p>
          <h1 className="player-title">{lesson.title}</h1>
          <div className="player-actions">
            <button type="button" className="player-prev t-label" onClick={() => prev && open(prev.id)} disabled={!prev}>← Anterior</button>
            <button type="button" className="player-seen t-label" data-on={seen.has(lesson.id)} onClick={toggleSeen}>
              {seen.has(lesson.id) ? "✓ Vista" : "Marcar vista"}
            </button>
            {next ? (
              <button type="button" className="btn player-next" onClick={goNext}><span className="btn-label">Siguiente clase →</span></button>
            ) : (
              <p className="t-label">Terminaste el curso.</p>
            )}
          </div>
        </div>
      </div>

      <aside className="player-list" aria-label="Temario">
        <div className="player-progress">
          <p className="t-label"><span>Tu avance</span><span>{seen.size}/{allLessons.length} · {pct}%</span></p>
          <div className="player-bar"><span style={{ transform: `scaleX(${pct / 100})` }} /></div>
        </div>
        {modules.map((m) => {
          const done = m.lessons.filter((l) => seen.has(l.id)).length;
          return (
            <details key={m.n} className="player-module" open={m.n === lesson.module.n}>
              <summary>
                <span className="t-label t-soft">Módulo {m.n}</span>
                <span className="player-module-name">{m.name}</span>
                <span className="t-label t-soft">{done}/{m.lessons.length}</span>
              </summary>
              <ol>
                {m.lessons.map((l) => (
                  <li key={l.id}>
                    <button type="button" className="player-lesson" aria-current={l.id === current ? "true" : undefined} onClick={() => open(l.id)}>
                      <span className="player-check" data-on={seen.has(l.id)} aria-label={seen.has(l.id) ? "Vista" : "Sin ver"} />
                      <span className="player-lesson-title">{l.title}</span>
                      <span className="t-note t-soft">{l.length}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </details>
          );
        })}
      </aside>
    </div>
  );
}
