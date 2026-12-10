"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { checkSession, signOut, supabase } from "@/lib/session";
import { LoginForm } from "@/components/auth/AuthForms";
import { money } from "@/lib/catalog";

type Student = { email: string; has_account: boolean; created_at: string | null; enrolled_at: string | null; source: string | null; payment_id: string | null; devices: number; last_seen: string | null };
type Item = { id: string; title: string; quantity: number; unit_price: number };
type Delivery = { type: "retiro" | "envio"; name?: string; phone?: string; address?: string; city?: string; zip?: string } | null;
type Order = { id: string; email: string; kind: "curso" | "tienda"; items: Item[]; total: number; delivery: Delivery; status: string; shipping: string | null; mp_payment_id: string | null; created_at: string; paid_at: string | null };
type Price = { id: string; kind: "curso" | "producto"; name: string; price: number; price_before: number | null; active: boolean };
type Revocation = { id: string; code: string; name: string; email: string; dni: string; item: string; purchase_date: string | null; note: string | null; status: "nuevo" | "resuelto"; created_at: string };
type Tab = "resumen" | "alumnos" | "pedidos" | "precios" | "arrepentimientos";

// ─── Datos de ejemplo (sin Supabase conectado) ────────────────────────────
const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const DEMO = {
  students: [
    { email: "bauti.alumno@mail.com", has_account: true, created_at: ago(14), enrolled_at: ago(14), source: "mercadopago", payment_id: "123456789", devices: 2, last_seen: ago(0) },
    { email: "lucas.fade@mail.com", has_account: true, created_at: ago(6), enrolled_at: ago(6), source: "mercadopago", payment_id: "123456790", devices: 1, last_seen: ago(1) },
    { email: "maxi.cortes@mail.com", has_account: true, created_at: ago(3), enrolled_at: ago(3), source: "manual", payment_id: null, devices: 1, last_seen: ago(2) },
    { email: "santi.barber@mail.com", has_account: true, created_at: ago(2), enrolled_at: null, source: null, payment_id: null, devices: 1, last_seen: ago(2) },
  ] as Student[],
  orders: [
    { id: "o1", email: "lucas.fade@mail.com", kind: "curso", items: [{ id: "curso", title: "Curso online", quantity: 1, unit_price: 85000 }], total: 85000, delivery: null, status: "pagado", shipping: null, mp_payment_id: "123456790", created_at: ago(2), paid_at: ago(2) },
    { id: "o2", email: "santi.barber@mail.com", kind: "tienda", items: [{ id: "cera-mate", title: "Cera mate", quantity: 2, unit_price: 12000 }, { id: "agua-marina", title: "Agua Marina", quantity: 1, unit_price: 14500 }], total: 38500, delivery: { type: "envio", name: "Santiago Pérez", phone: "11 5555 1234", address: "Av. Siempre Viva 742", city: "Rosario", zip: "2000" }, status: "pagado", shipping: "preparando", mp_payment_id: "123456795", created_at: ago(2), paid_at: ago(2) },
    { id: "o3", email: "maxi.cortes@mail.com", kind: "tienda", items: [{ id: "polvo-texturizador", title: "Polvo texturizador", quantity: 1, unit_price: 13000 }], total: 13000, delivery: { type: "retiro" }, status: "pagado", shipping: "listo_retiro", mp_payment_id: "123456796", created_at: ago(1), paid_at: ago(1) },
    { id: "o4", email: "nico.compro@mail.com", kind: "curso", items: [{ id: "curso", title: "Curso online", quantity: 1, unit_price: 85000 }], total: 85000, delivery: null, status: "pendiente", shipping: null, mp_payment_id: null, created_at: ago(0), paid_at: null },
    { id: "o5", email: "bauti.alumno@mail.com", kind: "curso", items: [{ id: "curso", title: "Curso online", quantity: 1, unit_price: 85000 }], total: 85000, delivery: null, status: "pagado", shipping: null, mp_payment_id: "123456789", created_at: ago(14), paid_at: ago(14) },
  ] as Order[],
  prices: [
    { id: "curso", kind: "curso", name: "Curso online Agus Martín Academy", price: 85000, price_before: 120000, active: true },
    { id: "polvo-texturizador", kind: "producto", name: "Polvo texturizador", price: 13000, price_before: null, active: true },
    { id: "agua-marina", kind: "producto", name: "Agua Marina", price: 14500, price_before: null, active: true },
    { id: "cera-mate", kind: "producto", name: "Cera mate", price: 12000, price_before: null, active: true },
    { id: "crema-rizos", kind: "producto", name: "Crema de peinar rizos", price: 15000, price_before: null, active: false },
  ] as Price[],
  revocations: [
    { id: "r1", code: "AR-MVR6JA3J", name: "Juan Gómez", email: "juan.g@mail.com", dni: "38111222", item: "Curso online", purchase_date: ago(3).slice(0, 10), note: "No tengo tiempo de hacerlo ahora.", status: "nuevo", created_at: ago(0) },
  ] as Revocation[],
};

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "2-digit" }) : "—");
const STATUS: Record<string, string> = { pagado: "Pagado", pendiente: "Pendiente", rechazado: "Rechazado", cancelado: "Cancelado", reembolsado: "Reembolsado", revisar: "Revisar monto" };
const SHIPPING: Record<string, string> = { preparando: "Preparando", enviado: "Enviado", listo_retiro: "Listo para retirar", entregado: "Entregado" };
const startOfMonth = () => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; };

