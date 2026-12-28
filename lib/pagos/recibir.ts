// Enlace para recibir: lo abre quien te paga (con la cámara del celular o
// tocándolo) y llega a Enviar con tu @usuario y, si lo pusiste, el monto.
import { revisarMonto } from "@/lib/pagos/enviar";

/** "https://app.primerpaso/app/enviar?a=ana&monto=10,50" (el monto solo si es válido). */
export function enlaceParaRecibir(origen: string, handle: string, monto = ""): string {
  const url = new URL("/app/enviar", origen);
  url.searchParams.set("a", handle);
  const m = monto.replace(/,$/, "");
  if (m && revisarMonto(m, null).ok) url.searchParams.set("monto", m);
  return url.toString();
}

/** Mensaje para compartir el enlace por WhatsApp. */
export function mensajeParaRecibir(handle: string, enlace: string, monto = ""): string {
  const m = monto.replace(/,$/, "");
  const cuanto = m && revisarMonto(m, null).ok ? ` $ ${m}` : "";
  return `Envíame${cuanto} por PrimerPaso a @${handle}: ${enlace}`;
}

/** Nombre del archivo del QR: "primerpaso-ana-10,50.png". */
export const archivoQr = (handle: string, monto = "") => `primerpaso-${handle}${monto && revisarMonto(monto.replace(/,$/, ""), null).ok ? `-${monto.replace(/,$/, "")}` : ""}.png`;
