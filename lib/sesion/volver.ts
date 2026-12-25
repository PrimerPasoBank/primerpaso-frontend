// A dónde volver después de ingresar (?volver=). Solo rutas propias y
// conocidas: un enlace armado por otro nunca puede llevar a otro sitio.
const PERMITIDAS = [/^\/pagar\/[A-Za-z0-9]{10}$/, /^\/app(\/[a-z]+)?$/];

export function rutaDeVuelta(texto: string | null | undefined): string | null {
  if (!texto) return null;
  return PERMITIDAS.some((r) => r.test(texto)) ? texto : null;
}

/** /ingresar con la vuelta a `ruta`. */
export const ingresarYVolver = (ruta: string) => `/ingresar?volver=${encodeURIComponent(ruta)}`;
