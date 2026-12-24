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
