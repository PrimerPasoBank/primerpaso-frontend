// Cobros en el navegador: la forma que devuelve la API (docs/api-cobros.md del
// backend) y cómo se muestra.
import { restante } from "@/lib/comun/tiempo";
import { EN } from "@/lib/idioma/en";
import { dinero, stroopsATexto } from "@/lib/pagos/montos";

export type EstadoCobro = "abierto" | "pagado" | "cancelado" | "rechazado" | "vencido";
export type Cobro = {
  codigo: string;
  concepto: string;
  /** null: quien paga elige el monto. */
  stroops: string | null;
  estado: EstadoCobro;
  vence: string;
  cobrador: { nombre: string; handle: string };
};
export type CobroPropio = Cobro & {
  creado: string;
  pagadoEn: string | null;
  pagadoPor: { nombre: string; handle: string | null } | null;
};

/** Días que se ofrecen para que un cobro siga abierto. */
export const DURACIONES = [
  { dias: 1, txt: "1 día" },
  { dias: 7, txt: "1 semana" },
  { dias: 30, txt: "1 mes" },
] as const;

/** Enlace para compartir: lo abre cualquiera, con o sin cuenta. */
export const enlaceDeCobro = (origen: string, codigo: string) => `${origen.replace(/\/$/, "")}/pagar/${codigo}`;

/** "$ 25,50" o "Monto libre". */
export const montoDeCobro = (c: Pick<Cobro, "stroops">) => (c.stroops === null ? "Monto libre" : `$ ${stroopsATexto(BigInt(c.stroops))}`);

/** Cómo se ve el estado: texto y color de la etiqueta. */
export function etiquetaDeEstado(c: Pick<Cobro, "estado" | "vence">, ahora: Date): { txt: string; tono: "brand" | "lime" | "neutro" } {
  switch (c.estado) {
    case "pagado":
      return { txt: "Pagado", tono: "lime" };
    case "cancelado":
      return { txt: "Cancelado", tono: "neutro" };
    case "rechazado":
      return { txt: "Rechazado", tono: "neutro" };
    case "vencido":
      return { txt: "Vencido", tono: "neutro" };
    default: {
      const falta = restante(new Date(c.vence).getTime() - ahora.getTime());
      return { txt: falta ? `Abierto · vence en ${falta}` : "Vencido", tono: falta ? "brand" : "neutro" };
    }
  }
}

const MENSAJE = {
  fijo: "Hola. Te cobro «{0}» por {1}. Puedes pagarlo aquí, sin costo: {2}",
  libre: "Hola. Te cobro «{0}». Elige cuánto pagar aquí, sin costo: {1}",
} as const;

/**
 * Texto para compartir junto al enlace, en el idioma de quien cobra: saluda,
 * dice por qué y cuánto, y que pagar no cuesta.
 */
export function mensajeParaCompartir(c: Pick<Cobro, "concepto" | "stroops">, enlace: string, idioma: "es" | "en" = "es"): string {
  const clave = c.stroops === null ? MENSAJE.libre : MENSAJE.fijo;
  const datos = c.stroops === null ? [c.concepto, enlace] : [c.concepto, montoDeCobro(c), enlace];
  const plantilla = idioma === "en" ? (EN[clave] ?? clave) : clave;
  return plantilla.replace(/\{(\d)\}/g, (_, i: string) => datos[Number(i)]);
}

/** Abre WhatsApp con el mensaje listo; la persona elige a quién mandarlo. */
export const enlaceWhatsApp = (mensaje: string) => `https://wa.me/?text=${encodeURIComponent(mensaje)}`;

export type Plantilla = { concepto: string; monto: string };

/**
 * Cobros anteriores para repetir con un toque: los últimos distintos (por
 * concepto y monto), del más nuevo al más viejo. El monto va como se escribe
 * en el campo, sin separador de miles; vacío si era libre.
 */
export function paraRepetir(lista: Pick<Cobro, "concepto" | "stroops">[], maximo = 3): Plantilla[] {
  const vistos = new Set<string>();
  const r: Plantilla[] = [];
  for (const c of lista) {
    const clave = `${c.concepto}\u0000${c.stroops ?? ""}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    r.push({ concepto: c.concepto, monto: c.stroops === null ? "" : stroopsATexto(BigInt(c.stroops)).replace(/\./g, "") });
    if (r.length === maximo) break;
  }
  return r;
}

/** Lo que devuelve GET /api/cobros/resumen. Montos en stroops como texto. */
export type ResumenCobros = { mes: string; cobrado: string; pagos: number; abiertos: number; porCobrar: string };

/** Textos del resumen del mes: cuánto le pagaron y qué sigue abierto, en palabras. */
export function resumenParaVer(r: ResumenCobros) {
  const porCobrar = BigInt(r.porCobrar);
  return {
    cobrado: dinero(r.cobrado),
    pagos: r.pagos === 0 ? "Todavía no te pagaron este mes" : r.pagos === 1 ? "1 pago" : `${r.pagos} pagos`,
    abiertos: r.abiertos === 0 ? "Ningún cobro abierto" : r.abiertos === 1 ? "1 cobro abierto" : `${r.abiertos} cobros abiertos`,
    // Los cobros de monto libre no suman: no se sabe cuánto van a pagar.
    porCobrar: porCobrar > 0n ? `${dinero(porCobrar)} por cobrar` : null,
  };
}

/**
 * Separa los cobros que todavía se pueden pagar de los que ya terminaron
 * (pagados, cancelados, rechazados o vencidos), sin cambiar el orden. Un
 * abierto al que se le pasó la hora ya cuenta como terminado.
 */
export function separarCobros<C extends Pick<Cobro, "estado" | "vence">>(lista: C[], ahora: Date): { abiertos: C[]; anteriores: C[] } {
  const abierto = (c: C) => c.estado === "abierto" && new Date(c.vence) > ahora;
  return { abiertos: lista.filter(abierto), anteriores: lista.filter((c) => !abierto(c)) };
}

/**
 * Qué ve quien abre un cobro que ya no se puede pagar: un título y el
 * siguiente paso, con el nombre de quien cobra. null si sigue abierto.
 */
export function cierreDeCobro(c: Pick<Cobro, "estado" | "cobrador">): { titulo: string; texto: string } | null {
  const quien = c.cobrador.nombre;
  switch (c.estado) {
    case "pagado":
      return { titulo: "Este cobro ya está pagado", texto: "Si lo pagaste tú, lo ves en tus movimientos." };
    case "vencido":
      return { titulo: "Este cobro venció", texto: `Pídele a ${quien} un cobro nuevo. No se movió dinero.` };
    case "cancelado":
      return { titulo: "Este cobro fue cancelado", texto: `${quien} lo canceló. Si todavía le debes, pídele uno nuevo.` };
    case "rechazado":
      return { titulo: "Ya respondiste este pedido", texto: "Rechazaste este pedido. Si cambiaste de idea, envía el dinero desde Enviar." };
    default:
      return null;
  }
}

/** Cuánto tiempo queda para pagar, para quien abre el enlace. Null si el cobro ya no se puede pagar. */
export function plazoDeCobro(c: Pick<Cobro, "estado" | "vence">, ahora: Date): string | null {
  if (c.estado !== "abierto") return null;
  const falta = restante(new Date(c.vence).getTime() - ahora.getTime());
  return falta ? `Puedes pagarlo durante ${falta} más.` : null;
}
