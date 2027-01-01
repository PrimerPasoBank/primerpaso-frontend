// Saldo aproximado en bolivianos. Solo se muestra: ningún monto que se mueve
// usa esta cuenta. La cotización la da /api/cotizacion con su fuente.

export type Cotizacion = { bobPorUsd: string; fuente: string; actualizada: string };

const STROOPS_POR_USD = 10_000_000n;
const DIEZMILESIMOS = 10_000n;

/**
 * Stroops (USD) → centavos de boliviano, redondeado al centavo más cercano.
 * La cotización llega como texto con hasta 4 decimales: se pasa a entero
 * (diezmilésimos) para no usar float con dinero.
 */
export function aCentavosBs(stroops: bigint, bobPorUsd: string): bigint {
  const m = /^(\d{1,3})(?:\.(\d{1,4}))?$/.exec(bobPorUsd.trim());
  if (!m) throw new Error("Cotización inválida");
  const tasa = BigInt(m[1]) * DIEZMILESIMOS + BigInt((m[2] ?? "").padEnd(4, "0"));
  const negativo = stroops < 0n;
  const abs = negativo ? -stroops : stroops;
  // centavos = stroops × tasa × 100 / (10^7 × 10^4), redondeado a la mitad.
  const divisor = STROOPS_POR_USD * DIEZMILESIMOS;
  const centavos = (abs * tasa * 100n + divisor / 2n) / divisor;
  return negativo ? -centavos : centavos;
}

/** "Bs 1.234,50" desde centavos. */
export function textoBs(centavos: bigint): string {
  const abs = centavos < 0n ? -centavos : centavos;
  const entero = String(abs / 100n).replace(/\B(?=(\d{3})+$)/g, ".");
  return `${centavos < 0n ? "-" : ""}Bs ${entero},${String(abs % 100n).padStart(2, "0")}`;
}

/** "≈ Bs 6.960,00": el saldo en dólares contado en bolivianos. */
export const aproximadoBs = (stroops: bigint, c: Pick<Cotizacion, "bobPorUsd">) => `≈ ${textoBs(aCentavosBs(stroops, c.bobPorUsd))}`;

/**
 * "≈ Bs 753,98" desde dólares con centavos (los montos del simulador y de las
 * cuotas). Primero se redondea al centavo de dólar para no arrastrar float.
 */
export const usdABs = (usd: number, c: Pick<Cotizacion, "bobPorUsd">) =>
  aproximadoBs(BigInt(Math.round(usd * 100)) * (STROOPS_POR_USD / 100n), c);

/** "6.9600" → "6,96": la tasa sin ceros de más, con coma decimal. */
export const tasaTexto = (bobPorUsd: string) => bobPorUsd.replace(/\.?0+$/, "").replace(".", ",");

/**
 * Lo que escribe el admin ("6,96" o "6.96") → la tasa como texto con punto,
 * lista para /api/cotizacion. Mismos límites que el backend: de 1 a 100 y
 * hasta 4 decimales.
 */
export function leerTasa(texto: string): { ok: true; tasa: string } | { ok: false; error: string } {
  const limpio = texto.trim().replace(",", ".");
  const m = /^(\d{1,3})(?:\.(\d{1,4}))?$/.exec(limpio);
  if (!m) return { ok: false, error: "Escribe la cotización como 6,96 (hasta 4 decimales)" };
  const n = Number(limpio);
  if (n < 1 || n > 100) return { ok: false, error: "La cotización va de 1 a 100 Bs por dólar" };
  return { ok: true, tasa: limpio };
}
