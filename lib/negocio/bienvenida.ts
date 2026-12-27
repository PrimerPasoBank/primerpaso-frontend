// Recorrido de bienvenida: tres pasos cortos la primera vez que la persona
// entra a su cuenta. Se puede saltar y no vuelve a aparecer en ese navegador.
import { SECCIONES } from "@/lib/negocio/textos";

export const CLAVE_BIENVENIDA = "pp:bienvenida-vista";

export type PasoBienvenida = { titulo: string; texto: string; href?: string; enlace?: string };

export const PASOS_BIENVENIDA: readonly PasoBienvenida[] = [
  {
    titulo: "Tu saldo, siempre a la vista",
    texto: "Arriba ves cuánto tienes en dólares y su equivalente en bolivianos. Con el ojo lo ocultas si estás en público.",
  },
  {
    titulo: "Enviar, recibir y cobrar",
    texto: "Envía a cualquier persona con su @usuario, recibe desde otra app o cobra con un código QR. Ninguna de las tres cuesta nada.",
    href: SECCIONES.enviar.href,
    enlace: "Probar Enviar",
  },
  {
    titulo: "Todo queda anotado",
    texto: "Cada pago aparece en Movimientos, agrupado por día. Si algo no cuadra, en Ayuda te decimos cómo escribirnos.",
    href: SECCIONES.ayuda.href,
    enlace: "Ver Ayuda",
  },
];

/** Índice del siguiente paso, o null si era el último (el recorrido termina). */
export function pasoSiguiente(actual: number, total = PASOS_BIENVENIDA.length): number | null {
  const n = actual + 1;
  return n < total ? n : null;
}
