// Atajos de teclado de la web, al estilo "g y una letra" (Gmail, GitHub):
// g i → Inicio, g e → Enviar… Se escriben de a una tecla, no a la vez.
import { SECCIONES } from "@/lib/negocio/textos";

export const ATAJOS: { tecla: string; href: string; nombre: string }[] = [
  { tecla: "i", ...seccion("inicio") },
  { tecla: "e", ...seccion("enviar") },
  { tecla: "r", ...seccion("recibir") },
  { tecla: "c", ...seccion("cobrar") },
  { tecla: "f", ...seccion("familia") },
  { tecla: "m", ...seccion("movimientos") },
  { tecla: "k", ...seccion("credito") },
  { tecla: "p", ...seccion("perfil") },
  { tecla: "a", ...seccion("ayuda") },
];

function seccion(k: keyof typeof SECCIONES) {
  return { href: SECCIONES[k].href, nombre: SECCIONES[k].nombre };
}

/** Tiempo para la segunda tecla después de la "g". */
export const ESPERA_MS = 1500;

/**
 * Estado del atajo: recibe la tecla y cuándo se pulsó, y devuelve a dónde ir
 * (si se completó) y el nuevo estado. Sin efectos, para poder probarlo.
 */
export function siguiente(estado: { g: number | null }, tecla: string, en: number): { destino: string | null; g: number | null } {
  const t = tecla.toLowerCase();
  if (estado.g !== null && en - estado.g <= ESPERA_MS) {
    const a = ATAJOS.find((x) => x.tecla === t);
    if (a) return { destino: a.href, g: null };
  }
  return { destino: null, g: t === "g" ? en : null };
}

/** Si la tecla se escribió en un campo, no es un atajo. */
export function esCampo(el: EventTarget | null): boolean {
  if (!el || typeof (el as HTMLElement).tagName !== "string") return false;
  const h = el as HTMLElement;
  return h.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(h.tagName);
}
