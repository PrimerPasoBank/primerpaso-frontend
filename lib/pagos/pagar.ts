"use client";
// Pagar con la passkey: lo usan Enviar y la página de un cobro. El servidor
// prepara el envío; aquí solo se pide la firma, se confirma y se sigue hasta
// saber qué pasó. Reintentar con la misma clave nunca paga dos veces.
import { useEffect, useRef } from "react";
import { api } from "@/lib/comun/cliente";
import { firmarConPasskey, mensajeDePasskey, type PedidoDeFirma } from "@/lib/cuenta/passkey";

export type EstadoEnvio = "pending" | "confirmed" | "failed";
export type Envio = { id: string; estado: EstadoEnvio; link?: string };
export type EnvioPreparado = Envio & { passkey: PedidoDeFirma | null };

/**
 * Firma y confirma un envío ya preparado. Si falla antes de firmar, lanza un
 * error que dice que el dinero no se movió. Si falla después, el envío pudo
 * haber salido: se devuelve pendiente para seguirlo.
 */
export async function pagarConPasskey(preparar: () => Promise<EnvioPreparado>): Promise<Envio> {
  let id = "";
  try {
    const p = await preparar();
    if (p.estado !== "pending") return p;
    if (!p.passkey) throw new Error("Para pagar, primero crea tu cuenta con passkey en Perfil");
    let asercion;
    try {
      asercion = await firmarConPasskey(p.passkey);
    } catch (e) {
      throw new Error(mensajeDePasskey(e));
    }
    id = p.id;
    return await api<Envio>("/api/pagos/enviar", { id, asercion });
  } catch (err) {
    if (id) return { id, estado: "pending" };
    throw new Error(`${(err as Error).message.replace(/\.$/, "")}. Tu dinero no se movió.`);
  }
}

/** Mientras `id` esté pendiente, pregunta por él cada 4 s hasta que se resuelva. */
export function useSeguirEnvio(id: string | undefined, alResolver: (e: Envio) => void) {
  const ultimo = useRef(alResolver);
  useEffect(() => {
    ultimo.current = alResolver;
  });
  useEffect(() => {
    if (!id) return;
    const t = setInterval(() => {
      api<Envio>(`/api/pagos/${id}`).then((e) => e.estado !== "pending" && ultimo.current(e), () => {});
    }, 4000);
    return () => clearInterval(t);
  }, [id]);
}
