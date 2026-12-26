// Texto de cada aviso (tabla notifications) en palabras simples, con el siguiente paso.

import { stroopsATexto } from "@/lib/pagos/montos";

export type Aviso = { type: string; payload: Record<string, unknown> | null };

/** "@carlos", o "Alguien" si no se sabe. */
const quien = (h: unknown) => (typeof h === "string" && h ? `@${h}` : "Alguien");

const conMotivo = (p: Aviso["payload"]) => (p?.reason ? ` Motivo: ${String(p.reason)}.` : "");

export function textoAviso(n: Aviso): string {
  switch (n.type) {
    case "kyc_approved":
      return "Tu identidad fue aprobada. Ya puedes pedir tu préstamo.";
    case "kyc_rejected":
      return `No pudimos verificar tu identidad.${conMotivo(n.payload)} Vuelve a enviarla desde tu panel.`;
    case "application_approved":
      return "Tu solicitud fue aprobada. Ahora bloquea la garantía para recibir el dinero.";
    case "application_rejected":
      return `Tu solicitud fue rechazada.${conMotivo(n.payload)} Puedes enviar una nueva.`;
    case "loan_liquidated":
      return `Tu préstamo #${String(n.payload?.loan_id ?? "")} no se pagó a tiempo y se cobró lo que debías de la garantía. El resto volvió a la wallet de quien la depositó.`;
    case "transfer_received":
      return `${String(n.payload?.de ?? "Alguien")} te envió ${stroopsATexto(BigInt(String(n.payload?.stroops ?? 0)))} USDC.`;
    case "account_frozen":
      return "Tu cuenta está en revisión: por ahora no puedes enviar ni cobrar. Tu dinero sigue en tu cuenta. Escríbenos a soporte para resolverlo.";
    case "account_unfrozen":
      return "Tu cuenta ya está activa otra vez. Puedes enviar y cobrar como siempre.";
    case "family_invited":
      return `${quien(n.payload?.por)} te invitó a la familia ${String(n.payload?.familia ?? "")}. Acepta o rechaza en Familia.`;
    case "family_joined":
      return `${quien(n.payload?.quien)} se unió a tu familia.`;
    case "family_left":
      return `${quien(n.payload?.quien)} salió de tu familia.`;
    case "family_removed":
      return `Ya no estás en la familia ${String(n.payload?.familia ?? "")}. Puedes crear la tuya o aceptar otra invitación.`;
    case "money_requested":
      return `${quien(n.payload?.por)} te pidió ${stroopsATexto(BigInt(String(n.payload?.stroops ?? 0)))} USDC: ${String(n.payload?.concepto ?? "")}. Págalo o recházalo desde Inicio.`;
    case "money_request_declined":
      return `${quien(n.payload?.por)} rechazó tu pedido: ${String(n.payload?.concepto ?? "")}.`;
    case "guarantor_chosen":
      return `${quien(n.payload?.por)} te eligió como garante de su crédito de ${new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n.payload?.monto ?? 0))} USDC. Míralo en Crédito, en Respaldos.`;
    default:
      return "Tienes una novedad en tu panel.";
  }
}
