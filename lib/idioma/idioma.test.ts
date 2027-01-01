import { describe, expect, it } from "vitest";
import { traducir } from "@/lib/idioma/idioma";
import { mensajeParaRecibir } from "@/lib/pagos/recibir";
import { NOTAS_SUGERIDAS, revisarMonto, textoDeRecibo, type ReciboEnvio } from "@/lib/pagos/enviar";

const en = (texto: string, datos?: Record<string, string | number>) => traducir("en", texto, datos);

describe("traducir", () => {
  it("en español devuelve el texto tal cual, con sus datos", () => {
    expect(traducir("es", "Paso {0} de {1}", { 0: 2, 1: 3 })).toBe("Paso 2 de 3");
  });

  it("reconoce las frases ya armadas por su patrón", () => {
    expect(en("Enviaste $ 10,00")).toBe("You sent $ 10,00");
    expect(en(mensajeParaRecibir("ana", "https://x/app/enviar?a=ana", "10"))).toBe("Send me $ 10 on PrimerPaso at @ana: https://x/app/enviar?a=ana");
    expect(en(mensajeParaRecibir("ana", "https://x/app/enviar?a=ana"))).toBe("Send me money on PrimerPaso at @ana: https://x/app/enviar?a=ana");
  });

  it("traduce el recibo línea por línea", () => {
    const recibo: ReciboEnvio = {
      id: "1",
      codigo: "PP-ABCD1234",
      rol: "enviado",
      estado: "confirmed",
      stroops: "100000000",
      costoStroops: "0",
      nota: "Pasaje",
      fecha: "2026-12-28T12:00:00Z",
      de: { nombre: "Yo", handle: "yo" },
      para: { nombre: "Ana Pérez", handle: "ana" },
    };
    const lineas = textoDeRecibo(recibo, "28 dic").split("\n").map((l) => en(l));
    expect(lineas[0]).toMatch(/^I sent \$ 10,00 to Ana Pérez with PrimerPaso\.$/);
    expect(lineas.slice(1)).toEqual(["Note: Bus fare", "Date: 28 dic", "Code: PP-ABCD1234"]);
  });

  it("las notas sugeridas y los errores de monto tienen su versión en inglés", () => {
    for (const nota of NOTAS_SUGERIDAS) expect(en(nota)).not.toBe(nota);
    const r = revisarMonto("50", 1_000_000n);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(en(r.error)).toMatch(/^You have /);
  });
});

describe("Movimientos en inglés", () => {
  it("los filtros, los estados vacíos y los íconos tienen traducción", async () => {
    const { FILTROS, ICONOS, vacioDe } = await import("@/lib/pagos/movimientos-vista");
    for (const f of FILTROS) expect(en(f.nombre)).not.toBe(f.nombre);
    for (const { alt } of Object.values(ICONOS)) expect(en(alt)).not.toBe(alt);
    for (const filtro of ["todos", "entradas", "salidas", "credito"] as const) {
      const v = vacioDe({ filtro, q: "" });
      expect(en(v.titulo)).not.toBe(v.titulo);
      expect(en(v.texto)).not.toBe(v.texto);
    }
    expect(en("Nada coincide con “{0}”", { 0: "pasaje" })).toBe("Nothing matches “pasaje”");
  });

  it("el aviso de la descarga reconoce la frase armada", () => {
    expect(en("Descargaste 4 movimientos de December 2026.")).toBe("You downloaded 4 transactions from December 2026.");
  });
});

describe("avisos de cobros", () => {
  it("el aviso de un cobro pagado se lee en inglés", async () => {
    const { textoAviso } = await import("@/lib/creditos/avisos");
    const aviso = textoAviso({ type: "request_paid", payload: { de: "Luis Pérez", stroops: "255000000", concepto: "Fotocopias del parcial" } });
    expect(en(aviso)).toBe("Luis Pérez paid you $ 25,50 for “Fotocopias del parcial”.");
  });
});

