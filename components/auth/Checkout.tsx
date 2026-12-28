"use client";

import { useEffect, useState } from "react";
import { course, enrollment, site } from "@/lib/content";
import { checkSession, supabase, NOT_CONFIGURED } from "@/lib/session";
import { priceText, startPayment, useCatalog } from "@/lib/catalog";

// Compra: solo con sesión iniciada. Sin sesión, a crear la cuenta (y de vuelta acá);
// si la cuenta ya tiene el curso, directo a «Mi curso».
export default function Checkout() {
  const [view, setView] = useState<"loading" | "off" | "pay">("loading");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const catalog = useCatalog();
  const curso = catalog.get("curso");

  useEffect(() => {
    const sb = supabase();
    if (!sb) { setView("off"); return; }
    (async () => {
      const state = await checkSession();
      if (state === "out") return location.replace("/crear-cuenta/?next=/comprar/");
      if (state === "kicked") return location.replace("/ingresar/?next=/comprar/");
      const [{ data: user }, { data: owns }] = await Promise.all([sb.auth.getUser(), sb.rpc("has_course")]);
      if (owns) return location.replace("/mi-curso/");
      setEmail(user.user?.email ?? "");
      setView("pay");
    })();
  }, []);

  if (view === "loading") return <p className="auth-lead" aria-live="polite">Preparando tu compra…</p>;

  return (
    <div className="auth-card">
      <p className="t-label t-soft">{view === "pay" ? email : "Compra"}</p>
      <h1 className="auth-title">Tu inscripción.</h1>
      <div className="checkout-line">
        <span>Curso online · {course.modules.length} módulos · acceso de por vida</span>
        <strong>{priceText(curso, enrollment.priceNow)}</strong>
      </div>
      <p className="t-note">{enrollment.available}</p>
      {view === "off" ? (
        <p className="auth-lead">{NOT_CONFIGURED} Escribinos por <a href={site.instagram} target="_blank" rel="noopener noreferrer">Instagram</a> para inscribirte.</p>
      ) : (
        <>
          <button className="btn" type="button" disabled={busy} onClick={async () => {
            setBusy(true); setError(null);
            const err = await startPayment({ kind: "curso" });
            if (err) { setError(err); setBusy(false); }
          }}>
            <span className="btn-label">{busy ? "Abriendo Mercado Pago…" : "Pagar con Mercado Pago"}</span>
          </button>
          {error && <p className="auth-msg auth-msg--error" role="alert">{error}</p>}
          <p className="t-note t-soft">Pagás en Mercado Pago con tarjeta, dinero en cuenta o efectivo. El curso aparece en tu cuenta apenas se acredita el pago.</p>
        </>
      )}
    </div>
  );
}
