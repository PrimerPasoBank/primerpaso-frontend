// Cuántos cobros abiertos puede tener una persona a la vez. Lo cambia el admin;
// la regla es la misma que valida el backend (1 a 200, entero).

export const MINIMO = 1;
export const MAXIMO = 200;

export type Revision = { ok: true; maximo: number } | { ok: false; error: string };

export function revisarMaximo(texto: string): Revision {
  const limpio = texto.trim();
  if (!limpio) return { ok: false, error: "" };
  const n = /^\d+$/.test(limpio) ? Number(limpio) : NaN;
  if (!Number.isInteger(n) || n < MINIMO || n > MAXIMO) return { ok: false, error: "El máximo va de 1 a 200 cobros abiertos" };
  return { ok: true, maximo: n };
}
