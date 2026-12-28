// Proxy (antes "middleware"): refresca la sesión de Supabase en cada
// pantalla y protege las rutas privadas. Las pantallas después le piden el
// usuario al backend con la cookie ya renovada.
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { opcionesDeCookie } from "@/lib/supabase/cookies";
import { rutaDeVuelta } from "@/lib/sesion/volver";

const PRIVADAS = ["/panel", "/app"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: opcionesDeCookie(),
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (lista) => {
          for (const { name, value } of lista) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of lista) response.cookies.set(name, value, options);
        },
      },
    },
  );

  // Renueva el token si venció y valida su firma en el servidor (ES256), sin
  // consultar a Supabase Auth en cada pedido. La desactivación de cuentas del
  // equipo se revisa en getSessionUser, que sí consulta a Supabase.
  const { data } = await supabase.auth.getClaims();
  const conSesion = !!data?.claims?.sub;

  const ruta = request.nextUrl.pathname;
  if (!conSesion && PRIVADAS.some((p) => ruta === p || ruta.startsWith(`${p}/`))) {
    // Vuelve a donde iba (ej. el QR de alguien) si es una ruta conocida; si no, al Inicio.
    const vuelta = rutaDeVuelta(`${ruta}${request.nextUrl.search}`);
    const url = request.nextUrl.clone();
    url.pathname = "/ingresar";
    url.search = vuelta && vuelta !== "/app" ? `?volver=${encodeURIComponent(vuelta)}` : "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // Todo salvo estáticos e imágenes.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
