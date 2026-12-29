"use client";
// Helpers del navegador: llamadas a la API y operaciones que firma la persona
// con su passkey (el servidor las arma; aquí solo se pide la firma).
import { useCallback, useState } from "react";
import { pedirApi } from "@/lib/comun/url-api";
import { firmarConPasskey, mensajeDePasskey, type PedidoDeFirma } from "@/lib/cuenta/passkey";

export const SIN_CONEXION = "No hay conexión. Revisa tu internet e intenta de nuevo";
const SERVIDOR_CAIDO = "Estamos teniendo un problema. Intenta de nuevo en unos minutos";

export async function api<T = Record<string, unknown>>(url: string, body?: unknown, method?: string): Promise<T> {
  // Con archivos, el navegador pone el Content-Type (incluye el separador).
  const archivos = body instanceof FormData;
  let res: Response;
  try {
    res = await pedirApi(url, {
      method: method ?? (body ? "POST" : "GET"),
      headers: body && !archivos ? { "Content-Type": "application/json" } : undefined,
      body: archivos ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch solo falla así sin conexión (o si el servidor no contesta).
    throw new Error(SIN_CONEXION);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? (res.status >= 500 ? SERVIDOR_CAIDO : "No pudimos hacer esto. Intenta de nuevo"));
  return data as T;
}

/** El nombre que propone el servidor en Content-Disposition, o el de respaldo. */
export function nombreDeArchivo(cabecera: string | null, respaldo: string): string {
  const nombre = /filename="([^"\\/]+)"/.exec(cabecera ?? "")?.[1];
  return nombre ?? respaldo;
}

/**
 * Descarga un archivo de la API (un CSV, por ejemplo) con la sesión de la
 * persona y lo guarda con el nombre que da el servidor. Devuelve las
 * cabeceras para que la pantalla avise, p. ej., si el archivo quedó recortado.
 */
export async function descargar(url: string, respaldo: string): Promise<Headers> {
  let res: Response;
  try {
    res = await pedirApi(url);
  } catch {
    throw new Error(SIN_CONEXION);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? (res.status >= 500 ? SERVIDOR_CAIDO : "No pudimos descargar el archivo. Intenta de nuevo"));
  }
  const enlace = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: enlace, download: nombreDeArchivo(res.headers.get("Content-Disposition"), respaldo) });
  document.body.append(a);
  a.click();
  a.remove();
  // Se libera después: algunos navegadores leen el enlace tras el clic.
  setTimeout(() => URL.revokeObjectURL(enlace), 30_000);
  return res.headers;
}

/**
 * Prepara una operación en el servidor, la firma con la passkey y la envía.
 * Las cuentas anteriores (sin passkey) deben crear la nueva en Perfil.
 */
export async function firmarYEnviar(
  prepararUrl: string,
  enviarUrl: string,
  body: Record<string, unknown>,
): Promise<{ hash?: string; link?: string } & Record<string, unknown>> {
  const p = await api<{ passkey?: PedidoDeFirma; xdr?: string }>(prepararUrl, body);
  if (!p.passkey) throw new Error("Para firmar operaciones, crea tu cuenta con passkey en Perfil");
  let asercion;
  try {
    asercion = await firmarConPasskey(p.passkey);
  } catch (e) {
    throw new Error(mensajeDePasskey(e));
  }
  return api(enviarUrl, { ...body, desafio: p.passkey.desafio, asercion });
}

/** Espera a que el indexador procese la transacción (o se acabe el tiempo). */
export async function esperarIndexado(hash: string | undefined, maxMs = 30_000): Promise<boolean> {
  if (!hash) return false;
  const fin = Date.now() + maxMs;
  while (Date.now() < fin) {
    try {
      if ((await api<{ indexado: boolean }>(`/api/sync?tx=${hash}`)).indexado) return true;
    } catch {
      // Reintenta: puede ser un corte momentáneo.
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  return false;
}

/**
 * Tras enviar una transacción: muestra "actualizando" mientras el indexador
 * la procesa y después recarga los datos, sin bloquear al usuario.
 */
export function useRecargarTrasIndexar() {
  const [actualizando, setActualizando] = useState(false);
  const recargarTras = useCallback(async (hash: string | undefined, recargar: () => unknown) => {
    setActualizando(true);
    try {
      await esperarIndexado(hash);
    } finally {
      setActualizando(false);
    }
    await recargar();
  }, []);
  return { actualizando, recargarTras };
}

/** Red de pruebas: hay faucet de USDC y dinero sin valor real. */
export const ES_TESTNET = process.env.NEXT_PUBLIC_STELLAR_NETWORK !== "PUBLIC";

/** Copia un texto; false si el navegador no lo permite. */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}
