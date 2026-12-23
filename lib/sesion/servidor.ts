// Lee el usuario de la sesión preguntándole al backend, con las cookies de
// esta petición. El proxy ya renovó el token, así que el backend no necesita
// hacerlo (y no se gasta el token de renovación dos veces).
// Las cookies van solo a API_URL, que sale de la configuración y nunca del pedido.
import "server-only";
import { cookies } from "next/headers";
import { API_URL } from "@/lib/comun/url-api";
import type { UsuarioDeSesion } from "@/lib/sesion/usuario";

export async function usuarioDeSesion(): Promise<UsuarioDeSesion | null> {
  const cookie = (await cookies())
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");
  if (!cookie) return null;
  if (!API_URL) throw new Error("Falta NEXT_PUBLIC_API_URL (ej. http://localhost:3100)");
  const res = await fetch(`${API_URL}/api/auth/me`, { headers: { cookie }, cache: "no-store" });
  if (!res.ok) throw new Error(`El backend respondió ${res.status} al leer la sesión`);
  const { user } = (await res.json()) as { user: UsuarioDeSesion | null };
  return user;
}
