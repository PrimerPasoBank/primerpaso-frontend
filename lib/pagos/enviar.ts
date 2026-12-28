// Reglas puras de la pantalla Enviar: monto que se escribe, botones rápidos,
// iniciales, notas sugeridas y el texto para compartir el recibo.
import { dinero, STROOPS_POR_USDC, textoAStroops } from "@/lib/pagos/montos";

const STROOPS_POR_CENTAVO = STROOPS_POR_USDC / 100n;

/**
 * Lo que la persona escribe en el monto, limpio mientras escribe: solo
 * números, un separador (coma o punto, se muestra coma), hasta 2 decimales y
 * 8 cifras enteras. Así "20.505" queda "20,50" y "1.000" no se puede escribir
 * por error como mil.
 */
export function limpiarMonto(texto: string): string {
  const t = texto.replace(/[^\d.,]/g, "").replace(".", ",");
  const i = t.indexOf(",");
  if (i < 0) return t.slice(0, 8);
  const entero = t.slice(0, i).slice(0, 8) || "0";
  const dec = t.slice(i + 1).replace(/[.,]/g, "").slice(0, 2);
  return `${entero},${dec}`;
}

export type RevisionMonto = { ok: true; stroops: bigint } | { ok: false; error: string };

/** Revisión en vivo: vacío no muestra error; si no alcanza el saldo, lo dice. */
export function revisarMonto(texto: string, saldo: bigint | null): RevisionMonto {
  if (!texto || texto === "0" || texto === "0,") return { ok: false, error: "" };
  let n: bigint;
  try {
    n = textoAStroops(texto.replace(/,$/, ""));
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  if (saldo !== null && n > saldo) return { ok: false, error: `Tienes ${dinero(saldo)}. Escribe un monto menor` };
  return { ok: true, stroops: n };
}

/** El saldo como texto para el campo de monto, cortado al centavo: "25,50". */
export function todoComoTexto(saldo: bigint): string {
  const centavos = saldo / STROOPS_POR_CENTAVO;
  return `${centavos / 100n},${String(centavos % 100n).padStart(2, "0")}`;
}

export type MontoRapido = { txt: string; valor: string };

/** $ 5, $ 10 y $ 20 si alcanzan, y "Todo" con el saldo entero. */
export function montosRapidos(saldo: bigint | null): MontoRapido[] {
  const fijos = [5n, 10n, 20n]
    .filter((usd) => saldo === null || usd * STROOPS_POR_USDC <= saldo)
    .map((usd) => ({ txt: `$ ${usd}`, valor: String(usd) }));
  const todo = saldo !== null && saldo >= STROOPS_POR_CENTAVO ? [{ txt: "Todo", valor: todoComoTexto(saldo) }] : [];
  return [...fijos, ...todo];
}

/** Las notas que más se escriben entre estudiantes y familias. */
export const NOTAS_SUGERIDAS = ["Almuerzo", "Pasaje", "Fotocopias", "Materiales", "Regalo"] as const;

/** "Ana Rojas" → "AR"; "@luis_p" → "LU". Para el círculo de la persona. */
export function iniciales(nombre: string): string {
  const palabras = nombre.replace(/^@/, "").split(/[\s_]+/).filter(Boolean);
  if (palabras.length >= 2) return (palabras[0][0] + palabras[1][0]).toUpperCase();
  return (palabras[0] ?? "?").slice(0, 2).toUpperCase();
}

export type ReciboEnvio = {
  id: string;
  codigo: string;
  rol: "enviado" | "recibido";
  estado: "pending" | "confirmed" | "failed";
  stroops: string;
  costoStroops: string;
  nota: string | null;
  fecha: string;
  de: { nombre: string; handle: string | null };
  para: { nombre: string; handle: string | null };
  link?: string;
};

/** Texto para compartir por WhatsApp o donde sea: sin datos de más. */
export function textoDeRecibo(r: ReciboEnvio, fecha: string): string {
  const quien = r.rol === "enviado" ? `Envié ${dinero(r.stroops)} a ${r.para.nombre}` : `Recibí ${dinero(r.stroops)} de ${r.de.nombre}`;
  return [`${quien} con PrimerPaso.`, r.nota ? `Nota: ${r.nota}` : null, `Fecha: ${fecha}`, `Código: ${r.codigo}`].filter(Boolean).join("\n");
}