function downloadCsv(rows: Student[]) {
  const head = ["Mail", "Tiene cuenta", "Compró el curso", "Origen", "Pago MP", "Dispositivos", "Último uso"];
  const lines = rows.map((r) => [r.email, r.has_account ? "Sí" : "No", date(r.enrolled_at), r.source ?? "", r.payment_id ?? "", r.devices, date(r.last_seen)]);
  const csv = [head, ...lines].map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = `alumnos-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

export default function AdminPanel() {
  const [view, setView] = useState<"loading" | "login" | "forbidden" | "ready">("loading");
  const [demo, setDemo] = useState(false);
  const [tab, setTab] = useState<Tab>("resumen");
  const [students, setStudents] = useState<Student[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [prices, setPrices] = useState<Price[]>([]);
  const [revocations, setRevocations] = useState<Revocation[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const sb = supabase();
    if (!sb) return;
    const [s, o, p, r] = await Promise.all([
      sb.rpc("admin_students"),
      sb.from("orders").select("*").order("created_at", { ascending: false }).limit(500),
      sb.from("catalog").select("id,kind,name,price,price_before,active").order("kind").order("name"),
      sb.from("revocations").select("*").order("created_at", { ascending: false }),
    ]);
    if (s.error) { setView("forbidden"); return; }
    setStudents(s.data as Student[]);
    setOrders(((o.data ?? []) as Order[]).map((x) => ({ ...x, total: Number(x.total) })));
    setPrices(((p.data ?? []) as Price[]).map((x) => ({ ...x, price: Number(x.price), price_before: x.price_before === null ? null : Number(x.price_before) })));
    setRevocations((r.data ?? []) as Revocation[]);
    setView("ready");
  }, []);

  useEffect(() => {
    const hash = location.hash.slice(1) as Tab;
    if (["resumen", "alumnos", "pedidos", "precios", "arrepentimientos"].includes(hash)) setTab(hash);
    const sb = supabase();
    if (!sb) {
      setDemo(true);
      setStudents(DEMO.students); setOrders(DEMO.orders); setPrices(DEMO.prices); setRevocations(DEMO.revocations);
      setView("ready");
      return;
    }
    (async () => {
      const state = await checkSession();
      if (state !== "ok") { setView("login"); return; }
      const { data: ok } = await sb.rpc("is_admin");
      if (!ok) { setView("forbidden"); return; }
      refresh();
    })();
  }, [refresh]);

  const go = (t: Tab) => { setTab(t); setMsg(null); history.replaceState(null, "", `#${t}`); };
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg((x) => (x === m ? null : x)), 4000); };

  // ─── Acciones (con Supabase van a la base; en la muestra cambian la pantalla) ───
  const studentAction = async (fn: "admin_grant" | "admin_revoke" | "admin_release_devices", email: string) => {
    const ask = { admin_grant: null, admin_revoke: `¿Quitarle el acceso al curso a ${email}?`, admin_release_devices: `¿Liberar los dispositivos de ${email}? Se le cierra la sesión.` }[fn];
    if (ask && !confirm(ask)) return;
    const sb = supabase();
    if (sb) {
      const { error } = await sb.rpc(fn, { p_email: email });
      if (error) return flash("No se pudo hacer el cambio. Probá de nuevo.");
      await refresh();
    } else {
      setStudents((rs) => {
        if (fn === "admin_grant") return rs.some((r) => r.email === email) ? rs.map((r) => (r.email === email ? { ...r, enrolled_at: new Date().toISOString(), source: "manual" } : r)) : [{ email, has_account: false, created_at: null, enrolled_at: new Date().toISOString(), source: "manual", payment_id: null, devices: 0, last_seen: null }, ...rs];
        if (fn === "admin_revoke") return rs.map((r) => (r.email === email ? { ...r, enrolled_at: null, source: null, payment_id: null } : r));
        return rs.map((r) => (r.email === email ? { ...r, devices: 0 } : r));
      });
    }
    flash({ admin_grant: "Acceso dado", admin_revoke: "Acceso quitado", admin_release_devices: "Dispositivos liberados" }[fn] + `: ${email}`);
  };

  const setShipping = async (id: string, shipping: string) => {
    const sb = supabase();
    if (sb) {
      const { error } = await sb.from("orders").update({ shipping }).eq("id", id);
      if (error) return flash("No se pudo actualizar la entrega.");
    }
    setOrders((os) => os.map((o) => (o.id === id ? { ...o, shipping } : o)));
    flash(`Entrega actualizada: ${SHIPPING[shipping]}`);
  };

  const savePrice = async (p: Price) => {
    if (!(p.price >= 0)) return flash("El precio no es válido.");
    const sb = supabase();
    if (sb) {
      const { error } = await sb.from("catalog").update({ price: p.price, price_before: p.price_before, active: p.active, updated_at: new Date().toISOString() }).eq("id", p.id);
      if (error) return flash("No se pudo guardar el precio.");
    }
    setPrices((ps) => ps.map((x) => (x.id === p.id ? p : x)));
    flash(`Guardado: ${p.name}`);
  };

  const resolve = async (id: string, status: "nuevo" | "resuelto") => {
    const sb = supabase();
    if (sb) {
      const { error } = await sb.from("revocations").update({ status }).eq("id", id);
      if (error) return flash("No se pudo actualizar.");
    }
    setRevocations((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)));
  };

  // ─── Números ───
  const paid = orders.filter((o) => o.status === "pagado");
  const month = startOfMonth();
  const paidMonth = paid.filter((o) => o.paid_at && new Date(o.paid_at) >= month);
  const income = paidMonth.reduce((a, o) => a + o.total, 0);
  const courseSales = paidMonth.filter((o) => o.kind === "curso").length;
  const withCourse = students.filter((s) => s.enrolled_at).length;
  const toShip = paid.filter((o) => o.kind === "tienda" && o.shipping !== "entregado");
  const newRev = revocations.filter((r) => r.status === "nuevo");

  if (view === "loading") return <p className="auth-lead">Cargando el panel…</p>;
  if (view === "login") return <LoginForm title="Panel." lead="Entrá con tu cuenta de administrador." to="/admin/" />;
  if (view === "forbidden") return (
    <div className="auth-card">
      <h1 className="auth-title">Sin acceso.</h1>
      <p className="auth-lead">Esta cuenta no tiene permiso de administración.</p>
      <button type="button" className="btn" onClick={async () => { await signOut(); location.reload(); }}><span className="btn-label">Entrar con otra cuenta</span></button>
    </div>
  );

  const tabs: [Tab, string, number?][] = [
    ["resumen", "Resumen"],
    ["alumnos", "Alumnos", withCourse],
    ["pedidos", "Pedidos", toShip.length || undefined],
    ["precios", "Precios"],
    ["arrepentimientos", "Arrepentimientos", newRev.length || undefined],
  ];

  return (
    <div className="admin">
      <div className="admin-head">
        <h1 className="auth-title">Panel.</h1>
        {demo && <p className="t-note t-soft">Muestra con datos de ejemplo: los datos reales aparecen cuando se conecte Supabase.</p>}
      </div>

      <nav className="admin-tabs" aria-label="Secciones del panel">
        {tabs.map(([id, label, n]) => (
          <button key={id} type="button" className="t-label" aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>
            {label}{n ? <span className="admin-count">{n}</span> : null}
          </button>
        ))}
      </nav>

      {msg && <p className="auth-msg auth-msg--ok" role="status">{msg}</p>}

      {tab === "resumen" && (
        <Summary income={income} courseSales={courseSales} withCourse={withCourse} toShip={toShip.length} newRev={newRev.length} recent={paid.slice(0, 6)} go={go} />
      )}
      {tab === "alumnos" && <Students rows={students} act={studentAction} />}
      {tab === "pedidos" && <Orders rows={orders} setShipping={setShipping} />}
      {tab === "precios" && <Prices rows={prices} save={savePrice} />}
      {tab === "arrepentimientos" && <Revocations rows={revocations} resolve={resolve} />}
    </div>
  );
}