describe("avisos de familia", () => {
  it("el rechazo con motivo, la administración y el límite se leen en inglés", async () => {
    const { textoAviso } = await import("@/lib/creditos/avisos");
    const rechazo = textoAviso({ type: "money_request_declined", payload: { nombre: "Ana Rojas", concepto: "Pasaje", motivo: "Ya te pasé ayer" } });
    expect(en(rechazo)).toBe("Ana Rojas declined your request: Bus fare. Reason: Ya te pasé ayer.");
    const admin = textoAviso({ type: "family_owner_changed", payload: { nombre: "Ana Rojas", familia: "Familia Rojas" } });
    expect(en(admin)).toBe("Ana Rojas made you the admin of Familia Rojas. Now you invite, remove and set limits.");
    const limite = textoAviso({ type: "family_limit_changed", payload: { nombre: "Ana Rojas", limite: "500000000" } });
    expect(en(limite)).toBe("Ana Rojas set you a limit of $ 50,00 a month to request money in the family.");
    const sinLimite = textoAviso({ type: "family_limit_changed", payload: { por: "ana", limite: null } });
    expect(en(sinLimite)).toBe("@ana removed your limit: you can now request money in the family with no cap.");
  });

  it("lo usado frente al límite se lee en inglés", async () => {
    const { usoDelLimite } = await import("@/lib/familia/familia");
    expect(en(usoDelLimite({ limite: "500000000", usado: "120000000" })!.texto)).toBe("$ 12,00 of $ 50,00 this month");
  });

  it("el precio del plan Familia se lee en inglés", async () => {
    const { textoDelPlan } = await import("@/lib/familia/familia");
    const texto = textoDelPlan({ nombre: "Familia", precioCentavos: 299, enPiloto: true, cobroMensual: 0 }, 5);
    expect(en(texto.precio)).toBe("Free during the pilot");
    expect(en(texto.detalle)).toBe("Afterwards, US$ 2,99 a month for the whole family, up to 5 people.");
  });

  it("el resumen del mes de la familia se lee en inglés", async () => {
    const { cifrasDelResumen } = await import("@/lib/familia/familia");
    const c = cifrasDelResumen({ mes: "2026-12", envios: 3, movido: "160000000", pedidos: 3, pagados: 1, rechazados: 1 });
    expect(c.map((x) => en(x.etiqueta))).toEqual(["sent between you in 3 transfers", "paid out of 3 requests", "requests declined"]);
    expect(en("{0} en tu familia", { 0: "December 2026" })).toBe("December 2026 in your family");
  });

  it("el estado del plan Familia en el panel se lee en inglés", async () => {
    const { estadoPlanFamilia } = await import("@/lib/panel/equipo");
    const base = { mes: "2026-12", familias: 20, activas: 4, uso: 20, umbral: 30, minimoDeFamilias: 10, listo: false, precioCentavos: 299 };
    expect(en(estadoPlanFamilia(base).texto)).toBe("Still free: 20% of families used it this month; it's charged from 30%.");
    expect(en(estadoPlanFamilia({ ...base, familias: 9 }).texto)).toBe("Still free: 1 more family is needed to measure usage (10 required).");
  });

  it("lo que me queda para pedir se lee en inglés", () => {
    expect(en("Este mes te quedan $ 38,00 para pedir, de tu límite de $ 50,00.")).toBe("This month you have $ 38,00 left to request, out of your $ 50,00 limit.");
  });

  it("lo que pedí, con el motivo del rechazo, se lee en inglés", () => {
    expect(en("A Carlos · “Ahora no puedo”")).toBe("To Carlos · “I can't right now”");
  });
});

describe("confirmar la cancelación de un cobro", () => {
  it("el título con el concepto y los dos botones tienen su versión en inglés", () => {
    expect(en("¿Cancelar el cobro “{0}”?", { 0: "Fotocopias" })).toBe("Cancel the request “Fotocopias”?");
    expect(en("Sí, cancelar el cobro")).toBe("Yes, cancel the request");
    expect(en("No, mantenerlo")).toBe("No, keep it");
    expect(en("Cobrar de nuevo")).toBe("Request again");
  });
});

