// Quién respalda una solicitud nueva: un familiar (GET /api/familia/garantes
// del backend) o, como antes, quien aceptó una invitación con código.

export type GarantePosible = { id: string; nombre: string; handle: string | null; puede: boolean; motivo: string | null };

/** "invitacion" o el id del familiar elegido. */
export type EleccionGarante = "invitacion" | string;

/**
 * Qué viene elegido al abrir la solicitud: el primer familiar que puede
 * respaldar; si no hay, la invitación con código.
 */
export const garantePorDefecto = (garantes: GarantePosible[]): EleccionGarante => garantes.find((g) => g.puede)?.id ?? "invitacion";

/** Lo que se manda a la API: el id del familiar, o nada para usar la invitación. */
export function garanteParaEnviar(eleccion: EleccionGarante, garantes: GarantePosible[]): string | undefined {
  if (eleccion === "invitacion") return undefined;
  return garantes.some((g) => g.id === eleccion && g.puede) ? eleccion : undefined;
}

/** Texto que acompaña a la solicitud según de dónde salió el garante. */
export function origenDelGarante(origen: string | null | undefined): string | null {
  if (origen === "family") return "de tu familia";
  if (origen === "invitation") return "por invitación";
  return null;
}
