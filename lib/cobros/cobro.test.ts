import { describe, expect, it } from "vitest";
import { enlaceDeCobro, etiquetaDeEstado, mensajeParaCompartir, montoDeCobro } from "@/lib/cobros/cobro";

const AHORA = new Date("2026-12-01T12:00:00Z");
const en = (horas: number) => new Date(AHORA.getTime() + horas * 3_600_000).toISOString();

describe("cobros en la web", () => {
  it("arma el enlace sin barras repetidas", () => {
    expect(enlaceDeCobro("https://primerpaso.app/", "Abcdefgh23")).toBe("https://primerpaso.app/pagar/Abcdefgh23");
  });

  it("muestra el monto exacto o que es libre", () => {
    expect(montoDeCobro({ stroops: "255000000" })).toBe("$ 25,50");
    expect(montoDeCobro({ stroops: null })).toBe("Monto libre");
  });

  it("un cobro abierto dice cuánto le falta; si ya pasó la hora, vencido", () => {
    expect(etiquetaDeEstado({ estado: "abierto", vence: en(3) }, AHORA)).toEqual({ txt: "Abierto · vence en 3 h", tono: "brand" });
    expect(etiquetaDeEstado({ estado: "abierto", vence: en(-1) }, AHORA)).toEqual({ txt: "Vencido", tono: "neutro" });
    expect(etiquetaDeEstado({ estado: "pagado", vence: en(3) }, AHORA).txt).toBe("Pagado");
    expect(etiquetaDeEstado({ estado: "rechazado", vence: en(3) }, AHORA)).toEqual({ txt: "Rechazado", tono: "neutro" });
  });

  it("el mensaje para compartir lleva el concepto, el monto si lo hay y el enlace", () => {
    expect(mensajeParaCompartir({ concepto: "Almuerzo", stroops: "100000000" }, "e")).toBe("Almuerzo: $ 10,00. Págame aquí: e");
    expect(mensajeParaCompartir({ concepto: "Vaquita", stroops: null }, "e")).toBe("Vaquita. Págame aquí: e");
  });
});
