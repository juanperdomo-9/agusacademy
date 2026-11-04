"use client";

import { money, useCatalog } from "@/lib/catalog";

// Precio en vivo desde la base (lo edita Agus en /admin). Mientras no haya uno cargado, muestra el texto provisorio.
export default function LivePrice({ id, before = false, fallback }: { id: string; before?: boolean; fallback: string }) {
  const c = useCatalog().get(id);
  if (c && !c.active && c.kind === "producto") return <>Sin stock</>;
  const v = before ? c?.price_before : c?.price;
  return <>{v && v > 0 ? money(v) : fallback}</>;
}
