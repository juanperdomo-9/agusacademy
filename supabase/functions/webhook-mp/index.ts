// Aviso de Mercado Pago: cada vez que un pago cambia de estado, MP llama acá.
// Se consulta el pago a la API de MP (no se confía en lo que llega en el aviso), se actualiza el pedido y,
// si es el curso: pago aprobado = acceso; reembolso o contracargo = se quita el acceso.
// Se publica sin verificación de sesión (lo llama MP, no un alumno): ver supabase/config.toml.
// Secretos: MP_ACCESS_TOKEN y, recomendado, MP_WEBHOOK_SECRET (la "clave secreta" de Webhooks en MP).
import { createClient } from "npm:@supabase/supabase-js@2";

const ok = (msg = "ok") => new Response(msg, { status: 200 });
// Si la base falla se responde error a propósito: MP vuelve a mandar el aviso y nadie queda pagado sin acceso.
const retry = () => new Response("reintentar", { status: 500 });

const STATUS: Record<string, string> = {
  approved: "pagado",
  rejected: "rechazado",
  cancelled: "cancelado",
  refunded: "reembolsado",
  charged_back: "reembolsado",
};

async function validSignature(req: Request, dataId: string, secret: string) {
  // Formato de MP: x-signature = "ts=...,v1=..." ; firma HMAC-SHA256 de "id:{id};request-id:{x-request-id};ts:{ts};"
  const sig = req.headers.get("x-signature") ?? "";
  const parts = Object.fromEntries(sig.split(",").map((p) => p.trim().split("=") as [string, string]));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${req.headers.get("x-request-id") ?? ""};ts:${parts.ts};`;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(manifest));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === parts.v1;
}

Deno.serve(async (req) => {
  const MP = Deno.env.get("MP_ACCESS_TOKEN");
  if (!MP) return new Response("sin token", { status: 503 });

  const url = new URL(req.url);
  const body = await req.json().catch(() => ({} as Record<string, any>));
  const type = body?.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const id = String(body?.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (type !== "payment" || !id) return ok("ignorado");

  const secret = Deno.env.get("MP_WEBHOOK_SECRET");
  if (secret && !(await validSignature(req, url.searchParams.get("data.id") ?? id, secret))) {
    return new Response("firma invalida", { status: 401 });
  }

  const res = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, { headers: { Authorization: `Bearer ${MP}` } });
  if (!res.ok) return new Response("pago no encontrado", { status: 502 }); // MP reintenta
  const pay = await res.json();
  const orderId = pay.external_reference;
  if (!orderId) return ok("sin pedido");

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: order, error: readError } = await db.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (readError) return retry();
  if (!order) return ok("pedido desconocido");
  // Un mismo pedido puede tener varios intentos: si ya se pagó con otro pago, el aviso tardío de un intento rechazado no lo pisa.
  if (order.status === "pagado" && order.mp_payment_id && order.mp_payment_id !== String(pay.id)) return ok("ya pagado");

  let status = STATUS[pay.status] ?? "pendiente";
  // Si lo cobrado no alcanza el total del pedido, no se da acceso: queda para revisar a mano.
  if (status === "pagado" && Number(pay.transaction_amount) + 0.5 < Number(order.total)) status = "revisar";

  const { error: orderError } = await db.from("orders").update({
    status,
    mp_payment_id: String(pay.id),
    paid_at: status === "pagado" ? order.paid_at ?? new Date().toISOString() : order.paid_at,
    shipping: status === "pagado" && order.kind === "tienda" && !order.shipping ? "preparando" : order.shipping,
  }).eq("id", order.id);
  if (orderError) return retry();

  if (order.kind === "curso") {
    if (status === "pagado") {
      const { error } = await db.from("enrollments").upsert({ email: order.email, source: "mercadopago", payment_id: String(pay.id) }, { onConflict: "email" });
      if (error) return retry();
    } else if (status === "reembolsado") {
      const { error } = await db.from("enrollments").delete().eq("email", order.email).eq("payment_id", String(pay.id));
      if (error) return retry();
    }
  }
  return ok();
});
