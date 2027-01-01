import { describe, expect, it } from "vitest";
import { textoAviso } from "@/lib/creditos/avisos";

describe("textos de los avisos", () => {
  it("cada aviso dice qué pasó y qué hacer", () => {
    expect(textoAviso({ type: "kyc_approved", payload: {} })).toMatch(/aprobada.*pedir tu préstamo/);
    expect(textoAviso({ type: "application_approved", payload: {} })).toMatch(/Aparta la garantía en Crédito/);
  });

  it("los rechazos muestran el motivo que escribió el operador", () => {
    expect(textoAviso({ type: "kyc_rejected", payload: { reason: "foto borrosa" } })).toBe(
      "No pudimos verificar tu identidad. Motivo: foto borrosa. Vuelve a enviarla desde Crédito.",
    );
    expect(textoAviso({ type: "application_rejected", payload: null })).toBe(
      "Tu solicitud fue rechazada. Puedes enviar una nueva.",
    );
  });

  it("la liquidación nombra el préstamo", () => {
    expect(textoAviso({ type: "loan_liquidated", payload: { loan_id: 4 } })).toMatch(/crédito #4/);
  });

  it("un envío recibido dice quién y cuánto", () => {
    expect(textoAviso({ type: "transfer_received", payload: { de: "Ana Rojas", stroops: "205000000" } })).toBe("Ana Rojas te envió $ 20,50.");
    expect(textoAviso({ type: "transfer_received", payload: { de: "Ana Rojas", stroops: "205000000", nota: "Almuerzo" } })).toBe("Ana Rojas te envió $ 20,50: “Almuerzo”.");
    expect(textoAviso({ type: "transfer_received", payload: { de: "Ana Rojas", stroops: "205000000", nota: null } })).toBe("Ana Rojas te envió $ 20,50.");
  });

  it("un cobro pagado dice quién pagó, qué cobro y cuánto", () => {
    expect(textoAviso({ type: "request_paid", payload: { de: "Luis Pérez", stroops: "255000000", concepto: "Almuerzo del viernes" } })).toBe(
      "Luis Pérez te pagó “Almuerzo del viernes”: $ 25,50.",
    );
  });

  it("avisa al congelar y al descongelar la cuenta, sin asustar sobre el dinero", () => {
    expect(textoAviso({ type: "account_frozen", payload: {} })).toContain("Tu dinero sigue en tu cuenta");
    expect(textoAviso({ type: "account_unfrozen", payload: {} })).toContain("activa otra vez");
  });

  it("un tipo desconocido no rompe la campana", () => {
    expect(textoAviso({ type: "otro", payload: null })).toBe("Tienes una novedad. Revísala en Inicio.");
  });

  it("avisa lo que pasa en la familia y los pedidos de dinero", () => {
    expect(textoAviso({ type: "family_invited", payload: { por: "ana", familia: "Rojas" } })).toBe(
      "@ana te invitó a la familia Rojas. Acepta o rechaza en Familia.",
    );
    expect(textoAviso({ type: "family_joined", payload: { quien: "carlos" } })).toBe("@carlos se unió a tu familia.");
    expect(textoAviso({ type: "family_left", payload: {} })).toBe("Alguien salió de tu familia.");
    expect(textoAviso({ type: "money_requested", payload: { por: "carlos", stroops: "500000000", concepto: "Pasaje" } })).toBe(
      "@carlos te pidió $ 50,00: Pasaje. Págalo o recházalo desde Inicio.",
    );
    expect(textoAviso({ type: "money_request_declined", payload: { por: "ana", concepto: "Pasaje" } })).toBe("@ana rechazó tu pedido: Pasaje.");
  });

  it("usa el nombre de la persona cuando el aviso lo trae", () => {
    expect(textoAviso({ type: "family_invited", payload: { por: "ana", nombre: "Ana Rojas", familia: "Rojas" } })).toBe(
      "Ana Rojas te invitó a la familia Rojas. Acepta o rechaza en Familia.",
    );
    expect(textoAviso({ type: "family_joined", payload: { quien: "carlos", nombre: "Carlos Paz" } })).toBe("Carlos Paz se unió a tu familia.");
    expect(textoAviso({ type: "money_requested", payload: { por: "carlos", nombre: "  ", stroops: "500000000", concepto: "Pasaje" } })).toMatch(
      /^@carlos te pidió/,
    );
  });

  it("el rechazo de un pedido muestra el motivo si lo escribieron", () => {
    expect(textoAviso({ type: "money_request_declined", payload: { nombre: "Ana Rojas", concepto: "Pasaje", motivo: "Ya te pasé ayer" } })).toBe(
      "Ana Rojas rechazó tu pedido: Pasaje. Motivo: Ya te pasé ayer.",
    );
    expect(textoAviso({ type: "money_request_declined", payload: { por: "ana", concepto: "Pasaje", motivo: null } })).toBe("@ana rechazó tu pedido: Pasaje.");
  });

  it("avisa a quien pasa a administrar la familia", () => {
    expect(textoAviso({ type: "family_owner_changed", payload: { nombre: "Ana Rojas", familia: "Familia Rojas" } })).toBe(
      "Ana Rojas te pasó la administración de Familia Rojas. Ahora tú invitas, quitas y pones límites.",
    );
  });

  it("avisa el límite para pedir, o que ya no hay límite", () => {
    expect(textoAviso({ type: "family_limit_changed", payload: { nombre: "Ana Rojas", limite: "500000000" } })).toBe(
      "Ana Rojas te puso un límite de $ 50,00 al mes para pedir dinero en la familia.",
    );
    expect(textoAviso({ type: "family_limit_changed", payload: { por: "ana", limite: null } })).toBe(
      "@ana quitó tu límite: ya puedes pedir dinero en la familia sin tope.",
    );
  });

  it("avisa al familiar elegido como garante, con el monto y dónde verlo", () => {
    expect(textoAviso({ type: "guarantor_chosen", payload: { por: "carlos", monto: 900 } })).toBe(
      "@carlos te eligió como garante de su crédito de $ 900,00. Míralo en Crédito, en Respaldos.",
    );
  });

  it("recuerda la cuota que vence pronto, con cuál es, cuánto y qué se gana pagando a tiempo", () => {
    expect(textoAviso({ type: "installment_due_soon", payload: { prestamo: 7, numero: 2, total: 6, monto: 51.25, vence: "2027-01-04T12:00:00Z" } })).toBe(
      "La cuota 2 de 6 de tu crédito #7 vence pronto: $ 51,25. Págala en Crédito antes de la fecha y sumas 20 puntos.",
    );
  });

  it("avisa cuánta garantía volvió a la cuenta", () => {
    expect(textoAviso({ type: "collateral_released", payload: { prestamo: 7, monto: 125 } })).toBe(
      "Te devolvimos $ 125,00 de la garantía del crédito #7. Ya están en tu saldo.",
    );
  });

  it("felicita al terminar de pagar y dice dónde ver la credencial", () => {
    expect(textoAviso({ type: "loan_repaid", payload: { prestamo: 7 } })).toBe(
      "Terminaste de pagar tu crédito #7. Tu credencial de buen pagador ya está en Crédito.",
    );
  });
});
