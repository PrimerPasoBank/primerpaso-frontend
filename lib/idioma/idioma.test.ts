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
