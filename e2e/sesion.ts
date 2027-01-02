// Sesión de prueba para /app: una cookie de Supabase con un token HS256 que el
// servidor falso (e2e/servidor-falso.mjs) acepta. No es una sesión real.
import type { BrowserContext, Page } from "@playwright/test";

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const lejos = Math.floor(Date.now() / 1000) + 24 * 3600;

const TOKEN = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: "00000000-0000-4000-8000-000000000001", exp: lejos, aud: "authenticated", role: "authenticated" })}.${Buffer.from("firma-de-prueba").toString("base64url")}`;

const SESION = {
  access_token: TOKEN,
  refresh_token: "renovacion-de-prueba",
  token_type: "bearer",
  expires_in: 86_400,
  expires_at: lejos,
  user: { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "ana@ejemplo.com", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" },
};

export async function entrar(context: BrowserContext, { congelada = false, estudiante = false } = {}) {
  await context.addCookies([
    { name: "sb-127-auth-token", value: `base64-${b64(SESION)}`, url: "http://localhost:3200" },
    ...(congelada ? [{ name: "pp-e2e-congelada", value: "1", url: "http://localhost:3200" }] : []),
    ...(estudiante ? [{ name: "pp-e2e-estudiante", value: "1", url: "http://localhost:3200" }] : []),
  ]);
}

/** Respuestas del backend que pide el navegador; lo no simulado responde vacío. */
export async function simularApi(page: Page, rutas: Record<string, unknown>) {
  await page.route("**/api/**", (route) => {
    const ruta = new URL(route.request().url()).pathname;
    if (ruta in rutas) return route.fulfill({ json: rutas[ruta] });
    return route.fulfill({ json: {} });
  });
}

/** Que el recorrido de bienvenida no aparezca (ya se vio). */
export const bienvenidaVista = (page: Page) => page.addInitScript(() => localStorage.setItem("pp:bienvenida-vista", "1"));