// ─── Resumen ──────────────────────────────────────────────────────────────
function Summary({ income, courseSales, withCourse, toShip, newRev, recent, go }: { income: number; courseSales: number; withCourse: number; toShip: number; newRev: number; recent: Order[]; go: (t: Tab) => void }) {
  return (
    <>
      <dl className="admin-stats">
        <div><dt className="t-label t-soft">Ingresos del mes</dt><dd>{money(income)}</dd></div>
        <div><dt className="t-label t-soft">Cursos vendidos este mes</dt><dd>{courseSales}</dd></div>
        <div><dt className="t-label t-soft">Alumnos con el curso</dt><dd>{withCourse}</dd></div>
      </dl>
      {(toShip > 0 || newRev > 0) && (
        <div className="admin-alerts">
          {toShip > 0 && <button type="button" onClick={() => go("pedidos")}>{toShip} {toShip === 1 ? "pedido de la tienda espera" : "pedidos de la tienda esperan"} entrega →</button>}
          {newRev > 0 && <button type="button" onClick={() => go("arrepentimientos")}>{newRev} {newRev === 1 ? "pedido de arrepentimiento nuevo" : "pedidos de arrepentimiento nuevos"} →</button>}
        </div>
      )}
      <section className="admin-block" aria-labelledby="recent">
        <h2 id="recent" className="t-label">Últimos pagos</h2>
        {recent.length === 0 ? <p className="t-note t-soft">Todavía no hay pagos.</p> : (
          <ul className="admin-feed">
            {recent.map((o) => (
              <li key={o.id}>
                <span>{o.kind === "curso" ? "Curso" : "Tienda"} · {o.email}</span>
                <span className="t-soft">{date(o.paid_at)}</span>
                <strong>{money(o.total)}</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

// ─── Alumnos ──────────────────────────────────────────────────────────────
function Students({ rows, act }: { rows: Student[]; act: (fn: "admin_grant" | "admin_revoke" | "admin_release_devices", email: string) => void }) {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"todos" | "curso" | "sin">("todos");
  const list = useMemo(() => rows
    .filter((r) => r.email.includes(q.trim().toLowerCase()))
    .filter((r) => only === "todos" || (only === "curso" ? r.enrolled_at : !r.enrolled_at)), [rows, q, only]);

  const grant = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("email") as HTMLInputElement;
    const email = input.value.trim().toLowerCase();
    if (!email.includes("@")) return;
    act("admin_grant", email);
    input.value = "";
  };

  return (
    <>
      <div className="admin-tools">
        <input className="admin-search" type="search" placeholder="Buscar por mail" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar alumno por mail" />
        <div className="admin-chips" role="group" aria-label="Filtrar">
          {([["todos", "Todos"], ["curso", "Con el curso"], ["sin", "Sin comprar"]] as const).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)}>{l}</button>
          ))}
        </div>
        <button type="button" className="admin-ghost" onClick={() => downloadCsv(list)}>Exportar a Excel</button>
      </div>
      <form className="admin-grant" onSubmit={grant}>
        <input name="email" type="email" placeholder="mail@alumno.com" aria-label="Mail para dar acceso" required />
        <button className="btn" type="submit"><span className="btn-label">Dar acceso</span></button>
      </form>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead><tr><th>Mail</th><th>Curso</th><th>Origen</th><th>Dispositivos</th><th>Último uso</th><th><span className="sr-only">Acciones</span></th></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.email}>
                <td data-label="Mail">{r.email}{!r.has_account && <span className="admin-tag">sin cuenta</span>}</td>
                <td data-label="Curso">{r.enrolled_at ? date(r.enrolled_at) : <span className="t-soft">No compró</span>}</td>
                <td data-label="Origen">{r.source === "mercadopago" ? `MP ${r.payment_id ?? ""}` : r.source === "manual" ? "Manual" : "—"}</td>
                <td data-label="Dispositivos">{r.devices} de 2</td>
                <td data-label="Último uso">{date(r.last_seen)}</td>
                <td className="admin-actions">
                  {r.devices > 0 && <button type="button" onClick={() => act("admin_release_devices", r.email)}>Liberar dispositivos</button>}
                  {r.enrolled_at
                    ? <button type="button" onClick={() => act("admin_revoke", r.email)}>Quitar acceso</button>
                    : <button type="button" onClick={() => act("admin_grant", r.email)}>Dar acceso</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="t-note t-soft admin-empty">No hay alumnos con ese filtro.</p>}
      </div>
    </>
  );
}

// ─── Pedidos ──────────────────────────────────────────────────────────────
function Orders({ rows, setShipping }: { rows: Order[]; setShipping: (id: string, s: string) => void }) {
  const [only, setOnly] = useState<"todos" | "curso" | "tienda" | "entregar">("todos");
  const list = rows.filter((o) =>
    only === "todos" ? true : only === "entregar" ? o.kind === "tienda" && o.status === "pagado" && o.shipping !== "entregado" : o.kind === only);
  return (
    <>
      <div className="admin-tools">
        <div className="admin-chips" role="group" aria-label="Filtrar pedidos">
          {([["todos", "Todos"], ["curso", "Curso"], ["tienda", "Tienda"], ["entregar", "Por entregar"]] as const).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)}>{l}</button>
          ))}
        </div>
        <p className="t-note t-soft">Los reembolsos se hacen desde Mercado Pago: si es el curso, el acceso se quita solo.</p>
      </div>
      <ul className="admin-orders">
        {list.map((o) => (
          <li key={o.id} className="admin-order">
            <div className="admin-order-top">
              <span className={`admin-status admin-status--${o.status}`}>{STATUS[o.status] ?? o.status}</span>
              <span className="t-label t-soft">{o.kind === "curso" ? "Curso" : "Tienda"} · {date(o.created_at)}</span>
              <strong>{money(o.total)}</strong>
            </div>
            <p>{o.email}</p>
            <p className="t-note t-soft">{o.items.map((i) => `${i.quantity > 1 ? `${i.quantity} × ` : ""}${i.title}`).join(" · ")}{o.mp_payment_id ? ` · Pago MP ${o.mp_payment_id}` : ""}</p>
            {o.kind === "tienda" && o.delivery && (
              <div className="admin-delivery">
                <p className="t-note">
                  {o.delivery.type === "retiro" ? "Retira en el local" : `Envío a ${o.delivery.name} · ${o.delivery.phone} · ${o.delivery.address}, ${o.delivery.city} (${o.delivery.zip})`}
                </p>
                {o.status === "pagado" && (
                  <label className="admin-ship">
                    <span className="t-label t-soft">Entrega</span>
                    <select value={o.shipping ?? "preparando"} onChange={(e) => setShipping(o.id, e.target.value)}>
                      {(o.delivery.type === "retiro" ? ["preparando", "listo_retiro", "entregado"] : ["preparando", "enviado", "entregado"]).map((s) => <option key={s} value={s}>{SHIPPING[s]}</option>)}
                    </select>
                  </label>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="t-note t-soft">No hay pedidos con ese filtro.</p>}
    </>
  );
}

// ─── Precios ──────────────────────────────────────────────────────────────
function Prices({ rows, save }: { rows: Price[]; save: (p: Price) => void }) {
  return (
    <>
      <p className="t-note t-soft">Los cambios se ven en la web al instante y el cobro usa siempre estos precios. Con precio 0 no se puede comprar.</p>
      <ul className="admin-prices">
        {rows.map((p) => <PriceRow key={p.id} p={p} save={save} />)}
      </ul>
    </>
  );
}

function PriceRow({ p, save }: { p: Price; save: (p: Price) => void }) {
  const [price, setPrice] = useState(String(p.price || ""));
  const [before, setBefore] = useState(p.price_before ? String(p.price_before) : "");
  const [active, setActive] = useState(p.active);
  const dirty = Number(price || 0) !== p.price || (before ? Number(before) : null) !== p.price_before || active !== p.active;
  return (
    <li className="admin-price">
      <div>
        <p className="admin-price-name">{p.name}</p>
        <p className="t-label t-soft">{p.kind === "curso" ? "Curso" : "Producto"}</p>
      </div>
      <label className="field"><span className="t-label">Precio en pesos</span><input inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} /></label>
      {p.kind === "curso"
        ? <label className="field"><span className="t-label">Precio tachado</span><input inputMode="numeric" value={before} placeholder="Opcional" onChange={(e) => setBefore(e.target.value.replace(/[^\d]/g, ""))} /></label>
        : <label className="admin-switch"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> <span>{active ? "A la venta" : "Pausado (sin stock)"}</span></label>}
      <button type="button" className="btn btn--small" disabled={!dirty} onClick={() => save({ ...p, price: Number(price || 0), price_before: before ? Number(before) : null, active })}>
        <span className="btn-label">Guardar</span>
      </button>
    </li>
  );
}

// ─── Arrepentimientos ─────────────────────────────────────────────────────
function Revocations({ rows, resolve }: { rows: Revocation[]; resolve: (id: string, s: "nuevo" | "resuelto") => void }) {
  return (
    <>
      <p className="t-note t-soft">Por ley hay que responder dentro de las 24 horas. Reembolsá desde Mercado Pago y después marcalo como resuelto.</p>
      {rows.length === 0 ? <p className="t-note t-soft">No hay pedidos de arrepentimiento.</p> : (
        <ul className="admin-orders">
          {rows.map((r) => (
            <li key={r.id} className="admin-order" data-done={r.status === "resuelto"}>
              <div className="admin-order-top">
                <span className={`admin-status admin-status--${r.status === "nuevo" ? "pendiente" : "pagado"}`}>{r.status === "nuevo" ? "Nuevo" : "Resuelto"}</span>
                <span className="t-label t-soft">{r.code} · {date(r.created_at)}</span>
                <button type="button" className="admin-ghost" onClick={() => resolve(r.id, r.status === "nuevo" ? "resuelto" : "nuevo")}>
                  {r.status === "nuevo" ? "Marcar resuelto" : "Volver a abrir"}
                </button>
              </div>
              <p>{r.name} · {r.email} · DNI {r.dni}</p>
              <p className="t-note t-soft">{r.item} · comprado el {date(r.purchase_date)}{r.note ? ` · “${r.note}”` : ""}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
