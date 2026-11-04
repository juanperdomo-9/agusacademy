// Crea el pedido y la preferencia de Mercado Pago; devuelve el link de pago.
// Lo llama la web con la sesión del alumno (comprar pide cuenta). Los precios salen de la tabla catalog,
// nunca de lo que mande el navegador.
// Secretos (Supabase → Edge Functions → Secrets): MP_ACCESS_TOKEN y SITE_URL.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const clip = (v: unknown, n = 120) => String(v ?? "").trim().slice(0, n);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);

  const MP = Deno.env.get("MP_ACCESS_TOKEN");
  const SITE = (Deno.env.get("SITE_URL") ?? "https://agus-martin-academy.onrender.com").replace(/\/$/, "");
  const URL_ = Deno.env.get("SUPABASE_URL")!;
  if (!MP) return json({ error: "sin_token" }, 503);
  const db = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  try {
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: auth } = await db.auth.getUser(jwt);
    const user = auth.user;
    if (!user?.email) return json({ error: "login" }, 401);
    const email = user.email.toLowerCase();

    const body = await req.json().catch(() => ({}));
    const kind = body.kind === "tienda" ? "tienda" : "curso";
    const { data: catalog } = await db.from("catalog").select("id, kind, name, price, active");
    const byId = new Map((catalog ?? []).map((c) => [c.id, c]));

    let wanted: { id: string; qty: number }[] = [];
    if (kind === "curso") {
      const { data: owned } = await db.from("enrollments").select("email").eq("email", email).maybeSingle();
      if (owned) return json({ error: "ya_tiene" }, 409);
      wanted = [{ id: "curso", qty: 1 }];
    } else {
      wanted = (Array.isArray(body.items) ? body.items : [])
        .map((i: { id?: unknown; qty?: unknown }) => ({ id: String(i.id), qty: Math.max(1, Math.min(20, Math.floor(Number(i.qty) || 0))) }))
        .filter((i: { id: string }) => byId.get(i.id)?.kind === "producto");
    }
    if (!wanted.length) return json({ error: "vacio" }, 400);

    const items = wanted.map((w) => {
      const c = byId.get(w.id)!;
      return { id: c.id, title: c.name, quantity: w.qty, unit_price: Number(c.price), currency_id: "ARS" };
    });
    if (items.some((i) => !(i.unit_price > 0) || !byId.get(i.id)!.active)) return json({ error: "sin_precio" }, 400);
    const total = items.reduce((a, i) => a + i.unit_price * i.quantity, 0);

    const d = body.delivery ?? {};
    const delivery = kind === "tienda"
      ? d.type === "envio"
        ? { type: "envio", name: clip(d.name), phone: clip(d.phone, 40), address: clip(d.address), city: clip(d.city, 60), zip: clip(d.zip, 12) }
        : { type: "retiro" }
      : null;
    if (delivery?.type === "envio" && (!delivery.name || !delivery.phone || !delivery.address)) return json({ error: "envio" }, 400);

    const { data: order, error } = await db.from("orders")
      .insert({ user_id: user.id, email, kind, items, total, delivery })
      .select("id").single();
    if (error || !order) return json({ error: "pedido" }, 500);

    const back = kind === "curso" ? `${SITE}/mi-curso/` : `${SITE}/tienda/`;
    const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { Authorization: `Bearer ${MP}`, "Content-Type": "application/json", "X-Idempotency-Key": order.id },
      body: JSON.stringify({
        items,
        payer: { email },
        external_reference: order.id,
        back_urls: { success: `${back}?pago=ok`, pending: `${back}?pago=pendiente`, failure: `${back}?pago=error` },
        auto_return: "approved",
        notification_url: `${URL_}/functions/v1/webhook-mp`,
        statement_descriptor: "AGUS MARTIN",
      }),
    });
    const pref = await res.json();
    if (!res.ok || !pref.init_point) return json({ error: "mp" }, 502);
    await db.from("orders").update({ mp_preference_id: pref.id }).eq("id", order.id);
    return json({ url: pref.init_point });
  } catch {
    return json({ error: "servidor" }, 500);
  }
});