describe("resumen de Cobrar", () => {
  it("los textos armados del resumen se leen en inglés", async () => {
    const { resumenParaVer } = await import("@/lib/cobros/cobro");
    const v = resumenParaVer({ mes: "2026-12", cobrado: "237000000", pagos: 3, abiertos: 4, porCobrar: "350000000" });
    expect([v.pagos, v.abiertos, v.porCobrar].map((x) => en(x!))).toEqual(["3 payments", "4 open requests", "$ 35,00 to collect"]);
    expect(en("Cobrado en {0}", { 0: "December 2026" })).toBe("Collected in December 2026");
    expect(en("1 cobro abierto")).toBe("1 open request");
    expect(en("Usar este ejemplo")).toBe("Use this example");
    expect(en("pagó {0}", { 0: "Luis" })).toBe("paid by Luis");
    expect([en("Abiertos"), en("Anteriores")]).toEqual(["Open", "Past"]);
    expect(en("QR para pagar “{0}”: {1}", { 0: "Fotocopias", 1: "https://x/pagar/A" })).toBe("QR to pay “Fotocopias”: https://x/pagar/A");
    expect(en("Escanea para pagar")).toBe("Scan to pay");
    expect(en("Crear mi cuenta y pagar")).toBe("Create my account and pay");
    expect(en("Cobra el almuerzo a tus compañeros")).toBe("Collect lunch money from your classmates");
    expect(en("Puedes pagarlo durante 5 h más.")).toBe("You can pay it for 5 h more.");
    expect(en("Abierto · vence en 2 días 3 h")).toBe("Open · expires in 2 days 3 h");
    expect(en("Puedes pagarlo durante 7 días más.")).toBe("You can pay it for 7 days more.");
    expect([en("Enviaste"), en("Recibiste"), en("Hecho con PrimerPaso")]).toEqual(["You sent", "You received", "Made with PrimerPaso"]);
  });
});

describe("página pública de un cobro cerrado", () => {
  it("el título y el siguiente paso se leen en inglés, con el nombre de quien cobra", async () => {
    const { cierreDeCobro } = await import("@/lib/cobros/cobro");
    const c = cierreDeCobro({ estado: "vencido", cobrador: { nombre: "Ana Rojas", handle: "ana" } })!;
    expect([en(c.titulo), en(c.texto)]).toEqual(["This request expired", "Ask Ana Rojas for a new request. No money was moved."]);
    const cancelado = cierreDeCobro({ estado: "cancelado", cobrador: { nombre: "Ana Rojas", handle: "ana" } })!;
    expect(en(cancelado.texto)).toBe("Ana Rojas cancelled it. If you still owe them, ask for a new one.");
  });
});

describe("avisos de crédito", () => {
  it("la cuota por vencer y la garantía devuelta se leen en inglés", async () => {
    const { textoAviso } = await import("@/lib/creditos/avisos");
    const cuota = textoAviso({ type: "installment_due_soon", payload: { prestamo: 7, numero: 2, total: 6, monto: 51.25 } });
    expect(en(cuota)).toBe("Installment 2 of 6 on your loan #7 is due soon: $ 51,25. Pay it in Credit before the date and earn 20 points.");
    const garantia = textoAviso({ type: "collateral_released", payload: { prestamo: 7, monto: 125 } });
    expect(en(garantia)).toBe("We returned $ 125,00 of the collateral for loan #7. It's already in your balance.");
    expect(en(textoAviso({ type: "loan_repaid", payload: { prestamo: 7 } }))).toBe("You finished paying off loan #7. Your good-payer credential is now in Credit.");
  });
});

describe("atraso", () => {
  it("los pasos para ponerse al día se leen en inglés", async () => {
    const { explicarAtraso } = await import("@/lib/creditos/atraso");
    const e = explicarAtraso({ totalProximaCuota: 106, vencido: 212, recargo: 4.24, enMora: true })!;
    expect(e.pasos.map((p) => en(p))).toEqual([
      "You owe $ 212 in total. Pay $ 106 now and repeat until you're caught up.",
      "Paying late has no fee, but each late payment takes 40 points off your history.",
      "If it's taken from your collateral, a $ 4,24 late fee is added.",
    ]);
  });
});
