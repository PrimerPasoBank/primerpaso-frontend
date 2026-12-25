// Cobros en el navegador: la forma que devuelve la API (docs/api-cobros.md del
// backend) y cómo se muestra.
import { restante } from "@/lib/comun/tiempo";
import { stroopsATexto } from "@/lib/pagos/montos";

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

/** Texto para compartir junto al enlace. */
export const mensajeParaCompartir = (c: Pick<Cobro, "concepto" | "stroops">, enlace: string) =>
  c.stroops === null ? `${c.concepto}. Págame aquí: ${enlace}` : `${c.concepto}: ${montoDeCobro(c)}. Págame aquí: ${enlace}`;
