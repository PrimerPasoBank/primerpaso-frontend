// Movimientos en pantalla: filtros, búsqueda, el pedido a la API y qué decir
// cuando un filtro no encuentra nada. Lógica pura.
import type { TipoMovimiento } from "@/lib/pagos/describir";

export const FILTROS = [
  { id: "todos", nombre: "Todos" },
  { id: "entradas", nombre: "Entradas" },
  { id: "salidas", nombre: "Salidas" },
  { id: "credito", nombre: "Crédito" },
] as const;
export type Filtro = (typeof FILTROS)[number]["id"];

export type Vista = { filtro: Filtro; q: string };
export const VISTA_INICIAL: Vista = { filtro: "todos", q: "" };

/** La búsqueda que se manda: sin espacios de más y con el tope de la API. */
export const busquedaDe = (q: string) => q.trim().slice(0, 40);

/** "/api/movimientos?filtro=salidas&q=ana&antesDe=…": solo lo que filtra. */
export function urlDeLista(v: Vista, antesDe?: string): string {
  const p = new URLSearchParams();
  if (v.filtro !== "todos") p.set("filtro", v.filtro);
  const q = busquedaDe(v.q);
  if (q) p.set("q", q);
  if (antesDe) p.set("antesDe", antesDe);
  const s = p.toString();
  return s ? `/api/movimientos?${s}` : "/api/movimientos";
}

export const filtrando = (v: Vista) => v.filtro !== "todos" || busquedaDe(v.q) !== "";

/** Qué mostrar cuando la lista viene vacía: dice por qué y qué hacer. */
export function vacioDe(v: Vista): { titulo: string; texto: string; datos?: Record<string, string> } {
  const q = busquedaDe(v.q);
  if (q) return { titulo: "Nada coincide con “{0}”", texto: "Prueba con otro nombre, una nota o un monto como 10,50.", datos: { 0: q } };
  switch (v.filtro) {
    case "entradas":
      return { titulo: "Todavía no te entró dinero", texto: "Comparte tu usuario o tu QR para que te envíen." };
    case "salidas":
      return { titulo: "Todavía no enviaste dinero", texto: "Cuando le envíes a alguien, lo verás aquí con su nota." };
    case "credito":
      return { titulo: "Aún no tienes movimientos de crédito", texto: "Aquí verás el dinero del préstamo, cada cuota y tu garantía." };
    default:
      return { titulo: "Todavía no tienes movimientos", texto: "Aquí verás cada envío, cobro y cuota, con su fecha y su comprobante." };
  }
}

/** Ícono por tipo y su texto alternativo (el lector de pantalla lo lee). */
export type Icono = "sale" | "entra" | "credito" | "cuota" | "candado" | "prueba";
export const ICONOS: Record<TipoMovimiento, { icono: Icono; alt: string }> = {
  envio_enviado: { icono: "sale", alt: "Envío" },
  envio_recibido: { icono: "entra", alt: "Dinero recibido" },
  credito_recibido: { icono: "credito", alt: "Crédito" },
  cuota_pagada: { icono: "cuota", alt: "Cuota" },
  garantia_bloqueada: { icono: "candado", alt: "Garantía" },
  garantia_devuelta: { icono: "candado", alt: "Garantía" },
  dinero_de_prueba: { icono: "prueba", alt: "Dinero de prueba" },
  externo_recibido: { icono: "entra", alt: "Dinero recibido" },
  externo_enviado: { icono: "sale", alt: "Envío" },
};

/** Sin tipo (una respuesta vieja de la API) se decide por el signo del monto. */
export function iconoDe(m: { tipo?: TipoMovimiento; stroops: string }) {
  if (m.tipo) return ICONOS[m.tipo];
  return BigInt(m.stroops) < 0n ? ICONOS.externo_enviado : ICONOS.externo_recibido;
}
