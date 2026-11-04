"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/session";

// Precios de la base (los edita Agus desde /admin). Sin Supabase, o mientras cargan, se usa el texto fijo de content.ts.
export type CatalogItem = { id: string; kind: "curso" | "producto"; name: string; price: number; price_before: number | null; active: boolean };

let cache: Promise<Map<string, CatalogItem>> | null = null;
function load(): Promise<Map<string, CatalogItem>> {
  const sb = supabase();
  if (!sb) return Promise.resolve(new Map());
  return (cache ??= (async () => {
    const { data } = await sb.from("catalog").select("id,kind,name,price,price_before,active");
    return new Map((data as CatalogItem[] | null ?? []).map((c) => [c.id, { ...c, price: Number(c.price), price_before: c.price_before === null ? null : Number(c.price_before) }]));
  })());
}

export function useCatalog() {
  const [map, setMap] = useState<Map<string, CatalogItem>>(new Map());
  useEffect(() => { load().then(setMap).catch(() => {}); }, []);
  return map;
}

export const money = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

// Precio a mostrar: el de la base si ya tiene uno; si no, el texto provisorio.
export function priceText(item: CatalogItem | undefined, fallback: string) {
  return item && item.price > 0 ? money(item.price) : fallback;
}

// Ir a pagar: la función crea el pedido con los precios de la base y devuelve el link de Mercado Pago.
export async function startPayment(body: Record<string, unknown>): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "El pago online todavía no está activado.";
  const { data, error } = await sb.functions.invoke("crear-pago", { body });
  if (data?.url) { location.assign(data.url); return null; }
  let code = "";
  try { code = (await (error as { context?: Response })?.context?.json())?.error ?? ""; } catch { /* sin detalle */ }
  const msg: Record<string, string> = {
    ya_tiene: "Ya tenés el curso en esta cuenta.",
    sin_precio: "Uno de los productos todavía no tiene precio o está pausado.",
    sin_token: "El pago online todavía no está activado.",
    login: "Tu sesión venció. Volvé a ingresar.",
    envio: "Completá nombre, teléfono y dirección para el envío.",
  };
  return msg[code] ?? "No pudimos abrir Mercado Pago. Probá de nuevo en un momento.";
}
