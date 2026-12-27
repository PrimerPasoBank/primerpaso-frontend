// Cierra la sesión de este navegador y vuelve a /ingresar con el motivo.
// Lo usa el panel cuando la sesión del staff no cumple las reglas.
import { NextResponse, type NextRequest } from "next/server";
import { urlApi } from "@/lib/comun/url-api";

const MOTIVOS = new Set(["sesion_vencida", "staff_google"]);

export async function GET(req: NextRequest) {
  const cookie = req.headers.get("cookie");
  const motivo = req.nextUrl.searchParams.get("error");
  const url = new URL("/ingresar", req.url);
  if (motivo && MOTIVOS.has(motivo)) url.searchParams.set("error", motivo);
  const response = NextResponse.redirect(url);
  if (!cookie) return response;

  const sesion = await fetch(urlApi("/api/auth/logout?scope=local"), {
    method: "POST",
    headers: { cookie },
    cache: "no-store",
    redirect: "error",
  });
  if (!sesion.ok) return new Response("No se pudo cerrar la sesión. Intenta de nuevo.", { status: 502 });
  for (const actualizada of sesion.headers.getSetCookie()) response.headers.append("Set-Cookie", actualizada);
  return response;
}
