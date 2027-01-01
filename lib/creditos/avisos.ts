// Texto de cada aviso (tabla notifications) en palabras simples, con el siguiente paso.

import { dinero } from "@/lib/pagos/montos";

export type Aviso = { type: string; payload: Record<string, unknown> | null };

/** "Ana Rojas" si el aviso trae el nombre; si no, "@carlos", o "Alguien". */
const quien = (h: unknown, nombre?: unknown) =>
  typeof nombre === "string" && nombre.trim() ? nombre.trim() : typeof h === "string" && h ? `@${h}` : "Alguien";

/** Monto del aviso: en stroops (texto) o, en los créditos, en dólares. */
const monto = (stroops: unknown) => dinero(BigInt(String(stroops ?? 0)));
const montoUsd = (usd: unknown) => dinero(BigInt(Math.round(Number(usd ?? 0) * 100)) * 100_000n);

const conMotivo = (p: Aviso["payload"]) => (p?.reason ? ` Motivo: ${String(p.reason)}.` : "");

export function textoAviso(n: Aviso): string {
  switch (n.type) {
    case "kyc_approved":
      return "Tu identidad fue aprobada. Ya puedes pedir tu préstamo.";
    case "kyc_rejected":
      return `No pudimos verificar tu identidad.${conMotivo(n.payload)} Vuelve a enviarla desde Crédito.`;
    case "application_approved":
      return "Tu solicitud fue aprobada. Aparta la garantía en Crédito para recibir el dinero.";
    case "application_rejected":
      return `Tu solicitud fue rechazada.${conMotivo(n.payload)} Puedes enviar una nueva.`;
    case "loan_liquidated":
      return `Tu crédito #${String(n.payload?.loan_id ?? "")} no se pagó a tiempo y se cobró lo que debías de la garantía. El resto volvió a la cuenta de quien la puso.`;
    case "transfer_received":
      return `${String(n.payload?.de ?? "Alguien")} te envió ${monto(n.payload?.stroops)}${n.payload?.nota ? `: “${String(n.payload.nota)}”` : ""}.`;
    case "request_paid":
      return `${String(n.payload?.de ?? "Alguien")} te pagó “${String(n.payload?.concepto ?? "tu cobro")}”: ${monto(n.payload?.stroops)}.`;
    case "account_frozen":
      return "Tu cuenta está en revisión: por ahora no puedes enviar ni cobrar. Tu dinero sigue en tu cuenta. Escríbenos a soporte para resolverlo.";
    case "account_unfrozen":
      return "Tu cuenta ya está activa otra vez. Puedes enviar y cobrar como siempre.";
    case "family_invited":
      return `${quien(n.payload?.por, n.payload?.nombre)} te invitó a la familia ${String(n.payload?.familia ?? "")}. Acepta o rechaza en Familia.`;
    case "family_joined":
      return `${quien(n.payload?.quien, n.payload?.nombre)} se unió a tu familia.`;
    case "family_left":
      return `${quien(n.payload?.quien, n.payload?.nombre)} salió de tu familia.`;
    case "family_removed":
      return `Ya no estás en la familia ${String(n.payload?.familia ?? "")}. Puedes crear la tuya o aceptar otra invitación.`;
    case "money_requested":
      return `${quien(n.payload?.por, n.payload?.nombre)} te pidió ${monto(n.payload?.stroops)}: ${String(n.payload?.concepto ?? "")}. Págalo o recházalo desde Inicio.`;
    case "money_request_declined":
      return `${quien(n.payload?.por, n.payload?.nombre)} rechazó tu pedido: ${String(n.payload?.concepto ?? "")}.${
        n.payload?.motivo ? ` Motivo: ${String(n.payload.motivo)}.` : ""
      }`;
    case "family_owner_changed":
      return `${quien(n.payload?.por, n.payload?.nombre)} te pasó la administración de ${String(n.payload?.familia ?? "tu familia")}. Ahora tú invitas, quitas y pones límites.`;
    case "family_limit_changed":
      return n.payload?.limite
        ? `${quien(n.payload?.por, n.payload?.nombre)} te puso un límite de ${monto(n.payload.limite)} al mes para pedir dinero en la familia.`
        : `${quien(n.payload?.por, n.payload?.nombre)} quitó tu límite: ya puedes pedir dinero en la familia sin tope.`;
    case "guarantor_chosen":
      return `${quien(n.payload?.por, n.payload?.nombre)} te eligió como garante de su crédito de ${montoUsd(n.payload?.monto)}. Míralo en Crédito, en Respaldos.`;
    case "installment_due_soon":
      return `La cuota ${String(n.payload?.numero ?? "")} de ${String(n.payload?.total ?? "")} de tu crédito #${String(n.payload?.prestamo ?? "")} vence pronto: ${montoUsd(n.payload?.monto)}. Págala en Crédito antes de la fecha y sumas 20 puntos.`;
    case "loan_repaid":
      return `Terminaste de pagar tu crédito #${String(n.payload?.prestamo ?? "")}. Tu credencial de buen pagador ya está en Crédito.`;
    case "collateral_released":
      return `Te devolvimos ${montoUsd(n.payload?.monto)} de la garantía del crédito #${String(n.payload?.prestamo ?? "")}. Ya están en tu saldo.`;
    default:
      return "Tienes una novedad. Revísala en Inicio.";
  }
}
