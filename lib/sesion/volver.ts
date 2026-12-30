// A dónde volver después de ingresar (?volver=). Solo rutas propias y
// conocidas: un enlace armado por otro nunca puede llevar a otro sitio.
const PERMITIDAS = [
  /^\/pagar\/[A-Za-z0-9]{10}$/,
  /^\/app(\/[a-z]+)?$/,
  // El QR de Recibir: Enviar con el @usuario y, a veces, el monto.
  /^\/app\/enviar\?a=[a-z0-9_]{3,20}(&monto=\d{1,8}((,|%2C)\d{1,2})?)?$/,
];

export function rutaDeVuelta(texto: string | null | undefined): string | null {
  if (!texto) return null;
  return PERMITIDAS.some((r) => r.test(texto)) ? texto : null;
}

/** /ingresar con la vuelta a `ruta`. */
export const ingresarYVolver = (ruta: string) => `/ingresar?volver=${encodeURIComponent(ruta)}`;

/** /registro con la vuelta a `ruta`: al terminar de abrir la cuenta, vuelve ahí. */
export const registroYVolver = (ruta: string) => `/registro?volver=${encodeURIComponent(ruta)}`;
