"use client";
// La cuenta de dinero con passkey. El servidor arma todo; aquí solo se hace la
// ceremonia de la passkey (crear o firmar) y se devuelve lo que entrega el
// navegador. Sin Pollar, sin extensiones y sin guardar llaves.
import { browserSupportsWebAuthn, startAuthentication, startRegistration, WebAuthnError } from "@simplewebauthn/browser";
import type { PublicKeyCredentialCreationOptionsJSON } from "@simplewebauthn/browser";
import { api } from "@/lib/comun/cliente";

export const passkeyDisponible = () => browserSupportsWebAuthn();

/** Lo que se le dice a la persona según el error del navegador (DOMException.name). */
const MENSAJES: Record<string, string> = {
  NotAllowedError: "Cancelaste la passkey o se acabó el tiempo. Vuelve a intentarlo.",
  AbortError: "Se interrumpió la passkey. Vuelve a intentarlo.",
  SecurityError: "Tu navegador no deja usar la passkey en esta página. Abre PrimerPaso desde su dirección de siempre.",
  NotSupportedError: "Este navegador no admite passkeys. Usa Chrome, Edge o Safari actualizados.",
  InvalidStateError: "Esta passkey ya está creada en este dispositivo.",
};

/** Traduce los errores de la passkey a algo que la persona entienda, con qué hacer. */
export function mensajeDePasskey(e: unknown): string {
  const nombre = e instanceof Error ? e.name : "";
  if (MENSAJES[nombre]) return MENSAJES[nombre];
  if (e instanceof WebAuthnError) return "No se pudo usar tu passkey. Vuelve a intentarlo.";
  return e instanceof Error && e.message ? e.message : "No se pudo usar tu passkey.";
}

/** Crea la passkey y, con ella, la cuenta de dinero. Devuelve su dirección. */
export async function crearCuentaConPasskey(): Promise<string> {
  if (!passkeyDisponible()) throw new Error("Este navegador no admite passkeys. Usa Chrome, Edge o Safari actualizados.");
  const opciones = await api<PublicKeyCredentialCreationOptionsJSON>("/api/cuenta/passkey/opciones", {});
  const respuesta = await startRegistration({ optionsJSON: opciones });
  const { direccion } = await api<{ direccion: string }>("/api/cuenta/crear", respuesta);
  return direccion;
}

export type PedidoDeFirma = { desafio: string; credencialId: string | null; rpId: string };

/** Firma con la passkey el desafío de un envío y devuelve lo que pide el servidor. */
export async function firmarConPasskey(p: PedidoDeFirma) {
  const r = await startAuthentication({
    optionsJSON: {
      challenge: p.desafio,
      rpId: p.rpId,
      userVerification: "required",
      allowCredentials: p.credencialId ? [{ id: p.credencialId, type: "public-key" }] : [],
    },
  });
  return { authenticatorData: r.response.authenticatorData, clientDataJSON: r.response.clientDataJSON, signature: r.response.signature };
}
