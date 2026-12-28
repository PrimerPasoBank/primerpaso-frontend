// El backend renueva la sesión. Next pasa las cookies nuevas al render y al navegador.
import { NextResponse, type NextRequest } from "next/server";
import { API_URL } from "@/lib/comun/url-api";
import { rutaDeVuelta } from "@/lib/sesion/volver";

/** /ingresar, con la vuelta a la ruta pedida (ej. el QR de alguien) si es una ruta conocida. */
function aIngresar(request: NextRequest) {
  const url = new URL("/ingresar", request.url);
  const vuelta = rutaDeVuelta(`${request.nextUrl.pathname}${request.nextUrl.search}`);
  if (vuelta && vuelta !== "/app") url.searchParams.set("volver", vuelta);
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest) {
  const cookie = request.headers.get("cookie");
  if (!cookie) return aIngresar(request);
  if (!API_URL) return NextResponse.next();

  const renovacion = await fetch(`${API_URL}/api/auth/refresh`, {
    headers: { cookie },
    cache: "no-store",
    redirect: "error",
  });
  const cookies = renovacion.headers.getSetCookie();
  if (!cookies.length) return NextResponse.next();

  const respuestaBackend = new NextResponse(null, { headers: renovacion.headers });
  for (const actualizada of respuestaBackend.cookies.getAll()) {
    const vencida = actualizada.expires instanceof Date && actualizada.expires.getTime() <= Date.now();
    if (!actualizada.value || (actualizada.maxAge ?? 1) <= 0 || vencida) {
      request.cookies.delete(actualizada.name);
    } else {
      request.cookies.set(actualizada.name, actualizada.value);
    }
  }
  const response = NextResponse.next({ request });
  for (const actualizada of cookies) response.headers.append("Set-Cookie", actualizada);
  return response;
}

export const config = { matcher: ["/app/:path*", "/panel/:path*"] };
