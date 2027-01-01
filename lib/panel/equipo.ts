// Panel del equipo: forma de las respuestas de /api/admin (docs/api-admin.md
// del backend) y cómo se muestran.
import { stroopsATexto } from "@/lib/pagos/montos";

export type ClienteEncontrado = {
  id: string;
  nombre: string | null;
  handle: string | null;
  email: string | null;
  rol: string;
  esEquipo: boolean;
  desde: string;
  congelada: boolean;
  cuenta: string | null;
};

export type DetalleCliente = ClienteEncontrado & {
  saldo: string | null;
  congelamiento: { desde: string; motivo: string; por: string | null } | null;
  kyc: string | null;
  cuentaConPasskey: boolean;
  envios: { id: string; sale: boolean; stroops: number; estado: string; nota: string | null; fecha: string }[];
  cobros: { codigo: string; concepto: string; stroops: number | null; estado: string; fecha: string }[];
  prestamos: { activos: number; total: number };
};

export type EstadoLector = "al_dia" | "atrasado" | "detenido" | "sin_datos";
export type EstadoOperacion = {
  lector: {
    estado: EstadoLector;
    atraso: number | null;
    segundosDeAtraso: number | null;
    segundosSinAvanzar: number | null;
    ledger: number | null;
    ultimoLedgerRed: number | null;
    actualizado: string | null;
  };
  envios: { pendientes: number; vencidosSinResolver: number };
};

export type DiaMetricas = { dia: string; envios: number; volumen: string; cobrosCreados: number; cobrosPagados: number; altas: number };
export type Metricas = {
  dias: 7 | 30 | 90;
  hasta: string;
  clientes: { total: number; conUsuario: number; conPasskey: number; congeladas: number };
  periodo: {
    envios: number;
    volumen: string;
    cobrosCreados: number;
    cobrosPagados: number;
    tasaDeCobro: number | null;
    altas: number;
    variacion: { envios: number | null; volumen: number | null; altas: number | null };
  };
  serie: DiaMetricas[];
};

const ROLES: Record<string, string> = {
  student: "Estudiante",
  guarantor: "Garante",
  personal: "Cliente",
  operator: "Operación",
  admin: "Administración",
};
export const nombreDeRol = (rol: string) => ROLES[rol] ?? rol;

export const LECTOR: Record<EstadoLector, { txt: string; tono: "ok" | "aviso" | "mal" }> = {
  al_dia: { txt: "Al día", tono: "ok" },
  atrasado: { txt: "Atrasado", tono: "aviso" },
  detenido: { txt: "Detenido", tono: "mal" },
  sin_datos: { txt: "Sin datos", tono: "aviso" },
};

/** "45 s", "3 min", "2 h 5 min". */
export function segundosATexto(s: number): string {
  if (s < 60) return `${s} s`;
  const min = Math.floor(s / 60);
  if (min < 60) return `${min} min`;
  return min % 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${Math.floor(min / 60)} h`;
}

/** "+12 %", "−5 %" o null si no hay con qué comparar. */
export const textoVariacion = (v: number | null) => (v === null ? null : v > 0 ? `+${v} %` : v < 0 ? `−${-v} %` : "0 %");

/** Monto en stroops (texto o número) a "$ 1.234,50". */
export const dinero = (stroops: string | number) => `$ ${stroopsATexto(BigInt(stroops))}`;

/** Porcentaje entero de `parte` sobre `total`, o 0. */
export const porcentaje = (parte: number, total: number) => (total === 0 ? 0 : Math.round((parte / total) * 100));

/** Uso del plan Familia en un mes (GET /api/admin/plan-familia). */
export type PlanFamiliaAdmin = {
  mes: string;
  familias: number;
  activas: number;
  uso: number;
  umbral: number;
  minimoDeFamilias: number;
  listo: boolean;
  precioCentavos: number;
};

/** Si ya se puede empezar a cobrar el plan Familia, en una línea para el admin. */
export function estadoPlanFamilia(d: PlanFamiliaAdmin): { tono: "lime" | "neutro"; texto: string } {
  if (d.listo) return { tono: "lime", texto: `Ya se puede cobrar: el ${d.uso}% de las familias lo usó este mes (se cobra desde el ${d.umbral}%).` };
  if (d.familias < d.minimoDeFamilias) {
    const faltan = d.minimoDeFamilias - d.familias;
    return { tono: "neutro", texto: `Todavía gratis: faltan ${faltan} ${faltan === 1 ? "familia" : "familias"} para medir el uso (hacen falta ${d.minimoDeFamilias}).` };
  }
  return { tono: "neutro", texto: `Todavía gratis: el ${d.uso}% de las familias lo usó este mes y se cobra desde el ${d.umbral}%.` };
}
