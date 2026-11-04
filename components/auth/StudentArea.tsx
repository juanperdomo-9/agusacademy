"use client";

import { useEffect, useState } from "react";
import { site } from "@/lib/content";
import CoursePlayer from "@/components/auth/CoursePlayer";
import { checkSession, signOut, supabase, NOT_CONFIGURED } from "@/lib/session";

type Device = { device_id: string; label: string | null; last_seen: string };
type View = "loading" | "off" | "kicked" | "buy" | "course";

// Área del alumno. Cada minuto (y al volver a la pestaña) confirma que esta sigue siendo la única sesión
// abierta: si la cuenta entró desde otro dispositivo, acá se cierra.
export default function StudentArea() {
  const [view, setView] = useState<View>("loading");
  const [email, setEmail] = useState("");
  const [devices, setDevices] = useState<Device[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const sb = supabase();
    if (!sb) { setView("off"); return; }
    let alive = true;

    const verify = async () => {
      const state = await checkSession();
      if (!alive) return false;
      if (state === "out") { location.replace("/ingresar/"); return false; }
      if (state === "kicked") { setView("kicked"); return false; }
      return true;
    };

    (async () => {
      if (!(await verify())) return;
      const [{ data: user }, { data: owns }, { data: devs }] = await Promise.all([
        sb.auth.getUser(),
        sb.rpc("has_course"),
        sb.from("devices").select("device_id,label,last_seen").order("created_at"),
      ]);
      if (!alive) return;
      setEmail(user.user?.email ?? "");
      setDevices((devs as Device[]) ?? []);
      setView(owns ? "course" : "buy");
      // Vuelta de Mercado Pago: el aviso del pago puede tardar unos segundos; se consulta hasta que llega el acceso.
      const pago = new URLSearchParams(location.search).get("pago");
      if (pago) history.replaceState(null, "", location.pathname);
      if (owns || !pago) return;
      setNotice(pago === "ok" ? "Pago recibido. Estamos activando tu curso…" : pago === "pendiente" ? "Tu pago quedó pendiente. Cuando se acredite, el curso aparece acá solo." : "El pago no se completó. Podés intentarlo de nuevo.");
      if (pago !== "ok" && pago !== "pendiente") return;
      for (let i = 0; i < 20 && alive; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const { data: now } = await sb.rpc("has_course");
        if (now) { setNotice(null); setView("course"); return; }
      }
      if (alive) setNotice("Tu pago está en proceso. Si en unos minutos no ves el curso, escribinos por Instagram.");
    })();

    const timer = setInterval(verify, 60_000);
    const onVisible = () => { if (document.visibilityState === "visible") verify(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { alive = false; clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, []);

  const logout = async () => { await signOut(); location.assign("/"); };

  if (view === "loading") return <p className="auth-lead" aria-live="polite">Cargando tu curso…</p>;

  if (view === "off") return <div className="auth-card"><h1 className="auth-title">Mi curso.</h1><p className="auth-lead">{NOT_CONFIGURED}</p></div>;

  if (view === "kicked") {
    return (
      <div className="auth-card">
        <h1 className="auth-title">Sesión cerrada.</h1>
        <p className="auth-lead">Tu cuenta se abrió en otro dispositivo, así que cerramos esta sesión. La cuenta es personal: solo puede estar abierta en un lugar a la vez.</p>
        <a className="btn" href="/ingresar/"><span className="btn-label">Volver a ingresar</span></a>
      </div>
    );
  }

  return (
    <div className="student">
      <div className="student-head">
        <p className="t-label t-soft">{email}</p>
        {notice && <p className="auth-msg" role="status">{notice}</p>}
        {view === "buy" && <h1 className="auth-title">Todavía no tenés el curso.</h1>}
        {view === "buy" && (
          <>
            <p className="auth-lead">Si ya pagaste, puede tardar unos minutos en aparecer. Si pagaste con otro mail, escribinos por Instagram.</p>
            <a className="btn" href={site.checkoutUrl}><span className="btn-label">Inscribirme</span></a>
          </>
        )}
      </div>

      {view === "course" && <CoursePlayer />}

      <section className="student-devices" aria-labelledby="devs">
        <h2 id="devs" className="t-label">Tus dispositivos ({devices.length} de 2)</h2>
        <ul>
          {devices.map((d) => (
            <li key={d.device_id} className="t-note">
              {d.label ?? "Dispositivo"} <span className="t-soft">· último uso {new Date(d.last_seen).toLocaleDateString("es-AR")}</span>
            </li>
          ))}
        </ul>
        <p className="t-note t-soft">La cuenta puede usarse en 2 dispositivos y abierta en uno a la vez. Si cambiaste de celular, escribinos y te liberamos el viejo.</p>
        <button type="button" className="link-quiet t-note" onClick={logout}>Cerrar sesión</button>
      </section>
    </div>
  );
}
