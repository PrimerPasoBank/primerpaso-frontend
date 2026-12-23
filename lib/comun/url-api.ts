// Dirección de la API (primerpaso-backend). El navegador la llama directo,
// con CORS y la cookie de sesión compartida por dominio (COOKIE_DOMAIN). Así el
// backend ve la IP real de cada persona para sus límites de intentos.
//   local: http://localhost:3100 · producción: https://api.tudominio
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");

export const urlApi = (ruta: string) => `${API_URL}${ruta}`;

/** fetch a la API con la cookie de sesión y sin caché. */
export function pedirApi(ruta: string, init: RequestInit = {}): Promise<Response> {
  return fetch(urlApi(ruta), { credentials: "include", cache: "no-store", ...init });
}
