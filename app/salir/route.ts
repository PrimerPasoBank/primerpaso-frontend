// Cierra la sesión de este navegador y vuelve a /ingresar con el motivo.
// Lo usa el panel cuando la sesión del staff no cumple las reglas.
import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";

const MOTIVOS = new Set(["sesion_vencida", "staff_google"]);

export async function GET(req: NextRequest) {
  await (await supabaseServidor()).auth.signOut({ scope: "local" });
  const motivo = req.nextUrl.searchParams.get("error");
  const url = new URL("/ingresar", req.url);
  if (motivo && MOTIVOS.has(motivo)) url.searchParams.set("error", motivo);
  return NextResponse.redirect(url);
}
