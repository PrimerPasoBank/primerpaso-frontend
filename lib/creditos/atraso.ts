// Qué hacer con una cuota vencida, en palabras. Sale de la cotización del
// contrato: `vencido` es el capital vencido más el interés; el recargo solo se
// cobra si se ejecuta la garantía (pagar tarde no lo suma, pero resta puntos).
import { fmt } from "@/lib/creditos/calculos";

export type CotizacionParaAtraso = { totalProximaCuota: number; vencido: number; recargo: number; enMora: boolean };
export type Atraso = { debes: number; cuotasDeMas: boolean; recargo: number; pasos: string[] };

const usd = (n: number) => `$ ${fmt(n)}`;

export function explicarAtraso(q: CotizacionParaAtraso): Atraso | null {
  if (!q.enMora) return null;
  const debes = Math.max(q.vencido, q.totalProximaCuota);
  // Medio centavo de margen: la cadena redondea distinto que la pantalla.
  const cuotasDeMas = debes - q.totalProximaCuota >= 0.005;
  const pasos = [
    cuotasDeMas
      ? `Debes ${usd(debes)} en total. Paga ${usd(q.totalProximaCuota)} ahora y repite hasta ponerte al día.`
      : `Paga ${usd(debes)} ahora: te pones al día.`,
    "Pagar tarde no tiene recargo, pero cada cuota con atraso resta 40 puntos a tu historial.",
  ];
  if (q.recargo > 0) pasos.push(`Si se cobra de tu garantía, se suma un recargo de ${usd(q.recargo)}.`);
  return { debes, cuotasDeMas, recargo: q.recargo, pasos };
}
