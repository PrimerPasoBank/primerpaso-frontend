// La próxima cuota que llega en el resumen del Inicio (docs/api-credito.md del
// backend) y cómo se cuenta en palabras.

export type ProximaCuota = {
  prestamoId: string;
  numero: number;
  total: number;
  vence: string;
  /** Capital más interés, en USD. */
  monto: number;
  atrasada: boolean;
  /** Días que faltan, o que pasaron si está atrasada. */
  dias: number;
};

const dinero = (n: number) =>
  new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const dia = (iso: string) => new Intl.DateTimeFormat("es-BO", { day: "numeric", month: "long" }).format(new Date(iso));
const enDias = (n: number) => (n === 1 ? "1 día" : `${n} días`);

/** Título, detalle y tono de la tarjeta de la próxima cuota. */
export function textoProximaCuota(c: ProximaCuota): { titulo: string; detalle: string; tono: "neutro" | "pronto" | "atrasada" } {
  const monto = `$ ${dinero(c.monto)}`;
  const cual = c.total > 0 ? `Cuota ${c.numero} de ${c.total}` : `Cuota ${c.numero}`;
  if (c.atrasada) {
    return {
      titulo: `${monto} atrasados`,
      detalle: `${cual}. Venció el ${dia(c.vence)}, hace ${enDias(c.dias)}. Págala hoy para cuidar tu historial.`,
      tono: "atrasada",
    };
  }
  return {
    titulo: monto,
    detalle: `${cual}. Vence el ${dia(c.vence)}, en ${enDias(c.dias)}.`,
    // Con 3 días o menos se avisa con color.
    tono: c.dias <= 3 ? "pronto" : "neutro",
  };
}
