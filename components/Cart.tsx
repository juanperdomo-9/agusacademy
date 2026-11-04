"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { products, site } from "@/lib/content";
import { addToCart, cartCount, clearCart, setQty, useCart } from "@/lib/cart";
import { checkSession, supabase } from "@/lib/session";
import { money, startPayment, useCatalog } from "@/lib/catalog";
const byId = (id: string) => products.items.find((p) => p.id === id);

export function AddToCart({ id }: { id: string }) {
  const [added, setAdded] = useState(false);
  useEffect(() => { if (!added) return; const t = setTimeout(() => setAdded(false), 1400); return () => clearTimeout(t); }, [added]);
  return (
    <button type="button" className="btn btn--ghost btn--small" onClick={() => { addToCart(id); setAdded(true); }} aria-live="polite">
      <span className="btn-label">{added ? "Agregado ✓" : "Agregar"}</span>
    </button>
  );
}

// Botón flotante del carrito + panel lateral con cantidades, entrega y finalizar compra.
// Comprar pide cuenta, igual que el curso.
export default function Cart() {
  const cart = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  const [delivery, setDelivery] = useState<"retiro" | "envio">("retiro");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const catalog = useCatalog();
  const count = cartCount(cart);
  // Precio: el de la base (lo edita Agus en /admin); si todavía no hay, el provisorio de content.ts.
  const lines = Object.entries(cart).map(([id, qty]) => ({ p: byId(id)!, qty, c: catalog.get(id) })).filter((l) => l.p)
    .map((l) => ({ ...l, amount: l.c?.price || l.p.amount, paused: l.c ? !l.c.active : false }));
  const priced = lines.every((l) => l.amount > 0);
  const total = lines.reduce((a, l) => a + l.amount * l.qty, 0);

  const open = () => { setNote(null); ref.current?.showModal(); };

  // Vuelta de Mercado Pago (/tienda/?pago=ok|pendiente|error).
  useEffect(() => {
    const pago = new URLSearchParams(location.search).get("pago");
    if (!pago) return;
    if (pago === "ok") clearCart();
    setNote(pago === "ok" ? "¡Gracias! Recibimos tu pago. Te escribimos para coordinar la entrega."
      : pago === "pendiente" ? "Tu pago quedó pendiente. Cuando se acredite, te avisamos por mail."
      : "El pago no se completó. Tu carrito sigue guardado: podés probar de nuevo.");
    ref.current?.showModal();
    history.replaceState(null, "", location.pathname);
  }, []);

  const finish = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const sb = supabase();
    if (!sb) { setNote("El pago online de la tienda se habilita pronto. Mientras tanto, pedí tus productos por Instagram."); return; }
    const state = await checkSession();
    if (state !== "ok") { location.assign("/crear-cuenta/?next=/tienda/"); return; }
    const f = new FormData(e.currentTarget);
    setBusy(true); setNote(null);
    const err = await startPayment({
      kind: "tienda",
      items: lines.map((l) => ({ id: l.p.id, qty: l.qty })),
      delivery: delivery === "envio"
        ? { type: "envio", name: f.get("name"), phone: f.get("phone"), address: f.get("address"), city: f.get("city"), zip: f.get("zip") }
        : { type: "retiro" },
    });
    if (err) { setNote(err); setBusy(false); }
  };

  return (
    <>
      <button type="button" className="cart-fab" data-on={count > 0} onClick={open} aria-label={`Abrir carrito, ${count} productos`}>
        <span className="t-label">Carrito</span>
        <span className="cart-fab-n">{count}</span>
      </button>

      <dialog ref={ref} className="cart" aria-labelledby="cart-title" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
        <div className="cart-inner">
          <div className="cart-head">
            <h2 id="cart-title" className="t-label">Tu carrito ({count})</h2>
            <button type="button" className="cart-close t-label" onClick={() => ref.current?.close()}>Cerrar</button>
          </div>

          {lines.length === 0 ? (
            <p className={note ? "auth-msg cart-empty" : "t-note t-soft cart-empty"} role={note ? "status" : undefined}>{note ?? "Todavía no agregaste productos."}</p>
          ) : (
            <form className="cart-body" onSubmit={finish}>
              <ul className="cart-lines">
                {lines.map(({ p, qty, amount, paused }) => (
                  <li key={p.id} className="cart-line">
                    <img src={p.image} alt="" width={64} height={80} />
                    <div>
                      <p className="cart-name">{p.name}</p>
                      <p className="t-note t-soft">{paused ? "Sin stock por ahora" : amount ? money(amount) : p.price}</p>
                    </div>
                    <div className="cart-qty" role="group" aria-label={`Cantidad de ${p.name}`}>
                      <button type="button" onClick={() => setQty(p.id, qty - 1)} aria-label="Uno menos">−</button>
                      <span>{qty}</span>
                      <button type="button" onClick={() => setQty(p.id, qty + 1)} aria-label="Uno más">+</button>
                    </div>
                  </li>
                ))}
              </ul>

              <fieldset className="cart-delivery">
                <legend className="t-label">Entrega</legend>
                <label><input type="radio" name="delivery" checked={delivery === "retiro"} onChange={() => setDelivery("retiro")} /> Retiro en el local <span className="t-note t-soft">{products.pickup}</span></label>
                <label><input type="radio" name="delivery" checked={delivery === "envio"} onChange={() => setDelivery("envio")} /> Envío a domicilio <span className="t-note t-soft">{products.shippingNote}</span></label>
              </fieldset>

              {delivery === "envio" && (
                <div className="cart-address">
                  <label className="field"><span className="t-label">Nombre y apellido</span><input name="name" autoComplete="name" required /></label>
                  <label className="field"><span className="t-label">Teléfono</span><input name="phone" type="tel" autoComplete="tel" required /></label>
                  <label className="field"><span className="t-label">Dirección</span><input name="address" autoComplete="street-address" required /></label>
                  <div className="cart-row">
                    <label className="field"><span className="t-label">Ciudad</span><input name="city" autoComplete="address-level2" required /></label>
                    <label className="field"><span className="t-label">Código postal</span><input name="zip" autoComplete="postal-code" inputMode="numeric" required /></label>
                  </div>
                </div>
              )}

              <div className="cart-total">
                <span className="t-label">Total{delivery === "envio" ? " (sin envío)" : ""}</span>
                <strong>{priced ? money(total) : "[$XX.XXX]"}</strong>
              </div>
              {note && <p className="auth-msg" role="status">{note} {note.includes("Instagram") && <a href={site.instagram} target="_blank" rel="noopener noreferrer">Abrir Instagram</a>}</p>}
              <button className="btn" type="submit" disabled={busy || lines.some((l) => l.paused)}><span className="btn-label">{busy ? "Abriendo Mercado Pago…" : "Pagar con Mercado Pago"}</span></button>
              <p className="t-note t-soft">Para comprar necesitás una cuenta. Pagás con Mercado Pago.</p>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
