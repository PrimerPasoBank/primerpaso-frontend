// Duraciones en palabras ("5 minutos", "30 días") y cuentas regresivas ("1 h 45 min").

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Duración de un periodo (ej. cada cuota) en la unidad más natural. */
export function duracion(segundos: number): string {
  const s = Math.max(0, Math.round(segundos));
  if (s < 3600) return plural(Math.max(1, Math.round(s / 60)), "minuto", "minutos");
  if (s < 86_400) return plural(Math.round(s / 3600), "hora", "horas");
  const dias = Math.round(s / 86_400);
  if (dias === 30) return "1 mes";
  return plural(dias, "día", "días");
}

/** Tiempo que falta, corto y preciso (null si ya pasó). */
export function restante(ms: number): string | null {
  if (ms <= 0) return null;
  const min = Math.ceil(ms / 60_000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return min % 60 ? `${h} h ${min % 60} min` : `${h} h`;
  const d = Math.floor(h / 24);
  return h % 24 ? `${d} días ${h % 24} h` : `${d} días`;
}

const hora = (d: Date) => new Intl.DateTimeFormat("es-BO", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
const diaDe = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Fecha como en un extracto: "Hoy, 14:05", "Ayer, 09:30", "12 dic, 18:00" o "12 dic 2025". */
export function cuandoFue(iso: string, ahora = new Date()): string {
  const d = new Date(iso);
  const dias = Math.round((diaDe(ahora) - diaDe(d)) / 86_400_000);
  if (dias === 0) return `Hoy, ${hora(d)}`;
  if (dias === 1) return `Ayer, ${hora(d)}`;
  const mismoAnio = d.getFullYear() === ahora.getFullYear();
  const fecha = new Intl.DateTimeFormat("es-BO", { day: "numeric", month: "short", ...(mismoAnio ? {} : { year: "numeric" }) })
    .format(d)
    .replace(".", "");
  return mismoAnio ? `${fecha}, ${hora(d)}` : fecha;
}

/** "Buenos días" de 5 a 12, "Buenas tardes" hasta las 19 y "Buenas noches" el resto, en la hora local. */
export function saludo(ahora = new Date()): string {
  const h = ahora.getHours();
  if (h >= 5 && h < 12) return "Buenos días";
  if (h >= 12 && h < 19) return "Buenas tardes";
  return "Buenas noches";
}

/** Título de un grupo de movimientos: "Hoy", "Ayer", "Martes 23 de diciembre" o con el año si es otro. */
export function tituloDeDia(iso: string, ahora = new Date()): string {
  const d = new Date(iso);
  const dias = Math.round((diaDe(ahora) - diaDe(d)) / 86_400_000);
  if (dias === 0) return "Hoy";
  if (dias === 1) return "Ayer";
  const texto = new Intl.DateTimeFormat("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(d.getFullYear() === ahora.getFullYear() ? {} : { year: "numeric" }),
  }).format(d);
  return texto.charAt(0).toUpperCase() + texto.slice(1).replace(",", "");
}

/** Solo la hora, "14:05": para las filas de un día que ya tiene su título. */
export const horaDe = (iso: string) => hora(new Date(iso));

/** Fecha y hora completas para un recibo: "28 dic 2026, 08:00". No depende de hoy: se comparte. */
export function fechaCompleta(iso: string): string {
  const d = new Date(iso);
  const fecha = new Intl.DateTimeFormat("es-BO", { day: "numeric", month: "short", year: "numeric" }).format(d).replace(".", "");
  return `${fecha}, ${hora(d)}`;
}
