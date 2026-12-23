// Puerta de entrada de las pantallas de /app.
import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { usuarioDeSesion } from "@/lib/sesion/servidor";
import { destinoPara, type UsuarioDeSesion } from "@/lib/sesion/usuario";

/** Cliente con la cuenta lista; si no, lo lleva a donde corresponde. */
export async function clienteDePagina(): Promise<UsuarioDeSesion> {
  await connection();
  const user = await usuarioDeSesion();
  const destino = destinoPara(user, "app");
  if (destino || !user) redirect(destino ?? "/ingresar");
  return user;
}
