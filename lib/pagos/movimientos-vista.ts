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

/** El mes ("2026-12") en que cae una fecha según la hora de La Paz (UTC−4). */
export function mesDe(fecha: Date): string {
  return new Date(fecha.getTime() - 4 * 3_600_000).toISOString().slice(0, 7);
}

/** El mes anterior o siguiente: "2027-01" ± 1. */
export function moverMes(mes: string, pasos: number): string {
  const [anio, m] = mes.split("-").map(Number);
  const total = anio * 12 + (m - 1) + pasos;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/** "Diciembre de 2026": con mayúscula, como título. */
export function nombreDelMes(mes: string, idioma: "es" | "en" = "es"): string {
  const [anio, m] = mes.split("-").map(Number);
  const texto = new Intl.DateTimeFormat(idioma === "en" ? "en-US" : "es-BO", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(anio, m - 1, 15)));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * A qué fila pasa el foco con cada tecla: flechas de a una (sin dar la vuelta),
 * Inicio y Fin a los extremos. null = la tecla no es de la lista.
 */
export function filaConTecla(actual: number, total: number, tecla: string): number | null {
  if (total === 0) return null;
  switch (tecla) {
    case "ArrowDown":
      return Math.min(actual + 1, total - 1);
    case "ArrowUp":
      return Math.max(actual - 1, 0);
    case "Home":
      return 0;
    case "End":
      return total - 1;
    default:
      return null;
  }
}
