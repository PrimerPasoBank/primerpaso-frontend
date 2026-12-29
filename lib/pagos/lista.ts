import type { Movimiento } from "@/lib/pagos/describir";

/**
 * La primera página recién leída arriba y, debajo, lo más antiguo que ya se
 * había cargado con "Ver más". Así un movimiento nuevo no borra lo de abajo.
 * Los ids son los de la red: su orden es el orden en que ocurrieron.
 */
export function juntar(nueva: Movimiento[], previa: Movimiento[] | null): Movimiento[] {
  const corte = nueva.at(-1)?.id;
  if (!previa || corte === undefined) return nueva;
  const ids = new Set(nueva.map((m) => m.id));
  return [...nueva, ...previa.filter((m) => !ids.has(m.id) && m.id < corte)];
}

/** `total`: lo que entró menos lo que salió ese día, en stroops (con signo). */
export type GrupoDeDia = { dia: string; titulo: string; total: bigint; movimientos: Movimiento[] };

/**
 * Agrupa por día local, en el orden en que llegan (del más nuevo al más
 * viejo), como en el extracto de un banco. `titular` pone el nombre del día y
 * cada grupo lleva el total del día.
 */
export function agruparPorDia(lista: Movimiento[], titular: (iso: string) => string): GrupoDeDia[] {
  const grupos: GrupoDeDia[] = [];
  for (const m of lista) {
    const f = new Date(m.fecha);
    const dia = `${f.getFullYear()}-${f.getMonth() + 1}-${f.getDate()}`;
    const ultimo = grupos.at(-1);
    if (ultimo?.dia === dia) {
      ultimo.movimientos.push(m);
      ultimo.total += BigInt(m.stroops);
    } else grupos.push({ dia, titulo: titular(m.fecha), total: BigInt(m.stroops), movimientos: [m] });
  }
  return grupos;
}

/**
 * Los que llegaron desde la última vez: más nuevos que el primero que ya se
 * veía. Sin lista previa (la primera carga) no hay nada que resaltar.
 */
export function recienLlegados(previa: Movimiento[] | null, nueva: Movimiento[]): string[] {
  const tope = previa?.[0]?.id;
  if (!previa || tope === undefined) return [];
  return nueva.filter((m) => m.id > tope).map((m) => m.id);
}
